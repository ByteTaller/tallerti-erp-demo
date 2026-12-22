import { db } from '../../database/db.js';

export interface AppSettings {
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
  activePalette: 'bytetaller' | 'cyber_cyan' | 'obsidian_gold' | 'emerald_matrix' | 'crimson_pro' | 'electric_indigo';
  themeMode: 'dark' | 'light';
  customCss?: string;
  updatedAt?: string;
}

export const defaultSettings: AppSettings = {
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
  termsFooter: 'Garantía técnica de 90 días en reparaciones de microelectrónica y placas base. Respaldado por el sello de calidad y certificación oficial de ByteTaller.',
  activePalette: 'bytetaller',
  themeMode: 'dark'
};

export class SettingsService {
  private io: any = null;

  setSocketIO(io: any) {
    this.io = io;
  }

  private persistSettings(settings: AppSettings) {
    db.prepare(`
      INSERT INTO app_settings (key, value_json, updated_at)
      VALUES ('general', ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET
        value_json = excluded.value_json,
        updated_at = CURRENT_TIMESTAMP
    `).run(JSON.stringify(settings));
  }

  getSettings(): AppSettings {
    try {
      const row = db.prepare(`SELECT value_json, updated_at FROM app_settings WHERE key = 'general'`).get() as any;
      if (!row || !row.value_json) {
        // Initialize default settings in database safely without calling getSettings
        this.persistSettings(defaultSettings);
        return { ...defaultSettings, updatedAt: new Date().toISOString() };
      }
      const parsed = JSON.parse(row.value_json);
      return {
        ...defaultSettings,
        ...parsed,
        updatedAt: row.updated_at
      };
    } catch (err) {
      console.error('Error fetching settings, falling back to defaults:', err);
      return defaultSettings;
    }
  }

  saveSettings(newSettings: Partial<AppSettings>): AppSettings {
    let current = defaultSettings;
    try {
      const row = db.prepare(`SELECT value_json, updated_at FROM app_settings WHERE key = 'general'`).get() as any;
      if (row && row.value_json) {
        current = { ...defaultSettings, ...JSON.parse(row.value_json) };
      }
    } catch (err) {
      console.error('Error reading current settings before save:', err);
    }

    const merged: AppSettings = {
      ...current,
      ...newSettings,
      updatedAt: new Date().toISOString()
    };

    this.persistSettings(merged);

    if (this.io) {
      this.io.emit('settings:updated', merged);
    }

    return merged;
  }
}

export const settingsService = new SettingsService();
