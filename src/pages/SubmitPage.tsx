import {ProximityTitle} from "../components/ProximityTitle";
import {useRef, useState, type FormEvent} from "react";
import {useMutation, useQuery}       from "@tanstack/react-query";
import {fontUploadStatus, submitFont} from "../server/submissions";
import {CATEGORIES} from "../lib/catalog";
import type {SubmissionInput} from "../server/types";
import {FONT_FILE_ACCEPT, fontFileError} from "../lib/submission-files";

const EMPTY: SubmissionInput = {
  designerName : "",
  email        : "",
  phone        : "",
  fontName     : "",
  category     : "mongolian",
  fileUrl      : "",
  note         : "",
};

type Errors = Partial<Record<keyof SubmissionInput | "file", string>>;

function validate(v: SubmissionInput, file: File | null): Errors {
  const e: Errors = {};
  if (v.designerName.trim().length < 2) e.designerName = "Нэрээ бичнэ үү";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = "Имэйл хаягаа зөв бичнэ үү";
  if (!v.fontName.trim()) e.fontName = "Фонтын нэрийг бичнэ үү";
  if (!file && !v.fileUrl.trim()) e.file = "Фонтын файл эсвэл холбоос оруулна уу.";
  else if (!file && !/^https?:\/\/\S+/i.test(v.fileUrl.trim()))
    e.fileUrl = "Холбоос http:// эсвэл https://-ээр эхэлнэ";
  return e;
}

