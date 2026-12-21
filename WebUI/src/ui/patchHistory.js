export function createD70PatchHistory(bridge, { onRestored, onStatus } = {}) {
  const undoStack = [], redoStack = [];
  let lastSnap = bridge.getStateJson?.() || '';
  let restoring = false;

  const emitStatus = () => onStatus?.({ canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 });
  const unsub = bridge.onStateChange?.(() => {
    if (restoring) return;
    const cur = bridge.getStateJson?.() || '';
    if (cur && cur !== lastSnap) {
      if (lastSnap) undoStack.push(lastSnap);
      if (undoStack.length > 40) undoStack.shift();
      redoStack.length = 0;
      lastSnap = cur;
      emitStatus();
    }
  });

  const applySnap = async (snap) => {
    if (!snap) return;
    restoring = true;
    try { await bridge.setStateJson?.(snap); lastSnap = snap; onRestored?.(); }
    finally { restoring = false; emitStatus(); }
  };

  return {
    undo: () => { if (!undoStack.length) return; const prev = undoStack.pop(); if (lastSnap) redoStack.push(lastSnap); void applySnap(prev); },
    redo: () => { if (!redoStack.length) return; const next = redoStack.pop(); if (lastSnap) undoStack.push(lastSnap); void applySnap(next); },
    destroy: () => { unsub?.(); undoStack.length = 0; redoStack.length = 0; },
  };
}

export function createD70CompareController(bridge, displayBus) {
  let savedA = null, activeB = false;
  return {
    toggle: (btn) => {
      if (!activeB) { savedA = bridge.getStateJson?.() || ''; activeB = true; }
      else if (savedA) { void bridge.setStateJson?.(savedA); activeB = false; }
      if (btn) btn.setAttribute('aria-pressed', String(activeB));
      displayBus?.showNotice?.('Compare', activeB ? 'Buffer B' : 'Buffer A');
    },
  };
}

export function randomizeD70Patch(bridge, displayBus) {
  const cut = Math.round(400 + Math.random() * 14000);
  const res = Math.round(Math.random() * 75) / 100;
  bridge.setParam?.('p1.cutoffHz', cut);
  bridge.setParam?.('p1.resonance', res);
  bridge.setParam?.('chorus.mix', Math.round(Math.random() * 65) / 100);
  bridge.setParam?.('reverb.mix', Math.round(Math.random() * 65) / 100);
  displayBus?.showNotice?.('Randomize', `TVF ${cut}Hz`);
}
