const ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const ICON_CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const ICON_LEAD = '<svg class="lead" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 4 3 19h18z"/><path d="M9 15h6"/></svg>';

export interface ComboItem {
  value: string;
  label: string;
}

export interface ComboOptions {
  placeholder?: string;
  searchPlaceholder?: string;
  search?: 'outside' | 'inside' | false;
  leadIcon?: boolean;
  onChange?: (item: ComboItem) => void;
}

const MAX_RENDER = 400;

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const escapeHTML = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

function must<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Combo: elemento "${selector}" não encontrado`);
  return el;
}

let uid = 0;

export class Combo {
  readonly el: HTMLElement;
  private readonly onChange: ComboOptions['onChange'];
  private readonly placeholder: string;
  private readonly trigger: HTMLButtonElement;
  private readonly valueEl: HTMLSpanElement;
  private readonly pop: HTMLDivElement;
  private readonly list: HTMLUListElement;
  private readonly input: HTMLInputElement | null;

  private items: ComboItem[] = [];
  private filtered: ComboItem[] = [];
  private active = -1;
  value: ComboItem | null = null;

  constructor(el: HTMLElement, opts: ComboOptions = {}) {
    const { placeholder = 'Selecione...', searchPlaceholder = 'Buscar...', search = false, leadIcon = false, onChange } = opts;
    this.el = el;
    this.onChange = onChange;
    this.placeholder = placeholder;
    const id = `combo-${++uid}`;

    const searchHTML = `<label class="combo__search">${ICON_SEARCH}<input type="search" placeholder="${searchPlaceholder}" aria-label="${searchPlaceholder}" autocomplete="off" /></label>`;
    el.innerHTML = `
      ${search === 'outside' ? searchHTML : ''}
      <button type="button" class="combo__trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}">
        ${leadIcon ? ICON_LEAD : ''}<span class="combo__value is-placeholder">${placeholder}</span>${ICON_CHEV}
      </button>
      <div class="combo__pop" hidden>
        ${search === 'inside' ? searchHTML : ''}
        <ul class="combo__list" role="listbox" id="${id}" tabindex="-1"></ul>
      </div>`;
    if (search !== 'outside') el.dataset.floating = '';

    this.trigger = must<HTMLButtonElement>(el, '.combo__trigger');
    this.valueEl = must<HTMLSpanElement>(el, '.combo__value');
    this.pop = must<HTMLDivElement>(el, '.combo__pop');
    this.list = must<HTMLUListElement>(el, '.combo__list');
    this.input = el.querySelector<HTMLInputElement>('input');

    this.trigger.addEventListener('click', () => this.toggle());
    this.trigger.addEventListener('keydown', (e) => this.keys(e));
    if (this.input) {
      const input = this.input;
      input.addEventListener('input', () => { this.filter(input.value); this.open(); });
      input.addEventListener('keydown', (e) => this.keys(e));
      input.addEventListener('focus', () => { if (search === 'outside' && this.items.length) this.open(); });
    }
    this.list.addEventListener('mousedown', (e) => e.preventDefault());
    this.list.addEventListener('click', (e) => {
      const li = (e.target as Element).closest<HTMLElement>('[data-i]');
      if (li) this.choose(this.filtered[Number(li.dataset.i)]);
    });
    document.addEventListener('click', (e) => { if (!el.contains(e.target as Node)) this.close(); });
  }

  setItems(items: ComboItem[], { keepValue = false }: { keepValue?: boolean } = {}): void {
    this.items = items;
    if (!keepValue) this.setValue(null);
    if (this.input) this.input.value = '';
    this.filter('');
  }

  setLoading(on: boolean): void {
    this.trigger.disabled = on;
    if (on) {
      this.valueEl.textContent = 'Carregando...';
      this.valueEl.classList.add('is-placeholder');
    } else if (!this.value) {
      this.valueEl.textContent = this.placeholder;
    }
  }

  select(value: string, { silent = false }: { silent?: boolean } = {}): void {
    const item = this.items.find((i) => i.value === value) ?? null;
    this.setValue(item);
    if (item && !silent) this.onChange?.(item);
  }

  open(): void {
    if (!this.items.length) return;
    this.pop.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
    const sel = this.filtered.findIndex((i) => i === this.value);
    this.highlight(sel >= 0 ? sel : 0, true);
    if (this.input && this.pop.contains(this.input)) this.input.focus();
  }

  close(): void {
    this.pop.hidden = true;
    this.trigger.setAttribute('aria-expanded', 'false');
  }

  toggle(): void {
    if (this.pop.hidden) this.open(); else this.close();
  }

  private setValue(item: ComboItem | null): void {
    this.value = item;
    this.valueEl.textContent = item ? item.label : this.placeholder;
    this.valueEl.classList.toggle('is-placeholder', !item);
    this.render();
  }

  private filter(q: string): void {
    const n = norm(q.trim());
    this.filtered = n ? this.items.filter((i) => norm(i.label).includes(n)) : this.items;
    this.active = this.filtered.length ? 0 : -1;
    this.render();
  }

  private render(): void {
    if (!this.filtered.length) {
      this.list.innerHTML = `<li class="combo__empty">${this.items.length ? 'Nada encontrado' : 'Sem opções'}</li>`;
      return;
    }
    this.list.innerHTML = this.filtered.slice(0, MAX_RENDER).map((it, i) => {
      const label = escapeHTML(it.label);
      return `<li class="combo__opt${i === this.active ? ' is-active' : ''}" role="option" data-i="${i}" aria-selected="${it === this.value}" title="${label}">${label}</li>`;
    }).join('');
  }

  private highlight(i: number, scroll: boolean): void {
    if (!this.filtered.length) return;
    this.active = (i + this.filtered.length) % this.filtered.length;
    this.list.querySelectorAll('.is-active').forEach((n) => n.classList.remove('is-active'));
    const li = this.list.querySelector(`[data-i="${this.active}"]`);
    li?.classList.add('is-active');
    if (scroll) li?.scrollIntoView({ block: 'nearest' });
  }

  private keys(e: KeyboardEvent): void {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (this.pop.hidden) this.open(); else this.highlight(this.active + 1, true);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.highlight(this.active - 1, true);
        break;
      case 'Enter':
        if (!this.pop.hidden) { e.preventDefault(); this.choose(this.filtered[this.active]); }
        break;
      case 'Escape':
        this.close();
        this.trigger.focus();
        break;
    }
  }

  private choose(item: ComboItem | undefined): void {
    if (!item) return;
    this.setValue(item);
    this.close();
    this.onChange?.(item);
  }
}
