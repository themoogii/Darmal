export const METABALL_COUNT: number;
export const METABALL_VIEW: number;
export const METABALL_VERTEX: string;
export function metaballFragment(derivatives: boolean): string;
export function solveBeads(t: number, pos: Float32Array, rad: Float32Array, neck?: Float32Array): void;
export function bootstrapMetaballs(): void;
