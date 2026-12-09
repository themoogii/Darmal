import {BUBBLE_POP_SAMPLES} from "./bubble-pop-samples";

export type InteractionCue = "title" | "footer-hover" | "footer-ripple" | "enable" | "bubble-pop" | "wheel-tick";

/** Short gesture-triggered cues; bubbles use the owner's five recorded pops. */
export class InteractionAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = true;
  private last = -Infinity;
  private byCue = new Map<InteractionCue, number>();
  private voices = new Map<AudioScheduledSourceNode, () => void>();
  private popNoise: AudioBuffer | null = null;
  private popSamples: AudioBuffer[] = [];
  private popSamplesLoading: Promise<void> | null = null;
  private popSamplesReady = false;
  private popBag: number[] = [];
  private lastPopSample = -1;
  private popGeneration = 0;
  private nextPopAt = 0;
  private pendingPops: {position: number; strength: number; at: number}[] = [];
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
          const pops = this.pendingPops.splice(0);
          for (const pop of pops) if (performance.now() - pop.at < 250) this.play("bubble-pop", pop.position, pop.strength);
        }).catch(() => {this.unlocking = false; this.pending = null; this.pendingPops = [];});
      }
    } catch { /* Unsupported or blocked audio leaves the visual interactions intact. */ }
  }

  resume() {if (this.context) this.activate();}

  /** Decode off the audible context so opening the sheet never unlocks sound. */
  preloadBubblePops() {
    if (!this.popSamplesLoading) this.popSamplesLoading = (async () => {
      const decoder = new OfflineAudioContext(1, 1, 44100);
      this.popSamples = await Promise.all(BUBBLE_POP_SAMPLES.map(async url => {
        const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
        if (!response.ok) throw new Error("Pop sample unavailable");
        return decoder.decodeAudioData(await response.arrayBuffer());
      }));
    })().catch(() => { /* Network/codec failures retain the synthesized fallback. */ })
      .finally(() => {this.popSamplesReady = true;});
    return this.popSamplesLoading;
  }

  play(cue: InteractionCue, position = .5, strength = 1) {
    const ctx = this.context;
    if (!this.enabled || !ctx || !this.master || document.hidden) return;
    if (ctx.state !== "running") {
      if (this.unlocking) {
        if (cue === "bubble-pop") this.pendingPops.push({position, strength, at: performance.now()});
        else this.pending = {cue, position, strength, at: performance.now()};
      }
      return;
    }
    if (cue === "bubble-pop") {
      if (this.popSamplesReady) this.playBubblePop(ctx, position, strength);
      else {
        const at = performance.now(), generation = this.popGeneration;
        void this.preloadBubblePops().then(() => {
          if (generation === this.popGeneration && this.enabled && this.context === ctx && ctx.state === "running" && !document.hidden && performance.now() - at < 250)
            this.playBubblePop(ctx, position, strength);
        });
      }
      return;
    }
    const now = ctx.currentTime;
    // Shared throttles also prevent overlapping headings from making a burst.
    const confirmation = cue === "enable";
    const wheel = cue === "wheel-tick";
    const gap = wheel ? .035 : cue === "title" ? .09 : cue === "footer-hover" ? .14 : .22;
    if ((!wheel && cue !== "footer-ripple" && !confirmation && now - this.last < .045) || now - (this.byCue.get(cue) ?? -Infinity) < gap) return;
    if (!wheel) this.last = now;
    this.byCue.set(cue, now);
    const x = Math.max(0, Math.min(1, position));
    const amount = Math.max(0, Math.min(1, strength));
    const ripple = cue === "footer-ripple";
    const duration = wheel ? .028 : confirmation ? .18 : ripple ? .32 : cue === "title" ? .055 : .11;
    const frequency = wheel ? 1300 : confirmation ? 660 : cue === "title" ? 480 + Math.round(x * 5) * 65 : ripple ? 320 + x * 100 : 240 + x * 110;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    const pan = ctx.createStereoPanner();
    oscillator.type = cue === "title" || confirmation ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(confirmation ? 960 : ripple ? 105 : frequency * .65, now + duration);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime((wheel ? .12 : confirmation ? .24 : ripple ? .22 : cue === "footer-hover" ? .16 : .09) * (.45 + amount * .55), now + (wheel ? .001 : .004));
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    pan.pan.value = wheel ? 0 : (x - .5) * 1.1;
    oscillator.connect(envelope); envelope.connect(pan); pan.connect(this.master);
    const cleanup = () => {
      oscillator.disconnect(); envelope.disconnect(); pan.disconnect();
      this.voices.delete(oscillator);
    };
    this.voices.set(oscillator, cleanup);
    oscillator.onended = cleanup;
    oscillator.start(now); oscillator.stop(now + duration + .01);
  }

  /** Shuffle all five recordings, avoiding repeats across bag boundaries. */
  private playRecordedBubblePop(ctx: AudioContext, position: number, strength: number) {
    const now = ctx.currentTime, start = Math.max(now, this.nextPopAt);
    if (start > now + .8) return;
    this.nextPopAt = start + .028;
    if (!this.popBag.length) {
      this.popBag = this.popSamples.map((_, i) => i);
      for (let i = this.popBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.popBag[i], this.popBag[j]] = [this.popBag[j], this.popBag[i]];
      }
      const last = this.popBag.length - 1;
      if (this.popBag[last] === this.lastPopSample) [this.popBag[0], this.popBag[last]] = [this.popBag[last], this.popBag[0]];
    }
    const index = this.popBag.pop()!;this.lastPopSample = index;
    const source = ctx.createBufferSource(), envelope = ctx.createGain(), pan = ctx.createStereoPanner();
    source.buffer = this.popSamples[index];
    envelope.gain.value = Math.max(0, Math.min(1, strength)) * .9;
    pan.pan.value = (Math.max(0, Math.min(1, position)) - .5) * .8;
    source.connect(envelope);envelope.connect(pan);pan.connect(this.master!);
    const cleanup = () => {source.disconnect();envelope.disconnect();pan.disconnect();this.voices.delete(source);};
    this.voices.set(source, cleanup);source.onended = cleanup;
    source.start(start);source.stop(start + source.buffer.duration);
  }

  /** Fallback plastic snap: a short noise crack followed by a pressure thump.
   * Each real pop gets a voice; rapid sweeps form a short string of pops,
   * rather than being swallowed by the decorative UI sound throttles.
   */
  private playBubblePop(ctx: AudioContext, position: number, strength: number) {
    if (this.popSamples.length) {this.playRecordedBubblePop(ctx, position, strength);return;}
    const now = ctx.currentTime;
    const start = Math.max(now, this.nextPopAt);
    if (start > now + .8) return;
    this.nextPopAt = start + .028;
    const amount = Math.max(0, Math.min(1, strength));
    if (!this.popNoise) {
      this.popNoise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .055), ctx.sampleRate);
      const data = this.popNoise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource(), thump = ctx.createOscillator();
    const crack = ctx.createBiquadFilter(), crackGain = ctx.createGain(), thumpGain = ctx.createGain(), pan = ctx.createStereoPanner();
    noise.buffer = this.popNoise; noise.playbackRate.value = .9 + Math.random() * .25;
    crack.type = "highpass"; crack.frequency.value = 900 + Math.random() * 600;
    crackGain.gain.setValueAtTime(.0001, start);
    crackGain.gain.linearRampToValueAtTime(.7 * amount, start + .0007);
    crackGain.gain.exponentialRampToValueAtTime(.035, start + .008);
    crackGain.gain.linearRampToValueAtTime(.13 * amount, start + .011);
    crackGain.gain.exponentialRampToValueAtTime(.0001, start + .034);
    thump.type = "sine";
    thump.frequency.setValueAtTime(240 + Math.random() * 110, start);
    thump.frequency.exponentialRampToValueAtTime(65, start + .035);
    thumpGain.gain.setValueAtTime(.0001, start);
    thumpGain.gain.linearRampToValueAtTime(.4 * amount, start + .001);
    thumpGain.gain.exponentialRampToValueAtTime(.0001, start + .05);
    pan.pan.value = (Math.max(0, Math.min(1, position)) - .5) * .8;
    noise.connect(crack); crack.connect(crackGain); crackGain.connect(pan);
    thump.connect(thumpGain); thumpGain.connect(pan); pan.connect(this.master!);
    let remaining = 2;
    const watch = (source: AudioScheduledSourceNode, nodes: AudioNode[]) => {
      let ended = false;
      const cleanup = () => {
        if (ended) return;
        ended = true; source.disconnect(); nodes.forEach(node => node.disconnect());
        this.voices.delete(source); if (--remaining === 0) pan.disconnect();
      };
      this.voices.set(source, cleanup); source.onended = cleanup;
    };
    watch(noise, [crack, crackGain]); watch(thump, [thumpGain]);
    noise.start(start); noise.stop(start + .04); thump.start(start); thump.stop(start + .055);
  }

  suspend() {
    this.popGeneration++;
    this.pending = null;
    this.pendingPops = []; this.nextPopAt = 0;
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
    this.context = null; this.master = null; this.unlocking = false; this.popNoise = null;
    this.notify();
  }
}

export const interactionAudio = new InteractionAudio();
