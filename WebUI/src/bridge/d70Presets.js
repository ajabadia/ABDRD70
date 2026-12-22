import { PARAMETERS_SPEC } from '../contracts/registry.gen.js';
export const D70_FACTORY_PRESETS = Object.freeze([
  'TVF Piano', 'Super LA Grand', 'Atmosphere D70', 'Fantasynth 70', 'Bright EP & Bell', 'JP.Strings Ens',
  'Spectra Bell', 'Calliope Breath', 'DLM FormantPad', 'DLM MetalClav', 'DLM Buzz Choir', 'Reso Sweep D70',
  'BPF Vox Filter', 'HPF Air Pad', 'Heavy Overdrv', 'Kalimba & Air', 'Slap & SynBass', 'Warm Organ Layer',
  'Brass Ensemble', 'Nylon & Pad', 'DLM Spectrum', 'DLM Glass Bell', 'D70 Digi Stack', 'Pizzicato Orch',
  'Balaphone Jam', 'Fretless Choir', 'Rock Guitar 70', 'L.Calliope Air', 'Pipe Organ 70', 'DLM Dark Sub',
  'Space Noise FX', 'Super LA Finale',
]);

// Engine-side aliases of registry IDs (mirror of the key map in Source/Plugin/D70PluginAdapter.cpp).
const D70_ENGINE_KEY_ALIASES = Object.freeze({
  'p1.amp.t1Ms': 'p1.ampAttackMs', 'p1.amp.t2Ms': 'p1.ampDecayMs', 'p1.amp.l3': 'p1.ampSustain', 'p1.amp.t4Ms': 'p1.ampReleaseMs',
});
const D70_REGISTRY_INDEX = Object.fromEntries(PARAMETERS_SPEC.parameters.map((p) => [p.id, p.index]));
export const D70_PARAM_INDEX = Object.freeze({
  ...D70_REGISTRY_INDEX,
  ...Object.fromEntries(Object.entries(D70_ENGINE_KEY_ALIASES).map(([alias, id]) => [alias, D70_REGISTRY_INDEX[id]])),
});
