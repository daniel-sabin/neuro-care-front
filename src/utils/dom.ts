export function qs<T extends Element>(
  selector: string,
  parent: Element | Document = document
): T {
  const el = parent.querySelector<T>(selector);
  if (!el) throw new Error(`Element not found: "${selector}"`);
  return el;
}

export function qsAll<T extends Element>(
  selector: string,
  parent: Element | Document = document
): NodeListOf<T> {
  return parent.querySelectorAll<T>(selector);
}
