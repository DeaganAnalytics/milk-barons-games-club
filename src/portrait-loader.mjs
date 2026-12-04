// Reserve one slot for the portrait the player is waiting to see.
export function createPortraitLoader(load = (url, priority, setPromotion) => {
  const image = new Image();
  image.fetchPriority = priority === 0 ? 'high' : priority === 1 ? 'auto' : 'low';
  setPromotion(() => { image.fetchPriority = 'high'; });
  image.src = url;
  return image.decode().then(() => image);
}, {maxBytes = 32 * 1024 * 1024, maxEntries = 32} = {}) {
  const entries = new Map();
  const pending = [];
  let active = 0;
  let disposed = false;
  let displayed;
  function trim() {
    let bytes = [...entries.values()].reduce((sum, entry) => sum + (entry.bytes ?? 0), 0);
    for (const [url, entry] of entries) {
      if (bytes <= maxBytes && entries.size <= maxEntries) break;
      if (!entry.image && !entry.failed || url === displayed) continue;
      bytes -= entry.bytes ?? 0;
      entries.delete(url);
    }
  }

  function pump() {
    if(disposed)return;
    pending.sort((a, b) => a.priority - b.priority);
    while (pending.length && active < (pending[0].priority <= 1 ? 5 - pending[0].priority : 2)) {
      const entry = pending.shift();
      active++;
      entry.started = true;
      load(entry.url, entry.priority, promote => { entry.promote = promote; }).then(image => {
        if(disposed){image.removeAttribute?.('src');return;}
        entry.image = image;
        entry.bytes = (image.naturalWidth ?? 512) * (image.naturalHeight ?? 512) * 4;
        for (const ready of entry.callbacks) ready();
      }, () => {
        entry.failed = true;
      }).finally(() => {
        entry.callbacks.length = 0;
        entry.promote = null;
        active--;
        trim();
        pump();
      });
    }
  }

  function request(url, priority, ready) {
    if(disposed)return;
    if (priority === 0 && ready) displayed = url;
    let entry = entries.get(url);
    if (entry) { entries.delete(url); entries.set(url, entry); }
    if (entry?.image) {
      ready?.();
      trim();
      return;
    }
    if (entry?.failed && priority !== 0) return;
    if (!entry || entry.failed) {
      entry = {url, priority, callbacks: []};
      entries.set(url, entry);
      pending.push(entry);
    } else if (!entry.started) {
      entry.priority = Math.min(priority, entry.priority);
    } else if (priority === 0) {
      entry.promote?.();
    }
    if (ready) entry.callbacks.push(ready);
    pump();
  }
  request.dispose = () => {
    disposed=true; pending.length=0;
    for(const entry of entries.values()){entry.image?.removeAttribute?.('src');entry.callbacks.length=0;}
    entries.clear();
  };
  return request;
}
