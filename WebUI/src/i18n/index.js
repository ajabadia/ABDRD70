import { createSynthI18n } from '@abdsynths/shared/i18n';
import en from './en.js';
import es from './es.js';

export const i18n = createSynthI18n({ locales: { en, es }, storageKey: 'abdsynths.locale', defaultLocale: 'es' });
export const t = (key, vars) => i18n.t(key, vars);
export const getLocale = () => i18n.getLocale();
export const initI18n = (loc) => {
  const next = loc === 'en' ? 'en' : 'es';
  i18n.setLocale(next);
  if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = next;
  return next;
};
