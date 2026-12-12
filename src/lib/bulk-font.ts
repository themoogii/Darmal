export const BULK_FILE_LIMIT = 40;
export const BULK_BYTE_LIMIT = 100 * 1024 * 1024;
export interface DetectedFont {
  familyName: string;
  style: "normal" | "italic";
  styleName: string;
  weights: number[];
  displayWeight: number;
  hash: string;
}
export const importKey = (name: string) => name.normalize("NFKC").trim().toLocaleLowerCase("en-US");
export function faceConflict(a: Pick<DetectedFont, "style" | "weights">, b: Pick<DetectedFont, "style" | "weights">) {
  return a.style === b.style && a.weights.some(w => b.weights.includes(w));
}
