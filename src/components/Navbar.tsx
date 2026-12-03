import React from 'react';
import {
  LogOut,
  FolderHeart,
  LogIn,
  Compass,
  MessageSquare,
  BookOpen,
  Bed,
  PlusCircle,
  Shield,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CHILE_REGIONS } from '../constants/catalogConfig';
import { isPlainLeftClick } from '../utils/seoRoutes';

export type PublicNavTab = 'portal' | 'forum' | 'stories' | 'motels';

interface NavbarProps {
  currentTab: PublicNavTab;
  setCurrentTab: (tab: PublicNavTab) => void;
  selectedRegion: string;
  setSelectedRegion: (region: string) => void;
  onOpenPublish: () => void;
  onOpenMyAds: () => void;
  onOpenAdmin?: () => void;
  myAdsCount: number;
}

const NAV_ITEMS: Array<{ id: PublicNavTab; label: string; href: string }> = [
  { id: 'portal', label: 'Directorio', href: '/' },
  { id: 'forum', label: 'Foro', href: '/foro' },
  { id: 'stories', label: 'Relatos', href: '/relatos' },
  { id: 'motels', label: 'Moteles', href: '/moteles' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  selectedRegion,
  setSelectedRegion,
  onOpenPublish,
  onOpenMyAds,
  onOpenAdmin,
  myAdsCount,
}) => {
  const { user, isAdmin, openAuthModal, signOutUser } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#09080A]/92 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 lg:gap-8 h-14 sm:h-16">
            {/* Zone 1: Brand wordmark + compact region selector on desktop */}
            <div className="flex items-center gap-4 min-w-0">
              <a
                href="/"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    setCurrentTab('portal');
                  }
                }}
                className="font-editorial text-2xl sm:text-[26px] font-semibold tracking-[0.06em] text-[#F5F1EB] hover:text-[#E5C668] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded"
              >
                RELAX <span className="text-[#D4AF37]">CHILOÉ</span>
              </a>

              <select
                value={selectedRegion}
                onChange={(e) => {
                  setSelectedRegion(e.target.value);
                  if (currentTab !== 'portal') setCurrentTab('portal');
                }}
                aria-label="Seleccionar región"
                className="hidden lg:block bg-[#131115] border border-white/[0.08] hover:border-white/20 rounded-lg px-2.5 py-1.5 text-xs text-[#D6CFC6] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
              >
                <option value="all">Todo Chile</option>
                {CHILE_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Zone 2: Clean typographic navigation links (Desktop) */}
            <nav
              aria-label="Navegación principal"
              className="hidden md:flex items-center gap-7 text-sm font-medium"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = currentTab === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => {
                      if (isPlainLeftClick(e)) {
                        e.preventDefault();
                        setCurrentTab(item.id);
                      }
                    }}
                    className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                      isActive
                        ? 'text-[#F5F1EB] border-[#D4AF37]'
                        : 'text-[#A69F96] border-transparent hover:text-[#F5F1EB] hover:border-white/30'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            {/* Zone 3: Account access & Primary CTA */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {user ? (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {isAdmin && onOpenAdmin && (
                    <button
                      onClick={onOpenAdmin}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/50 text-[#E5C668] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      title="Abrir Consola Privada de Administración"
                    >
                      <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Panel Admin</span>
                    </button>
                  )}
                  <button
                    onClick={onOpenMyAds}
                    className="min-h-[40px] text-xs font-medium text-[#D6CFC6] hover:text-[#E5C668] transition-colors flex items-center gap-1.5 px-2.5 py-2 whitespace-nowrap shrink-0 cursor-pointer"
                    title="Gestionar mis anuncios publicados"
                  >
                    <FolderHeart className="w-4 h-4 text-[#D4AF37]" />
                    <span className="hidden sm:inline">
                      Mis Anuncios{myAdsCount > 0 ? ` (${myAdsCount})` : ''}
                    </span>
                  </button>
                  <button
                    onClick={() => signOutUser()}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#A69F96] hover:text-[#F5F1EB] transition-colors cursor-pointer"
                    title={`Cerrar sesión (${user.email})`}
                    aria-label="Cerrar sesión"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={openAuthModal}
                  className="min-h-[40px] text-xs font-medium text-[#D6CFC6] hover:text-[#F5F1EB] transition-colors flex items-center gap-1.5 px-2.5 py-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Ingresar</span>
                </button>
              )}

              <button
                onClick={onOpenPublish}
                className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Publicar Anuncio
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile-First Fixed Bottom Tab Bar (<= 15% combined sticky height, 44px+ touch targets) */}
      <nav
        aria-label="Navegación móvil inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-[#09080A]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-14">
          <a
            href="/"
            aria-current={currentTab === 'portal' ? 'page' : undefined}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                setCurrentTab('portal');
              }
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
              currentTab === 'portal' ? 'text-[#E5C668]' : 'text-[#A69F96]'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Directorio</span>
          </a>

          <a
            href="/foro"
            aria-current={currentTab === 'forum' ? 'page' : undefined}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                setCurrentTab('forum');
              }
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
              currentTab === 'forum' ? 'text-[#E5C668]' : 'text-[#A69F96]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Foro</span>
          </a>

          <a
            href="/relatos"
            aria-current={currentTab === 'stories' ? 'page' : undefined}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                setCurrentTab('stories');
              }
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
              currentTab === 'stories' ? 'text-[#E5C668]' : 'text-[#A69F96]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Relatos</span>
          </a>

          <a
            href="/moteles"
            aria-current={currentTab === 'motels' ? 'page' : undefined}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                setCurrentTab('motels');
              }
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
              currentTab === 'motels' ? 'text-[#E5C668]' : 'text-[#A69F96]'
            }`}
          >
            <Bed className="w-4 h-4" />
            <span>Moteles</span>
          </a>

          <button
            type="button"
            onClick={onOpenPublish}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#D4AF37] cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Publicar</span>
          </button>
        </div>
      </nav>
    </>
  );
};
