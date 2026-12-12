import {useEffect, useRef, useState, type FormEvent} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {getDownloadState, startDownloadVerification, finishDownloadVerification} from "../server/downloads";
import type {DownloadSession, DownloadState} from "../lib/download-types";

async function pollProvider(sessionId: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(`https://api.verify.mn/sessions/${encodeURIComponent(sessionId)}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]), cache: "no-store", redirect: "error",
  });
  if (!response.ok) throw new Error("Could not check verification. Please try again.");
  const result = await response.json();
  if (result.sessionId !== sessionId || !["PENDING", "VERIFIED", "EXPIRED"].includes(result.sessionStatus))
    throw new Error("Could not check verification. Please try again.");
  return result.sessionStatus;
}

function SmsQr({session}: {session: DownloadSession}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    void import("qrcode").then(qr => {
      if (!cancelled && canvas.current) return qr.toCanvas(canvas.current, `SMSTO:${session.shortcode}:${session.text}`,
        {margin: 4, errorCorrectionLevel: "M"});
    }).catch(() => {});
    return () => {cancelled = true;};
  }, [session.shortcode, session.text]);
  return <div className="download-qr"><canvas ref={canvas} role="img" aria-label="Scan to open the SMS message" />
    <p className="f-hint">Scan with your phone to open the message.</p></div>;
}

export function FontDownload({fontId, name, open, onOpenChange}: {
  fontId: number; name: string; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const cache = useQueryClient();
  const queryKey = ["download-verification", fontId];
  const query = useQuery({queryKey, queryFn: () => getDownloadState({data: {fontId}}), enabled: open,
    retry: false, staleTime: 0,
    refetchInterval: q => q.state.data?.status === "STARTING" ? 3000 : false,
  });
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const [now, setNow] = useState(Date.now());
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const check = useRef<() => Promise<void>>(async () => {});
  const state = query.data;
  const session = state?.status === "PENDING" || state?.status === "EXPIRED" ? state.session : null;
  const seconds = session ? Math.max(0, Math.ceil((Date.parse(session.expiresAt) - now) / 1000)) : 0;
  const expired = state?.status === "EXPIRED" || Boolean(session && seconds === 0);
  const ready = state?.status === "READY" && Date.parse(state.expiresAt) > now;
  const save = (next: DownloadState) => cache.setQueryData(queryKey, next);

  useEffect(() => {
    if (!open) return;
    heading.current?.focus({preventScroll: true});
    panel.current?.scrollIntoView({block: "start", behavior: "instant"});
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (!open || (state?.status !== "PENDING" && state?.status !== "EXPIRED") ||
        Date.parse(state.session.expiresAt) + 60_000 <= Date.now()) return;
    let disposed = false, running = false;
    const controller = new AbortController();
    const pending = state.session;
    const update = async () => {
      if (disposed || running) return;
      running = true;
      try {
        const status = await pollProvider(pending.sessionId, controller.signal);
        if (disposed) return;
        if (status === "VERIFIED") {
          const next = await finishDownloadVerification({data: {fontId}});
          if (!disposed) {save(next); setError("");}
        } else if (status === "EXPIRED" && state.status !== "EXPIRED") save({...state, status: "EXPIRED"});
        else setError("");
      } catch (err) {
        if (!disposed) setError(err instanceof Error ? err.message : "Could not check verification.");
      } finally {running = false;}
    };
    check.current = update;
    void update();
    const timer = setInterval(() => {if (!document.hidden && Date.now() < Date.parse(pending.expiresAt) + 60_000) void update();}, 3000);
    const resume = () => {if (!document.hidden) void update();};
    document.addEventListener("visibilitychange", resume);
    return () => {
      disposed = true; controller.abort(); clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      check.current = async () => {};
    };
  }, [open, state, fontId]);

  const start = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {save(await startDownloadVerification({data: {fontId, phone}})); setNow(Date.now());}
    catch (err) {setError(err instanceof Error ? err.message : "Could not start verification.");}
    finally {setBusy(false);}
  };
  const copy = async (text: string, label: string) => {
    try {await navigator.clipboard.writeText(text); setCopied(`${label} copied`);}
    catch {setCopied("Select and copy the text above.");}
  };

  return <div className="font-download">
    <button ref={trigger} type="button" className="pill solid big" aria-expanded={open} aria-controls="font-download-panel"
      onClick={() => onOpenChange(!open)}>{name} татах</button>
    {open && <section className="download-panel f-panel f-form" id="font-download-panel" ref={panel}
      aria-labelledby="download-heading">
      <div className="download-heading"><h2 id="download-heading" ref={heading} tabIndex={-1}>{ready ? "Download ready" : "Verify to download"}</h2>
        <button className="pill" type="button" onClick={() => {onOpenChange(false); trigger.current?.focus();}}>Close</button></div>
      {query.isPending && <p role="status">Loading verification…</p>}
      {query.isError && <><p role="alert">Could not load verification.</p><button className="pill" onClick={() => void query.refetch()}>Try again</button></>}
      {state && !ready && <>
        {(!session || expired) && state.status !== "STARTING" && <form className="f-form" onSubmit={start}>
          <p>Verify your phone number to unlock {name}’s download source. No account needed.</p>
          {expired && <p role="status">The session has expired. Start again for a new message.</p>}
          <div className="f-field"><label className="f-label" htmlFor="download-phone">Phone number</label>
            <input id="download-phone" className="f-input" type="tel" inputMode="tel" autoComplete="tel"
              value={phone} maxLength={30} required placeholder="99112233" onChange={e => setPhone(e.target.value)} />
            <p className="f-hint">Mongolian mobile number. You’ll send an SMS from this number.</p></div>
          <p className="f-hint">Your mobile operator charges 150 ₮ for the verification SMS. This does not purchase a font license.</p>
          <button className="pill solid" disabled={busy || !state.available} type="submit">{busy ? "Starting…" : "Continue"}</button>
          {!state.available && <p role="status">Phone verification is not available yet. Please try again later.</p>}
        </form>}
        {state.status === "STARTING" && <p role="status">Preparing your verification…</p>}
        {session && !expired && <>
          <p>Send this message from your phone to verify your number.</p>
          <div className="download-sms-layout"><div>
            <dl className="download-sms">
              <div><dt>Send from</dt><dd>{session.phone}</dd></div>
              <div><dt>Recipient</dt><dd>{session.shortcode}<button className="pill" type="button" onClick={() => void copy(session.shortcode, "Recipient")}>Copy</button></dd></div>
              <div><dt>Message</dt><dd>{session.text}<button className="pill" type="button" onClick={() => void copy(session.text, "Message")}>Copy</button></dd></div>
            </dl>
            <a className="pill solid download-open-sms" href={session.smsUri}>Open messaging app</a>
          </div><SmsQr session={session} /></div>
          <div className="download-wait"><p role="status">Waiting for your message <span className="download-countdown">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span></p>
            <button className="pill" type="button" onClick={() => void check.current()}>Check</button></div>
          <p className="f-hint">If you have two SIMs, send from {session.phone}. Your mobile operator charges 150 ₮. Verification unlocks the source automatically.</p>
        </>}
      </>}
      {ready && state?.status === "READY" && <>
        <p role="status">Phone verified. Your download source is ready.</p>
        <p className="f-hint">Follow the font’s license and any purchase terms on the source page. This access lasts 10 minutes.</p>
        {state.files?.length ? <div className="card-actions">{state.files.map(f => <a key={f.url} className="pill" href={f.url} target="_blank" rel="noopener noreferrer">Download {f.name} ↗</a>)}</div>
          : <a className="pill solid big" href={state.url} target="_blank" rel="noopener noreferrer">Open {name} download ↗</a>}
      </>}
      {state?.status === "READY" && !ready && <><p role="status">Download access expired.</p><button className="pill" onClick={() => void query.refetch()}>Verify again</button></>}
      {copied && <p className="f-hint" role="status">{copied}</p>}
      {error && <p className="f-status" role="alert">{error}</p>}
    </section>}
  </div>;
}
