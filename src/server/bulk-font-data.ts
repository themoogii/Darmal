import {createHash, randomUUID} from "node:crypto";
import {db} from "./db";
import {fileMetadata, type StoredFace} from "./admin-catalogue-data";
import {validatedFontBytes, storeFontFile, removeStoredFont} from "./font-upload";
import {BULK_BYTE_LIMIT, BULK_FILE_LIMIT, faceConflict, importKey} from "../lib/bulk-font";

// A family is atomic: either every selected face is stored and linked, or none is.
export async function importFamily(data: FormData) {
  const files = data.getAll("files");
  if (!files.length || files.length > BULK_FILE_LIMIT || files.some(f => !(f instanceof File))) throw new Error("Choose 1–40 font files.");
  const inputs = files as File[];
  if (inputs.reduce((n, f) => n + f.size, 0) > BULK_BYTE_LIMIT) throw new Error("Select at most 100 MB per import.");
  const faces: StoredFace[] = [];
  let family: string | undefined;
  const prepared: {file: File; bytes: Buffer; metadata: Awaited<ReturnType<typeof fileMetadata>>; hash: string}[] = [];
  for (const file of inputs) {
    try {
      const bytes = await validatedFontBytes(file);
      const metadata = await fileMetadata(bytes);
      const key = importKey(metadata.familyName);
      if (family && family !== key) throw new Error("Select files from one family.");
      family = key;
      const hash = createHash("sha256").update(bytes).digest("hex");
      if (prepared.some(f => f.hash === hash)) continue;
      if (prepared.some(f => faceConflict(f.metadata, metadata))) throw new Error("Another selected file covers the same style and weight. Keep one version.");
      prepared.push({file, bytes, metadata, hash});
    } catch (error) {throw new Error(`${file.name}: ${error instanceof Error ? error.message : "Could not read this font."}`);}
  }
  const previous = await db()("fonts").where({import_key: family}).first("id");
  if (previous) return {id: Number(previous.id), existing: true};
  try {
    for (const f of prepared) {
      const path = await storeFontFile(f.file, f.bytes);
      faces.push({path, weights: f.metadata.weights, style: f.metadata.style, name: f.metadata.styleName, hash: f.hash});
    }
    const regular = prepared.filter(f => f.metadata.style === "normal");
    const candidates = regular.length ? regular : prepared;
    const primary = [...candidates].sort((a, b) => Math.abs(a.metadata.displayWeight - 400) - Math.abs(b.metadata.displayWeight - 400))[0]!;
    const weights = [...new Set(prepared.flatMap(f => f.metadata.weights))].sort((a,b) => a-b);
    const {familyName, displayWeight, capabilities, category} = primary.metadata;
    const slugBase = familyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "font";
    const [saved] = await db()("fonts").insert({
      name: familyName, slug: `${slugBase}-${randomUUID().slice(0, 8)}`, category: "custom", font_group: category,
      weights: JSON.stringify(weights), display_weight: displayWeight, license: "", price: 0, source_url: "",
      published: false, preview_path: faces[prepared.indexOf(primary)]!.path,
      capabilities: JSON.stringify(capabilities), uploaded_faces: JSON.stringify(faces), import_key: family,
    }).returning("id");
    return {id: Number(saved.id), existing: false};
  } catch (error) {
    await Promise.all(faces.map(f => removeStoredFont(f.path)));
    // Concurrent/retried imports never create another family or overwrite a draft.
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      const existing = await db()("fonts").where({import_key: family}).first("id");
      if (existing) return {id: Number(existing.id), existing: true};
    }
    throw new Error("The family could not be imported. Please retry.");
  }
}
