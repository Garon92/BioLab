import { nbsp } from './format';

/** Text v těchto prvcích se nechává, jak je (zdrojový kód, sekvence, formulářová pole). */
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'PRE', 'CODE', 'KBD']);

const NB = '\u00a0';
/** text končí jednopísmennou předložkou nebo spojkou („… v“) */
const ENDS_WITH_PREPOSITION = /(?:^|[\s(„])[vkszouaiVKSZOUAI]$/;
/** text začíná slovem, jednotkou nebo procenty */
const STARTS_WITH_WORD = /^[%\p{L}]/u;

function fixText(node: Text) {
  const parent = node.parentElement;
  if (!parent || SKIP.has(parent.tagName)) return;
  const value = node.nodeValue;
  if (!value) return;
  let next = value.length >= 2 ? nbsp(value) : value;
  // JSX dělí text do víc uzlů („{n} cm“, „v{' '}<Term>“) – mezeru na hranici uzlů je potřeba svázat zvlášť
  if (next.startsWith(' ')) {
    const before = node.previousSibling?.textContent ?? '';
    const after = next.length > 1 ? next.slice(1) : (node.nextSibling?.textContent ?? '');
    if ((/\d$/.test(before) && STARTS_WITH_WORD.test(after)) || ENDS_WITH_PREPOSITION.test(before)) next = NB + next.slice(1);
  }
  if (next.length > 1 && /\d $/.test(next) && STARTS_WITH_WORD.test(node.nextSibling?.textContent ?? '')) next = next.slice(0, -1) + NB;
  if (next !== value) node.nodeValue = next;
}

function fixTree(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    fixText(node as Text);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || SKIP.has((node as Element).tagName)) return;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) fixText(t as Text);
}

/**
 * Doplní českou typografii (pevné mezery z `nbsp`) do veškerého textu pod `root`, i do textu,
 * který React vykreslí nebo změní později. Mění jen obsah textových uzlů, takže React o nic
 * nepřijde – při další změně textu ho prostě opraví znovu. Vrací funkci, která sledování ukončí.
 */
export function watchCzechTypography(root: HTMLElement): () => void {
  fixTree(root);
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') fixTree(r.target);
      else r.addedNodes.forEach(fixTree);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true });
  return () => observer.disconnect();
}
