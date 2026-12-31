export const FONT_FILE_LIMIT = 20 * 1024 * 1024;
// A host can cap one request below that (Vercel: 4.5 MB); its build sets this.
export const UPLOAD_MB = Number(import.meta.env?.VITE_UPLOAD_MB) || 20;
export const UPLOAD_LIMIT = Math.min(FONT_FILE_LIMIT, UPLOAD_MB * 1024 * 1024);
/** One request carries a whole family, so a low cap applies to all its files. */
export const REQUEST_LIMIT = UPLOAD_MB < 20 ? UPLOAD_LIMIT : Infinity;
export const FONT_FILE_ACCEPT = ".ttf,.otf,.woff,.woff2";

export function fontFileError(file: {name: string; size: number}): string | undefined {
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) return "TTF, OTF, WOFF эсвэл WOFF2 файл сонгоно уу.";
  if (file.size === 0) return "Файл хоосон байна.";
  if (file.size > UPLOAD_LIMIT) return `Файл ${UPLOAD_MB} МБ-аас бага байна.`;
}
