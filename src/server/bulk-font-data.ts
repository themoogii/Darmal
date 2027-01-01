import {createHash, randomUUID} from "node:crypto";
import {db} from "./db";
import {fileMetadata, type StoredFace} from "./admin-catalogue-data";
import {validatedFontBytes, storeFontFile, removeStoredFont} from "./font-upload";
import {BULK_BYTE_LIMIT, BULK_FILE_LIMIT, faceConflict, importKey, renamed, type Inspected} from "../lib/bulk-font";

export async function inspectFile(file: File): Promise<Inspected> {
  try {
    const bytes = await validatedFontBytes(file);
    const {familyName, style, styleName, weights, displayWeight, maker, commercial, category} = await fileMetadata(bytes);
    return {meta: {familyName, style, styleName, weights, displayWeight, maker, commercial, mongolian: category === "mongolian",
      hash: createHash("sha256").update(bytes).digest("hex")}};
  } catch (error) {return {error: error instanceof Error ? error.message : "Could not read this font."};}
}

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
    const {familyName, displayWeight, capabilities, category, designerName} = primary.metadata;
    const slugBase = familyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "font";
    const [saved] = await db()("fonts").insert({
      name: familyName, slug: `${slugBase}-${randomUUID().slice(0, 8)}`, category: "custom", font_group: category,
      weights: JSON.stringify(weights), display_weight: displayWeight, license: "", price: 0, source_url: "",
      // After the hand-picked fonts that open the home page.
      sort: 1000, designer_name: designerName,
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

const slugStart = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "") || "font";

/** Fills in the same details on many fonts, renames them, and publishes those that have a file. */
export async function editFonts(edit: {ids: number[]; designerName: string; license: string; licenseNotes: string; renameFrom: string; renameTo: string; published?: boolean}) {
  return db().transaction(async trx => {
    const text = {
      ...(edit.designerName && {designer_name: edit.designerName}),
      ...(edit.license && {license: edit.license}),
      ...(edit.licenseNotes && {license_notes: edit.licenseNotes}),
    };
    const touch = {updated_at: trx.fn.now(), revision: trx.raw("revision + 1")};
    let changed = Object.keys(text).length ? await trx("fonts").whereIn("id", edit.ids).update({...text, ...touch}) : 0;
    let named = 0;
    if (edit.renameFrom) {
      // A font without its own file is found on Google Fonts by its name, so that name stays.
      const rows = await trx("fonts").whereIn("id", edit.ids).whereNotNull("preview_path").forUpdate().select("id", "name", "slug", "published");
      const names = rows.map(r => ({id: Number(r.id), old: r.name, name: renamed(r.name, edit.renameFrom, edit.renameTo),
        // An imported draft's address follows its name; a public address never changes.
        slug: r.published ? r.slug : String(r.slug).replace(/^.+(-[0-9a-f]{8})$/, (_, end) => slugStart(renamed(r.name, edit.renameFrom, edit.renameTo)) + end)}))
        .filter(r => r.name !== r.old);
      if (names.length) await trx.raw(`update fonts set name = n.name, slug = n.slug, updated_at = now(), revision = revision + 1
        from jsonb_to_recordset(?::jsonb) as n(id bigint, name text, slug text) where fonts.id = n.id`, [JSON.stringify(names)]);
      named = names.length;
      changed = Math.max(changed, named);
    }
    if (edit.published === undefined) return {changed, named, published: 0, skipped: 0};
    const target = trx("fonts").whereIn("id", edit.ids);
    // The same rule as the single editor: a file to show. The license is the administrator's decision.
    if (edit.published) target.where(q => q.whereNotNull("preview_path")
      .orWhereRaw("source_url = 'https://fonts.google.com/specimen/' || replace(name, ' ', '+')"));
    const rows = await target.update({published: edit.published, ...touch}).returning(["id", "submission_id"]);
    const submissions = rows.map(r => r.submission_id).filter(Boolean);
    if (submissions.length) await trx("submissions").whereIn("id", submissions).update({status: edit.published ? "accepted" : "checking"});
    return {changed: Math.max(changed, rows.length), named, published: edit.published ? rows.length : 0, skipped: edit.ids.length - rows.length};
  });
}
