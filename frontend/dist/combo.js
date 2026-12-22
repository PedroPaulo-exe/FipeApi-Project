const ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const ICON_CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const ICON_LEAD = '<svg class="lead" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 4 3 19h18z"/><path d="M9 15h6"/></svg>';
const MAX_RENDER = 400;
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const escapeHTML = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function must(root, selector) {
    const el = root.querySelector(selector);
    if (!el)
        throw new Error(`Combo: elemento "${selector}" não encontrado`);
    return el;
}
let uid = 0;
export class Combo {
    el;
    onChange;
    placeholder;
    trigger;
    valueEl;
    pop;
    list;
    input;
    items = [];
    filtered = [];
    active = -1;
    value = null;
    constructor(el, opts = {}) {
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
        if (search !== 'outside')
            el.dataset.floating = '';
        this.trigger = must(el, '.combo__trigger');
        this.valueEl = must(el, '.combo__value');
        this.pop = must(el, '.combo__pop');
        this.list = must(el, '.combo__list');
        this.input = el.querySelector('input');
        this.trigger.addEventListener('click', () => this.toggle());
        this.trigger.addEventListener('keydown', (e) => this.keys(e));
        if (this.input) {
            const input = this.input;
            input.addEventListener('input', () => { this.filter(input.value); this.open(); });
            input.addEventListener('keydown', (e) => this.keys(e));
            input.addEventListener('focus', () => { if (search === 'outside' && this.items.length)
                this.open(); });
        }
        this.list.addEventListener('mousedown', (e) => e.preventDefault());
        this.list.addEventListener('click', (e) => {
            const li = e.target.closest('[data-i]');
            if (li)
                this.choose(this.filtered[Number(li.dataset.i)]);
        });
        document.addEventListener('click', (e) => { if (!el.contains(e.target))
            this.close(); });
    }
    setItems(items, { keepValue = false } = {}) {
        this.items = items;
        if (!keepValue)
            this.setValue(null);
        if (this.input)
            this.input.value = '';
        this.filter('');
    }
    setLoading(on) {
        this.trigger.disabled = on;
        if (on) {
            this.valueEl.textContent = 'Carregando...';
            this.valueEl.classList.add('is-placeholder');
        }
        else if (!this.value) {
            this.valueEl.textContent = this.placeholder;
        }
    }
    select(value, { silent = false } = {}) {
        const item = this.items.find((i) => i.value === value) ?? null;
        this.setValue(item);
        if (item && !silent)
            this.onChange?.(item);
    }
    open() {
        if (!this.items.length)
            return;
        this.pop.hidden = false;
        this.trigger.setAttribute('aria-expanded', 'true');
        const sel = this.filtered.findIndex((i) => i === this.value);
        this.highlight(sel >= 0 ? sel : 0, true);
        if (this.input && this.pop.contains(this.input))
            this.input.focus();
    }
    close() {
        this.pop.hidden = true;
        this.trigger.setAttribute('aria-expanded', 'false');
    }
    toggle() {
        if (this.pop.hidden)
            this.open();
        else
            this.close();
    }
    setValue(item) {
        this.value = item;
        this.valueEl.textContent = item ? item.label : this.placeholder;
        this.valueEl.classList.toggle('is-placeholder', !item);
        this.render();
    }
    filter(q) {
        const n = norm(q.trim());
        this.filtered = n ? this.items.filter((i) => norm(i.label).includes(n)) : this.items;
        this.active = this.filtered.length ? 0 : -1;
        this.render();
    }
    render() {
        if (!this.filtered.length) {
            this.list.innerHTML = `<li class="combo__empty">${this.items.length ? 'Nada encontrado' : 'Sem opções'}</li>`;
            return;
        }
        this.list.innerHTML = this.filtered.slice(0, MAX_RENDER).map((it, i) => {
            const label = escapeHTML(it.label);
            return `<li class="combo__opt${i === this.active ? ' is-active' : ''}" role="option" data-i="${i}" aria-selected="${it === this.value}" title="${label}">${label}</li>`;
        }).join('');
    }
    highlight(i, scroll) {
        if (!this.filtered.length)
            return;
        this.active = (i + this.filtered.length) % this.filtered.length;
        this.list.querySelectorAll('.is-active').forEach((n) => n.classList.remove('is-active'));
        const li = this.list.querySelector(`[data-i="${this.active}"]`);
        li?.classList.add('is-active');
        if (scroll)
            li?.scrollIntoView({ block: 'nearest' });
    }
    keys(e) {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (this.pop.hidden)
                    this.open();
                else
                    this.highlight(this.active + 1, true);
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.highlight(this.active - 1, true);
                break;
            case 'Enter':
                if (!this.pop.hidden) {
                    e.preventDefault();
                    this.choose(this.filtered[this.active]);
                }
                break;
            case 'Escape':
                this.close();
                this.trigger.focus();
                break;
        }
    }
    choose(item) {
        if (!item)
            return;
        this.setValue(item);
        this.close();
        this.onChange?.(item);
    }
}
