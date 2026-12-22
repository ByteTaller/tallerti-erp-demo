import React, { useState, useRef, useEffect } from 'react';
import { 
  Building2, Palette, Receipt, Wrench, Shield, 
  Save, Check, Sun, Moon, Sparkles, Globe, Phone, 
  Mail, MapPin, DollarSign, Percent, Upload, RefreshCw, Cpu,
  HardDrive, Image as ImageIcon, Trash2
} from 'lucide-react';
import { useSettings, PaletteName, ThemeMode } from '../context/SettingsContext.js';
import { useToast } from '../context/ToastContext.js';
import { api } from '../services/api.js';

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, setPalette, setThemeMode } = useSettings();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'theme' | 'billing' | 'integrations'>('theme');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [companySubtitle, setCompanySubtitle] = useState(settings.companySubtitle);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [taxId, setTaxId] = useState(settings.taxId);
  const [phone, setPhone] = useState(settings.phone);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [email, setEmail] = useState(settings.email);
  const [website, setWebsite] = useState(settings.website);
  const [address, setAddress] = useState(settings.address);
  const [city, setCity] = useState(settings.city);
  const [country, setCountry] = useState(settings.country);

  // Billing & Workshop
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [currencyCode, setCurrencyCode] = useState(settings.currencyCode);
  const [defaultTaxRate, setDefaultTaxRate] = useState(settings.defaultTaxRate);
  const [quoteValidityDays, setQuoteValidityDays] = useState(settings.quoteValidityDays);
  const [warrantyDays, setWarrantyDays] = useState(settings.warrantyDays);
  const [termsFooter, setTermsFooter] = useState(settings.termsFooter);

  // Sync state whenever settings change (from backend fetch or WebSocket)
  useEffect(() => {
    setCompanyName(settings.companyName);
    setCompanySubtitle(settings.companySubtitle);
    setLogoUrl(settings.logoUrl);
    setTaxId(settings.taxId);
    setPhone(settings.phone);
    setWhatsapp(settings.whatsapp);
    setEmail(settings.email);
    setWebsite(settings.website);
    setAddress(settings.address);
    setCity(settings.city);
    setCountry(settings.country);
    setCurrencySymbol(settings.currencySymbol);
    setCurrencyCode(settings.currencyCode);
    setDefaultTaxRate(settings.defaultTaxRate);
    setQuoteValidityDays(settings.quoteValidityDays);
    setWarrantyDays(settings.warrantyDays);
    setTermsFooter(settings.termsFooter);
  }, [settings]);

  const palettes: Array<{
    id: PaletteName;
    name: string;
    description: string;
    gradient: string;
    colors: [string, string];
    isOfficial?: boolean;
  }> = [
    {
      id: 'bytetaller',
      name: 'ByteTaller Oficial (Cyber Blue & Tech Emerald)',
      description: 'Paleta insignia de www.bytetaller.com. Máxima elegancia tecnológica, azul eléctrico y verde de éxito.',
      gradient: 'from-[#0284c7] via-[#0ea5e9] to-[#10b981]',
      colors: ['#0284c7', '#10b981'],
      isOfficial: true
    },
    {
      id: 'cyber_cyan',
      name: 'Cyber Cyan & Indigo Lab',
      description: 'Estilo laboratorio de diagnóstico y microelectrónica futurista.',
      gradient: 'from-[#06b6d4] to-[#6366f1]',
      colors: ['#06b6d4', '#6366f1']
    },
    {
      id: 'emerald_matrix',
      name: 'Emerald Matrix Pro',
      description: 'Verde bosque profundo y circuitos de placa base de alta gama.',
      gradient: 'from-[#10b981] to-[#047857]',
      colors: ['#10b981', '#059669']
    },
    {
      id: 'obsidian_gold',
      name: 'Obsidian & Gold Industrial',
      description: 'Elegancia ejecutiva en negro mate y detalles dorados de soldadura SMD.',
      gradient: 'from-[#f59e0b] to-[#b45309]',
      colors: ['#f59e0b', '#d97706']
    },
    {
      id: 'crimson_pro',
      name: 'Crimson Executive',
      description: 'Alto impacto visual en rojo carmesí y contrastes oscuros profundos.',
      gradient: 'from-[#f43f5e] to-[#be123c]',
      colors: ['#f43f5e', '#be123c']
    },
    {
      id: 'electric_indigo',
      name: 'Electric Violet & AI Glow',
      description: 'Estilo IA generativa y visión computacional con acentos púrpura y magenta.',
      gradient: 'from-[#8b5cf6] to-[#ec4899]',
      colors: ['#8b5cf6', '#ec4899']
    }
  ];

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      await updateSettings({
        companyName,
        companySubtitle,
        logoUrl,
        taxId,
        phone,
        whatsapp,
        email,
        website,
        address,
        city,
        country,
        currencySymbol,
        currencyCode,
        defaultTaxRate: Number(defaultTaxRate),
        quoteValidityDays: Number(quoteValidityDays),
        warrantyDays: Number(warrantyDays),
        termsFooter
      });
      toast.success('Configuración y marca de la empresa actualizadas con éxito.', 'Ajustes Guardados');
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar la configuración.', 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectLogoPreset = (preset: string) => {
    setLogoUrl(preset);
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Solo se permiten archivos de imagen (PNG, JPG, WebP, SVG, GIF).', 'Formato no soportado');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('El archivo excede el límite máximo de 10 MB.', 'Archivo muy pesado');
      return;
    }

    setIsUploadingLogo(true);
    try {
      const res = await api.uploadCompanyLogo(file);
      setLogoUrl(res.logoUrl);
      await updateSettings({ logoUrl: res.logoUrl });
      toast.success('Logotipo subido desde tu PC y aplicado exitosamente.', 'Logo Actualizado');
    } catch (err: any) {
      toast.error(err.message || 'Error al subir el logotipo desde tu PC.', 'Error de Carga');
    } finally {
      setIsUploadingLogo(false);
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-brand-gradient opacity-15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-gradient p-0.5 shadow-xl glow-brand shrink-0">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-white">
                <Building2 className="w-7 h-7 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl md:text-3xl font-black text-white font-brand tracking-wide">
                  Configuración de la Empresa & Temas
                </h1>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold font-mono">
                  Personalización en Vivo
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Ajusta el nombre de tu taller o empresa, logotipo, paletas de colores corporativos acordes a <strong className="text-cyan-400">bytetaller.com</strong> y condiciones comerciales.
              </p>
            </div>
          </div>

          <button
            onClick={() => handleSaveAll()}
            disabled={isSaving}
            className="flex items-center justify-center space-x-2 bg-brand-gradient hover:opacity-95 text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all shadow-lg glow-brand hover:scale-[1.02] shrink-0"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Guardar Configuración</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-2 mt-8 border-b border-slate-800 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('theme')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'theme'
                ? 'bg-slate-800 text-white border border-slate-700 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Palette className="w-4 h-4 text-cyan-400" />
            <span>Paletas & Temas de Color</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'profile'
                ? 'bg-slate-800 text-white border border-slate-700 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Building2 className="w-4 h-4 text-blue-400" />
            <span>Perfil de Empresa & Logotipo</span>
          </button>

          <button
            onClick={() => setActiveTab('billing')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'billing'
                ? 'bg-slate-800 text-white border border-slate-700 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Receipt className="w-4 h-4 text-emerald-400" />
            <span>Moneda, Facturación & Taller</span>
          </button>

          <button
            onClick={() => setActiveTab('integrations')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'integrations'
                ? 'bg-slate-800 text-white border border-slate-700 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Shield className="w-4 h-4 text-purple-400" />
            <span>Integraciones & Soporte Remoto</span>
          </button>
        </div>
      </div>

      {/* TAB 1: THEMES & PALETTES */}
      {activeTab === 'theme' && (
        <div className="space-y-6">
          {/* Light / Dark Mode Toggle */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <span>Modo de Interfaz</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Elige entre el Modo Oscuro Pro para laboratorios o el Modo Claro para oficinas y facturación.
                </p>
              </div>

              <div className="flex items-center space-x-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
                <button
                  onClick={() => setThemeMode('dark')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    settings.themeMode === 'dark'
                      ? 'bg-slate-800 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Modo Oscuro Pro</span>
                </button>

                <button
                  onClick={() => setThemeMode('light')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    settings.themeMode === 'light'
                      ? 'bg-white text-slate-900 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Modo Claro Ejecutivo</span>
                </button>
              </div>
            </div>
          </div>

          {/* Color Palettes Grid */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Colección de Paletas de Color y Gradientes</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Haz clic en cualquier paleta para aplicarla en tiempo real en todos los módulos del ERP.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {palettes.map((p) => {
                const isSelected = settings.activePalette === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setPalette(p.id);
                      toast.success(`Paleta ${p.name} aplicada en tiempo real.`, 'Tema Actualizado');
                    }}
                    className={`relative p-5 rounded-2xl border cursor-pointer transition-all duration-200 hover:scale-[1.02] flex flex-col justify-between space-y-4 ${
                      isSelected
                        ? 'bg-slate-800/90 border-cyan-400 shadow-xl ring-2 ring-cyan-500/20'
                        : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    {p.isOfficial && (
                      <span className="absolute top-3 right-3 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        Insignia ByteTaller
                      </span>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <div className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${p.gradient} shadow-lg shrink-0 flex items-center justify-center text-white`}>
                          {isSelected && <Check className="w-5 h-5 drop-shadow" />}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white">{p.name}</h4>
                          <div className="flex items-center space-x-2 mt-0.5">
                            <span className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: p.colors[0] }}></span>
                            <span className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: p.colors[1] }}></span>
                            <span className="text-[10px] text-slate-400 font-mono">{p.colors[0]} → {p.colors[1]}</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        {p.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between">
                      <span className={`text-xs font-bold ${isSelected ? 'text-cyan-400' : 'text-slate-400'}`}>
                        {isSelected ? '✓ Paleta Activa' : 'Hacer clic para activar'}
                      </span>
                      <button
                        type="button"
                        className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-all ${
                          isSelected
                            ? 'bg-cyan-500 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {isSelected ? 'Activo' : 'Elegir'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPANY PROFILE & LOGO */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveAll} className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-cyan-400" />
              <span>Identidad Corporativa y Marca</span>
            </h3>

            {/* Logo Customizer */}
            {/* Logo Customizer with Local Upload */}
            <div className="p-5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                  Logotipo de la Empresa / Taller
                </label>
                <span className="text-[11px] text-cyan-400 font-medium flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5" />
                  Almacenamiento Local Habilitado
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* Logo Live Preview */}
                <div className="w-32 h-32 rounded-2xl bg-slate-900 border-2 border-dashed border-slate-700 flex flex-col items-center justify-center p-3 text-center shrink-0 shadow-inner relative overflow-hidden group">
                  {logoUrl ? (
                    <img 
                      src={logoUrl} 
                      alt="Logo Preview" 
                      className="max-h-full max-w-full object-contain drop-shadow"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                        const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                        if (fallback) fallback.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div 
                    className="w-14 h-14 rounded-2xl bg-brand-gradient flex items-center justify-center text-white shadow-xl glow-brand"
                    style={{ display: logoUrl ? 'none' : 'flex' }}
                  >
                    <span className="font-brand font-black text-2xl tracking-tighter">BT</span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-2 font-mono">Vista Previa</span>
                </div>

                {/* Upload & Controls */}
                <div className="space-y-4 flex-1 w-full">
                  {/* Local File Picker Button */}
                  <div>
                    <input
                      type="file"
                      ref={logoFileInputRef}
                      onChange={handleLogoFileUpload}
                      accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => logoFileInputRef.current?.click()}
                        disabled={isUploadingLogo}
                        className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg glow-brand hover:scale-[1.02] active:scale-[0.98]"
                      >
                        {isUploadingLogo ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Subiendo logotipo...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4" />
                            <span>Subir Logotipo desde mi PC</span>
                          </>
                        )}
                      </button>

                      {logoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setLogoUrl('');
                            toast.info('Se ha restablecido el emblema estándar.');
                          }}
                          className="flex items-center space-x-1.5 text-slate-400 hover:text-rose-400 text-xs py-2 px-3 rounded-xl border border-slate-800 hover:border-rose-500/30 hover:bg-rose-500/10 transition-all font-medium"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Restablecer Emblema</span>
                        </button>
                      )}

                      <span className="text-[11px] text-slate-400">
                        Formatos: PNG, JPG, WebP, SVG, GIF (Hasta 10 MB)
                      </span>
                    </div>
                  </div>

                  {/* Logo URL Manual Input */}
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Ruta o URL del Logotipo:</label>
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Ej: /uploads/logo-1725...png o https://..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                    />
                  </div>

                  {/* Presets */}
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1.5 font-semibold">O selecciona un emblema prediseñado:</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectLogoPreset('')}
                        className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 font-medium transition-colors"
                      >
                        ⚡ Emblema Oficial BT (Gradiente)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Inputs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Nombre Comercial de la Empresa / Taller:
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-medium"
                  placeholder="Ej: ByteTaller"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Eslogan o Subtítulo Institucional:
                </label>
                <input
                  type="text"
                  value={companySubtitle}
                  onChange={(e) => setCompanySubtitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  placeholder="Ej: Servicios Tecnológicos Profesionales & Laboratorio Microelectrónico"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Identificación Tributaria (NIT / CIF / RUT):
                </label>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
                  placeholder="Ej: 901.458.129-4"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Sitio Web Oficial:
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  placeholder="https://www.bytetaller.com"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Teléfono Fijo / PBX:
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  placeholder="+57 (300) 123-4567"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  WhatsApp Oficial de Atención:
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
                  placeholder="+57 315 888 9900"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Correo Electrónico de Soporte / Facturación:
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  placeholder="contacto@bytetaller.com"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Dirección Física de la Sede Principal:
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  placeholder="Calle 100 #15-30, Oficina 602"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center space-x-2 bg-brand-gradient hover:opacity-95 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg glow-brand"
              >
                <Save className="w-4 h-4" />
                <span>Guardar Cambios de Perfil</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: BILLING & WORKSHOP DEFAULTS */}
      {activeTab === 'billing' && (
        <form onSubmit={handleSaveAll} className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span>Condiciones Comerciales, Moneda y Garantías de Taller</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Símbolo de Moneda:
                </label>
                <input
                  type="text"
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono text-center font-bold text-lg"
                  placeholder="$"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Código de Moneda (ISO):
                </label>
                <input
                  type="text"
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono text-center uppercase"
                  placeholder="USD"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Tasa de IVA / Impuesto Predeterminada (%):
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={defaultTaxRate}
                  onChange={(e) => setDefaultTaxRate(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono text-center"
                  placeholder="19"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Validez de Presupuestos (Días):
                </label>
                <input
                  type="number"
                  value={quoteValidityDays}
                  onChange={(e) => setQuoteValidityDays(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono text-center"
                  placeholder="15"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                  Garantía de Laboratorio (Días):
                </label>
                <input
                  type="number"
                  value={warrantyDays}
                  onChange={(e) => setWarrantyDays(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono text-center"
                  placeholder="90"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1.5">
                Términos y Condiciones / Pie de Página en Comprobantes:
              </label>
              <textarea
                rows={3}
                value={termsFooter}
                onChange={(e) => setTermsFooter(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 leading-relaxed"
                placeholder="Texto legal que aparecerá en cotizaciones y órdenes de taller..."
              ></textarea>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center space-x-2 bg-brand-gradient hover:opacity-95 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg glow-brand"
              >
                <Save className="w-4 h-4" />
                <span>Guardar Parámetros Comerciales</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: INTEGRATIONS */}
      {activeTab === 'integrations' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Shield className="w-4 h-4 text-purple-400" />
              <span>Conectividad de Sistemas & Servicios Externos</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Servidor RustDesk Relay</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono font-bold">ONLINE</span>
                </div>
                <p className="text-xs text-slate-400 font-mono">(configurar en .env)</p>
                <p className="text-[11px] text-slate-500">Cifrado de extremo a extremo para sesiones remotas L1/L2.</p>
              </div>

              <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">WhatsApp Evolution API</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono font-bold">CONECTADO</span>
                </div>
                <p className="text-xs text-slate-400 font-mono">Instancia: TallerTI-Principal</p>
                <p className="text-[11px] text-slate-500">Gateway Baileys para confirmaciones automáticas de órdenes.</p>
              </div>

              <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Motor IA & RAG Offline</span>
                  <span className="text-[10px] bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-full font-mono font-bold">HÍBRIDO</span>
                </div>
                <p className="text-xs text-slate-400 font-mono">Ollama + Fallback Heurístico</p>
                <p className="text-[11px] text-slate-500">Diagnóstico asistido de rieles de potencia y triage técnico.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
