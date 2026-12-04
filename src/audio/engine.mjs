import {SynthesisQueue} from './synthesis-queue.mjs';
import {soundtrack} from './manifest.mjs';
import {loadMediaTrack} from './media-track.mjs';
import {NativeMusicPlayer} from './native-player.mjs';
import {MusicDirector, musicTiming, resolveMusic, themes} from './music-state.mjs';

export const defaultAudioPreferences = {muted: false, master: .8, music: .5, ambience: .6, effects: .6};
export function createMusicContext(Context = globalThis.AudioContext || globalThis.webkitAudioContext) {
  return new Context({latencyHint: 'playback'});
}

const preferenceKey = 'milk-barons-audio-v1';
export function readAudioPreferences(storage) {
  try { return cleanPreferences(JSON.parse(storage?.getItem(preferenceKey) ?? 'null') ?? {}); }
  catch { return {...defaultAudioPreferences}; }
}
export function cleanPreferences(values) {
  const result = {...defaultAudioPreferences};
  for (const key of ['master', 'music', 'ambience', 'effects']) {
    if (Number.isFinite(values[key])) result[key] = Math.max(0, Math.min(1, values[key]));
  }
  if (typeof values.muted === 'boolean') result.muted = values.muted;
  return result;
}

export class GameAudio {
  constructor({contextFactory = createMusicContext,
    playerFactory = (context, destination, options) => new NativeMusicPlayer(context, destination, options),
    renderer = loadMediaTrack, storage, timing = {}, clock = () => performance.now() / 1000, onStatus = () => {}} = {}) {
    Object.assign(this, {contextFactory, playerFactory, renderer, storage, clock, onStatus});
    this.preferences = readAudioPreferences(storage);
    this.state = {mode: 'title', coins: 100};
    this.timing = {...musicTiming, ...timing};
    this.director = new MusicDirector(this.timing);
    this.cache = new Map();
    this.preloads = new Map();
    this.synthesis = new SynthesisQueue(renderer);
    this.revision = 0;
    this.pending = null;
    this.disposed = false;
    this.update({});
  }

  get status() {
    const active = this.player?.snapshot();
    const beat = active ? active.position * active.meta.bpm / 60 : 0;
    return {available: !this.error, context: this.context?.state ?? 'locked', desired: this.wanted?.id ?? null,
      audible: active?.id ?? null, scheduled: this.scheduled?.id ?? null, beat,
      bpm: active?.meta.bpm ?? 0, bar: active ? Math.floor(beat / active.meta.beats_per_bar) + 1 : 0,
      offset: this.scheduled?.offset ?? 0, preferences: {...this.preferences}, error: this.error ?? null};
  }

  notify() { this.onStatus(this.status); }

  update(patch, {startFromBeginning = false} = {}) {
    if (patch.mode) this.loadingOpening = false;
    if (this.disposed) return;
    this.player?.flush();
    this.state = {...this.state, ...patch};
    const next = this.director.update(this.state, this.clock(), this.context?.currentTime ?? this.clock());
    if (next) {
      this.wanted = startFromBeginning && next.id === themes.normal ? {...next, startFromBeginning: true} : next;
      if (this.player) this.transition(this.wanted);
    }
    return this.wanted;
  }

