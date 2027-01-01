import {useEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode} from "react";
import {BulkFontUpload} from "../components/BulkFontUpload";
import {styleCount, stylesOf} from "../lib/family";
import {ManyFontsEditor} from "../components/ManyFontsEditor";
import {LoadingState} from "../components/LoadingState";
import {Link} from "@tanstack/react-router";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {listSubmissions, setSubmissionStatus} from "../server/submissions";
import {draftFromSubmission, listAdminFonts, saveAdminFont} from "../server/admin-catalogue";
import {auditFont} from "../server/fonts";
import {useAuth} from "../lib/auth";
import {catLabel, CATEGORIES, family, money, loadUploadedFaces, fontStyle} from "../lib/catalog";
import {FontEdit} from "../lib/admin-font";
import {SUBMISSION_STATES} from "../lib/admin-search";
import type {AdminFont, AdminSearch, FontEditInput} from "../lib/admin-font";
import type {Submission, SubmissionStatus} from "../server/types";
import {fontSlug} from "../lib/font-draft";
import {addFontStyles, draftFont} from "../server/bulk-fonts";
import {FONT_FILE_ACCEPT, UPLOAD_LIMIT, UPLOAD_MB, fontFileError} from "../lib/submission-files";

const date = (value: string) => new Intl.DateTimeFormat("mn-MN", {dateStyle: "medium"}).format(new Date(value));
const errorText = (error: unknown) => error instanceof Error ? error.message : "Хадгалж чадсангүй. Дахин оролдоно уу.";
const statusLabel = (status: SubmissionStatus) => SUBMISSION_STATES.find((s) => s.value === status)?.label;

