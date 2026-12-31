import {useRef, useState} from "react";
import {inspectUpload, importFontFamily} from "../server/bulk-fonts";
import {BULK_BYTE_LIMIT, BULK_FILE_LIMIT, faceConflict, importKey, type DetectedFont} from "../lib/bulk-font";
import {FONT_FILE_ACCEPT, REQUEST_LIMIT, UPLOAD_MB, fontFileError} from "../lib/submission-files";

type Entry = {file: File; meta?: DetectedFont; error?: string; selected: boolean; result?: {id: number; existing: boolean}};
const message = (e: unknown) => e instanceof Error ? e.message : "Could not process this font. Please retry.";
export function BulkFontUpload({onClose, onImported, onEdit}: {onClose: () => void; onImported: () => Promise<void>; onEdit: (id: number) => void}) {
  const input = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const groups = new Map<string, Entry[]>();
  for (const entry of entries.filter(e => e.selected && e.meta && !e.result)) {
    const key = importKey(entry.meta!.familyName);
    groups.set(key, [...groups.get(key) ?? [], entry]);
  }
  const conflicts = [...groups.values()].some(items => items.some((item, i) => items.slice(0, i).some(other => faceConflict(item.meta!, other.meta!))));
  const choose = async (files: File[]) => {
    if (!files.length) return;
    setError("");setStatus("");
    if (files.length > BULK_FILE_LIMIT || files.reduce((sum, f) => sum + f.size, 0) > BULK_BYTE_LIMIT) {
      setError(`Choose up to 40 files, totalling at most 100 MB. Each file can be up to ${UPLOAD_MB} MB.`);return;
    }
    setBusy(true);
    const next: Entry[] = files.map(file => ({file, selected: false}));
    setEntries([...next]);
    for (let i = 0; i < next.length; i++) {
      const entry = next[i]!;
      setStatus(`Detecting ${i + 1} of ${files.length}…`);
      try {
        const problem = fontFileError(entry.file);if (problem) throw new Error(problem);
        const data = new FormData();data.set("file", entry.file);
        entry.meta = await inspectUpload({data});
        const duplicate = next.slice(0, i).some(e => e.meta?.hash === entry.meta!.hash);
        entry.selected = !duplicate;
        if (duplicate) entry.error = "Duplicate file — keep one copy.";
      } catch (e) {entry.error = message(e);}
      setEntries(next.map(e => ({...e})));
    }
    setStatus("Detection complete. Review the selected files before importing.");setBusy(false);
  };
  const runImport = async () => {
    setBusy(true);setError("");
    for (const items of groups.values()) {
      setStatus(`Importing ${items[0]!.meta!.familyName}…`);
      try {
        if (items.reduce((sum, e) => sum + e.file.size, 0) > REQUEST_LIMIT)
          throw new Error(`One family can total at most ${UPLOAD_MB} MB here. Import fewer of its styles.`);
        const data = new FormData();items.forEach(e => data.append("files", e.file));
        const result = await importFontFamily({data});
        setEntries(old => old.map(e => items.some(item => item.file === e.file) ? {...e, result, error: undefined} : e));
      } catch (e) {
        setEntries(old => old.map(entry => items.some(item => item.file === entry.file) ? {...entry, error: message(e)} : entry));
      }
    }
    try {await onImported();setStatus("Import finished. Open each draft to review its license and publish.");}
    catch {setError("The import finished, but the catalogue could not refresh. Reload the page to see your drafts.");}
    finally {setBusy(false);}
  };
  const imported = [...new Map(entries.filter(e => e.result).map(e => [e.result!.id, e])).values()];
  return <section className="f-panel f-form bulk-upload" aria-labelledby="bulk-heading" aria-busy={busy}>
    <div className="admin-editor-head"><h2 id="bulk-heading">Bulk font upload</h2><button className="pill" disabled={busy} onClick={onClose}>Close</button></div>
    <p className="tool-note">TTF, OTF, WOFF, WOFF2 · 40 files · {UPLOAD_MB} MB per {REQUEST_LIMIT < Infinity ? "family" : "file"} · 100 MB total. Family names, styles, and weights are detected from the files.</p>
    <input ref={input} className="sr" tabIndex={-1} type="file" multiple accept={FONT_FILE_ACCEPT} aria-label="Bulk font files" disabled={busy}
      onChange={e => {void choose(Array.from(e.target.files ?? []));e.target.value = "";}} />
    <div className="card-actions"><button className="pill" disabled={busy} onClick={() => input.current?.click()}>Choose font files</button></div>
    {!!entries.length && <div className="bulk-files" role="list" aria-label="Detected font files">
      {entries.map((entry, i) => <div className="bulk-file" key={i} role="listitem">
        <label className="bulk-file-choice"><input type="checkbox" checked={entry.selected} disabled={busy || !entry.meta || !!entry.result}
          onChange={e => setEntries(old => old.map((v, j) => j === i ? {...v, selected: e.target.checked} : v))} />
          <span><strong>{entry.meta?.familyName ?? entry.file.name}</strong><span className="tool-note">{entry.file.name}</span></span></label>
        <span className="bulk-weight">{entry.meta ? `${entry.meta.styleName} · ${entry.meta.weights.join(", ")}` : busy && !entry.error ? "Waiting…" : "Not detected"}</span>
        <span className="tool-note">{entry.result ? entry.result.existing ? "Already imported" : "Draft saved" : entry.error || ""}</span>
      </div>)}
    </div>}
    {conflicts && <p role="alert">Some selected files cover the same family, style, and weight. Keep one version of each face.</p>}
    {error && <p role="alert">{error}</p>}
    {status && <p role="status">{status}</p>}
    {groups.size > 0 && <><p className="tool-note">{groups.size} {groups.size === 1 ? "family" : "families"} selected. Existing imports are skipped; every new family starts as an unpublished draft.</p>
      <button className="pill solid" disabled={busy || conflicts} onClick={() => void runImport()}>{busy ? "Processing…" : "Import selected families"}</button></>}
    {imported.length > 0 && <div className="card-actions">{imported.map(e => <button className="pill" key={e.result!.id} disabled={busy} onClick={() => onEdit(e.result!.id)}>Review {e.meta!.familyName}</button>)}</div>}
  </section>;
}
