/** Минимальные помощники для DOM-интерфейса (меню, карточки, HUD). */
type Child = Node | string | number | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, unknown> | null = null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = String(v);
      else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v as Record<string, string>)) {
          if (sk.startsWith('--')) el.style.setProperty(sk, sv);
          else (el.style as unknown as Record<string, string>)[sk] = sv;
        }
      }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
      else el.setAttribute(k, String(v));
    }
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function uiRoot(): HTMLElement { return document.getElementById('ui')!; }

export function clearUI() { uiRoot().replaceChildren(); }

export function hex(c: number) { return '#' + c.toString(16).padStart(6, '0'); }

export function fmtTime(sec: number) {
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Обёртка для кнопок: звук/вибрация клика в одном месте. */
export function btn(label: string, onClick: () => void, cls = 'btn', extra: Record<string, unknown> = {}) {
  return h('button', { class: cls, ...extra, onclick: (e: Event) => { e.stopPropagation(); onClick(); } }, label);
}
