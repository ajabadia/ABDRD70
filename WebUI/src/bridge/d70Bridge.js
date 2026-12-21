import { BaseWasmAudioBridge, createWebViewBridgeClient, detectHostKind } from '@abdsynths/shared/utils';
import {
  buildDefaultRomplerFlatState, extractRomplerPatchMeta, flattenRomplerStateJson,
} from '@abdsynths/shared/components/SynthEngines/StructuredRompler/romplerStateFlatten.js';
import { D70_FACTORY_PRESETS, D70_PARAM_INDEX } from './d70Presets.js';

const FX_DEFAULTS = {
  'chorus.enabled': 1, 'chorus.mode': 0, 'chorus.rate': 0.35, 'chorus.depth': 0.45, 'chorus.mix': 0.25,
  'reverb.enabled': 1, 'reverb.program': 2, 'reverb.mix': 0.28, 'dac32k.enabled': 1,
};
const FX_KEYS = Object.keys(FX_DEFAULTS);

export function createD70Bridge() {
  const win = typeof window !== 'undefined' ? window : null;
  const isNative = detectHostKind(win) !== 'wasm';
  const state = { ...buildDefaultRomplerFlatState({ filterModel: 1, filterCutoffHz: 14000 }), ...FX_DEFAULTS };
  const listeners = new Set(), telListeners = new Set(), audioListeners = new Set(), midiListeners = new Set();
  let presetIndex = 0, presetName = D70_FACTORY_PRESETS[0], lastStateJson = '', routeMode = 'INT';
  let patchMeta = { presetName, isDrumKit: false, partials: [], populatedDrumNotes: [] };
  let factoryMeta = D70_FACTORY_PRESETS.map((name, index) => ({ index, name, category: 0 }));

  const wasm = !isNative ? new BaseWasmAudioBridge({
    processorName: 'd70-wasm-processor',
    workletUrls: ['/wasm/d70Worklet.js', './wasm/d70Worklet.js'],
    wasmUrls: ['/wasm/abdrd70_dsp.wasm', './wasm/abdrd70_dsp.wasm'],
  }) : null;
  const client = createWebViewBridgeClient({ wasmBridge: wasm });
  const rpc = (method, args = {}) => (isNative && win?.__ABD_BRIDGE__?.call ? win.__ABD_BRIDGE__.call(method, args) : client?.call?.(method, args));
  const emit = (meta) => { const snap = { ...state, presetIndex, presetName }; listeners.forEach((fn) => fn(snap, meta)); };

  const applyJson = (raw) => {
    try {
      const str = typeof raw === 'string' ? raw : JSON.stringify(raw);
      if (!str || str === '{}') return;
      const parsed = JSON.parse(str);
      if (!parsed || typeof parsed !== 'object') return;
      lastStateJson = str;
      const flat = flattenRomplerStateJson(str, 'd70_synth');
      Object.entries(flat).forEach(([k, v]) => { if (typeof v === 'number' && Number.isFinite(v)) state[k] = v; });
      if (Array.isArray(parsed.fx)) FX_KEYS.forEach((k, i) => { const v = Number(parsed.fx[i]); if (Number.isFinite(v)) state[k] = v; });
      const meta = extractRomplerPatchMeta(str);
      if (meta?.partials?.length || meta?.populatedDrumNotes?.length) patchMeta = meta;
      if (parsed.presetName) presetName = String(parsed.presetName);
      emit();
    } catch {}
  };

  if (wasm) {
    wasm.onMessage?.((msg) => {
      if (msg?.type === 'WASM_READY') {
        audioListeners.forEach((fn) => fn('ready', 'WASM 48kHz'));
        wasm.post({ type: 'GET_STATE_JSON' });
        if (typeof fetch === 'function') {
          void fetch('./banks/Roland_D70_V110.abdbank')
            .then((r) => (r?.ok ? r.arrayBuffer() : fetch('/banks/Roland_D70_V110.abdbank').then((r2) => (r2?.ok ? r2.arrayBuffer() : null))))
            .then((buf) => { if (buf?.byteLength) { wasm.post({ type: 'MOUNT_BANK', binary: buf }); wasm.post({ type: 'RAW_MIDI', bytes: [0xc0, presetIndex & 0x7f] }); wasm.post({ type: 'GET_STATE_JSON' }); } })
            .catch(() => {});
        }
      } else if (msg?.type === 'STATE_JSON' && msg.stateJson) applyJson(msg.stateJson);
      else if (msg?.type === 'TELEMETRY') telListeners.forEach((fn) => fn(msg));
    });
  } else if (isNative) {
    void Promise.resolve(rpc('getState', {})).then(applyJson).catch(() => {});
    void Promise.resolve(rpc('getFactoryPresetMeta', {})).then((r) => {
      const arr = typeof r === 'string' ? JSON.parse(r) : r;
      if (Array.isArray(arr) && arr.length) factoryMeta = arr;
    }).catch(() => {});
  }

  return {
    isNative,
    getDescriptor: () => ({ typeId: 'd70_synth', displayName: 'ABDRD70 (Roland D-70 Super LA)', supportsDrumMode: true, supportsBankArchives: true }),
    initAudio: async () => {
      if (isNative) { audioListeners.forEach((fn) => fn('ready', 'Native')); return true; }
      if (wasm && !wasm.isReady) { await wasm.initAudio(); audioListeners.forEach((fn) => fn('ready', 'WASM 48kHz')); }
      return true;
    },
    getState: () => ({ ...state, presetIndex, presetName }),
    getStateJson: () => lastStateJson || JSON.stringify({ params: state, fx: FX_KEYS.map((k) => state[k]), presetName }),
    setStateJson: async (jsonText) => {
      const str = typeof jsonText === 'string' ? jsonText : JSON.stringify(jsonText);
      applyJson(str);
      if (isNative) await rpc('setStateJson', { stateJson: str });
      else if (wasm) wasm.post({ type: 'SET_STATE_JSON', stateJson: str });
    },
    getPatchMeta: () => patchMeta,
    getParam: (k) => state[k] ?? 0,
    setParam: (k, v) => {
      const num = Number(v);
      if (!Number.isFinite(num)) return;
      state[k] = num;
      if (isNative) void rpc('setParamByKey', { key: k, value: num });
      else if (wasm) {
        const idx = D70_PARAM_INDEX[k];
        if (Number.isInteger(idx)) wasm.post({ type: 'SET_PARAM_INDEX', index: idx, value: num });
        else wasm.post({ type: 'SET_PARAM_KEY', key: k, value: num });
      }
      emit({ key: k, value: num });
    },
    getPresetIndex: () => presetIndex,
    getPresetName: () => presetName,
    listFactoryPresets: () => factoryMeta.map((m) => m.name),
    getFactoryPresetMeta: () => factoryMeta.slice(),
    refreshNativePresets: async () => {
      if (!isNative) return factoryMeta;
      const r = await rpc('getFactoryPresetMeta', {}).catch(() => null);
      try { const arr = typeof r === 'string' ? JSON.parse(r) : r; if (Array.isArray(arr) && arr.length) factoryMeta = arr; } catch {}
      return factoryMeta;
    },
    loadFactoryPreset: (idx) => {
      const i = Math.max(0, Math.min(Math.max(0, factoryMeta.length - 1), Number(idx) | 0));
      presetIndex = i;
      presetName = factoryMeta[i]?.name || D70_FACTORY_PRESETS[i] || `Patch ${i + 1}`;
      if (isNative) void Promise.resolve(rpc('loadFactoryPreset', { index: i })).then(applyJson).catch(() => {});
      else if (wasm) { wasm.post({ type: 'RAW_MIDI', bytes: [0xc0, i & 0x7f] }); wasm.post({ type: 'GET_STATE_JSON' }); }
      emit();
      return true;
    },
    noteOn: (note, vel = 0.85) => {
      const n = Math.max(0, Math.min(127, Number(note) | 0)), v = Math.max(0.01, Math.min(1, Number(vel) || 0.85));
      midiListeners.forEach((fn) => fn({ dir: 'INT', bytes: [0x90, n, Math.round(v * 127)] }));
      if (isNative) void rpc('noteOn', { note: n, velocity: v });
      else if (wasm) { if (!wasm.isReady) void wasm.initAudio().then(() => wasm.post({ type: 'NOTE_ON', note: n, velocity: v })); else wasm.post({ type: 'NOTE_ON', note: n, velocity: v }); }
    },
    noteOff: (note) => {
      const n = Math.max(0, Math.min(127, Number(note) | 0));
      midiListeners.forEach((fn) => fn({ dir: 'INT', bytes: [0x80, n, 0] }));
      if (isNative) void rpc('noteOff', { note: n }); else wasm?.post({ type: 'NOTE_OFF', note: n });
    },
    allNotesOff: () => { if (isNative) void rpc('allNotesOff', {}); else wasm?.post({ type: 'ALL_NOTES_OFF' }); },
    setPitchBend: (v) => {
      const raw14 = Math.max(0, Math.min(16383, Math.round(8192 + Math.max(-1, Math.min(1, Number(v) || 0)) * 8191)));
      if (isNative) void rpc('handleRawMidi', { bytes: [0xe0, raw14 & 0x7f, (raw14 >> 7) & 0x7f] });
      else wasm?.post({ type: 'RAW_MIDI', bytes: [0xe0, raw14 & 0x7f, (raw14 >> 7) & 0x7f] });
    },
    setModWheel: (v) => {
      const cc = Math.max(0, Math.min(127, Math.round((Number(v) || 0) * 127)));
      if (isNative) void rpc('handleRawMidi', { bytes: [0xb0, 1, cc] }); else wasm?.post({ type: 'RAW_MIDI', bytes: [0xb0, 1, cc] });
    },
    setSustainPedal: (down) => {
      const cc = down ? 127 : 0;
      if (isNative) void rpc('handleRawMidi', { bytes: [0xb0, 64, cc] }); else wasm?.post({ type: 'RAW_MIDI', bytes: [0xb0, 64, cc] });
    },
    setRouteMode: (m) => { routeMode = String(m || 'INT'); },
    getRouteMode: () => routeMode,
    setPresetName: (name) => { presetName = String(name || 'Patch'); if (isNative) void rpc('setPresetName', { name: presetName }); emit(); },
    setEngineStateJson: (jsonText) => {
      const str = typeof jsonText === 'string' ? jsonText : JSON.stringify(jsonText);
      applyJson(str);
      if (isNative) void rpc('setEngineStateJson', str);
      else if (wasm) wasm.post({ type: 'SET_STATE_JSON', stateJson: str });
    },
    auditionNote: (note = 60, vel = 0.85, durationMs = 220) => {
      const n = Math.max(0, Math.min(127, Number(note) | 0)), v = Math.max(0.01, Math.min(1, Number(vel) || 0.85));
      if (isNative) void rpc('auditionNote', { note: n, velocity: v });
      else if (wasm) {
        const fire = () => { wasm.post({ type: 'NOTE_ON', note: n, velocity: v }); setTimeout(() => wasm.post({ type: 'NOTE_OFF', note: n }), Math.max(60, Number(durationMs) || 220)); };
        if (!wasm.isReady) void wasm.initAudio().then(fire); else fire();
      }
    },
    ensureWaveBankLoaded: async (bankId) => (isNative ? rpc('ensureWaveBankLoaded', { bankId }) : true),
    rpc,
    onStateChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    onTelemetry: (fn) => { telListeners.add(fn); return () => telListeners.delete(fn); },
    onAudioStatus: (fn) => { audioListeners.add(fn); return () => audioListeners.delete(fn); },
    onMidiActivity: (fn) => { midiListeners.add(fn); return () => midiListeners.delete(fn); },
    destroy: () => { listeners.clear(); telListeners.clear(); audioListeners.clear(); midiListeners.clear(); wasm?.destroy?.(); },
  };
}
