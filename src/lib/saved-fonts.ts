import {z} from "zod";

const id = z.number().int().positive();
const name = z.string().trim().min(1, "Enter a collection name.").max(80);
export const SavedChange = z.discriminatedUnion("action", [
  z.object({action: z.literal("favourite"), fontId: id, saved: z.boolean()}),
  z.object({action: z.literal("create"), name}),
  z.object({action: z.literal("rename"), collectionId: id, name}),
  z.object({action: z.literal("delete"), collectionId: id}),
  z.object({action: z.literal("membership"), collectionId: id, fontId: id, saved: z.boolean()}),
]);
export type SavedChangeInput = z.infer<typeof SavedChange>;
export interface SavedFonts {
  favourites: number[];
  collections: {id: number; name: string; fontIds: number[]}[];
}
