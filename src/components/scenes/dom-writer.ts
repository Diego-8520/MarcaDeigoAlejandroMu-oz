/**
 * Escrituras al DOM que se saltan si el valor no cambió: así una escena quieta
 * no invalida estilo ni layout en cada cuadro.
 */
export function createWriter() {
  const cache = new WeakMap<Element, Map<string, string>>();
  const changed = (el: Element, key: string, value: string) => {
    let m = cache.get(el);
    if (!m) cache.set(el, (m = new Map()));
    if (m.get(key) === value) return false;
    m.set(key, value);
    return true;
  };
  return {
    attr(el: Element, name: string, value: string | number) {
      const v = String(value);
      if (changed(el, `@${name}`, v)) el.setAttribute(name, v);
    },
    style(el: HTMLElement | SVGElement, prop: string, value: string | number) {
      const v = String(value);
      if (changed(el, prop, v)) el.style.setProperty(prop, v);
    },
    text(el: Element, value: string) {
      if (changed(el, "#text", value)) el.textContent = value;
    },
  };
}
