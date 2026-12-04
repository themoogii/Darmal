import {statusText} from "../lib/specimen";

/** Three distinct shapes; missing and unchecked results must never look alike. */
export function SupportBadge({label, value, iconOnly = false}: {
  label: string; value: boolean | null | undefined; iconOnly?: boolean;
}) {
  return <span className="support-badge" role="img" aria-label={`${label}: ${statusText(value)}`}>
    {!iconOnly && <span aria-hidden="true">{label}</span>}
    <span className="support-mark" data-status={value === true ? "present" : value === false ? "missing" : "unknown"} aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
        {value === true ? <path d="m3.5 10 4.5 4.5 8.5-9" /> : value === false ? <path d="m4 4 12 12m0-12L4 16" /> : <><path d="M7 7a3 3 0 0 1 6 0c0 2-3 2-3 4" /><path d="M10 15h.01" /></>}
      </svg>
    </span>
  </span>;
}
