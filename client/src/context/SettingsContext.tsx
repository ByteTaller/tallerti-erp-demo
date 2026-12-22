import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, socket } from '../services/api.js';

export type PaletteName = 'bytetaller' | 'cyber_cyan' | 'obsidian_gold' | 'emerald_matrix' | 'crimson_pro' | 'electric_indigo';
export type ThemeMode = 'dark' | 'light';

export interface CompanySettings {
  companyName: string;
  companySubtitle: string;
  logoUrl: string;
  taxId: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  city: string;
  country: string;
  currencySymbol: string;
  currencyCode: string;
  defaultTaxRate: number;
  quoteValidityDays: number;
  warrantyDays: number;
  termsFooter: string;
  activePalette: PaletteName;
  themeMode: ThemeMode;
}

const defaultSettings: CompanySettings = {
  companyName: 'ByteTaller',
  companySubtitle: 'Servicios Tecnológicos Profesionales & Laboratorio Microelectrónico',
  logoUrl: '',
  taxId: '901.458.129-4',
  phone: '+57 (300) 123-4567',
  whatsapp: '+57 315 888 9900',
  email: 'contacto@bytetaller.com',
  website: 'https://www.bytetaller.com',
  address: 'Calle 100 #15-30, Oficina 602',
  city: 'Bogotá D.C.',
  country: 'Colombia',
  currencySymbol: '$',
  currencyCode: 'USD',
  defaultTaxRate: 19.0,
  quoteValidityDays: 15,
  warrantyDays: 90,
  termsFooter: 'Garantía técnica de 90 días en reparaciones de microelectrónica y placas base. Respaldado por el sello de calidad ByteTaller.',
  activePalette: 'bytetaller',
  themeMode: 'dark'
};

interface SettingsContextType {
  settings: CompanySettings;
  updateSettings: (newSettings: Partial<CompanySettings>) => Promise<CompanySettings>;
  setPalette: (palette: PaletteName) => void;
  setThemeMode: (mode: ThemeMode) => void;
  formatCurrency: (amount: number) => string;
  loading: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<CompanySettings>(() => {
    const saved = localStorage.getItem('bytetaller_settings');
    if (saved) {
      try {
        return { ...defaultSettings, ...JSON.parse(saved) };
      } catch (e) {
        return defaultSettings;
      }
    }
    return defaultSettings;
  });
  const [loading, setLoading] = useState(true);

  // Apply theme classes to document element
  const applyThemeClasses = useCallback((palette: PaletteName, mode: ThemeMode) => {
    const root = document.documentElement;
    // Remove previous palette classes
    const paletteClasses = [
      'palette-bytetaller', 'palette-cyber_cyan', 'palette-obsidian_gold',
      'palette-emerald_matrix', 'palette-crimson_pro', 'palette-electric_indigo'
    ];
    paletteClasses.forEach(c => root.classList.remove(c));
    root.classList.remove('theme-dark', 'theme-light');

    root.classList.add(`palette-${palette}`);
    root.classList.add(`theme-${mode}`);
  }, []);

  const loadSettings = async () => {
    try {
      const remote = await api.getSettings();
      if (remote) {
        setSettings(prev => {
          const merged = { ...prev, ...remote };
          localStorage.setItem('bytetaller_settings', JSON.stringify(merged));
          return merged;
        });
        applyThemeClasses(remote.activePalette || 'bytetaller', remote.themeMode || 'dark');
      }
    } catch (e) {
      console.warn('Could not load remote settings, using local defaults:', e);
      applyThemeClasses(settings.activePalette, settings.themeMode);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();

    // Listen for realtime settings updates
    socket.on('settings:updated', (updated: CompanySettings) => {
      setSettings(updated);
      localStorage.setItem('bytetaller_settings', JSON.stringify(updated));
      applyThemeClasses(updated.activePalette, updated.themeMode);
    });

    return () => {
      socket.off('settings:updated');
    };
  }, []);

  // Update classes when settings state changes
  useEffect(() => {
    applyThemeClasses(settings.activePalette, settings.themeMode);
  }, [settings.activePalette, settings.themeMode, applyThemeClasses]);

  const updateSettings = async (newSettings: Partial<CompanySettings>) => {
    const merged = { ...settings, ...newSettings };
    setSettings(merged);
    localStorage.setItem('bytetaller_settings', JSON.stringify(merged));
    applyThemeClasses(merged.activePalette, merged.themeMode);

    try {
      const res = await api.updateSettings(merged);
      if (res && res.settings) {
        setSettings(res.settings);
        return res.settings;
      }
    } catch (err) {
      console.error('Failed to sync settings with backend:', err);
    }
    return merged;
  };

  const setPalette = (palette: PaletteName) => {
    updateSettings({ activePalette: palette });
  };

  const setThemeMode = (mode: ThemeMode) => {
    updateSettings({ themeMode: mode });
  };

  const formatCurrency = (amount: number) => {
    const symbol = settings.currencySymbol || '$';
    return `${symbol}${amount.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, setPalette, setThemeMode, formatCurrency, loading }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings debe ser utilizado dentro de un SettingsProvider');
  }
  return context;
};
