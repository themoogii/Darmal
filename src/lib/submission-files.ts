export const FONT_FILE_LIMIT = 20 * 1024 * 1024;
export const FONT_FILE_ACCEPT = ".ttf,.otf,.woff,.woff2";

export function fontFileError(file: {name: string; size: number}): string | undefined {
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) return "TTF, OTF, WOFF эсвэл WOFF2 файл сонгоно уу.";
  if (file.size === 0) return "Файл хоосон байна.";
  if (file.size > FONT_FILE_LIMIT) return "Файл 20 МБ-аас бага байна.";
}
