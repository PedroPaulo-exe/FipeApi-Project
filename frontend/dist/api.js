import { DEMO } from './demo-data.js';
import { ApiError } from './types.js';
const BASE = location.port === '3000' ? `${location.protocol}//${location.hostname}:8080/api` : '/api';
const memo = new Map();
let demoMode = new URLSearchParams(location.search).has('demo');
export const isDemo = () => demoMode;
export const enableDemo = () => { demoMode = true; };
function safeStorage(fn) {
    try {
        return fn();
    }
    catch {
        return null;
    }
}
function get(path) {
    const hit = memo.get(path);
    if (hit)
        return hit;
    const cacheKey = 'fipe:' + path;
    const cached = safeStorage(() => sessionStorage.getItem(cacheKey));
    if (cached) {
        const p = Promise.resolve(JSON.parse(cached));
        memo.set(path, p);
        return p;
    }
    const p = fetch(BASE + path).then(async (r) => {
        if (!r.ok) {
            throw new ApiError(r.status === 429 ? 'Limite de consultas da API atingido. Tente mais tarde.' : `Erro ${r.status} na API FIPE`, r.status);
        }
        const data = (await r.json());
        safeStorage(() => sessionStorage.setItem(cacheKey, JSON.stringify(data)));
        return data;
    });
    memo.set(path, p);
    p.catch(() => memo.delete(path));
    return p;
}
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
export async function getBrands(type) {
    if (demoMode) {
        await delay(150);
        return DEMO.brands[type];
    }
    return get(`/${type}/brands`);
}
export async function getModels(type, brandId) {
    if (demoMode) {
        await delay(150);
        return DEMO.models(type, brandId);
    }
    return get(`/${type}/brands/${brandId}/models`);
}
export async function getYears(type, brandId, modelId) {
    if (demoMode) {
        await delay(150);
        return DEMO.years(type, brandId, modelId);
    }
    return get(`/${type}/brands/${brandId}/models/${modelId}/years`);
}
export async function getInfo(type, brandId, modelId, yearId) {
    if (demoMode) {
        await delay(120);
        return DEMO.info(type, brandId, modelId, yearId);
    }
    return get(`/${type}/brands/${brandId}/models/${modelId}/years/${yearId}`);
}
export function parsePrice(value) {
    if (typeof value === 'number')
        return value;
    return Number(value.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
}
export const formatBRL = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export async function pool(items, limit, worker) {
    const out = new Array(items.length);
    let next = 0;
    const run = async () => {
        while (next < items.length) {
            const idx = next++;
            try {
                out[idx] = await worker(items[idx], idx);
            }
            catch (e) {
                out[idx] = e instanceof Error ? e : new Error(String(e));
            }
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
    return out;
}
