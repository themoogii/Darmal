export type InteractionCue = "title" | "footer-hover" | "footer-ripple" | "enable";

/** Short, synthesized cues. No files, autoplay, timers or continuous audio. */
export class InteractionAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = true;
  private last = -Infinity;
  private byCue = new Map<InteractionCue, number>();
  private voices = new Map<OscillatorNode, () => void>();
  private unlocking = false;
  private pending: {cue: InteractionCue; position: number; strength: number; at: number} | null = null;
  private listeners = new Set<() => void>();
  private notify = () => {this.listeners.forEach((listener) => listener());};
  isRunning = () => this.enabled && this.context?.state === "running";
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {this.listeners.delete(listener);};
  };

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.suspend();
    this.notify();
  }

  /** Called from a trusted gesture; moving the pointer alone never unlocks audio. */
  activate() {
    if (!this.enabled || typeof window === "undefined" || document.hidden) return;
    try {
      if (!this.context) {
        if (!window.AudioContext) return;
        this.context = new AudioContext({latencyHint: "interactive"});
        this.master = this.context.createGain();
        this.master.gain.value = .3;
        this.master.connect(this.context.destination);
        this.context.addEventListener("statechange", this.notify);
        this.notify();
      }
      if (!this.unlocking) {
        const context = this.context;
        this.unlocking = true;
        void context.resume().then(() => {
          if (this.context !== context) return;
          this.unlocking = false;
          this.notify();
          const pending = this.pending;
          this.pending = null;
          if (pending && performance.now() - pending.at < (pending.cue === "enable" ? 2000 : 180)) this.play(pending.cue, pending.position, pending.strength);
        }).catch(() => {this.unlocking = false; this.pending = null;});
      }
    } catch { /* Unsupported or blocked audio leaves the visual interactions intact. */ }
  }

  resume() {if (this.context) this.activate();}

  play(cue: InteractionCue, position = .5, strength = 1) {
    const ctx = this.context;
    if (!this.enabled || !ctx || !this.master || document.hidden) return;
    if (ctx.state !== "running") {
      if (this.unlocking) this.pending = {cue, position, strength, at: performance.now()};
      return;
    }
    const now = ctx.currentTime;
    // Shared throttles also prevent overlapping headings from making a burst.
    const confirmation = cue === "enable";
    const gap = cue === "title" ? .09 : cue === "footer-hover" ? .14 : .22;
    if ((cue !== "footer-ripple" && !confirmation && now - this.last < .045) || now - (this.byCue.get(cue) ?? -Infinity) < gap) return;
    this.last = now; this.byCue.set(cue, now);
    const x = Math.max(0, Math.min(1, position));
    const amount = Math.max(0, Math.min(1, strength));
    const ripple = cue === "footer-ripple";
    const duration = confirmation ? .18 : ripple ? .32 : cue === "title" ? .055 : .11;
    const frequency = confirmation ? 660 : cue === "title" ? 480 + Math.round(x * 5) * 65 : ripple ? 320 + x * 100 : 240 + x * 110;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    const pan = ctx.createStereoPanner();
    oscillator.type = cue === "title" || confirmation ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(confirmation ? 960 : ripple ? 105 : frequency * .65, now + duration);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime((confirmation ? .24 : ripple ? .22 : cue === "footer-hover" ? .16 : .09) * (.45 + amount * .55), now + .004);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    pan.pan.value = (x - .5) * 1.1;
    oscillator.connect(envelope); envelope.connect(pan); pan.connect(this.master);
    const cleanup = () => {
      oscillator.disconnect(); envelope.disconnect(); pan.disconnect();
      this.voices.delete(oscillator);
    };
    this.voices.set(oscillator, cleanup);
    oscillator.onended = cleanup;
    oscillator.start(now); oscillator.stop(now + duration + .01);
  }

  suspend() {
    this.pending = null;
    this.last = -Infinity; this.byCue.clear();
    this.voices.forEach((cleanup, voice) => {
      try {voice.stop();} catch { /* Already ended. */ }
      cleanup();
    });
    if (this.context?.state === "running") void this.context.suspend().catch(() => {});
  }

  close() {
    this.suspend();
    if (this.context) {
      this.context.removeEventListener("statechange", this.notify);
      void this.context.close().catch(() => {});
    }
    this.context = null; this.master = null; this.unlocking = false;
    this.notify();
  }
}

export const interactionAudio = new InteractionAudio();
