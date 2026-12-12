import {useState, type FormEvent} from "react";
import {useAuth}                  from "../lib/auth";

export default function LoginPage({mode, onModeChange}: {mode: "login" | "register"; onModeChange: (mode: "login" | "register") => void}) {
  const {login, register} = useAuth();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [busy, setBusy]         = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password, name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="wrap f-page f-login">
      <h1 className="f-title">{mode === "login" ? "Нэвтрэх" : "Бүртгүүлэх"}</h1>
      <p className="f-lead login-intro">Sign in to save fonts and manage your collections.</p>
      <form className="f-panel f-form f-narrow" noValidate onSubmit={onSubmit}>
        {mode === "register" && (
          <div className="f-field">
            <label className="f-label" htmlFor="l-name">Нэр</label>
            <input
              id           = "l-name"
              className    = "f-input"
              value        = {name}
              autoComplete = "name"
              onChange     = {(e) => setName(e.target.value)}
            />
          </div>
        )}
        <div className="f-field">
          <label className="f-label" htmlFor="l-email">Имэйл</label>
          <input
            id           = "l-email"
            className    = "f-input"
            type         = "email"
            value        = {email}
            autoComplete = "username"
            onChange     = {(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="f-field">
          <label className="f-label" htmlFor="l-pass">Нууц үг</label>
          <input
            id           = "l-pass"
            className    = "f-input"
            type         = "password"
            value        = {password}
            autoComplete = {mode === "login"
              ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            onChange     = {(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="f-status" role="alert">{error}</p>}
        <div className="f-actions">
          <button type="submit" className="pill solid f-btn-lg" disabled={busy}>
            {mode === "login" ? "Нэвтрэх" : "Бүртгүүлэх"}
          </button>
          <button
            type      = "button"
            className = "pill"
            onClick   = {() => onModeChange(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "Бүртгэл үүсгэх" : "Нэвтрэх рүү буцах"}
          </button>
        </div>
      </form>
    </main>
  );
}
