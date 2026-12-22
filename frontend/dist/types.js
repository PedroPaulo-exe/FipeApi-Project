export const VEHICLE_TYPES = ['cars', 'motorcycles', 'trucks'];
export const isVehicleType = (v) => typeof v === 'string' && VEHICLE_TYPES.includes(v);
export class ApiError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
        this.name = 'ApiError';
    }
}
