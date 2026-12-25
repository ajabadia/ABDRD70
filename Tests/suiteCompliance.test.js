import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runStandaloneSynthCertification } from '@abdsynths/shared/standalone-host/certification';
import manifest from '../synth.manifest.json';
import { createD70Bridge } from '../WebUI/src/bridge/d70Bridge.js';
import { mountStandaloneD70 } from '../WebUI/src/main.js';

const ROOT = path.resolve(import.meta.dirname, '..');

runStandaloneSynthCertification({
  synthRoot: ROOT,
  manifest,
  createBridge: createD70Bridge,
  mountApp: mountStandaloneD70,
  sampleParamKey: 'chorus.mix',
  sampleParamValue: 0.42,
  expectedMinParams: 25,
  requireWasmBinary: true,
});

describe('ABDRD70 Domain Compliance', () => {
  it('enforces 0 color literals in standalone CSS', () => {
    const cssDir = path.join(ROOT, 'WebUI', 'src', 'styles');
    for (const name of fs.readdirSync(cssDir)) {
      if (!name.endsWith('.css')) continue;
      expect(fs.readFileSync(path.join(cssDir, name), 'utf8')).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    }
  });

  it('includes boot splash with roland-d70.webp and MultiBusFxRackModal', () => {
    const html = fs.readFileSync(path.join(ROOT, 'WebUI/index.html'), 'utf8');
    expect(html).toContain('abd-boot-splash');
    expect(html).toContain('roland-d70.webp');
    expect(fs.readFileSync(path.join(ROOT, 'WebUI/src/ui/d70FxRack.js'), 'utf8')).toContain('MultiBusFxRackModal');
  });
});
