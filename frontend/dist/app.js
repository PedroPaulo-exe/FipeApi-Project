import * as api from './api.js';
import { Combo } from './combo.js';
import { ApiError, isVehicleType } from './types.js';
function $(selector) {
    const el = document.querySelector(selector);
    if (!el)
        throw new Error(`Elemento não encontrado: ${selector}`);
    return el;
}
const setText = (selector, text) => { $(selector).textContent = String(text); };
const TYPE_LABEL = { cars: 'Carro', motorcycles: 'Moto', trucks: 'Caminhão' };
const state = {
    type: 'cars', brand: null, model: null, year: null, years: [], prices: new Map(), pricesDone: false,
};
let viewer = null;
let seq = 0;
const errorMessage = (e) => (e instanceof Error ? e.message : String(e));
function readTheme() {
    try {
        const t = localStorage.getItem('theme');
        return t === 'dark' || t === 'light' ? t : null;
    }
    catch {
        return null;
    }
}
const currentTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
function setTheme(t) {
    document.documentElement.dataset.theme = t;
    try {
        localStorage.setItem('theme', t);
    }
    catch { }
    viewer?.setTheme(t);
}
setTheme(readTheme() ?? 'dark');
$('#themeToggle').addEventListener('click', () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark'));
for (const id of ['#helpBtn', '#announceHelp']) {
    $(id).addEventListener('click', () => $('#helpModal').showModal());
}
let toastTimer;
function toast(msg, ms = 4500) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}
const loadingEl = $('#stageLoading');
import('./viewer3d.js')
    .then(({ Viewer3D }) => {
    viewer = new Viewer3D($('#viewer'), {
        onReady: () => loadingEl.classList.add('is-hidden'),
        onCredit: (credit) => {
            const el = $('#stageCredit');
            el.textContent = credit ?? '';
            el.hidden = !credit;
        },
    });
    viewer.setTheme(currentTheme());
    return viewer.show(state.type);
})
    .catch((e) => {
    console.warn('3D indisponível:', e);
    loadingEl.classList.add('is-hidden');
    $('#stage').classList.add('no-3d');
});
const brandCombo = new Combo($('[data-combo="brand"]'), {
    placeholder: 'Selecione a marca', searchPlaceholder: 'Buscar marca...', search: 'outside', leadIcon: true,
    onChange: (it) => void onBrand(it.value),
});
const modelCombo = new Combo($('[data-combo="model"]'), {
    placeholder: 'Selecione o modelo', searchPlaceholder: 'Buscar modelo...', search: 'inside',
    onChange: (it) => void onModel(it.value),
});
const yearCombo = new Combo($('[data-combo="year"]'), {
    placeholder: 'Selecione o ano',
    onChange: (it) => void onYear(it.value),
});
const stepEnabled = (selector, on) => $(selector).classList.toggle('is-disabled', !on);
document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => {
    const type = tab.dataset.type;
    if (isVehicleType(type) && type !== state.type)
        void switchType(type);
}));
function switchType(type) {
    state.type = type;
    document.querySelectorAll('.tab').forEach((t) => {
        const on = t.dataset.type === type;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
    });
    setText('#typeChip', TYPE_LABEL[type]);
    void viewer?.show(type);
    resetFrom('brand');
    saveHash();
    return loadBrands();
}
async function withFallback(fn) {
    try {
        return await fn();
    }
    catch (e) {
        const status = e instanceof ApiError ? e.status : 0;
        if (api.isDemo() || status === 400 || status === 404)
            throw e;
        api.enableDemo();
        const why = status ? errorMessage(e) : 'Não foi possível acessar a API FIPE';
        toast(`${why.replace(/\.$/, "")}. Mostrando dados de demonstração.`, 7000);
        return fn();
    }
}
async function loadBrands() {
    const my = ++seq;
    brandCombo.setLoading(true);
    try {
        const data = await withFallback(() => api.getBrands(state.type));
        if (my !== seq)
            return;
        brandCombo.setItems(data.map((b) => ({ value: String(b.code), label: b.name })));
    }
    catch (e) {
        toast(errorMessage(e));
    }
    finally {
        brandCombo.setLoading(false);
    }
}
async function onBrand(brandId) {
    state.brand = brandId;
    resetFrom('model');
    stepEnabled('#stepModel', true);
    const my = ++seq;
    modelCombo.setLoading(true);
    try {
        const data = await withFallback(() => api.getModels(state.type, brandId));
        if (my !== seq)
            return;
        const items = Array.isArray(data)
            ? data.map((m) => ({ value: String(m.code), label: m.name }))
            : data.modelos.map((m) => ({ value: String(m.codigo), label: m.nome }));
        modelCombo.setItems(items);
        modelCombo.open();
    }
    catch (e) {
        toast(errorMessage(e));
    }
    finally {
        modelCombo.setLoading(false);
    }
    saveHash();
}
async function onModel(modelId, preferredYear) {
    const brand = state.brand;
    if (!brand)
        return;
    state.model = modelId;
    resetFrom('year');
    stepEnabled('#stepYear', true);
    const my = ++seq;
    yearCombo.setLoading(true);
    try {
        const data = await withFallback(() => api.getYears(state.type, brand, modelId));
        if (my !== seq)
            return;
        state.years = data.map((y) => ({ code: String(y.code), name: y.name }));
        yearCombo.setItems(state.years.map((y) => ({ value: y.code, label: yearLabel(y) })));
        renderBars();
        const first = preferredYear && state.years.some((y) => y.code === preferredYear)
            ? preferredYear
            : state.years[0]?.code;
        if (first) {
            yearCombo.select(first, { silent: true });
            void onYear(first);
        }
        void loadAllPrices(my);
    }
    catch (e) {
        toast(errorMessage(e));
    }
    finally {
        yearCombo.setLoading(false);
    }
}
async function onYear(yearId) {
    const { brand, model } = state;
    if (!brand || !model)
        return;
    state.year = yearId;
    yearCombo.select(yearId, { silent: true });
    markCurrentBar();
    saveHash();
    const priceEl = $('#price');
    priceEl.classList.add('is-updating');
    try {
        const info = await withFallback(() => api.getInfo(state.type, brand, model, yearId));
        if (state.year !== yearId)
            return;
        renderInfo(info);
        state.prices.set(yearId, api.parsePrice(info.price));
        renderBars();
    }
    catch (e) {
        toast(errorMessage(e));
    }
    finally {
        priceEl.classList.remove('is-updating');
    }
}
function resetFrom(step) {
    if (step === 'brand') {
        state.brand = null;
        brandCombo.setItems([]);
    }
    if (step === 'brand' || step === 'model') {
        state.model = null;
        modelCombo.setItems([]);
        stepEnabled('#stepModel', false);
    }
    state.year = null;
    state.years = [];
    state.prices = new Map();
    state.pricesDone = false;
    yearCombo.setItems([]);
    stepEnabled('#stepYear', false);
    renderInfo(null);
    renderBars();
}
const isZeroKm = (code) => code.startsWith('32000');
const yearNum = (y) => (isZeroKm(y.code) ? '0 km' : y.code.split('-')[0] ?? y.code);
const yearLabel = (y) => (isZeroKm(y.code) ? `Zero KM ${y.name.replace(/^32000\s*/, '')}` : y.name);
function renderInfo(info) {
    if (!info) {
        setText('#modelName', 'Escolha um veículo');
        setText('#modelSub', 'Selecione marca, modelo e ano');
        setText('#price', 'R$ -');
        for (const id of ['#fuel', '#fipeCode', '#refMonth', '#modelYear'])
            setText(id, '-');
        $('#summary').hidden = true;
        return;
    }
    const year = info.modelYear === 32000 ? 'Zero KM' : String(info.modelYear);
    setText('#modelName', info.model);
    setText('#modelSub', `${info.brand} · ${year}${api.isDemo() ? ' · dados de demonstração' : ''}`);
    setText('#price', info.price);
    setText('#fuel', info.fuel);
    setText('#fipeCode', info.codeFipe);
    setText('#refMonth', info.referenceMonth);
    setText('#modelYear', year);
    const summary = $('#summaryText');
    const b = (t) => Object.assign(document.createElement('b'), { textContent: t });
    const dot = () => Object.assign(document.createElement('span'), { className: 'dot', textContent: '•' });
    summary.replaceChildren(b(info.fuel), dot(), 'Ano ', b(year), dot(), 'Código FIPE ', b(info.codeFipe));
    $('#summary').hidden = false;
    document.title = `${info.model} - Consulta FIPE`;
}
function renderBars() {
    const el = $('#bars');
    if (!state.years.length) {
        el.innerHTML = '<li class="bars__empty">Os valores aparecem depois que você escolher um modelo.</li>';
        return;
    }
    const years = [...state.years].sort((a, b) => Number(isZeroKm(a.code)) - Number(isZeroKm(b.code)) || a.code.localeCompare(b.code));
    const counts = new Map();
    for (const y of years)
        counts.set(yearNum(y), (counts.get(yearNum(y)) ?? 0) + 1);
    const max = Math.max(1, ...state.prices.values());
    const items = years.map((y) => {
        const v = state.prices.get(y.code);
        const loading = !v && !state.pricesDone;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bar';
        btn.classList.toggle('is-loading', loading);
        btn.classList.toggle('is-current', y.code === state.year);
        btn.dataset.year = y.code;
        btn.setAttribute('aria-label', `${yearLabel(y)}: ${v ? api.formatBRL(v) : 'carregando'}`);
        const yearEl = Object.assign(document.createElement('span'), { className: 'bar__year', textContent: yearNum(y) });
        if ((counts.get(yearNum(y)) ?? 0) > 1) {
            const fuel = y.name.split(' ').slice(1).join(' ').slice(0, 3);
            yearEl.append(' ', Object.assign(document.createElement('small'), { textContent: fuel }));
        }
        const track = Object.assign(document.createElement('span'), { className: 'bar__track' });
        const fill = Object.assign(document.createElement('span'), { className: 'bar__fill' });
        fill.dataset.w = String(v ? (v / max) * 100 : 0);
        track.append(fill);
        const val = Object.assign(document.createElement('span'), {
            className: 'bar__val',
            textContent: v ? api.formatBRL(v) : loading ? '…' : '-',
        });
        btn.append(yearEl, track, val);
        const li = document.createElement('li');
        li.append(btn);
        return li;
    });
    el.replaceChildren(...items);
    requestAnimationFrame(() => el.querySelectorAll('.bar__fill').forEach((f) => { f.style.width = `${f.dataset.w}%`; }));
}
function markCurrentBar() {
    document.querySelectorAll('.bar').forEach((b) => b.classList.toggle('is-current', b.dataset.year === state.year));
}
$('#bars').addEventListener('click', (e) => {
    const year = e.target.closest('.bar')?.dataset.year;
    if (year && year !== state.year)
        void onYear(year);
});
async function loadAllPrices(my) {
    const { type, brand, model } = state;
    if (!brand || !model)
        return;
    let done = 0;
    await api.pool(state.years, 3, async (y) => {
        if (state.prices.has(y.code))
            return;
        const info = await api.getInfo(type, brand, model, y.code);
        if (my !== seq)
            return;
        state.prices.set(y.code, api.parsePrice(info.price));
        if (++done % 3 === 0)
            renderBars();
    });
    if (my === seq) {
        state.pricesDone = true;
        renderBars();
    }
}
function saveHash() {
    const parts = [state.type, state.brand, state.model, state.year].filter(Boolean);
    history.replaceState(null, '', `${location.pathname}${location.search}#${parts.join('/')}`);
}
async function restoreFromHash() {
    const [type, brand, model, year] = location.hash.slice(1).split('/');
    if (!isVehicleType(type)) {
        await loadBrands();
        stepEnabled('#stepModel', false);
        stepEnabled('#stepYear', false);
        return;
    }
    await switchType(type);
    if (!brand)
        return;
    brandCombo.select(brand, { silent: true });
    await onBrand(brand);
    modelCombo.close();
    if (!model)
        return;
    modelCombo.select(model, { silent: true });
    await onModel(model, year);
}
void restoreFromHash();
