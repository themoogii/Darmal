import {useState, type FormEvent} from "react";
import {useMutation} from "@tanstack/react-query";
import {editManyFonts, type DraftEditInput} from "../server/bulk-fonts";

/** One form for every ticked font: empty fields stay as they are. */
export function ManyFontsEditor({ids, onSaved, onClose}: {ids: number[]; onSaved: () => Promise<void>; onClose: () => void}) {
  const [designerName, setDesigner] = useState("");
  const [license, setLicense] = useState("");
  const [licenseNotes, setNotes] = useState("");
  const [published, setPublished] = useState<boolean>();
  const save = useMutation({mutationFn: (data: DraftEditInput) => editManyFonts({data}), onSuccess: onSaved});
  const ready = ids.length > 0 && Boolean(designerName.trim() || license.trim() || licenseNotes.trim() || published !== undefined);
  const submit = (e: FormEvent) => {e.preventDefault();if (ready) save.mutate({ids, designerName, license, licenseNotes, published});};
  return <form className="f-panel f-form many-fonts" aria-label="Олон фонт засах" onSubmit={submit}>
    <div className="admin-editor-head"><h2>{ids.length} фонт сонгосон</h2><button className="pill" type="button" disabled={save.isPending} onClick={onClose}>Хаах</button></div>
    <p className="f-hint">Хоосон үлдээсэн талбар өөрчлөгдөхгүй. Хайлт, шүүлтээр жагсаалтаа багасгаж болно.</p>
    <div className="f-grid">
      <label className="f-field"><span className="f-label">Дизайнер</span><input className="f-input" value={designerName} maxLength={200} onChange={(e) => setDesigner(e.target.value)} /></label>
      <label className="f-field"><span className="f-label">Лицензийн нэр</span><input className="f-input" value={license} maxLength={120} onChange={(e) => setLicense(e.target.value)} /></label>
    </div>
    <label className="f-field"><span className="f-label">Ашиглах эрх, нөхцөл</span><textarea className="f-input f-textarea" value={licenseNotes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} /></label>
    <fieldset className="admin-fieldset"><legend className="f-label">Нийтлэх төлөв</legend><div className="f-choices">
      {[{value: undefined, label: "Хэвээр"}, {value: true, label: "Нийтлэх"}, {value: false, label: "Ноорог болгох"}].map((v) =>
        <button className="pill" type="button" key={v.label} aria-pressed={published === v.value} onClick={() => setPublished(v.value)}>{v.label}</button>)}
    </div></fieldset>
    {published && <p className="f-hint">Лицензгүй фонт нийтлэгдэхгүй.</p>}
    {save.isError && <p className="f-status" role="alert">{save.error instanceof Error ? save.error.message : "Хадгалж чадсангүй. Дахин оролдоно уу."}</p>}
    {save.isSuccess && <p role="status">{save.data.changed} фонт хадгалагдлаа.{save.data.published ? ` ${save.data.published} нь нийтлэгдсэн.` : ""}{save.data.skipped ? ` ${save.data.skipped} фонт лиценз эсвэл файлгүй тул алгаслаа.` : ""}</p>}
    <div className="f-actions"><button className="pill solid" type="submit" disabled={!ready || save.isPending}>{save.isPending ? "Хадгалж байна…" : published ? `${ids.length} фонт нийтлэх` : "Хадгалах"}</button></div>
  </form>;
}
