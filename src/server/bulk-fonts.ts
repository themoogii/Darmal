import {createServerFn} from "@tanstack/react-start";
import type {DetectedFont} from "../lib/bulk-font";

export const inspectUpload = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {if (!(data instanceof FormData)) throw new Error("Choose a font file.");return data;})
  .handler(async ({data}): Promise<DetectedFont> => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const file = data.get("file");
    if (!(file instanceof File)) throw new Error("Choose a font file.");
    const {validatedFontBytes} = await import("./font-upload");
    const {fileMetadata} = await import("./admin-catalogue-data");
    const {createHash} = await import("node:crypto");
    const bytes = await validatedFontBytes(file);
    const {familyName, style, styleName, weights, displayWeight} = await fileMetadata(bytes);
    return {familyName, style, styleName, weights, displayWeight, hash: createHash("sha256").update(bytes).digest("hex")};
  });

export const importFontFamily = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {if (!(data instanceof FormData)) throw new Error("Choose font files.");return data;})
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const {importFamily} = await import("./bulk-font-data");
    return importFamily(data);
  });
