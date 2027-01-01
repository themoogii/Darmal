import {useRef, useState} from "react";
import {inspectUploads, importFontFamily} from "../server/bulk-fonts";
import {BULK_FILE_LIMIT, BULK_PICK_LIMIT, faceConflict, importKey, inBatches, inParallel, type DetectedFont} from "../lib/bulk-font";
import {FONT_FILE_ACCEPT, REQUEST_LIMIT, UPLOAD_LIMIT, UPLOAD_MB, fontFileError} from "../lib/submission-files";

type Entry = {file: File; meta?: DetectedFont; error?: string; selected: boolean; result?: {id: number; existing: boolean}};
const message = (e: unknown) => e instanceof Error ? e.message : "Could not process this font. Please retry.";
const count = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
const isFont = (file: File) => /\.(ttf|otf|woff2?)$/i.test(file.name) && !file.name.startsWith(".");
/** Up to this many files every maker starts open, and each draft gets its own button. */
const SHORT = 40;

export function BulkFontUpload({onClose, onImported, onEdit, onReview}: {
  onClose: () => void; onImported: () => Promise<void>; onEdit: (id: number) => void; onReview: () => void;
}) {
  const input = useRef<HTMLInputElement>(null), folder = useRef<HTMLInputElement>(null), stop = useRef(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<"" | "reading" | "importing">("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const families = new Map<string, Entry[]>();
  for (const entry of entries) if (entry.selected && entry.meta && !entry.result) {
    const key = importKey(entry.meta.familyName);
    families.set(key, [...families.get(key) ?? [], entry]);
  }
  const conflicts = [...families.values()].some(items => items.some((item, i) => items.slice(0, i).some(other => faceConflict(item.meta!, other.meta!))));
  const makers = new Map<string, {maker: string; items: Entry[]}>();
  for (const entry of entries) {
    // One maker can spell its name several ways: "ORGILTECH CO.,LTD", "OrgilTech Co., Ltd".
    const maker = entry.meta?.maker ?? "Could not be read", key = maker.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") || maker;
    const group = makers.get(key);if (group) group.items.push(entry);else makers.set(key, {maker, items: [entry]});
  }

  const choose = async (picked: File[]) => {
    const files = picked.length > 1 ? picked.filter(isFont) : picked, ignored = picked.length - files.length;
    if (!picked.length) return;
    setError("");setStatus("");setOpened({});
    if (!files.length) {setError("No TTF, OTF, WOFF or WOFF2 files there.");return;}
    if (files.length > BULK_PICK_LIMIT) {setError(`Choose up to ${BULK_PICK_LIMIT.toLocaleString("en-US")} files at a time.`);return;}
    setBusy("reading");stop.current = false;
    const next: Entry[] = files.map(file => ({file, selected: false}));
    setEntries([...next]);
    for (const entry of next) entry.error = fontFileError(entry.file);
    const readable = next.filter(entry => !entry.error).map(entry => ({entry, size: entry.file.size}));
    let done = next.length - readable.length;
    const progress = () => setStatus(`Reading ${done.toLocaleString("en-US")} of ${count(files.length, "file", "files")}…`);
    progress();
    await inParallel(inBatches(readable, 20, Math.min(UPLOAD_LIMIT, REQUEST_LIMIT)), 3, async batch => {
      try {
        const data = new FormData();batch.forEach(({entry}) => data.append("files", entry.file));
        const results = await inspectUploads({data});
        batch.forEach(({entry}, i) => {const r = results[i]!;if ("meta" in r) entry.meta = r.meta;else entry.error = r.error;});
      } catch (e) {batch.forEach(({entry}) => {entry.error = message(e);});}
      done += batch.length;progress();
    }, () => stop.current);
    // Keep one copy of each file and of each style; the rest stay listed, unticked.
    const hashes = new Set<string>(), kept = new Map<string, DetectedFont[]>();
    for (const entry of next) {
      if (!entry.meta) {entry.error ??= "Not read.";continue;}
      const key = importKey(entry.meta.familyName), faces = kept.get(key) ?? [];
      if (hashes.has(entry.meta.hash)) entry.error = "Duplicate file — keep one copy.";
      else if (faces.some(face => faceConflict(face, entry.meta!))) entry.error = "Another file already has this style.";
      else {
        entry.selected = !entry.meta.commercial;
        kept.set(key, [...faces, entry.meta]);
      }
      hashes.add(entry.meta.hash);
    }
    setEntries(next.map(e => ({...e})));
    setStatus(`Detection complete. Review the selected files before importing.${ignored ? ` ${count(ignored, "other file was", "other files were")} ignored.` : ""}`);
    setBusy("");
  };
  const runImport = async () => {
    setBusy("importing");setError("");stop.current = false;
    const jobs = [...families.values()];
    let done = 0, failed = 0;
    setStatus(`Importing 0 of ${count(jobs.length, "family", "families")}…`);
    await inParallel(jobs, 3, async items => {
      const files = new Set(items.map(item => item.file));
      try {
        if (items.reduce((sum, e) => sum + e.file.size, 0) > REQUEST_LIMIT)
          throw new Error(`One family can total at most ${UPLOAD_MB} MB here. Import fewer of its styles.`);
        if (items.length > BULK_FILE_LIMIT) throw new Error(`One family can have at most ${BULK_FILE_LIMIT} files.`);
        const data = new FormData();items.forEach(e => data.append("files", e.file));
        const result = await importFontFamily({data});
        setEntries(old => old.map(e => files.has(e.file) ? {...e, result, error: undefined} : e));
      } catch (e) {
        failed++;
        setEntries(old => old.map(entry => files.has(entry.file) ? {...entry, error: message(e)} : entry));
      }
      setStatus(`Importing ${(++done).toLocaleString("en-US")} of ${count(jobs.length, "family", "families")}…`);
    }, () => stop.current);
    const outcome = `${done < jobs.length ? "Import stopped" : "Import finished"}. ${count(done - failed, "family", "families")} saved as drafts${failed ? `, ${failed} could not be imported` : ""}.`;
    try {await onImported();setStatus(`${outcome} Add a license and publish them from the catalogue.`);}
    catch {setError("The import finished, but the catalogue could not refresh. Reload the page to see your drafts.");}
    finally {setBusy("");}
  };
  const imported = [...new Map(entries.filter(e => e.result).map(e => [e.result!.id, e])).values()];
  const tick = (chosen: Set<File>, selected: boolean) => setEntries(old => old.map(e => chosen.has(e.file) ? {...e, selected} : e));
  return <section className="f-panel f-form bulk-upload" aria-labelledby="bulk-heading" aria-busy={!!busy}>
    <div className="admin-editor-head"><h2 id="bulk-heading">Bulk font upload</h2><button className="pill" disabled={!!busy} onClick={onClose}>Close</button></div>
    <p className="tool-note">Choose a whole folder or separate files: TTF, OTF, WOFF, WOFF2, up to {UPLOAD_MB} MB per {REQUEST_LIMIT < Infinity ? "family" : "file"}. Names, styles, weights and makers are read from the files. Unzip ZIP and RAR files first.</p>
    <input ref={input} className="sr" tabIndex={-1} type="file" multiple accept={FONT_FILE_ACCEPT} aria-label="Bulk font files" disabled={!!busy}
      onChange={e => {void choose(Array.from(e.target.files ?? []));e.target.value = "";}} />
    <input ref={folder} className="sr" tabIndex={-1} type="file" multiple aria-label="Bulk font folder" disabled={!!busy} {...{webkitdirectory: ""}}
      onChange={e => {void choose(Array.from(e.target.files ?? []));e.target.value = "";}} />
    <div className="card-actions">
      <button className="pill solid" disabled={!!busy} onClick={() => folder.current?.click()}>Choose a folder</button>
      <button className="pill" disabled={!!busy} onClick={() => input.current?.click()}>Choose font files</button>
      {busy && <button className="pill" onClick={() => {stop.current = true;}}>Stop</button>}
    </div>
    {status && <p role="status">{status}</p>}
    {busy !== "reading" && makers.size > 0 && <div className="bulk-files">
      {[...makers.values()].sort((a, b) => b.items.length - a.items.length).map(({maker, items}) => {
        const open = opened[maker] ?? entries.length <= SHORT;
        const free = items.filter(e => e.meta && !e.result), ticked = free.filter(e => e.selected).length;
        // Ticking a maker leaves its duplicates alone.
        const main = free.filter(e => e.selected || !e.error);
        return <section className="bulk-maker" key={maker} aria-label={maker}>
          <div className="bulk-maker-head">
            <label className="bulk-file-choice"><input type="checkbox" aria-label={`All fonts by ${maker}`} disabled={!!busy || !main.length}
              checked={main.length > 0 && main.every(e => e.selected)} onChange={e => tick(new Set(main.map(m => m.file)), e.target.checked)} />
              <span><strong>{maker}</strong><span className="tool-note">{count(items.length, "file", "files")}{free.length ? ` · ${ticked} ticked · ${items.filter(e => e.meta?.mongolian).length} with Ө, Ү` : ""}</span></span></label>
            {items.some(e => e.meta?.commercial) && <span className="tool-note">Commercial maker. Tick only with their permission.</span>}
            <button className="pill" aria-expanded={open} onClick={() => setOpened(old => ({...old, [maker]: !open}))}>{open ? "Hide files" : "Show files"}</button>
          </div>
          {open && <div role="list" aria-label={`Files by ${maker}`}>{items.map((entry, i) => <div className="bulk-file" key={i} role="listitem">
            <label className="bulk-file-choice"><input type="checkbox" checked={entry.selected} disabled={!!busy || !entry.meta || !!entry.result}
              onChange={e => tick(new Set([entry.file]), e.target.checked)} />
              <span><strong>{entry.meta?.familyName ?? entry.file.name}</strong><span className="tool-note">{entry.file.name}</span></span></label>
            <span className="bulk-weight">{entry.meta ? `${entry.meta.styleName} · ${entry.meta.weights.join(", ")}` : "Not detected"}</span>
            <span className="tool-note">{entry.result ? entry.result.existing ? "Already imported" : "Draft saved" : entry.error || (entry.meta?.mongolian ? "" : "No Ө, Ү")}</span>
          </div>)}</div>}
        </section>;
      })}
    </div>}
    {conflicts && <p role="alert">Some selected files cover the same family, style, and weight. Keep one version of each face.</p>}
    {error && <p role="alert">{error}</p>}
    {families.size > 0 && <><p className="tool-note">{count(families.size, "family", "families")} selected. Existing imports are skipped; every new family starts as an unpublished draft. Files go to public storage, so import only fonts you may share.</p>
      <button className="pill solid" disabled={!!busy || conflicts} onClick={() => void runImport()}>{busy ? "Processing…" : "Import selected families"}</button></>}
    {!busy && imported.length > 0 && <div className="card-actions">{imported.length > SHORT
      ? <button className="pill solid" onClick={onReview}>Review {imported.length.toLocaleString("en-US")} drafts</button>
      : imported.map(e => <button className="pill" key={e.result!.id} onClick={() => onEdit(e.result!.id)}>Review {e.meta!.familyName}</button>)}</div>}
  </section>;
}
