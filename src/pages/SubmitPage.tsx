import {useState, type FormEvent} from "react";
import {useMutation}                from "@tanstack/react-query";
import {submitFont}                 from "../server/submissions";
import type {FontCategory, SubmissionInput} from "../server/types";

const CATEGORIES: {value: FontCategory; label: string}[] = [
  {value: "grotesk", label: "Гротеск"},
  {value: "serif",   label: "Сериф"},
  {value: "mono",    label: "Моно"},
];

const EMPTY: SubmissionInput = {
  designerName : "",
  email        : "",
  phone        : "",
  fontName     : "",
  category     : "grotesk",
  fileUrl      : "",
  note         : "",
};

type Errors = Partial<Record<keyof SubmissionInput, string>>;

function validate(v: SubmissionInput): Errors {
  const e: Errors = {};
  if (v.designerName.trim().length < 2) e.designerName = "Нэрээ бичнэ үү";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    e.email = "Имэйл хаягаа зөв бичнэ үү";
  if (!v.fontName.trim()) e.fontName = "Фонтын нэрийг бичнэ үү";
  if (!/^https?:\/\/\S+/i.test(v.fileUrl.trim()))
    e.fileUrl = "Холбоос http:// эсвэл https://-ээр эхэлнэ";
  return e;
}

export default function SubmitPage() {
  const [form, setForm]     = useState<SubmissionInput>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [sentTo, setSentTo] = useState<string | null>(null);

  const send = useMutation({
    mutationFn : (data: SubmissionInput) => submitFont({data}),
    onSuccess  : (_r, data) => setSentTo(data.email),
  });

  const set = <K extends keyof SubmissionInput>(k: K, value: SubmissionInput[K]) => {
    setForm((f) => ({...f, [k]: value}));
    if (errors[k]) setErrors((e) => ({...e, [k]: undefined}));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    send.mutate({
      ...form,
      designerName : form.designerName.trim(),
      email        : form.email.trim(),
      phone        : form.phone.trim(),
      fontName     : form.fontName.trim(),
      fileUrl      : form.fileUrl.trim(),
      note         : form.note.trim(),
    });
  };

  const reset = () => {
    setForm(EMPTY);
    setErrors({});
    setSentTo(null);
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
        />
        {opts.hint && <p className="f-hint" id={`f-${k}-hint`}>{opts.hint}</p>}
        {err && <p className="f-error" id={`f-${k}-err`}>{err}</p>}
      </div>
    );
  };

  return (
    <main className="wrap f-page">
      <header className="f-head">
        <h1 className="f-title">Зурсан фонтоо илгээ</h1>
        <p className="f-lead">
          Монгол кириллээ бүрэн зурсан бол илгээгээрэй. Ө, Ү-г нь шалгаад, засах
          зүйлийг сорилын хуудсан дээр тэмдэглэж буцаана. Тэнцсэн фонт таны нэр,
          таны сонгосон лицензтэй санд гарна.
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
          <form className="f-form" onSubmit={onSubmit} noValidate>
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
                    key          = {c.value}
                    type         = "button"
                    className    = "pill"
                    aria-pressed = {form.category === c.value}
                    onClick      = {() => set("category", c.value)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {field("fileUrl", "Фонтын файлын холбоос", {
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
                {send.isPending ? "Илгээж байна…" : "Фонт илгээх"}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
