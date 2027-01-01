import {useState, type FormEvent} from "react";
import {useMutation} from "@tanstack/react-query";
import {renamed} from "../lib/bulk-font";
import {editManyFonts, type DraftEditInput} from "../server/bulk-fonts";

/** One form for every ticked font: empty fields stay as they are. */
export function ManyFontsEditor({fonts, onSaved, onClose}: {fonts: {id: number; name: string; license: string; previewUrl?: string | null}[]; onSaved: () => Promise<void>; onClose: () => void}) {
  const ids = fonts.map(f => f.id);
  const [renameFrom, setFrom] = useState("");
  const [renameTo, setTo] = useState("");
  const [designerName, setDesigner] = useState("");
  const [license, setLicense] = useState("");
  const [licenseNotes, setNotes] = useState("");
  const [published, setPublished] = useState<boolean>();
  const save = useMutation({mutationFn: (data: DraftEditInput) => editManyFonts({data}), onSuccess: onSaved});
  const names = fonts.filter(f => f.previewUrl).map(f => ({old: f.name, name: renamed(f.name, renameFrom, renameTo)})).filter(n => n.name !== n.old);
  const unlicensed = license.trim() ? 0 : fonts.filter(f => !f.license).length;
  const ready = ids.length > 0 && Boolean(names.length || designerName.trim() || license.trim() || licenseNotes.trim() || published !== undefined);
  const submit = (e: FormEvent) => {e.preventDefault();if (ready) save.mutate({ids, designerName, license, licenseNotes, renameFrom, renameTo, published}, {onSuccess: () => {setFrom("");setTo("");}});};
  return <form className="f-panel f-form many-fonts" aria-label="Олон фонт засах" onSubmit={submit}>
    <div className="admin-editor-head"><h2>{ids.length} фонт сонгосон</h2><button className="pill" type="button" disabled={save.isPending} onClick={onClose}>Хаах</button></div>
    <p className="f-hint">Хоосон үлдээсэн талбар өөрчлөгдөхгүй. Хайлт, шүүлтээр жагсаалтаа багасгаж болно.</p>
    <div className="f-grid">
      <label className="f-field"><span className="f-label">Нэрнээс солих үг</span><input className="f-input" value={renameFrom} maxLength={120} placeholder="Mogul" onChange={(e) => setFrom(e.target.value)} /></label>
      <label className="f-field"><span className="f-label">Шинэ үг</span><input className="f-input" value={renameTo} maxLength={120} onChange={(e) => setTo(e.target.value)} /></label>
    </div>
    {renameFrom.trim() && <p className="f-hint" role="status">{names.length ? `${names.length} фонтын нэр солигдоно. ${names.slice(0, 3).map(n => `${n.old} → ${n.name}`).join(", ")}` : "Ийм үгтэй фонт сонгогдоогүй байна."}</p>}
    {renameFrom.trim() && !renameTo.trim() && names.length > 0 && <p className="f-hint">Шинэ үг хоосон бол энэ үгийг нэрнээс хасна.</p>}
    <div className="f-grid">
      <label className="f-field"><span className="f-label">Дизайнер</span><input className="f-input" value={designerName} maxLength={200} onChange={(e) => setDesigner(e.target.value)} /></label>
      <label className="f-field"><span className="f-label">Лицензийн нэр</span><input className="f-input" value={license} maxLength={120} onChange={(e) => setLicense(e.target.value)} /></label>
    </div>
    <label className="f-field"><span className="f-label">Ашиглах эрх, нөхцөл</span><textarea className="f-input f-textarea" value={licenseNotes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} /></label>
    <fieldset className="admin-fieldset"><legend className="f-label">Нийтлэх төлөв</legend><div className="f-choices">
      {[{value: undefined, label: "Хэвээр"}, {value: true, label: "Нийтлэх"}, {value: false, label: "Ноорог болгох"}].map((v) =>
        <button className="pill" type="button" key={v.label} aria-pressed={published === v.value} onClick={() => setPublished(v.value)}>{v.label}</button>)}
    </div></fieldset>
    {published && unlicensed > 0 && <p className="f-hint">{unlicensed} фонт лицензийн нэргүй. Нийтийн хуудсанд "Лиценз тодорхойгүй" гэж харагдана.</p>}
    {save.isError && <p className="f-status" role="alert">{save.error instanceof Error ? save.error.message : "Хадгалж чадсангүй. Дахин оролдоно уу."}</p>}
    {save.isSuccess && <p role="status">{save.data.changed} фонт хадгалагдлаа.{save.data.named ? ` ${save.data.named} нэр солигдсон.` : ""}{save.data.published ? ` ${save.data.published} нь нийтлэгдсэн.` : ""}{save.data.skipped ? ` ${save.data.skipped} фонт файлгүй тул алгаслаа.` : ""}</p>}
    <div className="f-actions"><button className="pill solid" type="submit" disabled={!ready || save.isPending}>{save.isPending ? "Хадгалж байна…" : published ? `${ids.length} фонт нийтлэх` : "Хадгалах"}</button></div>
  </form>;
}
