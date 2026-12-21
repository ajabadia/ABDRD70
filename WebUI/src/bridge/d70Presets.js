export const D70_FACTORY_PRESETS = Object.freeze([
  'TVF Piano', 'Super LA Grand', 'Atmosphere D70', 'Fantasynth 70', 'Bright EP & Bell', 'JP.Strings Ens',
  'Spectra Bell', 'Calliope Breath', 'DLM FormantPad', 'DLM MetalClav', 'DLM Buzz Choir', 'Reso Sweep D70',
  'BPF Vox Filter', 'HPF Air Pad', 'Heavy Overdrv', 'Kalimba & Air', 'Slap & SynBass', 'Warm Organ Layer',
  'Brass Ensemble', 'Nylon & Pad', 'DLM Spectrum', 'DLM Glass Bell', 'D70 Digi Stack', 'Pizzicato Orch',
  'Balaphone Jam', 'Fretless Choir', 'Rock Guitar 70', 'L.Calliope Air', 'Pipe Organ 70', 'DLM Dark Sub',
  'Space Noise FX', 'Super LA Finale',
]);

export const D70_PARAM_INDEX = Object.freeze({
  level: 0, pan: 1, 'p1.level': 2, 'p1.filterMode': 3, 'p1.cutoffHz': 4, 'p1.resonance': 5,
  'p1.coarse': 6, 'p1.fine': 7, 'p1.altStart': 8, 'p1.loopTune': 9,
  'p1.amp.t1Ms': 10, 'p1.ampAttackMs': 10, 'p1.amp.t2Ms': 11, 'p1.ampDecayMs': 11,
  'p1.amp.l3': 12, 'p1.ampSustain': 12, 'p1.amp.t4Ms': 13, 'p1.ampReleaseMs': 13,
  'p2.enabled': 14, 'p2.level': 15, 'p2.cutoffHz': 16, 'lfo1.rate': 17, 'lfo1.depth': 18,
  'chorus.enabled': 19, 'chorus.mode': 20, 'chorus.rate': 21, 'chorus.depth': 22, 'chorus.mix': 23,
  'reverb.enabled': 24, 'reverb.program': 25, 'reverb.mix': 26, 'dac32k.enabled': 27,
});
