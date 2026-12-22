import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { LoginView } from './components/LoginView.js';
import { CrmSalesView } from './components/CrmSalesView.js';
import { ToastProvider, useToast } from './context/ToastContext.js';
import { SettingsProvider } from './context/SettingsContext.js';

// Desktop Shell Windows 11 Components
import { WindowsTitleBar } from './components/desktop/WindowsTitleBar.js';
import { WindowsMenuBar } from './components/desktop/WindowsMenuBar.js';
import { WindowsStatusBar } from './components/desktop/WindowsStatusBar.js';
import { WindowsCloseDialog } from './components/desktop/WindowsCloseDialog.js';
import { WindowsQuickSearch } from './components/desktop/WindowsQuickSearch.js';
import { Sidebar } from './components/Sidebar.js';

// Module Views
import { DashboardView } from './components/DashboardView.js';
import { TicketsView } from './components/TicketsView.js';
import { WorkshopView } from './components/WorkshopView.js';
import { BoardviewViewer } from './components/BoardviewViewer.js';
import { SchematicsKBView } from './components/SchematicsKBView.js';
import { InventoryView } from './components/InventoryView.js';
import { BillingQuotesView } from './components/BillingQuotesView.js';
import { SubscriptionsView } from './components/SubscriptionsView.js';
import { CustomersView } from './components/CustomersView.js';
import { WhatsAppSimulator } from './components/WhatsAppSimulator.js';
import { ClientPortalView } from './components/ClientPortalView.js';
import { SettingsView } from './components/SettingsView.js';
import { UsersManagementView } from './components/UsersManagementView.js';

// Modals & Widgets
import { WorkshopCheckInModal } from './components/WorkshopCheckInModal.js';
import { AIAssistantChat } from './components/AIAssistantChat.js';
import { Laptop, Maximize2 } from 'lucide-react';

