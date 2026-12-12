// Shapes both sides share. Types only — safe to import anywhere.
export interface User {
  id    : number;
  email : string;
  name  : string;
  role  : "admin" | "user";
}

export type FontCategory = "cyrillic" | "mongolian";

export interface FontCapabilities {
  version: 1;
  checkedAt: string;
  weight: number;
  glyphs: Record<string, boolean>;
  traditional: boolean;
  features: {locl: boolean; tnum: boolean; smcp: boolean};
  featuresByLanguage: Record<string, {locl: boolean; tnum: boolean; smcp: boolean}>;
  sourceHash: string;
}

/** Cyrillic fonts, grouped by whether they fully support Ө/ө and Ү/ү. */
export interface Font {
  id            : number;
  slug          : string;          // "ibm-plex-sans"
  name          : string;          // the CSS family: "IBM Plex Sans"
  category      : FontCategory;
  weights       : number[];        // [100, 200, … 900]
  displayWeight : number;          // the weight a specimen is set in
  license       : string;          // «Нээлттэй лиценз»
  price         : number;          // ₮, 0 for an open licence
  capabilities  : FontCapabilities | null;
  previewUrl?   : string;
  faces?        : {url: string; weights: number[]; style: "normal" | "italic"; name: string}[];
  designerName? : string;
  description?  : string;
  licenseUrl?   : string;
  licenseNotes? : string;
  sourceUrl     : string;          // admin destination; blank in the public catalogue
  googleFont?   : boolean;         // public preview metadata, without the download destination
  hasDownload?  : boolean;
}

export type SubmissionStatus = "new" | "checking" | "accepted" | "rejected";

/** A font a designer sent in to be checked and listed. */
export interface Submission {
  id           : number;
  designerName : string;
  email        : string;
  phone        : string;
  fontName     : string;
  category     : FontCategory | null; // null for older, unclassified submissions
  fileUrl      : string;           // a link to the font files
  fileName     : string | null;
  fileSize     : number | null;
  note         : string;
  status       : SubmissionStatus;
  reviewNote?  : string;
  createdAt    : string;           // ISO
}

export interface SubmissionInput {
  designerName : string;
  email        : string;
  phone        : string;
  fontName     : string;
  category     : FontCategory;
  fileUrl      : string;
  note         : string;
}
