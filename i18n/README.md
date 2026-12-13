# Shipped translations

The site's own text is translated ahead of time and shipped as `public/i18n/<code>.json`: a key to its translation, one file a language (10 December 2026, Justin: "Yes, build it"). The page reads the file and writes the page at once (`src/lib/siteLanguage.ts`). What a file does not hold stays in English, unless the reader asks PLaMo 3 Translate, in their browser, to do the rest.

The Book stays in English: it is left out of the extraction, and so is the Book's own prose where another page sets it (the Training's chapters carry `data-book-text`). Outlet names, handles and other proper names that should not change are marked `translate="no"`.

## Refresh after the site's text changes

```
pnpm build:public
node scripts/i18n-extract.ts                 # i18n/strings.json, every key the pages ask for
node scripts/i18n-translate.ts status        # how much of it each language holds
node scripts/i18n-translate.ts todo <code>   # i18n/work/<code>/todo-NN.json, what the language still needs
#   translate each todo-NN.json into done-NN.json, numbered by place: {"0": "…", "1": "…"} (a list slips out of step)
node scripts/i18n-translate.ts merge <code>  # checks each one and folds it into public/i18n/<code>.json
```

The key is the page's string with whitespace collapsed and numbers swapped for `{0}`, `{1}` (`src/lib/translationKeys.ts`). A translation must keep every placeholder, keep the glossary's names (Thorp, Demiton, Liberty Machine, the Orbitals) as written, and give the site's own name, Nothing Up, as the language's signed name (`public.languages.site_name`). The merge refuses anything that does not.

Text an island draws only after the page loads is not in the build. Run `window.__thorpMissing()` in the browser console on a page in another language to list what it met without a translation, and add the strings worth having to `i18n/extra.json`.

## Who translates

Claude, in a Claude Code session. These files are site text, not training text: they never go on a shelf (the rule that Claude's outputs are not training data).

`i18n/work/` is scratch and is not committed.
