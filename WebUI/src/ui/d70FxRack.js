import { FxFaceplateModal } from '@abdsynths/shared/components/FxFaceplates/FxFaceplateModal.js';
import { FxRackChassisPanel } from '@abdsynths/shared/components/MultiBusFxRack/FxRackChassisPanel.js';
import { MultiBusFxRackModal } from '@abdsynths/shared/components/multiBusFxRackModal.js';

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

const D70_BAYS = [
  { algoId: 'roland_jv_chorus', engine: 15, name: 'Roland D-70 Stereo Chorus', enKey: 'chorus.enabled', mixKey: 'chorus.mix', p1Key: 'chorus.mode', p2Key: 'chorus.rate', p1Scale: 7 },
  { algoId: 'roland_jv_reverb', engine: 11, name: 'Roland D-70 Digital Reverb', enKey: 'reverb.enabled', mixKey: 'reverb.mix', p1Key: 'reverb.program', p2Key: 'reverb.mix', p1Scale: 7 },
  { algoId: 'roland_dac_32k', engine: 95, name: 'Roland DAC 32kHz (PCM54HP)', enKey: 'dac32k.enabled', mixKey: 'dac32k.enabled', p1Key: 'dac32k.enabled', p2Key: 'dac32k.enabled', p1Scale: 1 },
];

export function createD70FxRackController(bridge, getLocale) {
  let panel = null, faceplate = null, topoModal = null;
  const savedMix = [0.25, 0.28, 1.0];
  const num = (k, def = 0) => { const v = Number(bridge.getParam?.(k)); return Number.isFinite(v) ? v : def; };

  const readSlots = () => D70_BAYS.map((b, i) => {
    const enabled = num(b.enKey, 1) >= 0.5;
    const mix = b.mixKey === b.enKey ? (enabled ? 1 : 0) : clamp01(num(b.mixKey, savedMix[i]));
    return {
      slot: i, engine: b.engine, algoId: b.algoId, name: b.name, bypass: !enabled, mix,
      p1: clamp01(num(b.p1Key, 0) / (b.p1Scale || 1)), p2: clamp01(num(b.p2Key, 0.5)), chainTarget: -1, params: {},
    };
  });

  function buildFaceplateBridge(bayIdx, b) {
    const readNorm = (key) => {
      if (bayIdx === 0) {
        if (key === 'chorusType' || key === 'mode') return clamp01(num('chorus.mode', 0) / 7);
        if (key === 'rate') return clamp01(num('chorus.rate', 0.35));
        if (key === 'depth') return clamp01(num('chorus.depth', 0.45));
        return clamp01(num('chorus.mix', 0.25));
      }
      if (bayIdx === 1) {
        if (key === 'program' || key === 'revMode') return clamp01(num('reverb.program', 2) / 7);
        return clamp01(num('reverb.mix', 0.28));
      }
      if (key === 'dacRate') return 0.60;
      if (key === 'reconCutoff') return 0.64;
      return num('dac32k.enabled', 1) >= 0.5 ? 1 : 0;
    };
    const writeNorm = (key, val) => {
      const n = clamp01(val);
      if (bayIdx === 0) {
        if (key === 'chorusType' || key === 'mode') bridge.setParam?.('chorus.mode', Math.round(n * 7));
        else if (key === 'rate') bridge.setParam?.('chorus.rate', n);
        else if (key === 'depth') bridge.setParam?.('chorus.depth', n);
        else if (key === 'mix' || key === 'level') { bridge.setParam?.('chorus.enabled', n > 0.001 ? 1 : 0); bridge.setParam?.('chorus.mix', n); }
      } else if (bayIdx === 1) {
        if (key === 'program' || key === 'revMode') bridge.setParam?.('reverb.program', Math.round(n * 7));
        else if (key === 'mix' || key === 'level') { bridge.setParam?.('reverb.enabled', n > 0.001 ? 1 : 0); bridge.setParam?.('reverb.mix', n); }
      } else if (key === 'mix') {
        bridge.setParam?.('dac32k.enabled', n >= 0.5 ? 1 : 0);
      }
    };
    return {
      getDescriptor: () => ({ algoId: b.algoId, name: b.name }),
      getSlotAlgoId: () => b.algoId,
      getParam: readNorm, setParam: writeNorm,
      getSlotParam: (_idx, key) => readNorm(key), setSlotParam: (_idx, key, val) => writeNorm(key, val),
      isBypassed: () => num(b.enKey, 1) < 0.5,
      muteSendBus: (_idx, muted) => toggleBypass(bayIdx, muted),
    };
  }

  const toggleBypass = (bayIdx, nextBypass) => {
    const b = D70_BAYS[bayIdx];
    if (!b) return;
    bridge.setParam?.(b.enKey, nextBypass ? 0 : 1);
    sync();
  };

  const openFaceplate = (bayIdx) => {
    const b = D70_BAYS[bayIdx];
    if (!b) return;
    if (!faceplate) faceplate = new FxFaceplateModal({ locale: getLocale() });
    faceplate.open(bayIdx, b.algoId, b.name, buildFaceplateBridge(bayIdx, b));
  };

  const openTopology = () => {
    if (!topoModal) {
      topoModal = new MultiBusFxRackModal({
        inputMode: 'single', enableSidechainConfig: false, locale: getLocale(),
        initialTopology: 0, initialSendTargets: [0, 1, 2, -1],
        getRackSlots: readSlots, onOpenFaceplate: openFaceplate,
        bridge: { setTopology: () => {}, setBusMute: (i, m) => toggleBypass(i, m) },
      });
    }
    topoModal.toggle();
  };

  function mount(hostEl) {
    if (!hostEl) return;
    panel = new FxRackChassisPanel(hostEl, {
      orientation: 'horizontal', slotCount: 3, collapsible: true, initialCollapsed: true,
      collapsedLabel: 'ROLAND D-70 CHORUS / REVERB / DAC 32KHZ',
      inputMode: 'single', lockedSlots: true, showTopology: true, locale: getLocale(),
      getSlots: readSlots, onOpenTopology: openTopology, onOpenFaceplate: openFaceplate, onToggleBypass: toggleBypass,
      onMixChange: (bayIdx, mix01) => {
        const b = D70_BAYS[bayIdx];
        if (!b) return;
        const m = clamp01(mix01);
        if (b.mixKey === b.enKey) bridge.setParam?.(b.enKey, m >= 0.5 ? 1 : 0);
        else { if (m > 0.01) savedMix[bayIdx] = m; bridge.setParam?.(b.enKey, 1); bridge.setParam?.(b.mixKey, m); }
      },
    });
  }

  function sync() { panel?.setSlots?.(readSlots()); }
  return {
    mount, sync, openTopology,
    toggle: () => panel?.toggleCollapsed?.(),
    setLocale: (loc) => { panel?.setLocale?.(loc); faceplate?.setLocale?.(loc); topoModal?.setLocale?.(loc); },
    destroy: () => { faceplate?.destroy?.(); faceplate = null; topoModal?.destroy?.(); topoModal = null; panel?.destroy?.(); panel = null; },
  };
}
