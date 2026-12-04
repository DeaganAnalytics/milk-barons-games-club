import {soundtrack} from './manifest.mjs';
export function releaseMedia(media) { media.pause(); media.removeAttribute('src'); media.load(); }
// Browser-managed compressed buffering: no whole-track AudioBuffer or synthesis.
export async function loadMediaTrack(id, {signal, audioFactory = () => new Audio(), timeout = 10000} = {}) {
  const meta = soundtrack.find(track => track.id === id);
  if (!meta) throw new Error('Unknown soundtrack arrangement: ' + id);
  const asset = new URL('../../assets/music/' + id + '.mp3', import.meta.url);
  const revision = new URL(import.meta.url).searchParams.get('v');
  if (revision) asset.searchParams.set('v', revision);
  const url = asset.href;
  const media = audioFactory(); media.preload = 'auto'; media.loop = true;
  try {
    await new Promise((resolve, reject) => {
      const done = error => {
        clearTimeout(timer); media.removeEventListener('canplay', ready); media.removeEventListener('error', failed);
        signal?.removeEventListener('abort', aborted); error ? reject(error) : resolve();
      };
      const ready = () => done();
      const failed = () => done(new Error('Music file could not load: ' + id));
      const aborted = () => done(new DOMException('Music loading cancelled', 'AbortError'));
      const timer = setTimeout(failed, timeout);
      media.addEventListener('canplay', ready); media.addEventListener('error', failed);
      signal?.addEventListener('abort', aborted, {once:true});
      if (signal?.aborted) { aborted(); return; }
      media.src = url; media.load(); if (media.readyState >= 3) ready();
    });
    return {url, duration:meta.loop_seconds, media, release() { if (this.media) { releaseMedia(this.media); this.media = null; } }};
  } catch (error) { releaseMedia(media); throw error; }
}
export function createMediaVoice(context, track, onError) {
  const media = track.media ?? new Audio(track.url); track.media = null;
  media.loop = true; media.preload = 'auto';
  const node = context.createMediaElementSource(media);
  let startTimer, stopTimer, stopped = false, started = false, hidden = false;
  const source = {
    media, playbackRate:{value:1}, detune:{value:0},
    connect: target => node.connect(target), disconnect() { node.disconnect(); },
    start(when, offset) { media.currentTime = offset; startTimer = setTimeout(() => { started = true; source.resume(); }, Math.max(0,(when-context.currentTime)*1000)); },
    resume() { if (!stopped && started && !hidden && media.paused) media.play().catch(error => { if (!stopped) { onError?.(error); source.stop(); } }); },
    setHidden(value) { hidden = value; if (value) media.pause(); else source.resume(); },
    stop(when = context.currentTime) {
      clearTimeout(stopTimer);
      if (when > context.currentTime) { stopTimer = setTimeout(() => source.stop(), (when-context.currentTime)*1000); return; }
      if (stopped) return;
      stopped = true; clearTimeout(startTimer); clearTimeout(stopTimer);
      media.onplaying = media.onerror = null; releaseMedia(media); source.onended?.();
    }
  };
  media.onplaying = () => source.onplaying?.();
  media.onerror = () => { if (!stopped) { onError?.(new Error('Music playback failed')); source.stop(); } };
  return source;
}
