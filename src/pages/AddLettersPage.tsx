import {useEffect, useRef, useState, type CSSProperties, type DragEvent} from "react";
import {Link} from "@tanstack/react-router";
import {SiteFoot, SiteNav} from "../components/Site";
import {explorerSearch} from "../lib/explorer";
import {FONT_FILE_ACCEPT} from "../lib/submission-files";
import type {Finished, LoadedFont, Tuning} from "../lib/mongol-letters";

const TEXT = "Өвөлжөө, үүр, Түмэн-Өлзий, өнгөлөг үсэг";
const TUNING: Tuning = {bar: 1, barHeight: 0, tail: 1};
// Font tools weigh as much as the rest of the site, so they load with the first file.
const engine = () => import("../lib/mongol-letters");

const percent = (value: number) => `${Math.round(value * 100)}%`;
const list = (letters: readonly string[]) => letters.join(" ");

/** Give a font its missing Ө ө Ү ү. The file never leaves the browser. */
export default function AddLettersPage() {
  const turn = useRef(0), result = useRef<HTMLElement>(null);
  const [source, setSource] = useState<LoadedFont | null>(null);
  const [font, setFont] = useState<LoadedFont | null>(null);
  const [weight, setWeight] = useState(400);
  const [tuning, setTuning] = useState(TUNING);
  const [done, setDone] = useState<Finished | null>(null);
  const [face, setFace] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [text, setText] = useState(TEXT);

  /** Runs one step at a time; a newer file or weight wins over an older one. */
  async function work(step: (tools: Awaited<ReturnType<typeof engine>>, current: () => boolean) => Promise<void>) {
    const mine = ++turn.current, current = () => mine === turn.current;
    setBusy(true);setError("");
    try {await step(await engine(), current);}
    catch (problem) {
      if (!current()) return;
      const {FontError} = await engine().catch(() => ({FontError: null}));
      setError(FontError && problem instanceof FontError ? problem.message : "Фонтыг боловсруулж чадсангүй. Өөр файлаар оролдоно уу.");
    } finally {if (current()) setBusy(false);}
  }

  const open = (file: File | undefined) => file && void work(async (tools, current) => {
    if (file.size > tools.MAX_FILE) throw new tools.FontError("Файл 20 МБ-аас том байна.");
    const loaded = await tools.loadFont(new Uint8Array(await file.arrayBuffer()));
    const first = loaded.weights.includes(400) ? 400 : loaded.weights[0];
    const ready = first && loaded.missing.length ? await tools.atWeight(loaded, first) : loaded;
    if (!current()) return;
    setSource(loaded);setFont(ready);setDone(null);setWeight(first ?? 400);setTuning(TUNING);
  });

  const choose = (next: number) => source && void work(async (tools, current) => {
    setWeight(next);
    const ready = await tools.atWeight(source, next);
    if (current()) setFont(ready);
  });

  // Draw again whenever the font or a slider changes, and preview the very file that will be saved.
  useEffect(() => {
    if (!font?.missing.length) return;
    let live = true, added: FontFace | undefined;
    const timer = setTimeout(async () => {
      try {
        const {finishFont} = await engine(), made = finishFont(font, tuning);
        const name = `darmal-mn-${Date.now()}`, next = new FontFace(name, made.font as BufferSource);
        await next.load();
        if (!live) return;
        added = next;document.fonts.add(next);
        setFace(name);setDone(made);setError("");
      } catch (problem) {
        const {FontError} = await engine();
        if (live) {setDone(null);setError(problem instanceof FontError ? problem.message : "Энэ фонтод үсэг нэмж чадсангүй. Өөр файлаар оролдоно уу.");}
      }
    }, 40);
    // The old face goes a moment later, once the new one is on the page.
    return () => {live = false;clearTimeout(timer);if (added) {const old = added;setTimeout(() => document.fonts.delete(old), 1000);}};
  }, [font, tuning]);

  // On a phone the new letters start below the fold.
  const shown = Boolean(source && done);
  useEffect(() => {
    const section = result.current;
    if (section && section.getBoundingClientRect().top > window.innerHeight * .6) section.scrollIntoView();
  }, [source, shown]);

  async function save() {
    if (!done || !source) return;
    const {weightName} = await engine();
    const style = source.weights.length ? weightName(weight) : source.style || "Regular";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([done.font as BlobPart], {type: `font/${done.extension}`}));
    link.download = `${done.family}-${style}.${done.extension}`.replace(/[^\p{L}\p{N}.-]+/gu, "");
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  // The whole page takes the file, so a near miss still lands.
  const drop = {
    onDragOver: (event: DragEvent) => {event.preventDefault();setOver(true);},
    onDragLeave: (event: DragEvent) => {if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);},
    onDrop: (event: DragEvent) => {event.preventDefault();setOver(false);open(event.dataTransfer.files[0]);},
  };
  const tune = (patch: Partial<Tuning>) => setTuning(value => ({...value, ...patch}));
  const has = (letters: string) => done?.added.some(item => letters.includes(item.letter));

  return <>
    <SiteNav />
    <main className="print-page" {...drop}>
      <section className="print-top" aria-labelledby="add-title">
        <h1 className="print-title add-title" id="add-title">Фонтод Ө, Ү нэмэх</h1>
        <p className="add-lead">Дутуу Ө ө Ү ү үсгийг таны фонтын өөрийнх нь О, Y, v, р үсгээс зурж, шинэ файл болгож өгнө.</p>
        <input className="sr" id="add-file" type="file" accept={FONT_FILE_ACCEPT} aria-describedby="add-note"
          onChange={event => {open(event.target.files?.[0]);event.target.value = "";}} />
        <label className="add-drop" htmlFor="add-file" data-over={over || undefined} data-small={source ? true : undefined}>
          <b>{over ? "Энд тавь" : source ? "Өөр фонт оруулах" : "Фонтоо энд тавь"}</b>
          <span className="print-button">Фонт сонгох</span>
          <span id="add-note">TTF, OTF, WOFF, WOFF2. Файл таны төхөөрөмжөөс гарахгүй.</span>
        </label>
        <p className="add-status" role="status">{busy ? "Фонтыг уншиж байна…" : ""}</p>
        {error && <p className="add-error" role="alert">{error}</p>}
      </section>

      {source && !source.missing.length && <section className="print-try add-full">
        <div className="print-try-tools"><h2>{source.family}</h2><p>Энэ фонтод Ө ө Ү ү бүгд байна. Юу ч нэмэх шаардлагагүй.</p></div>
      </section>}

      {source && font && done && <section ref={result} className="print-try" aria-labelledby="add-font">
        <div className="print-try-tools">
          <h2 id="add-font">{source.family}</h2>
          <p>Нэмсэн үсэг: {list(done.added.map(item => item.letter))}</p>
          {done.failed.length > 0 && <p><b>{list(done.failed)}</b> үсгийг зурж чадсангүй. Энэ фонтын хэлбэр хэт өвөрмөц байна.</p>}
          {!source.cyrillic && <p className="add-warning">Энэ фонтод кирилл цагаан толгой бүрэн алга. Ө, Ү нэмэгдэнэ, харин бусад дутуу кирилл үсэг өөр фонтоор харагдана.</p>}
          {source.weights.length > 1 && <label><span>Фонтын зузаан <output>{weight}</output></span>
            <input type="range" min={0} max={source.weights.length - 1} value={source.weights.indexOf(weight)} aria-valuetext={String(weight)}
              onChange={event => choose(source.weights[Number(event.target.value)])} /></label>}
          {has("Өө") && <label><span>Ө-ийн зураасны зузаан <output>{percent(tuning.bar)}</output></span>
            <input type="range" min={.5} max={1.6} step={.05} value={tuning.bar} onChange={event => tune({bar: Number(event.target.value)})} /></label>}
          {has("Өө") && <label><span>Ө-ийн зураасны өндөр <output>{percent(tuning.barHeight)}</output></span>
            <input type="range" min={-1} max={1} step={.05} value={tuning.barHeight} onChange={event => tune({barHeight: Number(event.target.value)})} /></label>}
          {has("ү") && <label><span>ү-ийн сүүлний урт <output>{percent(tuning.tail)}</output></span>
            <input type="range" min={.65} max={1} step={.05} value={tuning.tail} onChange={event => tune({tail: Number(event.target.value)})} /></label>}
          <button className="print-button" type="button" disabled={busy} onClick={() => void save()}>{done.extension.toUpperCase()} татах</button>
          <p>Шинэ фонт «{done.family}» нэртэй тул эх фонттойгоо зэрэг суулгаж болно. {source.weights.length > 1 ? "Зөвхөн сонгосон зузаан хадгалагдана. " : ""}Эх фонтын лиценз өөрчлөхийг зөвшөөрдөг эсэхийг шалгаарай.</p>
          <Link className="print-more-tools" to="/fix" search={prev => ({...explorerSearch(prev), feed: undefined, fixGlyph: "Ө"})}>Үсгийг гараар зурах</Link>
        </div>
        <div className="add-sheet" style={{fontFamily: `"${face}", var(--font-body)`} as CSSProperties}>
          <p className="add-letters" aria-hidden="true">{done.added.map(item => <span key={item.letter}>{item.letter}</span>)}</p>
          <textarea aria-label="Туршиж бичих" lang="mn" spellCheck={false} maxLength={400} value={text} onChange={event => setText(event.target.value)} />
        </div>
      </section>}
    </main>
    <SiteFoot />
  </>;
}
