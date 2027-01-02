import {DotMark} from "./Dots";

export function positionHint(button: HTMLButtonElement, selector = ".compare-toggle-hint") {
  const hint = button.querySelector<HTMLElement>(selector);
  if (!hint) return;
  hint.style.translate = "0";
  const {left, right} = hint.getBoundingClientRect();
  const inset = parseFloat(getComputedStyle(button).getPropertyValue("--s2"));
  const offset = Math.max(inset - left, Math.min(0, document.documentElement.clientWidth - inset - right));
  hint.style.translate = `${offset}px`;
}

export function CompareToggle({name, selected, onToggle}: {
  name: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return <button className="compare-toggle hardware-icon" type="button"
    aria-label={`${name} харьцуулахад сонгох`} aria-pressed={selected} onClick={onToggle}
    onPointerEnter={(e) => positionHint(e.currentTarget)} onFocus={(e) => positionHint(e.currentTarget)}>
    <DotMark name={selected ? "check" : "compare"} />
    <span className="compare-toggle-hint" aria-hidden="true">
      {selected ? "Харьцуулалтаас хасах" : "Харьцуулахад сонгох"}
    </span>
  </button>;
}
