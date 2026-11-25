import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {listSubmissions, setSubmissionStatus}  from "../server/submissions";
import {useAuth}                               from "../lib/auth";
import type {FontCategory, Submission, SubmissionStatus} from "../server/types";

type Filter = SubmissionStatus | "all";

const FILTERS: {value: Filter; label: string}[] = [
  {value: "all",      label: "Бүгд"},
  {value: "new",      label: "Шинэ"},
  {value: "checking", label: "Шалгаж байна"},
  {value: "accepted", label: "Санд нэмсэн"},
  {value: "rejected", label: "Татгалзсан"},
];

const STATUSES = FILTERS.filter(
  (f): f is {value: SubmissionStatus; label: string} => f.value !== "all");

const CATEGORY: Record<FontCategory, string> = {
  grotesk : "Гротеск",
  serif   : "Сериф",
  mono    : "Моно",
};

const pad = (n: number) => String(n).padStart(2, "0");
function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} `
    + `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminPage({status, onStatus}: {
  status   : Filter;
  onStatus : (s: Filter) => void;
}) {
  const {user, logout} = useAuth();
  const cache = useQueryClient();

  const list = useQuery({
    queryKey : ["submissions", status],
    queryFn  : () => listSubmissions({data: status === "all" ? {} : {status}}),
  });

  const save = useMutation({
    mutationFn : (v: {id: number; status: SubmissionStatus}) =>
      setSubmissionStatus({data: v}),
    onSuccess  : () => cache.invalidateQueries({queryKey: ["submissions"]}),
  });

  const savingId = save.isPending ? save.variables?.id : undefined;

  return (
    <main className="wrap adm-page">
      <header className="adm-head">
        <h1 className="f-title">Илгээсэн фонтууд</h1>
        <div className="adm-who">
          {user && (
            <span className="adm-user">
              <span className="adm-name">{user.name}</span>
              <span className="adm-mail">{user.email}</span>
            </span>
          )}
          <button type="button" className="pill" onClick={() => void logout()}>
            Гарах
          </button>
        </div>
      </header>

      <div className="adm-filters" role="group" aria-label="Төлөвөөр шүүх">
        {FILTERS.map((f) => (
          <button
            key          = {f.value}
            type         = "button"
            className    = "pill"
            aria-pressed = {status === f.value}
            onClick      = {() => onStatus(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {save.isError && (
        <p className="f-status" role="alert">
          Төлөвийг хадгалж чадсангүй. Дахин оролдоно уу.
        </p>
      )}

      {list.isPending ? (
        <p className="adm-state">Ачааллаж байна…</p>
      ) : list.isError ? (
        <div className="adm-state">
          <p role="alert">Жагсаалтыг ачаалж чадсангүй.</p>
          <button type="button" className="pill" onClick={() => void list.refetch()}>
            Дахин оролдох
          </button>
        </div>
      ) : list.data.length === 0 ? (
        <p className="adm-state">Энэ төлөвт илгээсэн фонт алга.</p>
      ) : (
        <div className="adm-list" role="list">
          <div className="adm-row adm-row-head" aria-hidden="true">
            <span>Огноо</span>
            <span>Фонт</span>
            <span>Дизайнер</span>
            <span>Тайлбар</span>
            <span>Файл</span>
            <span>Төлөв</span>
          </div>
          {list.data.map((s) => (
            <Row
              key      = {s.id}
              s        = {s}
              saving   = {savingId === s.id}
              onChange = {(next) => save.mutate({id: s.id, status: next})}
            />
          ))}
        </div>
      )}
    </main>
  );
}

function Row({s, saving, onChange}: {
  s        : Submission;
  saving   : boolean;
  onChange : (st: SubmissionStatus) => void;
}) {
  return (
    <article className="adm-row" role="listitem">
      <div className="adm-cell">
        <span className="adm-k">Огноо</span>
        <span className="adm-date">{when(s.createdAt)}</span>
      </div>
      <div className="adm-cell">
        <span className="adm-k">Фонт</span>
        <strong className="adm-font">{s.fontName}</strong>
        <span className="adm-sub">{CATEGORY[s.category] ?? s.category}</span>
      </div>
      <div className="adm-cell">
        <span className="adm-k">Дизайнер</span>
        <span>{s.designerName}</span>
        <a className="adm-link" href={`mailto:${s.email}`}>{s.email}</a>
        {s.phone && <span className="adm-sub">{s.phone}</span>}
      </div>
      <div className="adm-cell">
        <span className="adm-k">Тайлбар</span>
        <span className="adm-note">{s.note || "—"}</span>
      </div>
      <div className="adm-cell">
        <span className="adm-k">Файл</span>
        <a
          className = "adm-link"
          href      = {s.fileUrl}
          target    = "_blank"
          rel       = "noopener noreferrer"
        >
          Файл нээх
        </a>
      </div>
      <div className="adm-cell">
        <span className="adm-k">Төлөв</span>
        <div className="adm-status" role="group" aria-label="Төлөв солих">
          {STATUSES.map((st) => (
            <button
              key          = {st.value}
              type         = "button"
              className    = "pill adm-pill"
              aria-pressed = {s.status === st.value}
              disabled     = {saving}
              onClick      = {() => { if (s.status !== st.value) onChange(st.value); }}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
