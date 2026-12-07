import {z} from "zod";
import {createServerFn} from "@tanstack/react-start";
import type {DownloadState} from "../lib/download-types";

const FontInput = z.object({fontId: z.number().int().positive()});

// Visitors verify only for this download. No account or admin role is created.
// The browser sends a catalogue identity; phone/session ownership lives server-side.
export const getDownloadState = createServerFn({method: "POST"})
  .inputValidator(FontInput)
  .handler(async ({data}): Promise<DownloadState> => {
    const {downloadBrowser} = await import("./download-cookie");
    const {downloadState} = await import("./download-data");
    const {db} = await import("./db");
    return downloadState(db(), downloadBrowser(), data.fontId);
  });

export const startDownloadVerification = createServerFn({method: "POST"})
  .inputValidator(FontInput.extend({phone: z.string().min(1).max(30)}))
  .handler(async ({data}): Promise<DownloadState> => {
    const {downloadBrowser} = await import("./download-cookie");
    const {beginDownload} = await import("./download-data");
    const {db} = await import("./db");
    return beginDownload(db(), downloadBrowser(true)!, data.fontId, data.phone);
  });

export const finishDownloadVerification = createServerFn({method: "POST"})
  .inputValidator(FontInput)
  .handler(async ({data}): Promise<DownloadState> => {
    const {downloadBrowser} = await import("./download-cookie");
    const {redeemDownload} = await import("./download-data");
    const {db} = await import("./db");
    return redeemDownload(db(), downloadBrowser(), data.fontId);
  });
