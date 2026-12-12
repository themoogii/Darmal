import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties,
} from "react";
import {fontStyle, family, motionOK, type Face} from "../lib/catalog";

// The look's signature: a word set as large as the width allows, whose
// letters change font one at a time.

// The fonts the first word passes through before it settles.
const ENTRANCE: Face[] = [
  {name: "PT Serif", displayWeight: 700},
  {name: "Literata", displayWeight: 900},
  {name: "JetBrains Mono", displayWeight: 800},
];

/** Run `fit` again whenever the width or the loaded fonts change. */
export function useRefit(fit: () => void) {
  useEffect(() => {
    let t = 0;
    const onResize = () => {
      window.clearTimeout(t);
      t = window.setTimeout(fit, 80);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("load", fit);
    const fonts = document.fonts;
    fonts?.ready.then(fit, () => undefined);
    fonts?.addEventListener?.("loadingdone", fit);
    const late = window.setTimeout(fit, 900);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(late);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", fit);
      fonts?.removeEventListener?.("loadingdone", fit);
    };
  }, [fit]);
}

interface Props {
  text      : string;
  font      : Face;
  /** The largest size in px for the current window. Keep it stable. */
  maxSize   : () => number;
  tag?      : "h1" | "p";
  className : string;
  /** Pass the word through three fonts when it first appears. */
  entrance? : boolean;
  hidden?   : boolean;
  continuous?: boolean;
  lang?: string;
  style?: CSSProperties;
}

export function FitWord({
  text, font, maxSize, tag: Tag = "p", className, entrance, hidden, continuous, lang, style,
}: Props) {
  const box     = useRef<HTMLElement | null>(null);
  const chars   = useMemo(() => Array.from(text), [text]);
  const [faces, setFaces] = useState<Face[]>(() => chars.map(() => font));
  const timers  = useRef<number[]>([]);
  const last    = useRef<{text: string; key: string} | null>(null);
  const key     = `${font.id ?? font.name}/${font.previewUrl ?? ""}/${font.displayWeight}`;

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  // One letter after another takes the new face.
  const wave = (face: Face, start: number, step: number) => {
    chars.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => {
        setFaces((prev) => {
          const next = prev.slice();
          next[i] = face;
          return next;
        });
      }, start + i * step));
    });
  };

  useEffect(() => {
    const prev = last.current;
    last.current = {text, key};
    clear();
    if (continuous) return;
    if (!prev) {
      if (entrance && motionOK()) {
        setFaces(chars.map(() => ENTRANCE[0]));
        wave(ENTRANCE[1], 180, 70);
        wave(ENTRANCE[2], 310, 70);
        wave(font, 440, 70);
      }
      return;
    }
    if (prev.text !== text || !motionOK()) {
      setFaces(chars.map(() => font));
      return;
    }
    let live = true;
    const go = () => {
      if (live) wave(font, 0, 42);
    };
    if (document.fonts?.load) {
      document.fonts
        .load(`${font.displayWeight} 80px "${font.name}"`, text)
        .then(go, go);
    } else go();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, key, continuous]);

  // Leaving the page: nothing may fire afterwards, and a remount starts new.
  useEffect(() => () => {
    clear();
    last.current = null;
  }, []);

  const fit = useCallback(() => {
    const el    = box.current;
    const inner = el?.firstElementChild as HTMLElement | null;
    if (!el || !inner) return;
    const computed = getComputedStyle(el);
    const width = el.clientWidth - parseFloat(computed.paddingLeft) - parseFloat(computed.paddingRight);
    const size  = parseFloat(computed.fontSize);
    const w     = inner.getBoundingClientRect().width;
    if (!w || width <= 0) return;
    const next = Math.floor(size * width / w * .992);
    el.style.fontSize = `${Math.max(24, Math.min(maxSize(), next))}px`;
  }, [maxSize]);

  useLayoutEffect(fit);
  useRefit(fit);

  return (
    <Tag
      ref         = {(el: HTMLElement | null) => {
        box.current = el;
      }}
      className   = {className}
      lang        = {lang}
      style       = {style}
      aria-live   = {Tag === "h1" ? "polite" : undefined}
      aria-hidden = {hidden || undefined}
    >
      <span className="fitin">
        {continuous || /[\u1800-\u18af]/.test(text) ? text : chars.map((ch, i) => {
          const f = faces[i] ?? font;
          return (
            <span
              key       = {i}
              className = "l"
              style     = {{fontFamily: family(f), fontStyle: fontStyle(f, f.displayWeight), fontWeight: f.displayWeight}}
            >
              {ch === " " ? " " : ch}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}
