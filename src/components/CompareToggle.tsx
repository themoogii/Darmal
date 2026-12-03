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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {selected ? <path d="m5 12 4 4L19 6" /> : <>
        <rect x="3" y="4" width="7" height="16" rx="2" />
        <path d="M14 11V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v5M18 14v8m-4-4h8" />
      </>}
    </svg>
    <span className="compare-toggle-hint" aria-hidden="true">
      {selected ? "Харьцуулалтаас хасах" : "Харьцуулахад сонгох"}
    </span>
  </button>;
}
