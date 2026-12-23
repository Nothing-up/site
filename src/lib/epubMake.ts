// Writing an epub in the browser (23 December 2026, Justin: every item in the museum "should be able to be read in the
// kindle style and/or sent to a users kindle"). The other half of lib/epub.ts, which reads one: the same layout
// (OEBPS/nav.xhtml, pages c1.xhtml, c2.xhtml …), so a file made here opens in the site's own reader too.
//
// An epub is a zip with its mimetype first. The entries are stored, not packed: the texts are small, every e-reader
// takes a stored zip, and there is nothing to depend on. No DOM is touched.

export interface EpubChapter { title: string; /** the page's body as XHTML: use `esc` on any text put in it */ body: string }
export interface EpubBook {
  /** a stable identifier: the same text made twice is the same book on the Kindle */
  id: string; title: string; author: string; language?: string; chapters: EpubChapter[]; modified?: Date;
}

/** Text made safe for XHTML: the marks escaped, and the control characters XML forbids taken out. */
export const esc = (s: string): string => s
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zip of stored entries, in the order given. */
function zip(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const rows = files.map(([name, text]) => ({ name: enc.encode(name), data: enc.encode(text), crc: 0, at: 0 }));
  const size = rows.reduce((n, r) => n + 30 + 46 + r.name.length * 2 + r.data.length, 22);
  const out = new Uint8Array(size);
  const v = new DataView(out.buffer);
  let o = 0;
  const u16 = (n: number) => { v.setUint16(o, n, true); o += 2; };
  const u32 = (n: number) => { v.setUint32(o, n, true); o += 4; };
  const put = (b: Uint8Array) => { out.set(b, o); o += b.length; };
  // version, flags (names are UTF-8), stored, a fixed time and date (1 January 1980), checksum, sizes, name, no extra
  const head = (r: (typeof rows)[number]) => {
    u16(20); u16(0x0800); u16(0); u16(0); u16(0x21); u32(r.crc); u32(r.data.length); u32(r.data.length); u16(r.name.length); u16(0);
  };
  for (const r of rows) { r.crc = crc32(r.data); r.at = o; u32(0x04034b50); head(r); put(r.name); put(r.data); }
  const dir = o;
  for (const r of rows) { u32(0x02014b50); u16(20); head(r); u16(0); u16(0); u16(0); u32(0); u32(r.at); put(r.name); }
  const dirSize = o - dir;
  u32(0x06054b50); u16(0); u16(0); u16(rows.length); u16(rows.length); u32(dirSize); u32(dir); u16(0);
  return out;
}

const CSS = 'body{font-family:serif;line-height:1.5}h1,h2,h3{line-height:1.25}p{margin:0 0 .8em}.verse{white-space:pre-wrap}.small{font-size:.85em}';

const page = (title: string, body: string, lang: string): string =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}"><head><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>${body}</body></html>`;

/** The whole book as an epub 3 file. */
export function makeEpub(b: EpubBook): Uint8Array<ArrayBuffer> {
  const lang = esc(b.language || 'en');
  const names = b.chapters.map((_, i) => `c${i + 1}.xhtml`);
  const modified = (b.modified ?? new Date()).toISOString().replace(/\.\d+Z$/, 'Z');
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${esc(b.id)}</dc:identifier><dc:title>${esc(b.title)}</dc:title><dc:creator>${esc(b.author)}</dc:creator><dc:language>${lang}</dc:language><meta property="dcterms:modified">${modified}</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/>${names.map((n, i) => `<item id="c${i + 1}" href="${n}" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${names.map((_, i) => `<itemref idref="c${i + 1}"/>`).join('')}</spine></package>`;
  const nav = page(b.title, `<nav epub:type="toc"><h1>Contents</h1><ol>${b.chapters.map((c, i) => `<li><a href="${names[i]}">${esc(c.title)}</a></li>`).join('')}</ol></nav>`, lang);
  return zip([
    ['mimetype', 'application/epub+zip'],
    ['META-INF/container.xml', '<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'],
    ['OEBPS/content.opf', opf],
    ['OEBPS/nav.xhtml', nav],
    ['OEBPS/style.css', CSS],
    ...b.chapters.map((c, i): [string, string] => [`OEBPS/${names[i]}`, page(c.title, c.body, lang)]),
  ]);
}
