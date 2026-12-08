import React, { createContext, useContext } from 'react';
import { t, type Lang, type UIKey } from './ui';
import { translateText } from './text';

interface I18nValue {
  lang: Lang;
  t: (key: UIKey, vars?: Record<string, string | number>) => string;
  tr: (zh: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue>({
  lang: 'zh',
  t: (key, vars) => t('zh', key, vars),
  tr: (zh, vars) => translateText('zh', zh, vars),
});

export const I18nProvider: React.FC<{ lang: Lang; children: React.ReactNode }> = ({ lang, children }) => (
  <I18nContext.Provider
    value={{
      lang,
      t: (key, vars) => t(lang, key, vars),
      tr: (zh, vars) => translateText(lang, zh, vars),
    }}
  >
    {children}
  </I18nContext.Provider>
);

export const useI18n = (): I18nValue => useContext(I18nContext);

export const useT = (): I18nValue['t'] => useContext(I18nContext).t;

export const useTr = (): I18nValue['tr'] => useContext(I18nContext).tr;
