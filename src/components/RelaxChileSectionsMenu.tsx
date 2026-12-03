import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CategoryType, Listing } from '../types';
import { EXACT_RELAX_SECTIONS } from '../constants/catalogConfig';
import { getCategoryPath, isPlainLeftClick } from '../utils/seoRoutes';

interface RelaxChileSectionsMenuProps {
  onSelectSection: (sectionId: CategoryType) => void;
  listings: Listing[];
  mode?: 'launch' | 'directory';
  prioritizeFirstFour?: boolean;
}

export const RelaxChileSectionsMenu: React.FC<RelaxChileSectionsMenuProps> = ({
  onSelectSection,
  listings,
  mode = 'directory',
  prioritizeFirstFour = false,
}) => {
  const getCountForSection = (sectionId: CategoryType) => {
    if (sectionId === 'todos') return listings.length;
    if (sectionId === 'elite') {
      return listings.filter((l) => l.isElite || l.category === 'elite').length;
    }
    if (sectionId === 'destacadas_vip') {
      return listings.filter((l) => l.isVIP || l.category === 'destacadas_vip').length;
    }
    if (sectionId === 'destacadas_top') {
      return listings.filter((l) => l.isTop || l.category === 'destacadas_top').length;
    }
    return listings.filter((l) => l.category === sectionId).length;
  };

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
      {EXACT_RELAX_SECTIONS.map((sec, idx) => {
        const count = getCountForSection(sec.id);
        const indexLabel = String(idx + 1).padStart(2, '0');
        const isPriority = prioritizeFirstFour && idx < 4;
        const href = getCategoryPath(sec.id);

        return (
          <a
            key={sec.id}
            href={href}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onSelectSection(sec.id);
              }
            }}
            className="group relative aspect-[3/4] w-full overflow-hidden text-left rounded-xl sm:rounded-2xl bg-[#131115] border border-white/[0.08] hover:border-[#D4AF37]/55 transition-colors duration-200 cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            {/* Editorial 3:4 Category Photography with object-top face preservation */}
            {sec.avatarUrl && (
              <img
                src={sec.avatarUrl}
                alt={`Colección ${sec.title} en RelaxChiloé`}
                loading={isPriority ? 'eager' : 'lazy'}
                fetchPriority={isPriority ? 'high' : 'auto'}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-top opacity-85 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-300 ease-out"
              />
            )}

            {/* Measured dark Obsidiana gradient scrim for crisp contrast */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#09080A] via-[#09080A]/50 to-[#09080A]/25 pointer-events-none"
            />

            {/* Top Explicit Collection Label (Clearly distinguished from real profiles) */}
            <div className="relative z-10 p-2.5 sm:p-4 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E5C668] tabular-nums bg-[#09080A]/75 backdrop-blur-md px-2 py-0.5 rounded border border-[#D4AF37]/30">
                COLECCIÓN {indexLabel}
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#D6CFC6] group-hover:text-[#E5C668] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
            </div>

            {/* Bottom Content Overlay */}
            <div className="relative z-10 p-2.5 sm:p-4 mt-auto">
              <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#F5F1EB] group-hover:text-[#E5C668] transition-colors leading-tight">
                {sec.title}
              </h3>
              <p className="mt-1 hidden sm:block text-xs text-[#D6CFC6] line-clamp-2 leading-relaxed">
                {sec.subtitle}
              </p>

              <div className="mt-2 sm:mt-3 pt-2 sm:pt-2.5 border-t border-white/[0.14] flex items-center justify-between gap-2 text-[10px] sm:text-[11px]">
                {mode === 'launch' && count === 0 ? (
                  <span className="text-[#E5C668] font-medium">Cupos Fundadoras</span>
                ) : (
                  <span className="text-[#D6CFC6] tabular-nums">
                    {count} {count === 1 ? 'perfil activo' : 'perfiles activos'}
                  </span>
                )}
                <span className="text-[#A69F96] group-hover:text-[#F5F1EB] transition-colors">
                  Explorar
                </span>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
};
