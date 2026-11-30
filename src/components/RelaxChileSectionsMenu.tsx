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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {EXACT_RELAX_SECTIONS.map((sec, idx) => {
        const count = getCountForSection(sec.id);
        const indexLabel = String(idx + 1).padStart(2, '0');

        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => onSelectSection(sec.id)}
            className="group relative text-left rounded-2xl p-5 bg-[#121014] hover:bg-[#17141A] border border-white/[0.08] hover:border-[#D4AF37]/45 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[11px] tracking-[0.2em] text-[#D4AF37]/80 tabular-nums">
                  {indexLabel}
                </span>
                {sec.badge && (
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#A69F96]">
                    · {sec.badge}
                  </span>
                )}
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#736D65] group-hover:text-[#D4AF37] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>

            <div className="mt-4">
              <h3 className="font-editorial text-2xl font-semibold text-[#F5F1EB] group-hover:text-[#E5C668] transition-colors leading-tight">
                {sec.title}
              </h3>
              <p className="mt-1.5 text-xs text-[#A69F96] line-clamp-2 leading-relaxed">
                {sec.subtitle}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#736D65] group-hover:text-[#D6CFC6] transition-colors">
              <span className="tabular-nums">
                {count} {count === 1 ? 'perfil activo' : 'perfiles activos'}
              </span>
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#D4AF37]/0 group-hover:text-[#D4AF37] transition-colors">
                Explorar
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
