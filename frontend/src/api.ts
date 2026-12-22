import { DEMO } from './demo-data.js';
import { ApiError, type Brand, type ModelYear, type ModelsResponse, type VehicleInfo, type VehicleType } from './types.js';

const BASE = location.port === '3000' ? `${location.protocol}//${location.hostname}:8080/api` : '/api';
const memo = new Map<string, Promise<unknown>>();
let demoMode = new URLSearchParams(location.search).has('demo');

export const isDemo = (): boolean => demoMode;
export const enableDemo = (): void => { demoMode = true; };

function safeStorage<T>(fn: () => T): T | null {
  try { return fn(); } catch { return null; }
}

function get<T>(path: string): Promise<T> {
  const hit = memo.get(path);
  if (hit) return hit as Promise<T>;

  const cacheKey = 'fipe:' + path;
  const cached = safeStorage(() => sessionStorage.getItem(cacheKey));
  if (cached) {
    const p = Promise.resolve(JSON.parse(cached) as T);
    memo.set(path, p);
    return p;
  }

  const p = fetch(BASE + path).then(async (r) => {
    if (!r.ok) {
      throw new ApiError(
        r.status === 429 ? 'Limite de consultas da API atingido. Tente mais tarde.' : `Erro ${r.status} na API FIPE`,
        r.status,
      );
    }
    const data = (await r.json()) as T;
    safeStorage(() => sessionStorage.setItem(cacheKey, JSON.stringify(data)));
    return data;
  });
  memo.set(path, p);
  p.catch(() => memo.delete(path));
  return p;
}

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function getBrands(type: VehicleType): Promise<Brand[]> {
  if (demoMode) { await delay(150); return DEMO.brands[type]; }
  return get<Brand[]>(`/${type}/brands`);
}

export async function getModels(type: VehicleType, brandId: string): Promise<ModelsResponse> {
  if (demoMode) { await delay(150); return DEMO.models(type, brandId); }
  return get<ModelsResponse>(`/${type}/brands/${brandId}/models`);
}

export async function getYears(type: VehicleType, brandId: string, modelId: string): Promise<ModelYear[]> {
  if (demoMode) { await delay(150); return DEMO.years(type, brandId, modelId); }
  return get<ModelYear[]>(`/${type}/brands/${brandId}/models/${modelId}/years`);
}

export async function getInfo(type: VehicleType, brandId: string, modelId: string, yearId: string): Promise<VehicleInfo> {
  if (demoMode) { await delay(120); return DEMO.info(type, brandId, modelId, yearId); }
  return get<VehicleInfo>(`/${type}/brands/${brandId}/models/${modelId}/years/${yearId}`);
}

export function parsePrice(value: string | number): number {
  if (typeof value === 'number') return value;
  return Number(value.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
}

export const formatBRL = (n: number): string =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export async function pool<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<Array<R | Error>> {
  const out = new Array<R | Error>(items.length);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const idx = next++;
      try { out[idx] = await worker(items[idx] as T, idx); }
      catch (e) { out[idx] = e instanceof Error ? e : new Error(String(e)); }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return out;
}
