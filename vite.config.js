import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { createSynthViteConfig } from '../ABDShared/Components/StandaloneHost/createSynthViteConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(createSynthViteConfig({
  synthRoot: __dirname,
  devPort: 5365,
  bankModelId: 'roland-d70',
  sharedAssets: [
    'bender.png',
    'backgrounds/bg_tile512.webp',
    'models/roland-d70.webp',
    'fx/models/roland_jv_chorus.webp',
    'fx/models/roland_jv_reverb.webp',
    'fx/models/roland_dac_32k.webp',
  ],
  extraBanks: [{ src: '../WORKING FOLDER/ABDSynths/ABDRD70/Banks/Factory/Roland_D70_V110.abdbank', dest: 'Roland_D70_V110.abdbank' }],
}));
