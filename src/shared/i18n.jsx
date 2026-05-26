import { createContext, useContext, useState } from 'react';
import { STRINGS } from './data.js';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('rn_lang') : null;
  const [lang, setLangState] = useState(saved || 'en');

  const setLang = (l) => {
    setLangState(l);
    if (typeof localStorage !== 'undefined') localStorage.setItem('rn_lang', l);
  };

  const t = (key) => STRINGS[lang]?.[key] ?? STRINGS['en']?.[key] ?? key;

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
