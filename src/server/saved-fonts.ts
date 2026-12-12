import {createServerFn} from "@tanstack/react-start";
import type {SavedFonts} from "../lib/saved-fonts";

export const listSavedFonts = createServerFn({method: "GET"}).handler(async (): Promise<SavedFonts> => {
  const user = await (await import("./session")).requireUser();
  return (await import("./saved-font-data")).readSavedFonts(user.id);
});

export const changeSavedFonts = createServerFn({method: "POST"})
  .inputValidator(async (data: unknown) => (await import("../lib/saved-fonts")).SavedChange.parse(data))
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    return (await import("./saved-font-data")).mutateSavedFonts(user.id, data);
  });
