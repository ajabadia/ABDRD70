import '@abdsynths/midi-keyb/keyboard.css';
import { createKeyboard } from '@abdsynths/midi-keyb';
import '@abdsynths/shared/styles';
import './styles/d70-standalone.css';

import { mountStandaloneSynthApp } from '@abdsynths/shared/standalone-host';
import { createD70EnginePanel } from '@abdsynths/shared/components/SynthEngines/StructuredRompler/structuredRomplerPanel.js';
import rolandD70Contract from '@abdsynths/shared/contracts/roland_d70.json';
import manifest from '../../synth.manifest.json';
import { PARAMETERS_SPEC } from './contracts/registry.gen.js';
import { createD70Bridge } from './bridge/d70Bridge.js';
import * as i18n from './i18n/index.js';
import { createD70FxRackController } from './ui/d70FxRack.js';

export function mountStandaloneD70(rootEl, options = {}) {
  return mountStandaloneSynthApp(rootEl, {
    manifest,
    createBridge: createD70Bridge,
    createPanel: createD70EnginePanel,
    createFxRack: createD70FxRackController,
    openBankModal: (opts) => import('./ui/d70BankModal.js').then((m) => m.openD70UnifiedBankModal(opts)),
    hardwareContract: rolandD70Contract,
    parameters: PARAMETERS_SPEC.parameters,
    i18n,
    maxVoices: 16,
    aboutRepo: 'ABDSynths/ABDRD70',
    aboutVersion: '0.1.0',
    aboutImageSrc: './assets/models/roland-d70.webp',
    keyboardSpecs: {
      createKeyboardFn: (opts) => createKeyboard(opts),
      tuneSpec: { key: 'p1.fine', label: 'Fine', labelEs: 'Afin.', min: -50, max: 50, defaultValue: 0, bipolar: true },
      panSpec: { key: 'pan', label: 'Pan', labelEs: 'Pan', min: -1, max: 1, defaultValue: 0, bipolar: true },
      volumeSpec: { key: 'level', label: 'Level', labelEs: 'Volumen', min: 0, max: 1.5, defaultValue: 0.88 },
    },
    randomizeParams: [
      { key: 'p1.cutoffHz', min: 400, max: 14000, step: 1 },
      { key: 'p1.resonance', min: 0, max: 0.75, step: 0.01 },
      { key: 'chorus.mix', min: 0, max: 0.65, step: 0.01 },
      { key: 'reverb.mix', min: 0, max: 0.65, step: 0.01 },
    ],
    extraActions: (action, _value, { panel }) => {
      if (action === 'tabPartials') { panel?.shell?.selectTab?.('partials', false); return true; }
      if (action === 'tabMod') { panel?.shell?.selectTab?.('mod', false); return true; }
      return false;
    },
    options,
  });
}

if (typeof document !== 'undefined' && document.getElementById('app')) void mountStandaloneD70(document.getElementById('app'));
