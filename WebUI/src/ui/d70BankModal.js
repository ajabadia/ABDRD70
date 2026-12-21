import '@abdsynths/shared/components/BankManager/unifiedBank.css';
import {
  UnifiedBankModal, createWorkspacePropertiesSaver, decodeAbdbankForRegistry, ensureWorkspaceGate,
} from '@abdsynths/shared/components/BankManager/index.js';
import { createWorkspaceStorageDriver } from '@abdsynths/shared/utils/BanksStorage/index.js';
import { encodeCoverToWebpDataUrl, scanWorkspace, storeCoverDataUrl } from '@abdsynths/bank-manager-workspace';
import { t } from '../i18n/index.js';

export const D70_SCOPE_MODELS = ['abdrd70', 'abd-rd70', 'roland-d70', 'roland_d70_v110', 'abd-mcx0x'];
export const D70_CATALOG = [
  { modelId: 'abdrd70', modelName: 'ABDRD70', brand: 'ABDSynths' },
  { modelId: 'roland-d70', modelName: 'Roland D-70 Super LA', brand: 'Roland' },
  { modelId: 'abd-mcx0x', modelName: 'ABDMCX0X', brand: 'ABDSynths' },
];

const d70Registry = {
  async decodeFile(bytes, hints) {
    return decodeAbdbankForRegistry(bytes, hints, 'abdrd70', 'D-70');
  },
};

export function openD70UnifiedBankModal({ bridge, locale = 'es', onClose } = {}) {
  const storageDriver = createWorkspaceStorageDriver({});
  let modal = null, workspaceRoot = '', mountedBankRel = '';
  const buildBuiltIns = () => [{
    relPath: 'builtin:d70_factory', id: 'd70-factory', name: 'Roland D-70 Super LA Factory (32 Curated Patches)',
    bankName: 'Roland D-70 Super LA Factory (32 Curated Patches)', brand: 'Roland / ABDSynths', modelId: 'abdrd70', modelName: 'ABDRD70',
    kind: 'Banks', origin: 'factory', author: 'Roland D-70', presetCount: (bridge?.getFactoryPresetMeta?.() || []).length || 32, coverDataUrl: './assets/models/roland-d70.webp',
    presets: (bridge?.getFactoryPresetMeta?.() || []).map((p, idx) => ({ index: idx, programIndex: p.index ?? idx, name: p.name || `Patch ${idx + 1}`, category: 'D-70' })),
  }];

  const refreshWorkspace = async () => {
    let cfg = await storageDriver.getConfig?.().catch(() => null);
    if (!cfg?.configured || !cfg?.banksRootDir || cfg?.exists === false) {
      cfg = await ensureWorkspaceGate({ storageDriver, locale, synthName: 'ABDRD70', onProvision: () => bridge?.rpc?.('bootstrapWorkspace', {}) });
      if (cfg?.configured !== true) return;
    }
    workspaceRoot = String(cfg?.banksRootDir || '').replace(/\\/g, '/').replace(/\/+$/, '');
    const result = await scanWorkspace({ driver: storageDriver, registry: d70Registry, scopeModels: D70_SCOPE_MODELS, modelCatalog: D70_CATALOG }).catch(() => ({ banks: [] }));
    const wsBanks = Array.isArray(result?.banks) ? result.banks : [];
    modal?.setWorkspaceData({ banks: wsBanks, builtInBanks: buildBuiltIns() });
  };

  modal = new UnifiedBankModal({
    modelId: 'abdrd70', locale, badge: 'D-70', title: t('modals.bankTitle'),
    size: 'xl', mode: 'modal', closedby: 'any', closeLabel: t('modals.close'),
    scopeModels: D70_SCOPE_MODELS, modelCatalog: D70_CATALOG, builtInBanks: buildBuiltIns(), banks: [],
    onRefresh: async () => refreshWorkspace(),
    ...createWorkspacePropertiesSaver({ storageDriver, defaultModelId: 'abdrd70', encodeCover: encodeCoverToWebpDataUrl, storeCoverDataUrl, onSaved: refreshWorkspace }),
    getBankPresets: async (bank) => {
      if (Array.isArray(bank?.presets) && bank.presets.length) return bank.presets;
      if (Array.isArray(bank?.presetNames) && bank.presetNames.length) {
        return bank.presetNames.map((name, idx) => ({ index: idx, programIndex: idx, name: String(name || `Tone ${idx + 1}`), category: 'D-70' }));
      }
      return bank?.isBuiltIn ? buildBuiltIns()[0].presets : [];
    },
    onLoadSlot: async (slot, slotIdx, bank) => {
      if (!slot) return false;
      const rel = String(bank?.relPath || '');
      if (bank && !bank.isBuiltIn && rel && !rel.startsWith('builtin:') && mountedBankRel !== rel && workspaceRoot) {
        await bridge?.rpc?.('mountBankFromFile', { filePath: `${workspaceRoot}/${rel.replace(/\\/g, '/').replace(/^\/+/, '')}` }).catch(() => {});
        mountedBankRel = rel;
        await bridge?.refreshNativePresets?.().catch(() => {});
      }
      const idx = Number.isFinite(Number(slot?.programIndex)) ? Number(slot.programIndex) : Number(slot?.index ?? slotIdx);
      if (Number.isFinite(idx)) { await bridge?.loadFactoryPreset?.(idx); return true; }
      return false;
    },
    onClose,
  });
  modal.open();
  void refreshWorkspace();
  return modal;
}
