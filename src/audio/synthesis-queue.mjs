// Rendering whole arrangements allocates large PCM buffers. Keep foreground and
// idle synthesis on one lane, so several renderers cannot contend with playback.
export class SynthesisQueue {
  constructor(renderer) {
    this.renderer = renderer;
    this.waiting = [];
    this.active = null;
    this.closed = false;
  }

  render(id, {signal, priority = 0} = {}) {
    if (this.closed || signal?.aborted) return Promise.reject(new DOMException('Synthesis cancelled', 'AbortError'));
    let resolve, reject;
    const task = new Promise((yes, no) => { resolve = yes; reject = no; });
    const job = {id, priority, signal, resolve, reject, controller: new AbortController(), started: false};
    job.abort = () => {
      job.controller.abort();
      if (!job.started) {
        this.waiting = this.waiting.filter(item => item !== job);
        signal?.removeEventListener('abort', job.abort);
        reject(new DOMException('Synthesis cancelled', 'AbortError'));
      }
    };
    signal?.addEventListener('abort', job.abort, {once: true});
    this.waiting.push(job);
    this.drain();
    return task;
  }

  promote(id) {
    for (const job of this.waiting) if (job.id === id) job.priority = 0;
  }

  drain() {
    if (this.active || this.closed || !this.waiting.length) return;
    this.waiting.sort((a, b) => a.priority - b.priority);
    const job = this.waiting.shift();
    this.active = job;
    job.started = true;
    (async () => {
      try {
        if (job.controller.signal.aborted) throw new DOMException('Synthesis cancelled', 'AbortError');
        const result = await this.renderer(job.id, {signal: job.controller.signal});
        if (job.controller.signal.aborted) throw new DOMException('Synthesis cancelled', 'AbortError');
        job.resolve(result);
      } catch (error) { job.reject(error); }
      finally {
        job.signal?.removeEventListener('abort', job.abort);
        this.active = null;
        this.drain();
      }
    })();
  }

  dispose() {
    this.closed = true;
    for (const job of [...this.waiting]) job.abort();
    this.waiting = [];
    this.active?.controller.abort();
  }
}
