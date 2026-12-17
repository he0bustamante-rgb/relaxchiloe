import React, { useMemo, useState } from 'react';
import { Calendar, Compass, MapPin, Search } from 'lucide-react';
import {
  ALL_CHILE_CITIES,
  CHILE_16_REGIONS,
  findRegionByAny,
  normalizeChileSearch,
  resolveChileLocation,
} from '../../shared/chileLocations.js';

export interface ChileLocationPickerProps {
  region: string;
  comuna: string;
  onChange: (next: {
    region: string;
    regionSlug: string;
    comuna: string;
    citySlug: string;
  }) => void;
  showTouringOption?: boolean;
  isTouring?: boolean;
  touringUntil?: string;
  onTouringChange?: (next: { isTouring: boolean; touringUntil: string }) => void;
  compact?: boolean;
  regionLabel?: string;
  cityLabel?: string;
}

export const ChileLocationPicker: React.FC<ChileLocationPickerProps> = ({
  region,
  comuna,
  onChange,
  showTouringOption = false,
  isTouring = false,
  touringUntil = '',
  onTouringChange,
  compact = false,
  regionLabel = '1. Región de Chile *',
  cityLabel = '2. Ciudad / Comuna *',
}) => {
  const [cityQuery, setCityQuery] = useState('');

  const resolvedCurrent = useMemo(
    () => resolveChileLocation(region, comuna),
    [region, comuna]
  );

  const selectedRegionObj = useMemo(
    () =>
      findRegionByAny(region) ||
      findRegionByAny(resolvedCurrent.regionSlug) ||
      CHILE_16_REGIONS.find((r) => r.slug === 'los-lagos') ||
      CHILE_16_REGIONS[0],
    [region, resolvedCurrent.regionSlug]
  );

  // Accent/ñ-insensitive search: filters within current region AND suggests cross-region jumps if typing a city from another region
  const normalizedQuery = normalizeChileSearch(cityQuery);

  const filteredCitiesInRegion = useMemo(() => {
    if (!normalizedQuery) return selectedRegionObj.cities;
    return selectedRegionObj.cities.filter((city) => {
      if (normalizeChileSearch(city.name).includes(normalizedQuery)) return true;
      return (city.aliases || []).some((a) => normalizeChileSearch(a).includes(normalizedQuery));
    });
  }, [selectedRegionObj, normalizedQuery]);

  const crossRegionMatches = useMemo(() => {
    if (!normalizedQuery || normalizedQuery.length < 2) return [];
    return ALL_CHILE_CITIES.filter((city) => {
      if (city.regionSlug === selectedRegionObj.slug) return false;
      if (normalizeChileSearch(city.name).includes(normalizedQuery)) return true;
      return (city.aliases || []).some((a) => normalizeChileSearch(a).includes(normalizedQuery));
    }).slice(0, 6);
  }, [normalizedQuery, selectedRegionObj.slug]);

  const handleRegionSelect = (regionSlug: string) => {
    const nextRegion =
      CHILE_16_REGIONS.find((r) => r.slug === regionSlug) || CHILE_16_REGIONS[0];
    const firstCity = nextRegion.cities[0];
    setCityQuery('');
    onChange({
      region: nextRegion.name,
      regionSlug: nextRegion.slug,
      comuna: firstCity.name,
      citySlug: firstCity.slug,
    });
  };

  const handleCitySelect = (cityName: string, overrideRegionSlug?: string) => {
    const targetRegion = overrideRegionSlug
      ? CHILE_16_REGIONS.find((r) => r.slug === overrideRegionSlug) || selectedRegionObj
      : selectedRegionObj;
    const foundCity =
      targetRegion.cities.find((c) => c.name === cityName) ||
      ALL_CHILE_CITIES.find((c) => c.name === cityName);

    onChange({
      region: targetRegion.name,
      regionSlug: targetRegion.slug,
      comuna: foundCity ? foundCity.name : cityName,
      citySlug: foundCity ? foundCity.slug : resolveChileLocation(targetRegion.slug, cityName).citySlug,
    });
    if (overrideRegionSlug) {
      setCityQuery('');
    }
  };

  const currentComunaValue = useMemo(() => {
    // Match an exact option value in the selected region if available
    const exact = selectedRegionObj.cities.find(
      (c) =>
        c.name === comuna ||
        c.slug === resolvedCurrent.citySlug ||
        normalizeChileSearch(c.name) === normalizeChileSearch(comuna)
    );
    return exact ? exact.name : comuna || selectedRegionObj.cities[0].name;
  }, [selectedRegionObj, comuna, resolvedCurrent.citySlug]);

  const labelClass = compact
    ? 'block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1'
    : 'block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5';

  const inputClass = compact
    ? 'w-full px-3 py-2 rounded-lg bg-[#09080A] border border-white/15 text-xs text-white focus:outline-none focus:border-[#D4AF37]'
    : 'w-full px-3.5 py-2.5 rounded-xl bg-[#09080A] border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4AF37]';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Step 1: 16 Official Regions of Chile */}
        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#D4AF37]" />
              {regionLabel}
            </span>
          </label>
          <select
            value={selectedRegionObj.slug}
            onChange={(e) => handleRegionSelect(e.target.value)}
            className={inputClass}
          >
            {CHILE_16_REGIONS.map((reg) => (
              <option key={reg.slug} value={reg.slug} className="bg-[#131115] text-white">
                {reg.includesChiloe
                  ? `${reg.name} (incluye Chiloé)`
                  : reg.name}
              </option>
            ))}
          </select>
        </div>

        {/* Step 2: City / Comuna with Accent-Insensitive Quick Search */}
        <div>
          <label className={labelClass}>{cityLabel}</label>
          <div className="space-y-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Buscar ciudad (ej. vina, quellon, lemuy)..."
                className={`w-full pl-8 pr-3 ${
                  compact ? 'py-1.5 text-xs rounded-lg' : 'py-2 text-xs rounded-xl'
                } bg-[#09080A] border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4AF37]/70`}
              />
            </div>

            <select
              value={currentComunaValue}
              onChange={(e) => handleCitySelect(e.target.value)}
              className={inputClass}
            >
              {filteredCitiesInRegion.length > 0 ? (
                filteredCitiesInRegion.map((city) => (
                  <option key={city.slug} value={city.name} className="bg-[#131115] text-white">
                    {city.name}
                  </option>
                ))
              ) : (
                <option value={currentComunaValue} className="bg-[#131115] text-zinc-400">
                  Sin coincidencias en {selectedRegionObj.shortName}
                </option>
              )}
              {!filteredCitiesInRegion.some((c) => c.name === currentComunaValue) &&
                currentComunaValue &&
                !normalizedQuery && (
                  <option value={currentComunaValue} className="bg-[#131115] text-white">
                    {currentComunaValue}
                  </option>
                )}
            </select>

            {crossRegionMatches.length > 0 && (
              <div className="rounded-lg bg-[#1A161F] border border-[#D4AF37]/25 p-2 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#E5C668]">
                  Coincidencias en otras regiones:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {crossRegionMatches.map((match) => (
                    <button
                      key={`${match.regionSlug}-${match.slug}`}
                      type="button"
                      onClick={() => handleCitySelect(match.name, match.regionSlug)}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-white/5 hover:bg-[#D4AF37]/20 border border-white/10 hover:border-[#D4AF37]/40 text-zinc-200 transition-colors cursor-pointer"
                    >
                      {match.name}{' '}
                      <span className="text-zinc-400">({match.regionShortName})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Optional "De paso / De gira" toggle */}
      {showTouringOption && onTouringChange && (
        <div className="rounded-xl bg-[#09080A]/80 border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(isTouring)}
              onChange={(e) =>
                onTouringChange({
                  isTouring: e.target.checked,
                  touringUntil: e.target.checked ? touringUntil : '',
                })
              }
              className="accent-[#D4AF37] w-4 h-4 rounded"
            />
            <span className="text-xs text-zinc-200 font-medium inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#D4AF37]" />
              Estoy de paso / de gira en esta ciudad
            </span>
          </label>

          {isTouring && (
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={touringUntil}
                onChange={(e) =>
                  onTouringChange({ isTouring: true, touringUntil: e.target.value })
                }
                placeholder="Ej: Hasta el 25 de nov"
                maxLength={40}
                className="w-44 px-2.5 py-1.5 rounded-lg bg-[#131115] border border-white/15 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