type Change = (patch: Partial<AdminSearch>, replace?: boolean) => void;
export default function AdminPage({s, onChange: set}: {s: AdminSearch; onChange: Change}) {
  const {logout} = useAuth();
  const cache = useQueryClient();
  const fonts = useQuery({queryKey: ["admin-fonts"], queryFn: () => listAdminFonts()});
  const submissions = useQuery({queryKey: ["submissions"], queryFn: () => listSubmissions({data: {}})});
  const [notice, setNotice] = useState("");
  const editor = useRef<HTMLElement>(null);
  const [many, setMany] = useState(false);
  const [unticked, setUnticked] = useState<Set<number>>(new Set());
  useEffect(() => {
    if (!s.edit && !s.submission) return;
    const panel = editor.current;
    if (panel) {panel.scrollIntoView({block: "start"});panel.focus({preventScroll: true});}
  }, [s.edit, s.submission, fonts.isPending, submissions.isPending]);
  const refresh = async () => {
    await Promise.all([cache.invalidateQueries({queryKey: ["admin-fonts"]}), cache.invalidateQueries({queryKey: ["submissions"]}), cache.invalidateQueries({queryKey: ["fonts"]})]);
  };
  const draft = useMutation({
    mutationFn: (id: number) => draftFromSubmission({data: {id}}),
    onSuccess: async ({id}) => {await refresh(); set({tab: "catalogue", edit: String(id), submission: undefined, q: undefined, visibility: undefined});},
  });
  const catalogue = s.tab === "catalogue";
  const query = (s.q ?? "").toLocaleLowerCase();
  const visibleFonts = (fonts.data ?? []).filter((f) => (!s.visibility || f.published === (s.visibility === "published")) && `${f.name} ${f.designerName}`.toLocaleLowerCase().includes(query));
  const visibleSubmissions = (submissions.data ?? []).filter((v) => (!s.status || v.status === s.status) && v.fontName.toLocaleLowerCase().includes(query));
  const ticked = visibleFonts.filter((f) => !unticked.has(f.id));
  const selected = fonts.data?.find((f) => String(f.id) === s.edit);
  const submission = submissions.data?.find((v) => v.id === s.submission);
  const newCount = submissions.data?.filter((v) => v.status === "new").length ?? 0;
  const draftCount = fonts.data?.filter((v) => !v.published).length ?? 0;
  return <main className="wrap adm-page">
    <header className="adm-head">
      <h1 className="f-title">Удирдлага</h1>
      <div className="adm-who"><button className="pill" type="button" onClick={() => void logout()}>Гарах</button></div>
    </header>
    <nav className="adm-filters adm-tabs" aria-label="Удирдлагын хэсэг">
      <button className="pill" type="button" aria-current={!catalogue ? "page" : undefined} onClick={() => set({tab: undefined, edit: undefined, q: undefined, visibility: undefined})}>Илгээсэн фонтууд{newCount > 0 ? ` · ${newCount} шинэ` : ""}</button>
      <button className="pill" type="button" aria-current={catalogue ? "page" : undefined} onClick={() => set({tab: "catalogue", submission: undefined, q: undefined})}>Сангийн фонтууд{draftCount > 0 ? ` · ${draftCount} ноорог` : ""}</button>
    </nav>
    {notice && <p className="admin-notice" role="status">{notice}</p>}
    {draft.isError && <p className="f-status" role="alert">{errorText(draft.error)}</p>}
    <div className="admin-toolbar">
      <label className="f-field admin-search"><span className="f-label">{catalogue ? "Фонт, дизайнераар хайх" : "Фонтын нэрээр хайх"}</span>
        <input className="f-input" type="search" value={s.q ?? ""} maxLength={100} onChange={(e) => set({q: e.target.value || undefined}, true)} /></label>
      {catalogue && <button className="pill" type="button" onClick={() => {setMany(false);set({bulk: "on", edit: undefined});}}>Bulk upload</button>}
      {catalogue && !many && <button className="pill" type="button" onClick={() => {setUnticked(new Set());setMany(true);set({bulk: undefined, edit: undefined});}}>Олноор засах</button>}
      {catalogue && <button className="pill solid" type="button" onClick={() => {setNotice("");set({edit: "new"});}}>Фонт нэмэх</button>}
    </div>
    <div className="adm-filters" role="group" aria-label="Жагсаалт шүүх">
      {catalogue ? [{id: undefined, label: "Бүгд"}, {id: "published" as const, label: "Нийтэлсэн"}, {id: "draft" as const, label: "Ноорог"}].map((v) =>
        <button key={v.id ?? "all"} className="pill" type="button" aria-pressed={s.visibility === v.id} onClick={() => set({visibility: v.id})}>{v.label}</button>)
        : [{value: undefined, label: "Бүгд"}, ...SUBMISSION_STATES].map((v) =>
          <button key={v.value ?? "all"} className="pill" type="button" aria-pressed={s.status === v.value} onClick={() => set({status: v.value})}>{v.label}</button>)}
    </div>
    {catalogue && s.bulk === "on" && <BulkFontUpload onClose={() => set({bulk: undefined})} onImported={refresh} onEdit={id => set({bulk: undefined, edit: String(id), q: undefined, visibility: undefined})}
      onReview={() => {setUnticked(new Set());setMany(true);set({bulk: undefined, edit: undefined, q: undefined, visibility: "draft"});}} />}
    {catalogue && many && <ManyFontsEditor fonts={ticked} onSaved={refresh} onClose={() => setMany(false)} />}
    <div className="admin-workspace" data-open={Boolean(catalogue ? s.edit : s.submission)}>
      <section aria-label={catalogue ? "Фонтын жагсаалт" : "Илгээлтийн жагсаалт"}>
        {(catalogue ? fonts : submissions).isPending ? <LoadingState />
          : (catalogue ? fonts : submissions).isError ? <div className="adm-state"><p role="alert">Жагсаалтыг ачаалж чадсангүй.</p><button className="pill" type="button" onClick={() => void (catalogue ? fonts : submissions).refetch()}>Дахин оролдох</button></div>
          : <>
            {(catalogue ? visibleFonts : visibleSubmissions).length === 0 && <p className="adm-state">{s.q || s.status || s.visibility ? "Шүүлтэд тохирох үр дүн алга." : catalogue ? "Фонт одоогоор алга." : "Илгээлт одоогоор алга."}</p>}
            <div className="admin-records" role="list">
              {catalogue ? visibleFonts.map((f) => <article className="admin-record" role="listitem" key={f.id} data-selected={s.edit === String(f.id)}>
                {many ? <label className="bulk-file-choice"><input type="checkbox" checked={!unticked.has(f.id)} onChange={() => setUnticked((old) => {const next = new Set(old);if (!next.delete(f.id)) next.add(f.id);return next;})} />
                  <span><strong>{f.name}</strong><span className="adm-sub">{f.designerName || catLabel(f.category)} · {styleCount(f)}</span></span></label>
                  : <div><h2>{f.name}</h2><p className="adm-sub">{f.designerName || catLabel(f.category)} · {styleCount(f)}</p></div>}
                <span className="admin-badge" data-published={f.published}>{f.published ? "Нийтэлсэн" : "Ноорог"}</span>
                <button className="pill" type="button" aria-label={`${f.name} засах`} onClick={() => {setNotice("");set({edit: String(f.id)});}}>Засах</button>
              </article>) : visibleSubmissions.map((v) => <article className="admin-record" role="listitem" key={v.id} data-selected={s.submission === v.id}>
                <div><h2>{v.fontName}</h2><p className="adm-sub">{v.designerName} · {date(v.createdAt)}</p></div>
                <span className="admin-badge">{statusLabel(v.status)}</span>
                <button className="pill" type="button" aria-label={`${v.fontName} шалгах`} onClick={() => {setNotice("");set({submission: v.id});}}>Шалгах</button>
              </article>)}
            </div>
          </>}
      </section>
      {catalogue && s.edit && !fonts.isPending && <section ref={editor} tabIndex={-1} className="f-panel" aria-label="Фонт засах">
        {s.edit === "new" || selected ? <FontEditor key={`${s.edit}:${selected?.revision ?? 0}`} font={selected}
          onClose={() => set({edit: undefined})} onSaved={async (id) => {await refresh();set({edit: String(id)});setNotice("Фонтын мэдээлэл хадгалагдлаа.");}} />
          : <div className="f-form"><p>Фонт олдсонгүй.</p><button className="pill" type="button" onClick={() => set({edit: undefined})}>Хаах</button></div>}
      </section>}
      {!catalogue && s.submission && !submissions.isPending && <section ref={editor} tabIndex={-1} className="f-panel" aria-label="Илгээлт шалгах">
        {submission ? <SubmissionReview key={`${submission.id}:${submission.status}:${submission.reviewNote}`} s={submission}
          linked={fonts.data?.find((f) => f.submissionId === submission.id)} busy={draft.isPending} onDraft={() => draft.mutate(submission.id)}
          onClose={() => set({submission: undefined})} onSaved={async () => {await refresh();setNotice("Шалгалтын мэдээлэл хадгалагдлаа.");}}
          onEdit={(id) => set({tab: "catalogue", edit: String(id), submission: undefined, q: undefined, visibility: undefined})} />
          : <div className="f-form"><p>Илгээлт олдсонгүй.</p><button className="pill" type="button" onClick={() => set({submission: undefined})}>Хаах</button></div>}
      </section>}
    </div>
  </main>;
}

