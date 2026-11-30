import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CategoryType, Listing } from '../types';
import { EXACT_RELAX_SECTIONS } from '../constants/catalogConfig';

interface RelaxChileSectionsMenuProps {
  onSelectSection: (sectionId: CategoryType) => void;
  listings: Listing[];
}

export const RelaxChileSectionsMenu: React.FC<RelaxChileSectionsMenuProps> = ({
  onSelectSection,
  listings,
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {EXACT_RELAX_SECTIONS.map((sec, idx) => {
        const count = getCountForSection(sec.id);
        const indexLabel = String(idx + 1).padStart(2, '0');

        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => onSelectSection(sec.id)}
            className="group relative overflow-hidden text-left rounded-2xl bg-[#121014] border border-white/[0.08] hover:border-[#D4AF37]/50 transition-colors duration-200 cursor-pointer flex flex-col justify-between min-h-[250px] sm:min-h-[270px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            {/* Editorial Category Photography with object-top face preservation */}
            {sec.avatarUrl && (
              <img
                src={sec.avatarUrl}
                alt={`Colección ${sec.title} en RelaxChiloé`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-top opacity-80 group-hover:opacity-95 group-hover:scale-[1.04] transition-all duration-300"
              />
            )}

            {/* Measured dark editorial gradient scrim for crisp WCAG AA legibility */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#09080A] via-[#09080A]/65 to-[#09080A]/20"
            />

            {/* Top Editorial Index Row */}
            <div className="relative z-10 p-4 sm:p-5 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] tracking-[0.2em] text-[#E5C668] tabular-nums">
                  {indexLabel}
                </span>
                {sec.badge && (
                  <span className="text-[11px] tracking-[0.12em] text-[#F5F1EB]/85">
                    · {sec.badge}
                  </span>
                )}
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#D6CFC6] group-hover:text-[#E5C668] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
            </div>

            {/* Bottom Content Overlay */}
            <div className="relative z-10 p-4 sm:p-5 pt-16 mt-auto">
              <h3 className="font-editorial text-2xl font-semibold text-[#F5F1EB] group-hover:text-[#E5C668] transition-colors leading-tight">
                {sec.title}
              </h3>
              <p className="mt-1.5 text-xs text-[#D6CFC6] line-clamp-2 leading-relaxed">
                {sec.subtitle}
              </p>

              <div className="mt-3.5 pt-3 border-t border-white/[0.12] flex items-center justify-between text-[11px] text-[#D6CFC6]/85">
                <span className="tabular-nums">
                  {count} {count === 1 ? 'perfil activo' : 'perfiles activos'}
                </span>
                <span className="text-[11px] font-medium text-[#E5C668] opacity-90 group-hover:opacity-100 transition-opacity">
                  Explorar
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
