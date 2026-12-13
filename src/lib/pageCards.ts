/**
 * The page's movable cards, for a five-tool ship's js page actions (20 November, Justin: "could we train it on
 * something like randomising cards on the homepage", "changing the order of the cards").
 *
 * A card is any element marked `data-agent-card="<id>"` (its title in `data-agent-title`). The chat console sends the
 * cards on the page to the ship (`page_cards`); the ship's program arranges them in the sandbox, where it never sees
 * the document (backend/thorp/reasoning/sandbox.mjs); and the console applies the arrangement it gives back here:
 * the cards' order within their own parent, which are hidden, and which one is highlighted. Nothing else on the page is
 * touched, whatever the program wrote. A reload puts the page back as it was.
 */

export interface PageCard { id: string; title: string; hidden?: boolean; highlighted?: boolean }
export interface Arrangement { order: string[]; hidden: string[]; highlight: string | null }

const marked = (): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>('[data-agent-card]')].filter((el) => !!el.dataset.agentCard);

let initialOrder: string[] | null = null;
function rememberInitialOrder(): void {
  if (initialOrder) return;
  const ids = marked().map((el) => el.dataset.agentCard as string);
  if (ids.length) initialOrder = ids;
}

/** The movable cards in the order the page shows them now, with current visibility and highlight state. */
export function pageCards(): PageCard[] {
  rememberInitialOrder();
  return marked().map((el) => ({
    id: el.dataset.agentCard as string,
    title: el.dataset.agentTitle || el.querySelector('h1, h2, h3')?.textContent?.trim() || (el.dataset.agentCard as string),
    hidden: el.hidden === true,
    highlighted: el.classList.contains(LIT),
  }));
}

/** Restore the movable cards to their original order, unhidden and unhighlighted. */
export function resetArrangement(): number {
  const ids = initialOrder && initialOrder.length ? initialOrder : marked().map((el) => el.dataset.agentCard as string);
  if (!ids.length) return 0;
  return applyArrangement({ order: ids, hidden: [], highlight: null });
}

const LIT = 'agentlit';
function style(): void {
  if (document.getElementById('agentlit-style')) return;
  const s = document.createElement('style');
  s.id = 'agentlit-style';
  s.textContent = `.${LIT} { outline: 3px solid currentColor; outline-offset: 4px; }`;
  document.head.appendChild(s);
}

/** Apply a ship's arrangement to the marked cards; returns how many cards it moved, hid or lit. */
export function applyArrangement(a: Arrangement): number {
  rememberInitialOrder();
  const els = new Map(marked().map((el) => [el.dataset.agentCard as string, el]));
  let touched = 0;
  const rank = new Map(a.order.map((id, i) => [id, i]));
  const parents = new Set([...els.values()].map((el) => el.parentElement).filter(Boolean) as HTMLElement[]);
  for (const parent of parents) {
    const kids = [...parent.children].filter((el) => (el as HTMLElement).dataset?.agentCard) as HTMLElement[];
    const want = kids.slice().sort((x, y) => (rank.get(x.dataset.agentCard as string) ?? 1e9) - (rank.get(y.dataset.agentCard as string) ?? 1e9));
    if (want.every((el, i) => el === kids[i])) continue;
    const mark = document.createComment('agent-cards');
    parent.insertBefore(mark, kids[0]);
    for (const el of want) parent.insertBefore(el, mark);
    mark.remove();
    touched += want.filter((el, i) => el !== kids[i]).length;
  }
  for (const [id, el] of els) {
    const hide = a.hidden.includes(id);
    if (el.hidden !== hide) { el.hidden = hide; touched += 1; }
    const lit = a.highlight === id;
    if (el.classList.contains(LIT) !== lit) { style(); el.classList.toggle(LIT, lit); touched += 1; }
  }
  return touched;
}