function Field({label, children}: {label: string; children: ReactNode}) {
  return <label className="f-field"><span className="f-label">{label}</span>{children}</label>;
}

function SubmissionReview({s, linked, busy, onDraft, onClose, onSaved, onEdit}: {
  s: Submission; linked?: AdminFont; busy: boolean; onDraft: () => void; onClose: () => void;
  onSaved: () => Promise<void>; onEdit: (id: number) => void;
}) {
  const [status, setStatus] = useState(s.status);
  const [note, setNote] = useState(s.reviewNote ?? "");
  const save = useMutation({mutationFn: () => setSubmissionStatus({data: {id: s.id, status, reviewNote: note}}), onSuccess: onSaved});
  return <div className="f-form">
    <div className="admin-editor-head"><h2>{s.fontName}</h2><button className="pill" type="button" onClick={onClose}>Хаах</button></div>
    <dl className="admin-details">
      <dt>Дизайнер</dt><dd>{s.designerName}</dd><dt>Имэйл</dt><dd><a href={`mailto:${s.email}`}>{s.email}</a></dd>
      {s.phone && <><dt>Утас</dt><dd>{s.phone}</dd></>}<dt>Ангилал</dt><dd>{s.category ? catLabel(s.category) : "Ангилаагүй"}</dd>
      <dt>Илгээсэн</dt><dd>{date(s.createdAt)}</dd>
    </dl>
    {s.note && <p className="admin-description">{s.note}</p>}
    <a className="pill" href={s.fileUrl} target="_blank" rel="noopener noreferrer">{s.fileName || "Илгээсэн холбоос нээх"} ↗</a>
    {linked?.published ? <p>Фонт санд нийтлэгдсэн байна.</p> : <form className="f-form" onSubmit={(e) => {e.preventDefault();save.mutate();}}>
      <fieldset className="admin-fieldset"><legend className="f-label">Шалгалтын төлөв</legend><div className="f-choices">
        {SUBMISSION_STATES.filter((v) => v.value !== "accepted").map((v) => <button className="pill" type="button" key={v.value} aria-pressed={status === v.value} onClick={() => setStatus(v.value)}>{v.label}</button>)}
      </div></fieldset>
      <Field label="Дотоод тэмдэглэл"><textarea className="f-input f-textarea" value={note} maxLength={4000} onChange={(e) => setNote(e.target.value)} /></Field>
      <p className="f-hint">Энэ тэмдэглэл нийтэд харагдахгүй.</p>
      {save.isError && <p className="f-status" role="alert">{errorText(save.error)}</p>}
      <button className="pill solid" type="submit" disabled={save.isPending}>{save.isPending ? "Хадгалж байна…" : "Шалгалт хадгалах"}</button>
    </form>}
    <div className="f-actions"><button className="pill" type="button" disabled={busy || save.isPending} onClick={linked ? () => onEdit(linked.id) : onDraft}>
      {busy ? "Ноорог үүсгэж байна…" : linked ? "Фонтын мэдээлэл засах" : "Санд нэмэх ноорог үүсгэх"}</button></div>
  </div>;
}