export const AppContent: React.FC = () => {
  const [currentView, setCurrentView] = useState<string>(()=>{const v=new URLSearchParams(location.search).get('view');return v && ['dashboard','tickets','workshop','crm','customers','inventory','billing'].includes(v)?v:'dashboard';});
  const [isCheckInOpen, setIsCheckInOpen] = useState<boolean>(false);
  const [isAIOpen, setIsAIOpen] = useState<boolean>(false);
  const [selectedMotherboardCode, setSelectedMotherboardCode] = useState<string>('LA-D871P');

  // Windows 11 Desktop States
  const [isCollapsedSidebar, setIsCollapsedSidebar] = useState<boolean>(false);
  const [isMaximized, setIsMaximized] = useState<boolean>(true);
  const [isWindowedMode, setIsWindowedMode] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [isCloseDialogOpen, setIsCloseDialogOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  const { showToast } = useToast();

  const viewTitles: Record<string, string> = {
    dashboard: 'Dashboard Ejecutivo & Métricas',
    tickets: 'Mesa de Tickets & Servicios FSM',
    workshop: 'Laboratorio de Microelectrónica & Diagnósticos',
    schematics: 'Esquemas Electrónicos & Visor CAD Boardview',
    inventory: 'Inventario & Repuestos / ICs',
    billing: 'Presupuestos & Facturación Técnica',
    subscriptions: 'Suscripciones & Contratos MRR',
    customers: 'Directorio de Clientes & Activos',
    crm: 'CRM Ventas: Leads, Pipeline y Campañas',
    whatsapp: 'Gateway de Comunicación WhatsApp',
    portal: 'Portal de Seguimiento para Clientes',
    users: 'Administración de Usuarios & Control de Accesos',
    settings: 'Configuración del Sistema & Temas'
  };

  const handleOpenBoardview = (code: string) => {
    setSelectedMotherboardCode(code);
    setCurrentView('schematics');
  };

  const handleOpenAutoQuote = (order: any) => {
    setCurrentView('billing');
  };

  const handleToggleMaximize = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsMaximized(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsMaximized(false);
    }
  };

  // Global Windows Desktop Keyboard Shortcuts (Ctrl+K, F5, F11, Alt+F4, Ctrl+B, Ctrl+N)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl + K: Quick search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
      // Ctrl + B: Toggle sidebar
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsCollapsedSidebar(prev => !prev);
      }
      // Ctrl + N: New check-in
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsCheckInOpen(true);
      }
      // F11: Maximize / Fullscreen
      else if (e.key === 'F11') {
        e.preventDefault();
        handleToggleMaximize();
      }
      // Alt + F4: Close dialog
      else if (e.altKey && e.key === 'F4') {
        e.preventDefault();
        setIsCloseDialogOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // When minimized, show a desktop taskbar restoration banner
  if (isMinimized) {
    return (
      <div className="h-screen w-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center select-none font-windows">
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-sm w-full space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-brand-gradient flex items-center justify-center text-white text-xl font-black shadow-lg glow-brand">
            BT
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">ByteTaller ERP</h2>
            <p className="text-xs text-slate-400 mt-1">La aplicación está minimizada en segundo plano.</p>
          </div>
          <button
            onClick={() => setIsMinimized(false)}
            className="w-full py-2 px-4 rounded-lg bg-brand-gradient text-white text-xs font-semibold shadow-md flex items-center justify-center space-x-2 hover:opacity-95 transition-all"
          >
            <Maximize2 className="w-4 h-4" />
            <span>Restaurar Ventana de Trabajo</span>
          </button>
        </div>
      </div>
    );
  }

  const appMainShell = (
    <div 
      className="flex flex-col h-full w-full bg-[var(--bg-app)] text-slate-100 overflow-hidden font-windows select-none"
      style={{ zoom: `${zoomLevel}%` }}
    >
      {/* 1. Native Windows 11 TitleBar */}
      <WindowsTitleBar
        activeViewTitle={viewTitles[currentView] || 'ByteTaller ERP'}
        isMaximized={isMaximized}
        isWindowedMode={isWindowedMode}
        onMinimize={() => setIsMinimized(true)}
        onToggleMaximize={handleToggleMaximize}
        onToggleWindowedMode={() => setIsWindowedMode(prev => !prev)}
        onClose={() => setIsCloseDialogOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      {/* 2. Desktop Menu Bar & CommandBar */}
      <WindowsMenuBar
        currentView={currentView}
        onSelectView={(v) => setCurrentView(v)}
        onOpenCheckIn={() => setIsCheckInOpen(true)}
        onOpenWhatsApp={() => setCurrentView('whatsapp')}
        onOpenAI={() => setIsAIOpen(true)}
        onOpenSettings={() => setCurrentView('settings')}
        onToggleWindowedMode={() => setIsWindowedMode(prev => !prev)}
      />

      {/* 3. Center Workspace: Windows 11 NavigationView + Content Area */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Windows 11 Navigation Pane */}
        <Sidebar
          currentView={currentView}
          onSelectView={(v) => setCurrentView(v)}
          isCollapsed={isCollapsedSidebar}
          onToggleCollapse={() => setIsCollapsedSidebar(prev => !prev)}
        />

        {/* View Router Main Content */}
        <main className="flex-1 overflow-y-auto bg-[var(--bg-app)] bg-grid-pattern relative">
          {currentView === 'dashboard' && (
            <DashboardView
              onNavigate={(v) => setCurrentView(v)}
              onOpenCheckIn={() => setIsCheckInOpen(true)}
              onOpenAI={() => setIsAIOpen(true)}
            />
          )}

          {currentView === 'tickets' && (
            <TicketsView
              onOpenNewTicket={() => setIsCheckInOpen(true)}
              onOpenWorkshop={(ticket) => setCurrentView('workshop')}
            />
          )}

          {currentView === 'workshop' && (
            <WorkshopView
              onOpenCheckIn={() => setIsCheckInOpen(true)}
              onOpenBoardview={handleOpenBoardview}
              onOpenAutoQuote={handleOpenAutoQuote}
            />
          )}

          {currentView === 'schematics' && (
            <BoardviewViewer
              initialCode={selectedMotherboardCode}
              onDiagnoseComponent={(comp, rail) => {
                setIsAIOpen(true);
              }}
            />
          )}

          {currentView === 'inventory' && (
            <InventoryView />
          )}

          {currentView === 'billing' && (
            <BillingQuotesView />
          )}

          {currentView === 'subscriptions' && (
            <SubscriptionsView />
          )}

          {currentView === 'crm' && (<CrmSalesView />)}
          {currentView === 'customers' && (
            <CustomersView />
          )}

          {currentView === 'whatsapp' && (
            <WhatsAppSimulator />
          )}

          {currentView === 'portal' && (
            <ClientPortalView />
          )}

          {currentView === 'users' && (
            <UsersManagementView />
          )}

          {currentView === 'settings' && (
            <SettingsView />
          )}
        </main>
      </div>

      {/* 4. Windows 11 Bottom Status Bar */}
      <WindowsStatusBar
        zoomLevel={zoomLevel}
        onZoomChange={(newZoom) => setZoomLevel(newZoom)}
      />

      {/* Floating Check-In Modal */}
      <WorkshopCheckInModal
        isOpen={isCheckInOpen}
        onClose={() => setIsCheckInOpen(false)}
        onSuccess={(order) => {
          setCurrentView('workshop');
        }}
      />

      {/* Floating Asistente del taller Widget */}
      <AIAssistantChat
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        onOpenBoardview={handleOpenBoardview}
      />

      {/* Windows 11 Close Dialog */}
      <WindowsCloseDialog
        isOpen={isCloseDialogOpen}
        onClose={() => setIsCloseDialogOpen(false)}
        onMinimize={() => setIsMinimized(true)}
      />

      {/* Windows 11 Quick Search (Ctrl + K) */}
      <WindowsQuickSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectView={(v) => setCurrentView(v)}
        onOpenCheckIn={() => setIsCheckInOpen(true)}
        onOpenAI={() => setIsAIOpen(true)}
      />
    </div>
  );

  // If in Windowed Desktop Frame mode, render inside a desktop wallpaper container
  if (isWindowedMode) {
    return (
      <div className="h-screen w-screen win11-desktop-workspace p-3 md:p-6 flex items-center justify-center overflow-hidden">
        <div className="w-full h-full max-w-[1600px] max-h-[960px] win11-window-container flex flex-col bg-slate-950">
          {appMainShell}
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden">
      {appMainShell}
    </div>
  );
};

const AuthGate: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen w-screen bg-slate-950 flex items-center justify-center text-slate-300 text-sm">Cargando…</div>;
  if (!user) return <LoginView />;
  return <AppContent />;
};
export const App: React.FC = () => (
  <AuthProvider><SettingsProvider><ToastProvider><AuthGate /></ToastProvider></SettingsProvider></AuthProvider>
);

export default App;