  prepare(id, {signal, priority = 0} = {}) {
    const cached = this.cache.get(id);
    if (cached && (!cached.url || cached.media)) return Promise.resolve(cached);
    if (cached) this.cache.delete(id);
    const existing = this.preloads.get(id);
    if (existing && !existing.controller.signal.aborted) {
      if (priority === 0) this.synthesis.promote(id);
      return existing.task;
    }
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, {once: true});
    if (signal?.aborted) abort();
    const entry = {controller};
    entry.task = this.synthesis.render(id, {signal: controller.signal, priority}).then(buffer => {
      if (!this.disposed && !controller.signal.aborted) this.remember(id, buffer);
      return buffer;
    }).finally(() => {
      signal?.removeEventListener('abort', abort);
      if (this.preloads.get(id) === entry) this.preloads.delete(id);
    });
    this.preloads.set(id, entry);
    return entry.task;
  }

  async preload(id) {
    if (this.preferences.muted || this.disposed) return;
    // Join demand generation, but never start speculative synthesis over music.
    if (!this.preloads.has(id) && (this.player?.active || this.player?.pending)) return;
    try { return await this.prepare(id, {priority: 1}); }
    catch { return undefined; }
  }

  remember(id, buffer) {
    this.cache.delete(id);
    while (this.cache.size >= 2) {
      const oldest = this.cache.keys().next().value;
      this.cache.get(oldest)?.release?.();
      this.cache.delete(oldest);
    }
    this.cache.set(id, buffer);
  }

  async unlock() {
    if (this.disposed || this.preferences.muted) return false;
    if (this.context?.state === 'closed') {
      this.recovery = this.loadingOpening ? null : this.player?.snapshot();
      this.player?.dispose();
      for (const channel of Object.values(this.channels ?? {})) channel.disconnect();
      this.context = this.player = this.channels = this.scheduled = null;
    }
    if (!this.initializing && !this.context) {
      this.initializing = this.initialize().finally(() => { this.initializing = null; });
    }
    // Invoke resume in this user gesture even if an earlier autoplay-blocked
    // initialization is still awaiting its own resume promise (e.g. Restart).
    try {
      const resume = this.context?.state === 'running' ? undefined : this.context?.resume();
      resume?.catch(() => {});
      await this.initializing;
      if (!this.context || !this.player) return false;
      await resume;
      this.player.setHidden(false);
      this.player.flush();
      this.player.armHandoff();
      this.error = null;
      if (!this.loadingOpening && !this.pending && this.scheduled?.id !== this.wanted?.id) this.transition(this.wanted);
      this.notify();
      return this.context.state === 'running';
    } catch {
      this.error = 'Audio could not start. Tap a control to retry.';
      this.notify();
      return false;
    }
  }

  async initialize() {
    let context;
    try {
      context = this.contextFactory();
      this.context = context;
      this.channels = Object.fromEntries(['master', 'music', 'ambience', 'gameplay', 'ui'].map(name => [name, context.createGain()]));
      this.channels.master.connect(context.destination);
      for (const name of ['music', 'ambience', 'gameplay', 'ui']) this.channels[name].connect(this.channels.master);
      this.applyPreferences();
      await context.resume();
      if (this.disposed) { await context.close(); return; }
      this.player = this.playerFactory(context, this.channels.music, {onError: () => {
        this.scheduled = null;
        this.error = 'Tap a control to retry music.';
        this.notify();
      }, onActive: id => {
        if (id === this.wanted?.id && this.wanted.priority >= 5) this.director.since = this.clock();
        this.notify();
      }});
      context.onstatechange = () => this.notify();
      this.transition(this.wanted);
    } catch (error) {
      this.player?.dispose();
      for (const channel of Object.values(this.channels ?? {})) channel.disconnect();
      await context?.close().catch(() => {});
      this.context = this.player = this.channels = null;
      this.error = 'Audio is unavailable. The game remains playable.';
      this.notify();
      throw error;
    }
  }

  beginNewGame() {
    this.recovery = null;
    this.director = new MusicDirector(this.timing);
    this.state = {mode:'gameplay', coins:100, intervention:'elias', dialogue:null, visibleZones:{}};
    this.wanted = resolveMusic(this.state);
    this.loadingOpening = true;
    this.revision++;
    this.pending?.abort();
    this.pending = null;
    this.player?.cancelTransition();
    this.scheduled = null;
    this.error = null;
  }

  endOpeningDialogue() {
    this.director.clearCharacterTail();
    this.update({dialogue:null, intervention:null}, {startFromBeginning:true});
  }

  async prepareOpening() {
    this.loadingOpening = true;
    // Never hold game startup behind a blocked autoplay/resume promise.
    if (this.preferences.muted || this.context?.state !== 'running') return;
    await this.initializing;
    if (!this.player || this.disposed) return;
    this.revision++;
    this.pending?.abort();
    this.pending = null;
    await this.player.silenceForLoading();
    try { await this.prepare('outstanding_debts'); }
    catch { /* Music failure must not prevent New Game. */ }
  }

  async transition(cue) {
    if (!cue || !this.player || this.disposed || this.context?.state === 'closed') return;
    const revision = ++this.revision;
    this.pending?.abort();
    this.pending = null;
    this.player.cancelTransition();
    if (!cue.id) {
      this.scheduled = this.player.fadeOutBars(this.timing.gameOverBars);
      return;
    }
    const controller = new AbortController();
    this.pending = controller;
    try {
      let buffer = this.cache.get(cue.id);
      if (buffer?.url && !buffer.media) { this.cache.delete(cue.id); buffer = null; }
      if (!buffer) {
        buffer = await this.prepare(cue.id, {signal: controller.signal});
        if (!buffer) throw new Error('Missing soundtrack arrangement');
        if (revision !== this.revision || this.disposed) return;
        this.remember(cue.id, buffer);
      }
      if (revision !== this.revision || this.disposed) return;
      const meta = soundtrack.find(track => track.id === cue.id);
      this.scheduled = this.player.change(buffer, meta, {
        fadeOut: this.timing.fadeOut, fadeIn: this.timing.fadeIn, origin: this.recovery, startFromBeginning: cue.startFromBeginning === true
      });
      // Consume only this transition's opening instruction, never a later cue.
      if (cue.startFromBeginning && this.wanted === cue) this.wanted = {id: cue.id, priority: cue.priority};
      this.recovery = null;
      this.error = null;
      this.notify();
    } catch (error) {
      if (error.name !== 'AbortError' && revision === this.revision) {
        this.error = 'Music could not load. The game remains playable.';
        this.notify();
      }
    } finally {
      if (this.pending === controller) this.pending = null;
    }
  }

  applyPreferences() {
    if (!this.channels || !this.context) return;
    const p = this.preferences, time = this.context.currentTime;
    for (const [name, value] of Object.entries({master: p.muted ? 0 : p.master,
      music: p.music, ambience: p.ambience, gameplay: p.effects, ui: p.effects})) {
      this.channels[name].gain.setTargetAtTime(value, time, .025);
    }
  }

  setPreferences(patch) {
    this.preferences = cleanPreferences({...this.preferences, ...patch});
    try { this.storage?.setItem(preferenceKey, JSON.stringify(this.preferences)); } catch { /* Private/full storage. */ }
    this.applyPreferences();
    this.notify();
    return this.preferences;
  }

  async setHidden(hidden) {
    if (!this.context) return;
    try {
      if (hidden) { this.player?.setHidden(true); this.player?.clearHandoff(); await this.context.suspend(); }
      else if (!this.preferences.muted) await this.unlock();
    } catch { this.error = 'Tap a control to resume audio.'; this.notify(); }
  }

  async playEffect(url, channel = 'gameplay') {
    if (!this.context || this.preferences.muted || !this.channels[channel]) return;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
      if (this.disposed) return;
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.connect(this.channels[channel]);
      source.onended = () => source.disconnect();
      source.start();
    } catch { /* Missing SFX must never affect dialogue. */ }
  }

  async dispose() {
    this.disposed = true;
    this.revision++;
    this.pending?.abort();
    this.pending = null;
    for (const preload of this.preloads.values()) preload.controller.abort();
    this.preloads.clear();
    this.synthesis.dispose();
    for (const track of this.cache.values()) track.release?.();
    this.cache.clear();
    this.player?.dispose();
    for (const channel of Object.values(this.channels ?? {})) channel.disconnect();
    await this.context?.close().catch(() => {});
  }
}
