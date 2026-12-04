import {createMediaVoice} from './media-track.mjs';
// Playback is delegated to Web Audio's native source and gain nodes. No custom
// sample processing, time stretching, pitch shifting or continuously running timer.
export function nextBarOffset(position, from, to) {
  if (!from || from.beats_per_bar !== 4 || to.beats_per_bar !== 4) return 0;
  const length = from.bars * from.beats_per_bar * 60 / from.bpm;
  const seconds = ((position % length) + length) % length;
  const bar = Math.floor(seconds * from.bpm / (60 * from.beats_per_bar) + 1e-9);
  return ((bar + 1) % to.bars) * to.beats_per_bar * 60 / to.bpm;
}

export class NativeMusicPlayer {
  constructor(context, destination, {onActive = () => {}, onError = () => {}, setTimer = (callback, delay) => setTimeout(callback, delay), clearTimer = timer => clearTimeout(timer)} = {}) {
    this.context = context;
    this.destination = destination;
    this.onActive = onActive;
    this.onError = onError;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.active = null;
    this.pending = null;
    this.voices = new Set();
    this.timer = null;
  }

  position(voice = this.active, time = this.context.currentTime) {
    if (!voice) return 0;
    if (voice.source.media) return (voice.source.media.currentTime + Math.max(0, time - this.context.currentTime)) % voice.buffer.duration;
    return (voice.offset + Math.max(0, time - voice.when)) % voice.buffer.duration;
  }

  snapshot() {
    this.flush();
    const voice = this.active;
    return voice ? {id: voice.id, meta: voice.meta, position: this.position(voice)} : null;
  }

  level(voice, time) {
    const fade = voice.fade;
    const fraction = fade.end > fade.start ? Math.max(0, Math.min(1, (time - fade.start) / (fade.end - fade.start))) : 1;
    return fade.from + (fade.to - fade.from) * fraction;
  }

  ramp(voice, target, when, duration) {
    voice.retiring = target === 0;
    const value = this.level(voice, when);
    const param = voice.gain.gain;
    if (typeof param.cancelAndHoldAtTime === 'function') {
      param.cancelAndHoldAtTime(when);
      param.setValueAtTime(value, when);
    }
    else {
      param.cancelScheduledValues(when);
      // Reconstruct the ramp up to the interruption instead of deleting its
      // endpoint and replacing the preceding ramp with a held-value step.
      if (when > voice.fade.start && when < voice.fade.end) param.linearRampToValueAtTime(value, when);
      else param.setValueAtTime(value, when);
    }
    param.linearRampToValueAtTime(target, when + duration);
    voice.fade = {from: value, to: target, start: when, end: when + duration};
  }

  stop(voice, when = this.context.currentTime) {
    try { voice.source.stop(when); } catch { /* Already stopped/closed. */ }
  }

  flush() {
    if (!this.pending || this.context.currentTime < this.pending.when) return;
    const {voice} = this.pending;
    this.pending = null;
    this.clearHandoff();
    const previous = this.active;
    this.active = voice;
    // The old node is already at zero gain. Stopping only after handoff lets a
    // cancelled transition restore it without replacing/restarting the source.
    if (previous) this.stop(previous);
    this.onActive(voice.id);
  }

  setHidden(hidden) { for (const voice of this.voices) voice.source.setHidden?.(hidden); }

  clearHandoff() {
    if (this.timer !== null) this.clearTimer(this.timer);
    this.timer = null;
  }

  armHandoff() {
    this.clearHandoff();
    if (!this.pending || this.context.state !== 'running') return;
    this.timer = this.setTimer(() => {
      this.timer = null;
      this.flush();
      if (this.pending) this.armHandoff();
    }, Math.max(1, (this.pending.when - this.context.currentTime) * 1000));
    this.timer?.unref?.();
  }

  cancelTransition() {
    this.flush();
    if (!this.pending) return;
    const abandoned = this.pending.voice;
    this.pending = null;
    this.clearHandoff();
    this.stop(abandoned);
    abandoned.source.disconnect();
    abandoned.gain.disconnect();
    this.voices.delete(abandoned);
    if (this.active) this.ramp(this.active, 1, this.context.currentTime, .1);
  }

  change(buffer, meta, {fadeOut = 2, fadeIn = 2, origin = null, startFromBeginning = false} = {}) {
    this.cancelTransition();
    const now = this.context.currentTime;
    if (this.active?.id === meta.id) {
      return {id: meta.id, when: now, offset: this.position(), restarted: false};
    }
    const when = now + (this.active ? fadeOut : .02);
    const from = this.active ? {meta: this.active.meta, position: this.position(this.active, when)} : origin;
    // Title -> gameplay and the explicit opening handoff start at zero.
    // Regular club transitions enter the NEXT bar after fade-out completion.
    const offset = startFromBeginning ? 0 : nextBarOffset(from?.position ?? 0, from?.meta, meta);
    const source = buffer.url ? createMediaVoice(this.context, buffer, this.onError) : this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = true;
    // playbackRate and detune intentionally retain their native defaults (1/0).
    source.connect(gain);
    gain.connect(this.destination);
    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0, when);
    if (!buffer.url) gain.gain.linearRampToValueAtTime(1, when + fadeIn);
    const voice = {id: meta.id, meta, buffer, source, gain, when, offset,
      fade: {from: 0, to: 1, start: when, end: when + fadeIn}};
    if (buffer.url) {
      voice.fade = {from:0,to:0,start:when,end:when};
      source.onplaying = () => {
        if (voice.startedPlaying || voice.retiring) return;
        voice.startedPlaying = true;
        this.ramp(voice, 1, this.context.currentTime, fadeIn);
      };
    }
    this.voices.add(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      this.voices.delete(voice);
      if (this.active === voice && !this.pending) {
        this.active = null;
        this.onActive(null);
      }
    };
    if (this.active) this.ramp(this.active, 0, now, fadeOut);
    try { source.start(when, offset); }
    catch (error) {
      this.voices.delete(voice);
      source.disconnect(); gain.disconnect();
      if (this.active) this.ramp(this.active, 1, now, .1);
      throw error;
    }
    this.pending = {voice, when};
    this.armHandoff();
    return {id: meta.id, when, offset, fadeOut: this.active ? fadeOut : 0, fadeIn, restarted: true};
  }

  async silenceForLoading() {
    this.cancelTransition();
    const voice = this.active;
    if (!voice) return;
    if (this.context.state !== 'running') { this.dispose(); return; }
    const ended = voice.source.onended;
    await new Promise(resolve => {
      voice.source.onended = event => { ended?.(event); resolve(); };
      this.ramp(voice, 0, this.context.currentTime, .25);
      this.stop(voice, this.context.currentTime + .25);
    });
  }

  fadeOutBars(bars) {
    this.cancelTransition();
    const now = this.context.currentTime;
    const meta = this.active?.meta;
    const fade = meta ? bars * meta.beats_per_bar * 60 / meta.bpm : 0;
    if (this.active) {
      this.ramp(this.active, 0, now, fade);
      this.stop(this.active, now + fade);
    }
    return {id: null, when: now, fade};
  }

  dispose() {
    this.clearHandoff();
    this.active = this.pending = null;
    for (const voice of this.voices) {
      this.stop(voice);
      voice.source.disconnect();
      voice.gain.disconnect();
    }
    this.voices.clear();
  }
}