export default function SubmitPage() {
  const [form, setForm]     = useState<SubmissionInput>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = useQuery({queryKey: ["font-upload-status"], queryFn: () => fontUploadStatus(), staleTime: 60_000});
  const canUpload = upload.data?.available === true;

  const send = useMutation({
    mutationFn : ({values, attachment}: {values: SubmissionInput; attachment: File | null}) => {
      const data = new FormData();
      Object.entries(values).forEach(([key, value]) => data.set(key, value));
      if (attachment) {data.set("file", attachment); data.set("fileUrl", "");}
      return submitFont({data});
    },
    onSuccess  : (_r, {values}) => setSentTo(values.email),
  });

  const set = <K extends keyof SubmissionInput>(k: K, value: SubmissionInput[K]) => {
    setForm((f) => ({...f, [k]: value}));
    if (errors[k]) setErrors((e) => ({...e, [k]: undefined}));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(form, file);
    if (file && !canUpload) found.file = "Файл байршуулах түр боломжгүй байна. Холбоосоор илгээнэ үү.";
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      document.getElementById(`f-${first === "file" && !canUpload ? "fileUrl" : first}`)?.focus();
      return;
    }
    send.mutate({attachment: file, values: {
      ...form,
      designerName : form.designerName.trim(),
      email        : form.email.trim(),
      phone        : form.phone.trim(),
      fontName     : form.fontName.trim(),
      fileUrl      : form.fileUrl.trim(),
      note         : form.note.trim(),
    }});
  };

  const reset = () => {
    setForm(EMPTY);
    setErrors({});
    setSentTo(null);
    setFile(null);
    send.reset();
  };

  const field = (
    k     : "designerName" | "email" | "phone" | "fontName" | "fileUrl",
    label : string,
    opts  : {type?: string; optional?: boolean; placeholder?: string;
             hint?: string; autoComplete?: string; inputMode?: "url" | "email" | "tel"} = {},
  ) => {
    const err  = errors[k];
    const desc = [opts.hint ? `f-${k}-hint` : "", err ? `f-${k}-err` : ""]
      .filter(Boolean).join(" ") || undefined;
    return (
      <div className="f-field">
        <label className="f-label" htmlFor={`f-${k}`}>
          {label}
          {opts.optional && <span className="f-opt"> · заавал биш</span>}
        </label>
        <input
          id               = {`f-${k}`}
          className        = "f-input"
          type             = {opts.type ?? "text"}
          value            = {form[k]}
          placeholder      = {opts.placeholder}
          autoComplete     = {opts.autoComplete}
          inputMode        = {opts.inputMode}
          aria-invalid     = {err ? true : undefined}
          aria-describedby = {desc}
          onChange         = {(e) => set(k, e.target.value)}
          disabled         = {send.isPending}
        />
        {opts.hint && <p className="f-hint" id={`f-${k}-hint`}>{opts.hint}</p>}
        {err && <p className="f-error" id={`f-${k}-err`}>{err}</p>}
      </div>
    );
  };

  return (
    <main className="wrap f-page">
      <header className="f-head">
        <ProximityTitle as="h1" className="f-title">Зурсан фонтоо илгээ</ProximityTitle>
        <p className="f-lead">
          Кирилл фонтоо илгээгээрэй. Ө, ө, Ү, ү үсгийг дэмждэг эсэхээр нь
          хоёр ангиллын аль нэгийг сонгоно. Ө/Ү үсэггүй кирилл фонт ч илгээж болно.
        </p>
      </header>

      <img
        className = "f-photo"
        src       = "/img/1-proof.png"
        width     = {1680}
        height    = {720}
        alt       = "Хэвлэсэн сорилын хуудсан дээр харандаагаар засвар тэмдэглэж буй гар"
      />

      <section className="f-panel" aria-live="polite">
        {sentTo !== null ? (
          <div className="f-done">
            <h2 className="f-done-title">Хүлээн авлаа</h2>
            <p className="f-done-text">
              Фонтыг тань шалгаад <strong>{sentTo}</strong> имэйлээр хариу өгнө.
              Лицензийн асуултад Даваа–Баасан 10:00–19:00 хариулна.
            </p>
            <button type="button" className="pill f-btn-lg" onClick={reset}>
              Өөр фонт илгээх
            </button>
          </div>
        ) : (
          <form className="f-form" onSubmit={onSubmit} noValidate aria-busy={send.isPending}>
            <div className="f-grid">
              {field("designerName", "Таны нэр", {autoComplete: "name"})}
              {field("email", "Имэйл",
                {type: "email", autoComplete: "email", inputMode: "email"})}
              {field("phone", "Утас",
                {type: "tel", optional: true, autoComplete: "tel", inputMode: "tel"})}
              {field("fontName", "Фонтын нэр")}
            </div>

            <div className="f-field">
              <span className="f-label" id="f-cat-label">Ангилал</span>
              <div className="f-choices" role="group" aria-labelledby="f-cat-label">
                {CATEGORIES.map((c) => (
                  <button
                    key          = {c.id}
                    type         = "button"
                    className    = "pill"
                    aria-pressed = {form.category === c.id}
                    onClick      = {() => set("category", c.id)}
                    disabled     = {send.isPending}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="f-field" role="group" aria-labelledby="f-file-label">
              <span className="f-label" id="f-file-label">Фонтын файл</span>
              <div className="f-upload">
                <input ref={fileInput} type="file" hidden accept={FONT_FILE_ACCEPT}
                  disabled={send.isPending || !canUpload} onChange={(event) => {
                    const selected = event.target.files?.[0];
                    event.target.value = "";
                    if (!selected) return;
                    const error = fontFileError(selected);
                    setFile(error ? null : selected);
                    setErrors((previous) => ({...previous, file: error}));
                    send.reset();
                  }} />
                <button type="button" id="f-file" className="pill" disabled={send.isPending || !canUpload}
                  aria-describedby={`f-file-hint${errors.file ? " f-file-err" : ""}`}
                  aria-invalid={errors.file ? true : undefined} onClick={() => fileInput.current?.click()}>
                  {file ? "Файл солих" : "Файл сонгох"}
                </button>
                {file && <>
                  <span className="f-upload-name">{file.name} · {(file.size / (1024 * 1024)).toFixed(2)} МБ</span>
                  <button type="button" className="pill" disabled={send.isPending} onClick={() => {setFile(null); send.reset();}}>Хасах</button>
                </>}
              </div>
              <p className="f-hint" id="f-file-hint">TTF, OTF, WOFF, WOFF2 · 20 МБ хүртэл</p>
              {!upload.isPending && !canUpload && <p className="f-hint" role="status">Файл байршуулах түр боломжгүй байна. Холбоосоор илгээнэ үү.</p>}
              {errors.file && <p className="f-error" id="f-file-err" role="alert">{errors.file}</p>}
            </div>

            {!file && field("fileUrl", "Эсвэл файлын холбоос", {
              type        : "url",
              inputMode   : "url",
              placeholder : "https://…",
              hint        : "Google Drive, Dropbox зэрэг газар байршуулсан файлын холбоос",
            })}

            <div className="f-field">
              <label className="f-label" htmlFor="f-note">
                Тайлбар<span className="f-opt"> · заавал биш</span>
              </label>
              <textarea
                id        = "f-note"
                className = "f-input f-textarea"
                rows      = {4}
                value     = {form.note}
                onChange  = {(e) => set("note", e.target.value)}
                disabled  = {send.isPending}
              />
            </div>

            {send.isError && (
              <p className="f-status" role="alert">
                {send.error instanceof Error && send.error.message
                  ? send.error.message
                  : "Илгээж чадсангүй. Дахин оролдоно уу."}
              </p>
            )}

            <div className="f-actions">
              <button
                type      = "submit"
                className = "pill solid f-btn-lg"
                disabled  = {send.isPending}
              >
                {send.isPending ? (file ? "Файл илгээж байна…" : "Илгээж байна…") : "Фонт илгээх"}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
