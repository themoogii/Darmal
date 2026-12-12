import {create} from "fontkit";
import {fontFileError} from "../lib/submission-files";
import {usesSupabaseFonts, supabaseFontsAvailable, supabaseFontPath, supabaseFontUrl, storeSupabaseFont, readSupabaseFont, removeSupabaseFont} from "./supabase-font-storage";

export function fontUploadAvailable() {
  if (usesSupabaseFonts()) return supabaseFontsAvailable();
  return Boolean(process.env.FILES_URL && process.env.FILES_APP && process.env.FILES_KEY);
}

function storage() {
  const {FILES_URL, FILES_APP, FILES_KEY} = process.env;
  if (!FILES_URL || !FILES_APP || !FILES_KEY) throw new Error("Файл хадгалах боломжгүй байна. Түр хүлээгээд дахин оролдоно уу.");
  return {base: `${FILES_URL.replace(/\/$/, "")}/api/v1/${encodeURIComponent(FILES_APP)}`, headers: {Authorization: `App ${FILES_KEY}`}};
}

export function storedFontUrl(path: string) {
  if (supabaseFontPath(path)) return supabaseFontUrl(path);
  return `${storage().base}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function validatedFontBytes(file: File): Promise<Buffer> {
  const error = fontFileError(file);
  if (error) throw new Error(error);
  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = file.name.split(".").at(-1)!.toLowerCase();
  const signature = bytes.subarray(0, 4).toString("latin1");
  const expected: Record<string, string[]> = {ttf: ["\x00\x01\x00\x00", "true"], otf: ["OTTO"], woff: ["wOFF"], woff2: ["wOF2"]};
  try {
    if (!expected[extension]?.includes(signature)) throw new Error();
    const font = create(bytes);
    if (!("numGlyphs" in font) || font.numGlyphs < 1 || !font.characterSet.length) throw new Error();
  } catch {throw new Error("Фонтын файл гэмтсэн эсвэл формат нь тохирохгүй байна.");}
  return bytes;
}

export async function storeFontFile(file: File, bytes: Buffer): Promise<string> {
  if (usesSupabaseFonts()) {
    try {return await storeSupabaseFont(file, bytes);}
    catch {throw new Error("Файлыг хадгалж чадсангүй. Supabase Storage тохиргоог шалгана уу.");}
  }
  const {base, headers} = storage();
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(bytes)], {type: `font/${file.name.split(".").at(-1)!.toLowerCase()}`}), file.name);
  form.append("folder", "submissions");
  try {
    const response = await fetch(`${base}/upload`, {method: "POST", headers, body: form, signal: AbortSignal.timeout(30000)});
    const saved = await response.json() as {path?: string};
    if (!response.ok || !saved.path) throw new Error();
    return saved.path;
  } catch {throw new Error("Файлыг хадгалж чадсангүй. Дахин оролдоно уу.");}
}

export async function removeStoredFont(path: string) {
  if (supabaseFontPath(path)) return removeSupabaseFont(path);
  const {base, headers} = storage();
  const response = await fetch(`${base}/${path.split("/").map(encodeURIComponent).join("/")}`, {method: "DELETE", headers, signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error("Файлыг устгаж чадсангүй.");
}

// Only server-owned storage paths are read here, never submitted external URLs.
export async function readStoredFont(path: string): Promise<Buffer> {
  const response = supabaseFontPath(path) ? await readSupabaseFont(path)
    : await fetch(storedFontUrl(path), {redirect: "error", signal: AbortSignal.timeout(30000)});
  if (!response.ok || Number(response.headers.get("content-length")) > 20 * 1024 * 1024)
    throw new Error("Фонтын файлыг уншиж чадсангүй.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Фонтын файлыг уншиж чадсангүй.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 20 * 1024 * 1024) throw new Error("Файл 20 МБ-аас бага байна.");
      chunks.push(value);
    }
  } finally {await reader.cancel().catch(() => {});}
  return Buffer.concat(chunks);
}
