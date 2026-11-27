import type {Font} from "../server/types";
import type {SpecimenSearch} from "./specimen";

export const SAMPLE_LAYOUTS = [
  {id: "word", label: "Үг"}, {id: "headline", label: "Гарчиг"},
  {id: "paragraph", label: "Догол мөр"}, {id: "poster", label: "Зурагт хуудас"},
  {id: "numbers", label: "Тоо"},
] as const;
export type SampleLayout = typeof SAMPLE_LAYOUTS[number]["id"];
export const SAMPLE_COPY = {
  headline: "Үг бүр өөрийн\nөнгө аястай.",
  body: "Өглөөний гэрэл цонхоор тусахад хотын гудамж аажмаар сэргэнэ. Хүмүүс өдөр бүр олон мянган үг уншдаг ч үсгийн хэлбэрийг тэр бүр анзаардаггүй. Харин зөв сонгосон фонт бичвэрийн өнгө аяс, унших хэмнэлийг өөрчилдөг.\n\nГарчиг анхаарал татаж, догол мөр бодлыг үргэлжлүүлнэ. Үсэг хоорондын зай, мөрийн урт, цэг таслал нийлж уншихад эвтэйхэн хуудас бүтээнэ. «Өөрийн үгээр туршаад үзье» — энэ бол эхний алхам.",
  poster: "ҮСГИЙН\nХЭМНЭЛ",
  numbers: "0123456789\n1 111,00 ₮\n2 888,00 ₮\n№ 25 · 09:30\n−12,5% + ¾ = 0",
  mongol: "ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ",
};
export const SAMPLE_LIMITS = {headline: 160, body: 1600, poster: 160, numbers: 300, mongol: 800};
export type SampleTextKey = keyof typeof SAMPLE_COPY;
export function sampleTextKey(s: SpecimenSearch): SampleTextKey {
  if (s.vertical === "on") return "mongol";
  return s.sample === "paragraph" ? "body" : s.sample ?? "headline";
}
export function sampleText(s: SpecimenSearch): string {
  const key = sampleTextKey(s);
  return s[key] ?? SAMPLE_COPY[key];
}
/** Choose an actual face; uploaded static fonts must never be faked at 400. */
export function readingWeight(font: Pick<Font, "weights" | "displayWeight">): number {
  return font.weights.reduce((best, weight) => Math.abs(weight - 400) < Math.abs(best - 400) ? weight : best,
    font.weights[0] ?? font.displayWeight);
}
