import { createLcdPanel } from '@abdsynths/shared/components';
import { formatDisplayLines } from '@abdsynths/shared/components/unit-kit';
import { t } from '../i18n/index.js';

function buildLcdMenu(bridge) {
  const presets = bridge?.listFactoryPresets?.() || [];
  return [
    { label: 'TONES', sub: presets.map((name, idx) => ({ label: name.slice(0, 18), type: 'action', paramId: `PRESET:${idx}` })) },
    { label: 'TONE 1 TVF & DLM', sub: [{ label: 'CUTOFF', paramId: 'p1.cutoffHz', min: 20, max: 20000 }, { label: 'RESO', paramId: 'p1.resonance', min: 0, max: 0.98 }, { label: 'DLM START', paramId: 'p1.altStart', min: 0, max: 8192 }] },
    { label: 'CHORUS & REVERB', sub: [{ label: 'CHO MIX', paramId: 'chorus.mix', min: 0, max: 1 }, { label: 'REV MIX', paramId: 'reverb.mix', min: 0, max: 1 }] },
    { label: 'PANIC (ALL OFF)', type: 'action', paramId: 'PANIC' },
  ];
}

export function mountTopLcdBar(hostEl, bridge, callbacks = {}) {
  if (!hostEl) return null;
  const bar = document.createElement('div'); bar.className = 'd70-top-lcd';
  const leftSlot = document.createElement('div'); leftSlot.className = 'd70-lcd-left';
  const lcdHost = document.createElement('div'); lcdHost.className = 'd70-lcd-screen'; lcdHost.setAttribute('aria-live', 'polite');
  const actionsStack = document.createElement('div'); actionsStack.className = 'd70-lcd-actions';
  const centerGroup = document.createElement('div'); centerGroup.className = 'd70-lcd-center';
  centerGroup.append(lcdHost, actionsStack);
  const navGroup = document.createElement('div'); navGroup.className = 'd70-lcd-ops';
  bar.append(leftSlot, centerGroup, navGroup);
  hostEl.appendChild(bar);

  const menuModel = buildLcdMenu(bridge);
  let lastCount = (bridge.listFactoryPresets?.() || []).length;
  const syncMenuPresets = () => {
    const cur = bridge.listFactoryPresets?.() || [];
    if (cur.length !== lastCount) {
      lastCount = cur.length;
      menuModel[0].sub = cur.map((name, idx) => ({ label: name.slice(0, 18), type: 'action', paramId: `PRESET:${idx}` }));
    }
  };
  let busState = null;
  const lcd = createLcdPanel(lcdHost, {
    menu: menuModel, lines: 2, widthChars: 18,
    idle: () => {
      if (busState && busState.kind !== 'idle') {
        const lines = formatDisplayLines(busState);
        return [String(lines.top || lines.mid || '').slice(0, 18), String(lines.bot || lines.mid || '').slice(0, 18)];
      }
      const cur = bridge.listFactoryPresets?.() || [];
      const idx = bridge.getPresetIndex?.() ?? 0;
      const total = Math.max(1, cur.length);
      return [`D-70 P${String(idx + 1).padStart(3, '0')}/${String(total).padStart(3, '0')}`, (bridge.getPresetName?.() || 'TVF Piano').slice(0, 18)];
    },
    editValue: (item) => String(Math.round((bridge.getParam?.(item?.paramId) ?? 0) * 100) / 100),
    hooks: {
      onEdit: (paramId, delta) => {
        const cur = Number(bridge.getParam?.(paramId) ?? 0);
        const step = paramId.includes('cutoff') || paramId.includes('altStart') ? 250 : 0.05;
        bridge.setParam?.(paramId, cur + delta * step);
        lcd.repaint?.();
      },
      onAction: (item) => {
        const pid = String(item?.paramId || item || '');
        if (pid === 'PANIC') bridge.allNotesOff?.();
        else if (pid.startsWith('PRESET:')) void bridge.loadFactoryPreset?.(Number(pid.split(':')[1]) || 0);
      },
    },
  });

  const stepPreset = (delta) => {
    const cur = bridge.listFactoryPresets?.() || [];
    if (!cur.length) return;
    void bridge.loadFactoryPreset?.(((bridge.getPresetIndex?.() ?? 0) + delta + cur.length) % cur.length);
    lcd.repaint?.();
  };
  const mkBtn = (label, aria, onClick) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'abd-engine-btn';
    b.textContent = label; b.setAttribute('aria-label', aria); b.addEventListener('click', onClick); return b;
  };
  const btnPrev = mkBtn('<', t('lcd.prev'), () => stepPreset(-1));
  const btnNext = mkBtn('>', t('lcd.next'), () => stepPreset(1));
  const btnInit = mkBtn(t('lcd.init'), t('navbar.initPatch'), () => callbacks.onAction?.('initPatch'));
  const btnPartials = mkBtn(t('lcd.partials'), 'Tones P1-P4', () => callbacks.onAction?.('tabPartials'));
  const btnMod = mkBtn(t('lcd.mod'), 'DLM & Mod', () => callbacks.onAction?.('tabMod'));
  const btnFx = mkBtn(t('lcd.fx'), 'FX Rack', () => callbacks.onAction?.('tabFx'));
  const btnBank = mkBtn(t('lcd.bank'), t('navbar.bankManager'), () => callbacks.onAction?.('openUnifiedBankManager'));
  const btnPanic = mkBtn(t('lcd.panic'), t('navbar.panic'), () => callbacks.onAction?.('panic'));
  const btnRnd = mkBtn(t('lcd.rnd'), t('navbar.randomize'), () => callbacks.onAction?.('randomize'));
  navGroup.append(btnPrev, btnNext, btnInit, btnPartials, btnMod, btnFx, btnBank, btnPanic, btnRnd);

  const unsubBus = callbacks.displayBus?.subscribe?.((st) => { busState = st; lcd.repaint?.(); }) || null;
  return {
    el: bar,
    mountTelemetry: ({ compareBtn } = {}) => { if (compareBtn) actionsStack.appendChild(compareBtn); },
    sync: () => { syncMenuPresets(); lcd.repaint?.(); },
    setLocale: () => {
      btnPrev.setAttribute('aria-label', t('lcd.prev')); btnNext.setAttribute('aria-label', t('lcd.next'));
      btnInit.textContent = t('lcd.init'); btnFx.textContent = t('lcd.fx');
      btnBank.textContent = t('lcd.bank'); btnPanic.textContent = t('lcd.panic'); btnRnd.textContent = t('lcd.rnd');
    },
    destroy: () => { unsubBus?.(); lcd.destroy?.(); bar.remove(); },
  };
}
