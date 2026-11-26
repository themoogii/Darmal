/* From Uiverse.io by victoryamaykin - https://uiverse.io/victoryamaykin/funny-rabbit-33
MIT License, Copyright (c) victoryamaykin (Victor Yamaykin) */
import "./script-switch.css";

export function ScriptSwitch({checked, onCheckedChange}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return <label className="darmal-script-switch">
    <input type="checkbox" role="switch" aria-label="Монгол бичиг" checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)} />
    <span className="darmal-script-switch__slider" aria-hidden="true"
      data-label={checked ? "Монгол бичиг" : "Кирилл"} />
  </label>;
}
