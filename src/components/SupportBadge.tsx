import {DotMark} from "./Dots";
import {statusText} from "../lib/specimen";

/** Three distinct shapes; missing and unchecked results must never look alike. */
export function SupportBadge({label, value, iconOnly = false}: {
  label: string; value: boolean | null | undefined; iconOnly?: boolean;
}) {
  return <span className="support-badge" role="img" aria-label={`${label}: ${statusText(value)}`}>
    {!iconOnly && <span aria-hidden="true">{label}</span>}
    <span className="support-mark" data-status={value === true ? "present" : value === false ? "missing" : "unknown"} aria-hidden="true">
      <DotMark name={value === true ? "check" : value === false ? "cross" : "unknown"} />
    </span>
  </span>;
}
