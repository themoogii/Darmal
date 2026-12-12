import type {SubmissionStatus} from "../server/types";

export const SUBMISSION_STATES: {value: SubmissionStatus; label: string}[] = [
  {value: "new", label: "Шинэ"}, {value: "checking", label: "Шалгаж байна"},
  {value: "accepted", label: "Санд нэмсэн"}, {value: "rejected", label: "Татгалзсан"},
];

export interface AdminSearch {
  bulk?: "on";
  tab?: "catalogue";
  status?: SubmissionStatus;
  visibility?: "draft" | "published";
  q?: string;
  edit?: string;
  submission?: number;
}
export function adminSearch(s: Record<string, unknown>): AdminSearch {
  return {
    bulk: s.bulk === "on" ? "on" : undefined,
    tab: s.tab === "catalogue" ? "catalogue" : undefined,
    status: SUBMISSION_STATES.find((v) => v.value === s.status)?.value,
    visibility: s.visibility === "draft" || s.visibility === "published" ? s.visibility : undefined,
    q: typeof s.q === "string" ? s.q.slice(0, 100) || undefined : undefined,
    edit: s.edit === "new" || /^\d+$/.test(String(s.edit)) ? String(s.edit) : undefined,
    submission: Number.isSafeInteger(Number(s.submission)) && Number(s.submission) > 0 ? Number(s.submission) : undefined,
  };
}
