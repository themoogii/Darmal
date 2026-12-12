// No phone numbers, session IDs, or browser challenges belong in page URLs.
export interface DownloadSession {
  sessionId: string;
  phone: string;
  shortcode: string;
  text: string;
  smsUri: string;
  expiresAt: string;
}
export type DownloadState =
  | {status: "IDLE"; available: boolean}
  | {status: "STARTING"; available: boolean}
  | {status: "PENDING" | "EXPIRED"; available: boolean; session: DownloadSession}
  | {status: "READY"; available: boolean; url: string; files?: {name: string; url: string}[]; expiresAt: string};
