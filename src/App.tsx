import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  Anchor,
  Compass,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Ship,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { auth } from './firebase';
import { useMaritimeData } from './hooks/useMaritimeData';
import { ActivePage } from './types/maritime';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { MasterDataView } from './components/MasterDataView';
import { ReportsView } from './components/ReportsView';
import { TransactionsView } from './components/TransactionsView';

interface NavItem {
  id: ActivePage;
  label: string;
  section: 'Utama' | 'Master Data' | 'Transaksi Data' | 'Laporan';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Ringkasan', section: 'Utama', icon: LayoutDashboard },
  { id: 'vessels', label: 'Data Kapal', section: 'Master Data', icon: Ship },
  { id: 'ports', label: 'Data Pelabuhan', section: 'Master Data', icon: MapPin },
  { id: 'crew', label: 'Data Awak Kapal', section: 'Master Data', icon: Users },
  { id: 'voyages', label: 'Jadwal Pelayaran', section: 'Transaksi Data', icon: Compass },
  { id: 'cargo', label: 'Manifest Muatan', section: 'Transaksi Data', icon: Package },
  { id: 'passengers', label: 'Manifest Penumpang', section: 'Transaksi Data', icon: Ticket },
  { id: 'reports', label: 'Laporan & Ekspor', section: 'Laporan', icon: FileBarChart2 },
];

const SECTIONS: Array<NavItem['section']> = [
  'Utama',
  'Master Data',
  'Transaksi Data',
  'Laporan',
];

function AppShell() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const data = useMaritimeData(user, authReady);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-10 h-10 rounded-lg bg-sky-700 text-white flex items-center justify-center mx-auto mb-3">
            <Anchor className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">Memeriksa sesi autentikasi...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  const handleNavigate = (page: ActivePage) => {
    setActivePage(page);
    setMobileNavOpen(false);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      setMobileNavOpen(false);
      setActivePage('dashboard');
      await signOut(auth);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Workspace Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Title */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center shrink-0">
                <Anchor className="w-4 h-4 text-white" />
              </div>
              <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
                TOM CREWING
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-1"
              aria-label="Tutup navigasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Sections */}
          <nav className="p-4 space-y-6">
            {SECTIONS.map((section) => (
              <div key={section}>
                <p className="px-3 mb-2 text-xs font-medium text-slate-400">{section}</p>
                <div className="space-y-1">
                  {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                    const Icon = item.icon;
                    const isActive = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-sky-700 text-white'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Admin User Footer */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <img
              src={user.photoURL || '/src/assets/images/tom_crewing_admin_avatar_1796090666472.jpg'}
              alt={user.displayName || 'Admin TOM CREWING'}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {user.displayName || 'Administrator'}
              </p>
              <p className="text-xs text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            {loggingOut ? 'Keluar...' : 'Logout'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left — Live Sync & Primary Quick Link on right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-400 hidden sm:inline">TOM CREWING</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="text-slate-500 hidden md:inline">{currentNav.section}</span>
              <span className="text-slate-300 hidden md:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
              <span>Sinkronisasi Cloud Aktif</span>
              {data.lastSyncedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-700">
                    {data.lastSyncedAt.toLocaleTimeString('id-ID')}
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-red-50 hover:text-red-700 border border-slate-200 hover:border-red-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {loggingOut ? 'Keluar...' : 'Logout'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {data.syncError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              Peringatan sinkronisasi: {data.syncError}
            </div>
          )}

          {activePage === 'dashboard' && (
            <DashboardView
              vessels={data.vessels}
              ports={data.ports}
              crew={data.crew}
              voyages={data.voyages}
              cargoManifests={data.cargoManifests}
              passengerManifests={data.passengerManifests}
              loading={data.loading}
              onNavigate={handleNavigate}
              onSeedSampleData={data.seedSampleData}
            />
          )}

          {(activePage === 'vessels' || activePage === 'ports' || activePage === 'crew') && (
            <MasterDataView
              activeTab={activePage}
              vessels={data.vessels}
              ports={data.ports}
              crew={data.crew}
              loading={data.loading}
              onTabChange={(tab) => handleNavigate(tab)}
              onSaveVessel={data.saveVessel}
              onDeleteVessel={data.deleteVessel}
              onSavePort={data.savePort}
              onDeletePort={data.deletePort}
              onSaveCrew={data.saveCrew}
              onDeleteCrew={data.deleteCrew}
            />
          )}

          {(activePage === 'voyages' ||
            activePage === 'cargo' ||
            activePage === 'passengers') && (
            <TransactionsView
              activeTab={activePage}
              vessels={data.vessels}
              ports={data.ports}
              voyages={data.voyages}
              cargoManifests={data.cargoManifests}
              passengerManifests={data.passengerManifests}
              loading={data.loading}
              onTabChange={(tab) => handleNavigate(tab)}
              onSaveVoyage={data.saveVoyage}
              onDeleteVoyage={data.deleteVoyage}
              onSaveCargo={data.saveCargo}
              onDeleteCargo={data.deleteCargo}
              onSavePassenger={data.savePassenger}
              onDeletePassenger={data.deletePassenger}
            />
          )}

          {activePage === 'reports' && (
            <ReportsView
              vessels={data.vessels}
              voyages={data.voyages}
              cargoManifests={data.cargoManifests}
              passengerManifests={data.passengerManifests}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
