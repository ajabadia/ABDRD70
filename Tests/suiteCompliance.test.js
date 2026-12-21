import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('build')) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, exts));
    else if (!e.name.endsWith('.gen.h') && !e.name.endsWith('.gen.js') && exts.some((x) => e.name.endsWith(x))) out.push(full);
  }
  return out;
}

describe('ABDRD70 Suite Compliance', () => {
  it('has all 4 mandatory docs', () => {
    for (const f of ['README.md', 'CHANGELOG.md', 'ROADMAP.md', 'HANDOFF.md']) {
      expect(fs.existsSync(path.join(ROOT, f))).toBe(true);
    }
  });

  it('has boot splash with roland-d70.webp in WebUI/index.html', () => {
    const html = fs.readFileSync(path.join(ROOT, 'WebUI/index.html'), 'utf8');
    expect(html).toContain('abd-boot-splash');
    expect(html).toContain('roland-d70.webp');
  });

  it('keeps main.js < 150 lines, all WebUI/src JS/CSS < 200 lines, and 0 CSS color literals', () => {
    const mainLines = fs.readFileSync(path.join(ROOT, 'WebUI/src/main.js'), 'utf8').split(/\r?\n/).length;
    expect(mainLines).toBeLessThan(150);
    for (const f of walk(path.join(ROOT, 'WebUI/src'), ['.js', '.css'])) {
      const txt = fs.readFileSync(f, 'utf8');
      expect(txt.split(/\r?\n/).length, f).toBeLessThan(200);
      if (f.endsWith('.css')) expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    }
  });

  it('keeps all C++ files under 300 lines and 0% JUCE', () => {
    for (const f of [...walk(path.join(ROOT, 'Source'), ['.h', '.cpp']), ...walk(path.join(ROOT, 'Tests'), ['.h', '.cpp']), ...walk(path.join(ROOT, 'dry'), ['.txt', '.cmake'])]) {
      const txt = fs.readFileSync(f, 'utf8');
      if (f.endsWith('.h') || f.endsWith('.cpp')) expect(txt.split(/\r?\n/).length, f).toBeLessThan(300);
      expect(txt, f).not.toMatch(/juce/i);
    }
  });

  it('integrates ensureWorkspaceGate, openHardwareMidiModal, MultiBusFxRackModal & MidiMonitorModal', () => {
    const main = fs.readFileSync(path.join(ROOT, 'WebUI/src/main.js'), 'utf8');
    const fx = fs.readFileSync(path.join(ROOT, 'WebUI/src/ui/d70FxRack.js'), 'utf8');
    const tools = fs.readFileSync(path.join(ROOT, 'WebUI/src/ui/d70ToolsModals.js'), 'utf8');
    expect(main).toContain('ensureWorkspaceGate');
    expect(main).toContain('openHardwareMidiModal');
    expect(fx).toContain('MultiBusFxRackModal');
    expect(tools).toContain('MidiMonitorModal');
  });
});
