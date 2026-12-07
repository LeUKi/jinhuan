/**
 * Optional host adapter. This file is NOT a community submission asset.
 * It owns only compiled CSS animations named skin-dekaranger-oath-<kind>-*
 * whose direct effect target has the corresponding cskin-<kind>-dekaranger-oath class.
 * Install once per Document (including each independent preview/popup Document).
 * Phase-sensitive CSS must use the same duration, direction and delay (20s/normal/0s for this skin).
 * destroy() disconnects the adapter without resetting the currently rendered frames.
 */
const installations = new WeakMap();
const kinds = ['bubble', 'title', 'badge', 'reply', 'frame'];
const selector = kinds.map(kind => `.cskin-${kind}-dekaranger-oath`).join(',');
const animationPattern = /^skin-dekaranger-oath-(bubble|title|badge|reply|frame)-/;

export function installDekarangerSync({ root = document } = {}) {
  if (installations.has(root)) return installations.get(root);
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  const win = doc?.defaultView;
  if (!win || !doc.timeline || typeof doc.getAnimations !== 'function') {
    throw new Error('Dekaranger sync needs a live Document with Web Animations support.');
  }
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const managed = new Map();
  let disposed = false, scheduled = false, refreshing = false, manualPaused = false, pageAway = false;
  let phase = 0, lastTime = Number(doc.timeline.currentTime) || 0, revision = 0;
  const autoPaused = () => pageAway || doc.hidden || reduced.matches ||
    doc.documentElement.dataset.bubbleMotion === 'pause' ||
    doc.documentElement.dataset.pageHidden === 'true';
  let stopped = autoPaused();

  function clock() {
    const raw = doc.timeline.currentTime;
    const stamp = typeof raw === 'number' && Number.isFinite(raw) ? raw : lastTime;
    if (!stopped) phase += Math.max(0, stamp - lastTime);
    lastTime = stamp;
    stopped = manualPaused || autoPaused();
    return { phase, stamp, stopped };
  }

  function owned(animation) {
    const kind = animationPattern.exec(animation.animationName || '')?.[1];
    if (!kind) return false;
    const target = animation.effect?.target;
    // CSS animations on pseudo-elements normally target their originating Element.
    const el = target?.nodeType === 1 ? target : target?.element;
    return !!el?.isConnected && el.ownerDocument === doc &&
      (root === doc || root === el || root.contains(el)) &&
      el.classList.contains(`cskin-${kind}-dekaranger-oath`);
  }

  function schedule() {
    if (disposed || scheduled) return;
    scheduled = true;
    // MutationObserver + a microtask + getAnimations() resolves new styles before paint.
    win.queueMicrotask(() => { scheduled = false; refresh(); });
  }

  function refresh() {
    if (disposed || refreshing) return phase;
    refreshing = true;
    try {
      const state = clock();
      const mode = reduced.matches ? 'reduced' : state.stopped ? 'paused' : 'running';
      const holdTime = reduced.matches ? 0 : state.phase;
      const epoch = state.stamp - state.phase;
      const current = new Set(doc.getAnimations().filter(owned));
      for (const animation of managed.keys()) if (!current.has(animation)) managed.delete(animation);
      for (const animation of current) {
        const previous = managed.get(animation);
        const changed = !previous || previous.mode !== mode || previous.revision !== revision;
        if (mode === 'running') {
          if (changed || animation.playState !== 'running' || animation.playbackRate !== 1 ||
              typeof animation.startTime !== 'number' || Math.abs(animation.startTime - epoch) > 0.5) {
            animation.playbackRate = 1;
            animation.play();
            // A common DocumentTimeline epoch also aligns elements inserted much later.
            animation.startTime = epoch;
          }
        } else if (changed || animation.playState !== 'paused' ||
                   typeof animation.currentTime !== 'number' || Math.abs(animation.currentTime - holdTime) > 0.5) {
          animation.pause();
          animation.currentTime = holdTime;
        }
        managed.set(animation, { mode, revision });
        if (!previous) animation.ready?.then(schedule, () => {});
      }
      return state.phase;
    } finally { refreshing = false; }
  }

  const hasSkin = node => node.nodeType === 1 &&
    (node.matches(selector) || !!node.querySelector(selector));
  const isStyle = node => node.nodeType === 1 &&
    (node.matches('style,link[rel~="stylesheet"]') || !!node.querySelector('style,link[rel~="stylesheet"]'));
  const observer = new win.MutationObserver(records => {
    if (records.some(record => {
      if (record.type === 'attributes') {
        return record.target === doc.documentElement || record.target.matches?.(selector) ||
          (record.oldValue || '').includes('-dekaranger-oath');
      }
      if (record.target.nodeType === 1 && record.target.matches('style')) return true;
      if (record.type === 'characterData') return record.target.parentElement?.matches('style');
      return [...record.addedNodes, ...record.removedNodes].some(node => hasSkin(node) || isStyle(node));
    })) schedule();
  });
  observer.observe(doc.documentElement, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeOldValue: true,
    attributeFilter: ['class', 'data-bubble-motion', 'data-page-hidden', 'data-theme']
  });
  const onAnimation = event => {
    if (animationPattern.test(event.animationName || '')) schedule();
  };
  const onLoad = event => {
    if (event.target?.matches?.('link[rel~="stylesheet"]')) refresh();
  };
  const onState = () => refresh();
  const onPageHide = () => { clock(); pageAway = true; refresh(); };
  const onPageShow = () => { pageAway = false; refresh(); };
  doc.addEventListener('animationstart', onAnimation, true);
  doc.addEventListener('animationcancel', onAnimation, true);
  doc.addEventListener('load', onLoad, true);
  doc.addEventListener('visibilitychange', onState);
  win.addEventListener('pageshow', onPageShow);
  win.addEventListener('pagehide', onPageHide);
  if (reduced.addEventListener) reduced.addEventListener('change', onState);
  else reduced.addListener(onState);

  const api = {
    refresh,
    now() { return disposed ? phase : clock().phase; },
    pause() { if (disposed) return phase; clock(); manualPaused = true; return refresh(); },
    resume() { if (disposed) return phase; clock(); manualPaused = false; return refresh(); },
    seek(ms) {
      if (!Number.isFinite(ms) || ms < 0) throw new TypeError('seek(ms) requires a finite non-negative number.');
      if (disposed) return phase;
      clock(); phase = ms; revision++; return refresh();
    },
    destroy() {
      if (disposed) return;
      clock(); disposed = true; observer.disconnect(); managed.clear(); installations.delete(root);
      doc.removeEventListener('animationstart', onAnimation, true);
      doc.removeEventListener('animationcancel', onAnimation, true);
      doc.removeEventListener('load', onLoad, true);
      doc.removeEventListener('visibilitychange', onState);
      win.removeEventListener('pageshow', onPageShow);
      win.removeEventListener('pagehide', onPageHide);
      if (reduced.removeEventListener) reduced.removeEventListener('change', onState);
      else reduced.removeListener(onState);
    }
  };
  installations.set(root, api);
  refresh();
  return api;
}
