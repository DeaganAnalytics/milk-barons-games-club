// Reserve one slot for the portrait the player is waiting to see.
export function createPortraitLoader(load = (url, priority, setPromotion) => {
  const image = new Image();
  image.fetchPriority = priority === 0 ? 'high' : priority === 1 ? 'auto' : 'low';
  setPromotion(() => { image.fetchPriority = 'high'; });
  image.src = url;
  return image.decode().then(() => image);
}) {
  const entries = new Map();
  const pending = [];
  let active = 0;

  function pump() {
    pending.sort((a, b) => a.priority - b.priority);
    while (pending.length && active < (pending[0].priority <= 1 ? 5 - pending[0].priority : 2)) {
      const entry = pending.shift();
      active++;
      entry.started = true;
      load(entry.url, entry.priority, promote => { entry.promote = promote; }).then(image => {
        entry.image = image;
        for (const ready of entry.callbacks) ready();
      }, () => {
        entry.failed = true;
      }).finally(() => {
        entry.callbacks.length = 0;
        entry.promote = null;
        active--;
        pump();
      });
    }
  }

  return function request(url, priority, ready) {
    let entry = entries.get(url);
    if (entry?.image) {
      ready?.();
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
  };
}
