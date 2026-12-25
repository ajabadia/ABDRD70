import { createUniversalSynthBridge } from '@abdsynths/shared/standalone-host';
import {
  buildDefaultRomplerFlatState, extractRomplerPatchMeta, flattenRomplerStateJson,
} from '@abdsynths/shared/components/SynthEngines/StructuredRompler/romplerStateFlatten.js';
import { D70_FACTORY_PRESETS, D70_PARAM_INDEX } from './d70Presets.js';
import { ensureNativeBank } from './rpcResult.js';

const FX_DEFAULTS = {
  'chorus.enabled': 1, 'chorus.mode': 0, 'chorus.rate': 0.35, 'chorus.depth': 0.45, 'chorus.mix': 0.25,
  'reverb.enabled': 1, 'reverb.program': 2, 'reverb.mix': 0.28, 'dac32k.enabled': 1,
};
const FX_KEYS = Object.keys(FX_DEFAULTS);

export function createD70Bridge() {
  return createUniversalSynthBridge({
    descriptor: {
      typeId: 'd70_synth',
      displayName: 'ABDRD70 (Roland D-70 Super LA)',
      supportsDrumMode: true,
      supportsBankArchives: true,
    },
    defaultState: { ...buildDefaultRomplerFlatState({ filterModel: 1, filterCutoffHz: 14000 }), ...FX_DEFAULTS },
    paramIndexMap: D70_PARAM_INDEX,
    factoryPresets: D70_FACTORY_PRESETS,
    processorName: 'abd-universal-wasm-processor',
    workletUrls: ['/wasm/universalSynthWorklet.js', './wasm/universalSynthWorklet.js'],
    wasmUrls: ['/wasm/abdrd70_dsp.wasm', './wasm/abdrd70_dsp.wasm'],
    bankFetchUrls: ['./banks/Roland_D70_V110.abdbank', '/banks/Roland_D70_V110.abdbank'],
    parseStateJson: (str, parsed) => {
      const flat = flattenRomplerStateJson(str, 'd70_synth');
      if (Array.isArray(parsed.fx)) {
        FX_KEYS.forEach((k, i) => {
          const v = Number(parsed.fx[i]);
          if (Number.isFinite(v)) flat[k] = v;
        });
      }
      const meta = extractRomplerPatchMeta(str);
      return { flat, patchMeta: (meta?.partials?.length || meta?.populatedDrumNotes?.length) ? meta : null };
    },
    customMethods: ({ rpc, isNative }) => ({
      ensureWaveBankLoaded: async () => (isNative ? ensureNativeBank(rpc) : true),
    }),
  });
}
