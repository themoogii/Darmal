// Adapted from Uiverse.io by santhosh_2608; styling lives in industrial.css.
import type {ButtonHTMLAttributes} from "react";

export function KeycapButton({children, className = "", type = "button", ...props}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} type={type} className={`keycap-button ${className}`}>
    <span className="keycap-top">
      <span className="keycap-led" aria-hidden="true" />
      <span className="keycap-char">{children}</span>
    </span>
  </button>;
}
