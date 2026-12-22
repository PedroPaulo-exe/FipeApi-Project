export type VehicleType = 'cars' | 'motorcycles' | 'trucks';
export const VEHICLE_TYPES: readonly VehicleType[] = ['cars', 'motorcycles', 'trucks'];
export const isVehicleType = (v: unknown): v is VehicleType =>
  typeof v === 'string' && (VEHICLE_TYPES as readonly string[]).includes(v);

export type Theme = 'dark' | 'light';

export interface CodeName {
  code: string;
  name: string;
}
export type Brand = CodeName;
export type Model = CodeName;

export type ModelYear = CodeName;

export interface VehicleInfo {
  vehicleType: number;
  price: string;
  brand: string;
  model: string;
  modelYear: number;
  fuel: string;
  codeFipe: string;
  referenceMonth: string;
  fuelAcronym: string;
}

export interface LegacyCodeName {
  codigo: string | number;
  nome: string;
}
export type ModelsResponse = Model[] | { modelos: LegacyCodeName[] };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}
