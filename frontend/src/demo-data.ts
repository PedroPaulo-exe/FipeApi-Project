import type { Brand, Model, ModelYear, VehicleInfo, VehicleType } from './types.js';

const B = (code: number, name: string): Brand => ({ code: String(code), name });

const brands: Record<VehicleType, Brand[]> = {
  cars: [B(1, 'Acura'), B(2, 'Agrale'), B(3, 'Alfa Romeo'), B(4, 'AM Gen'), B(5, 'ARROW'), B(6, 'ASTON MARTIN'),
    B(7, 'Audi'), B(8, 'BMW'), B(9, 'Chevrolet'), B(10, 'Fiat'), B(11, 'Ford'), B(12, 'Honda'),
    B(13, 'Hyundai'), B(14, 'Jeep'), B(15, 'Renault'), B(16, 'Toyota'), B(17, 'VW - VolksWagen')],
  motorcycles: [B(101, 'BMW'), B(102, 'DAFRA'), B(103, 'HARLEY-DAVIDSON'), B(104, 'HONDA'), B(105, 'KAWASAKI'),
    B(106, 'ROYAL ENFIELD'), B(107, 'SUZUKI'), B(108, 'TRIUMPH'), B(109, 'YAMAHA')],
  trucks: [B(201, 'AGRALE'), B(202, 'DAF'), B(203, 'FORD'), B(204, 'IVECO'), B(205, 'MAN'),
    B(206, 'MERCEDES-BENZ'), B(207, 'SCANIA'), B(208, 'VOLVO')],
};

const AGRALE_MODELS = ['MARRUÁ AM 150 2.8 CS TDI Diesel', 'MARRUÁ AM 200 2.8 CD TDI Diesel', 'MARRUÁ AM 100 2.8 CH TDI Diesel'];
const MODEL_NAMES: Record<VehicleType, string[]> = {
  cars: ['Hatch 1.0 Flex 5p', 'Sedan 1.6 Flex Aut.', 'SUV 2.0 Turbo 4x4 Aut.', 'Picape 2.8 CD Diesel 4x4'],
  motorcycles: ['150 Street', '300 Sport ABS', '650 Touring', '1200 Adventure'],
  trucks: ['Cavalo 6x2 460cv', 'Toco 4x2 Diesel', 'Truck 6x2 Baú', 'Leve 3/4 Diesel'],
};

const BASE_PRICE: Record<VehicleType, number> = { cars: 60000, motorcycles: 14000, trucks: 220000 };
const TYPE_ID: Record<VehicleType, number> = { cars: 1, motorcycles: 2, trucks: 3 };

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

const isAgraleCar = (type: VehicleType, brandId: string) => type === 'cars' && brandId === '2';
const isMarrua = (type: VehicleType, brandId: string, modelId: string) => isAgraleCar(type, brandId) && modelId === '21';

function models(type: VehicleType, brandId: string): Model[] {
  const names = isAgraleCar(type, brandId) ? AGRALE_MODELS : MODEL_NAMES[type];
  return names.map((name, i) => ({ code: `${brandId}${i + 1}`, name }));
}

const MARRUA: Record<number, number> = {
  2008: 45094, 2009: 51270, 2010: 58106, 2011: 72332, 2012: 85154, 2013: 90390, 2014: 97134, 2015: 103791,
};

function years(type: VehicleType, brandId: string, modelId: string): ModelYear[] {
  const diesel = type === 'trucks' || isAgraleCar(type, brandId);
  const [fuelName, fuelCode] = diesel ? ['Diesel', 3] as const : ['Gasolina', 1] as const;
  const marrua = isMarrua(type, brandId, modelId);
  const from = marrua ? 2008 : 2008 + (hash(modelId) % 5);
  const to = marrua ? 2015 : from + 7;
  const list: ModelYear[] = [];
  for (let y = to; y >= from; y--) list.push({ code: `${y}-${fuelCode}`, name: `${y} ${fuelName}` });
  return list;
}

function info(type: VehicleType, brandId: string, modelId: string, yearId: string): VehicleInfo {
  const brand = brands[type].find((b) => b.code === brandId)?.name ?? '-';
  const model = models(type, brandId).find((m) => m.code === modelId)?.name ?? '-';
  const [y = 2008, f = 1] = yearId.split('-').map(Number);

  const known = isMarrua(type, brandId, modelId) ? MARRUA[y] : undefined;
  const value = known ?? Math.round(BASE_PRICE[type] * (1 + (hash(modelId) % 9) / 4) * Math.pow(1.07, y - 2008));
  const diesel = f === 3;

  return {
    vehicleType: TYPE_ID[type],
    price: value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
    brand,
    model,
    modelYear: y,
    fuel: diesel ? 'Diesel' : 'Gasolina',
    codeFipe: `0${String(hash(modelId) % 99999).padStart(5, '0')}-${hash(modelId) % 10}`,
    referenceMonth: 'dezembro de 2026',
    fuelAcronym: diesel ? 'D' : 'G',
  };
}

export const DEMO = { brands, models, years, info } as const;