function FontEditor({font, onClose, onSaved}: {font?: AdminFont; onClose: () => void; onSaved: (id: number) => Promise<void>}) {
  const [v, setV] = useState<FontEditInput>(font ? {...font, sourceUrl: font.previewUrl === font.sourceUrl ? "" : font.sourceUrl} : {
    name: "", slug: "", category: "mongolian", weights: [400], displayWeight: 400,
    license: "", price: 0, sourceUrl: "", designerName: "", description: "", licenseUrl: "", licenseNotes: "", sort: 1000, published: false, revision: 0,
  });
  const [weights, setWeights] = useState(v.weights.join(", "));
  const [files, setFiles] = useState<File[]>([]);
  // A new font starts from its file; the form appears once it is filled in.
  const [started, setStarted] = useState(Boolean(font));
  const [more, setMore] = useState(Boolean(font));
  const [over, setOver] = useState(false);
  const [typedSlug, setTypedSlug] = useState(false);
  const [face, setFace] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!font?.previewUrl) return;
    const faces = loadUploadedFaces(font);
    return () => {for (const face of faces) document.fonts.delete(face);};
  }, [font?.id, font?.previewUrl, font?.displayWeight]);
  const cache = useQueryClient();
  const dirty = !font || files.length > 0 || weights !== font.weights.join(", ") ||
    JSON.stringify(v) !== JSON.stringify({...font, sourceUrl: font.previewUrl === font.sourceUrl ? "" : font.sourceUrl});
  const patch = <K extends keyof FontEditInput>(key: K, value: FontEditInput[K]) => setV((old) => ({...old, [key]: value}));
  const save = useMutation({mutationFn: (data: FormData) => saveAdminFont({data}), onSuccess: ({id}) => onSaved(id)});
  const audit = useMutation({mutationFn: () => auditFont({data: {id: font!.id}}), onSuccess: async () => {await cache.invalidateQueries({queryKey: ["admin-fonts"]});await cache.invalidateQueries({queryKey: ["fonts"]});}});
  const read = useMutation({mutationFn: (data: FormData) => draftFont({data}), onSuccess: ({values}) => {
    setV(values);setWeights(values.weights.join(", "));setTypedSlug(false);setStarted(true);
  }});
  const join = useMutation({mutationFn: (data: FormData) => addFontStyles({data}), onSuccess: ({id}) => onSaved(id)});
  const busy = save.isPending || audit.isPending || read.isPending || join.isPending;
  const packed = (chosen: File[]) => {const data = new FormData();for (const f of chosen) data.append("files", f);return data;};
  const pick = (chosen: File[]) => {
    if (!chosen.length || busy) return;
    const problem = chosen.map(fontFileError).find(Boolean) ?? (chosen.reduce((n, f) => n + f.size, 0) > UPLOAD_LIMIT ? `Файлууд нийлээд ${UPLOAD_MB} МБ-аас бага байна.` : "");
    setError(problem);save.reset();join.reset();read.reset();
    if (problem) return;
    setFiles(chosen);
    if (!font) read.mutate(packed(chosen));
  };
  // The new font's own letters, before anything is uploaded for good.
  useEffect(() => {
    if (!files[0]) {setFace("");return;}
    let live = true, shown: FontFace | undefined;
    void files[0].arrayBuffer().then(bytes => new FontFace(`darmal-new-${Date.now()}`, bytes).load()).then(loaded => {
      if (live) {shown = loaded;document.fonts.add(loaded);setFace(loaded.family);}
    }).catch(() => {});
    return () => {live = false;if (shown) document.fonts.delete(shown);};
  }, [files]);
  const store = (published: boolean) => {
    setError("");
    const parsed = FontEdit.safeParse({...v, published, weights: weights.split(/[,\s]+/).filter(Boolean).map(Number)});
    if (!parsed.success) {setError(parsed.error.issues[0]?.message ?? "Маягтыг шалгана уу.");setMore(true);return;}
    const data = packed(files);data.set("values", JSON.stringify(parsed.data));save.mutate(data);
  };
  const submit = (e: FormEvent) => {e.preventDefault();if (started && !busy) store(font ? v.published : true);};
  const drop = {
    onDragOver: (e: DragEvent) => {e.preventDefault();setOver(true);},
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => {e.preventDefault();setOver(false);pick([...e.dataTransfer.files]);},
  };
  const existing = font ? null : read.data?.existing;
  return <form className="f-form" noValidate onSubmit={submit}>
    <div className="admin-editor-head"><h2>{font ? "Фонт засах" : "Шинэ фонт"}</h2><button className="pill" type="button" onClick={onClose}>Хаах</button></div>
    {font?.published && <Link className="pill" to="/font/$slug" params={{slug: font.slug}}>Нийтийн хуудас нээх ↗</Link>}
    {font?.previewUrl && <p className="admin-font-preview" style={{fontFamily: family(font), fontWeight: font.displayWeight, fontStyle: fontStyle(font, font.displayWeight)}}>Өгөөж · Монгол</p>}
    <div className="f-upload font-drop" data-over={over || undefined} data-first={!started || undefined} {...drop}>
      <input ref={input} className="sr" tabIndex={-1} aria-label="Фонтын файл" type="file" multiple accept={FONT_FILE_ACCEPT} onChange={(e) => {pick([...e.target.files ?? []]);e.target.value = "";}} />
      <span className="f-upload-name">{read.isPending ? "Фонтыг уншиж байна…" : files.length ? files.map((f) => f.name).join(", ") : font?.previewUrl ? "Сорьцын файл холбогдсон"
        : `Фонтоо энд тавь. Нэг гэр бүлийн хэд хэдэн файл болно. TTF, OTF, WOFF, WOFF2 · ${UPLOAD_MB} МБ хүртэл`}</span>
      <button className={started ? "pill" : "pill solid"} type="button" disabled={busy} onClick={() => input.current?.click()}>{files.length || font?.previewUrl ? "Файл солих" : "Файл сонгох"}</button>
      {font && files.length > 0 && <button className="pill" type="button" onClick={() => setFiles([])}>Сонгосон файл хасах</button>}
    </div>
    {!started && <button className="filter-reset" type="button" disabled={busy} onClick={() => {setStarted(true);setMore(true);}}>Файлгүйгээр гараар бөглөх</button>}
    {!font && face && <p className="admin-font-preview" style={{fontFamily: `"${face}", var(--font-body)`}}>Өгөөж · Монгол</p>}
    {existing && <div className="state" role="status"><p>{existing.name} Дармалд аль хэдийн байна. Шинэ загвар бол түүн дээр нэмээрэй. Доорх товч тусдаа шинэ фонт үүсгэнэ.</p>
      <div className="f-actions"><button className="pill solid" type="button" disabled={busy} onClick={() => {const data = packed(files);data.set("id", String(existing.id));join.mutate(data);}}>{join.isPending ? "Нэмж байна…" : `${existing.name} дээр нэмэх`}</button></div></div>}
    {started && <>
    {!font && read.data && <p className="f-hint">Мэдээллийг фонтын файлаас бөглөлөө ({read.data.styles.join(", ")}). Хүссэнээ засаад нийтэлнэ үү.</p>}
    <div className="f-grid">
      <Field label="Фонтын нэр"><input className="f-input" value={v.name} maxLength={120} required onChange={(e) => setV((old) => ({...old, name: e.target.value, ...(!font && !typedSlug && {slug: e.target.value.trim() ? fontSlug(e.target.value) : ""})}))} /></Field>
      <Field label="Дизайнер"><input className="f-input" value={v.designerName} maxLength={200} onChange={(e) => patch("designerName", e.target.value)} /></Field>
      <Field label="Лицензийн нэр"><input className="f-input" value={v.license} maxLength={120} onChange={(e) => patch("license", e.target.value)} /></Field>
      <Field label="Үнэ · ₮"><input className="f-input" type="number" min={0} max={2000000000} step={1} value={v.price} onChange={(e) => patch("price", Number(e.target.value))} /></Field>
    </div>
    <details className="font-more" open={more} onToggle={(e) => setMore(e.currentTarget.open)}><summary>Дэлгэрэнгүй</summary><div className="f-form">
    <div className="f-grid">
      <Field label="Хуудасны хаяг"><input className="f-input" value={v.slug} maxLength={80} placeholder="font-name" required pattern="[a-z0-9]+(-[a-z0-9]+)*" onChange={(e) => {setTypedSlug(true);patch("slug", e.target.value);}} /></Field>
      <Field label="Эрэмбэ"><input className="f-input" type="number" min={0} max={1000000} value={v.sort} onChange={(e) => patch("sort", Number(e.target.value))} /></Field>
    </div>
    <fieldset className="admin-fieldset"><legend className="f-label">Кирилл ангилал</legend><div className="f-choices">{CATEGORIES.map((c) => <button className="pill" type="button" key={c.id} aria-pressed={v.category === c.id} onClick={() => patch("category", c.id)}>{c.label}</button>)}</div></fieldset>
    {!!font?.faces?.length && <p className="f-hint">{styleCount(font)}: {stylesOf(font).map(s => s.name).join(", ")}. Replacing the file replaces the family’s uploaded faces.</p>}
    {!font?.previewUrl && !files.length && <div className="f-grid">
      <Field label="Зузаанууд"><input className="f-input" value={weights} placeholder="400, 700" required onChange={(e) => setWeights(e.target.value)} /></Field>
      <Field label="Сорьцын зузаан"><input className="f-input" type="number" min={1} max={1000} value={v.displayWeight} onChange={(e) => patch("displayWeight", Number(e.target.value))} /></Field>
    </div>}
    <Field label="Эх сурвалж / татах холбоос"><input className="f-input" type="url" maxLength={500} value={v.sourceUrl} placeholder="https://" onChange={(e) => patch("sourceUrl", e.target.value)} /></Field>
    <Field label="Танилцуулга"><textarea className="f-input f-textarea" value={v.description} maxLength={4000} onChange={(e) => patch("description", e.target.value)} /></Field>
    <Field label="Лицензийн холбоос"><input className="f-input" type="url" value={v.licenseUrl} maxLength={1000} onChange={(e) => patch("licenseUrl", e.target.value)} /></Field>
    <Field label="Ашиглах эрх, нөхцөл"><textarea className="f-input f-textarea" value={v.licenseNotes} maxLength={4000} onChange={(e) => patch("licenseNotes", e.target.value)} /></Field>
    </div></details>
    </>}
    {font && <>
    <fieldset className="admin-fieldset"><legend className="f-label">Нийтлэх төлөв</legend><div className="f-choices">
      <button className="pill" type="button" aria-pressed={!v.published} onClick={() => patch("published", false)}>Ноорог</button>
      <button className="pill" type="button" aria-pressed={v.published} onClick={() => patch("published", true)}>Нийтлэх</button>
    </div></fieldset>
    <p className="f-hint">{v.published ? `Хадгалсны дараа фонт нийтэд харагдана.${v.license.trim() ? "" : " Лицензийн нэргүй тул \"Лиценз тодорхойгүй\" гэж гарна."}` : "Ноорог нь нийтэд харагдахгүй."}</p>
    </>}
    {font?.capabilities && <p className="f-hint">Үсгийн дэмжлэг шалгасан · {date(font.capabilities.checkedAt)}</p>}
    {(error || save.isError || audit.isError || read.isError || join.isError) && <p className="f-status" role="alert">{error || errorText(save.error ?? audit.error ?? read.error ?? join.error)}</p>}
    {audit.isSuccess && <p role="status">Дэмжлэгийн шалгалт шинэчлэгдлээ.</p>}
    {started && <div className="f-actions"><button className={existing ? "pill" : "pill solid"} type="submit" disabled={busy}>{save.isPending ? "Хадгалж байна…" : font ? "Хадгалах" : "Нийтлэх"}</button>
      {!font && <button className="pill" type="button" disabled={busy} onClick={() => store(false)}>Ноорогт хадгалах</button>}
      {font && !font.previewUrl && font.sourceUrl.startsWith("https://fonts.google.com/specimen/") && <button className="pill" type="button" disabled={busy || dirty} onClick={() => audit.mutate()}>Дэмжлэг дахин шалгах</button>}
    </div>}
  </form>;
}
