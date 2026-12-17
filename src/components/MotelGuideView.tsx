import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin,
  PhoneCall,
  Shield,
  CheckCircle2,
  Building2,
  ExternalLink,
  Info,
  ArrowRight,
} from 'lucide-react';
import { MotelGuide } from '../types';
import { subscribePublicMotels } from '../services/api';
import {
  CITIES_SEO_CONFIG,
  getCityBySlug,
  isPlainLeftClick,
  matchesCityMotel,
  normalizeChileSearch,
} from '../utils/seoRoutes';

interface MotelGuideViewProps {
  citySlug?: string | null;
  onSelectCityMotels?: (slug: string | null) => void;
  onOpenCityDirectory?: (slug: string | null) => void;
}

export const MotelGuideView: React.FC<MotelGuideViewProps> = ({
  citySlug = null,
  onSelectCityMotels,
  onOpenCityDirectory,
}) => {
  const [liveMotels, setLiveMotels] = useState<MotelGuide[]>([]);
  const [selectedComuna, setSelectedComuna] = useState<string>('all');

  const activeCity = useMemo(() => getCityBySlug(citySlug), [citySlug]);

  useEffect(() => {
    const unsubscribe = subscribePublicMotels(setLiveMotels);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    setSelectedComuna('all');
  }, [citySlug]);

  const availableComunas = useMemo(() => {
    if (activeCity) {
      const set = new Set<string>(activeCity.comunasRelacionadas);
      liveMotels
        .filter((m) => matchesCityMotel(m, activeCity))
        .forEach((m) => set.add(m.comuna));
      return Array.from(set);
    }
    const set = new Set<string>([
      'Castro',
      'Ancud',
      'Quellón',
      'Chonchi',
      'Dalcahue',
      'Puqueldón / Isla Lemuy',
      'Queilen',
      'Quemchi',
      'Curaco de Vélez',
      'Achao / Quinchao',
    ]);
    liveMotels.forEach((m) => set.add(m.comuna));
    return Array.from(set);
  }, [liveMotels, activeCity]);

  const filteredMotels = useMemo(() => {
    return liveMotels.filter((m) => {
      if (activeCity && !matchesCityMotel(m, activeCity)) return false;
      if (selectedComuna !== 'all') {
        const target = normalizeChileSearch(selectedComuna);
        const item = normalizeChileSearch(m.comuna);
        if (item !== target && !item.includes(target.split(' ')[0])) return false;
      }
      return true;
    });
  }, [liveMotels, activeCity, selectedComuna]);

  const formatCLP = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-14 space-y-8">
      {/* Luxury Editorial Header */}
      <div className="bg-[#131115] p-6 sm:p-8 rounded-2xl border border-white/[0.08] space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
              {activeCity
                ? `Guía Verificada de Alojamientos Discretos · ${activeCity.region}`
                : 'Guía Verificada de Alojamientos Discretos · Chiloé y Chile'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F1EB]">
              {activeCity
                ? activeCity.motelTitle.split(' | ')[0]
                : 'Moteles & Cabañas Privadas en Chiloé y Chile'}
            </h1>
            <p className="text-xs sm:text-sm text-[#A69F96] max-w-2xl leading-relaxed">
              {activeCity
                ? `${activeCity.motelIntro} Publicamos únicamente establecimientos reales con dirección verificada y fotografía oficial autorizada.`
                : 'Publicamos únicamente establecimientos reales con direcciones verificadas y fotografía oficial autorizada por cada recinto en las 16 regiones de Chile.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedComuna}
              onChange={(e) => setSelectedComuna(e.target.value)}
              aria-label="Filtrar moteles por comuna"
              className="bg-[#09080A] border border-white/[0.1] rounded-xl px-4 py-2.5 text-xs font-medium text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
            >
              <option value="all">
                {activeCity ? `Todo ${activeCity.name}` : 'Todas las Comunas'}
              </option>
              {availableComunas.map((comuna) => (
                <option key={comuna} value={comuna}>
                  {comuna}
                </option>
              ))}
            </select>

            {activeCity && (
              <a
                href={`/${activeCity.slug}`}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenCityDirectory?.(activeCity.slug);
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Avisos en {activeCity.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Crawlable Geographic Navigation Bar: Chiloé + 8 Chilean Cities */}
        <nav
          aria-label="Guías de moteles por ciudad en Chile"
          className="pt-4 border-t border-white/[0.08] flex items-center gap-1.5 overflow-x-auto scrollbar-none"
        >
          <a
            href="/moteles"
            aria-current={!activeCity ? 'page' : undefined}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onSelectCityMotels?.(null);
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 border transition-colors ${
              !activeCity
                ? 'bg-[#D4AF37] text-[#09080A] border-[#D4AF37] font-semibold'
                : 'bg-[#09080A] border-white/[0.08] text-[#D6CFC6] hover:border-[#D4AF37]/50 hover:text-white'
            }`}
          >
            Chiloé
          </a>
          {CITIES_SEO_CONFIG.map((city) => {
            const isCurrent = activeCity?.slug === city.slug;
            return (
              <a
                key={city.slug}
                href={`/moteles/${city.slug}`}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onSelectCityMotels?.(city.slug);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 border transition-colors ${
                  isCurrent
                    ? 'bg-[#D4AF37] text-[#09080A] border-[#D4AF37] font-semibold'
                    : 'bg-[#09080A] border-white/[0.08] text-[#D6CFC6] hover:border-[#D4AF37]/50 hover:text-white'
                }`}
              >
                {city.name}
              </a>
            );
          })}
        </nav>
      </div>

      {/* Live Authorized Motels from SQLite */}
      {filteredMotels.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredMotels.map((motel) => (
            <article
              key={motel.id}
              className="group bg-[#131115] border border-white/[0.08] rounded-2xl overflow-hidden hover:border-[#D4AF37]/45 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#09080A]">
                  <img
                    src={motel.photo}
                    alt={`${motel.name} en ${motel.comuna}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09080A]/80 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#09080A]/80 backdrop-blur-md text-[11px] font-medium text-[#E5C668] border border-white/10 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Privacidad {motel.discretionLevel}</span>
                  </div>
                  <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-[#09080A]/80 text-[11px] font-semibold text-[#E5C668] tabular-nums">
                    ★ {motel.rating.toFixed(1)}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-[#D4AF37] font-medium mb-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        {activeCity ? `${motel.comuna}, ${activeCity.region}` : motel.comuna}
                      </span>
                    </div>
                    <h2 className="font-editorial text-2xl font-semibold text-[#F5F1EB]">
                      {motel.name}
                    </h2>
                    <p className="text-xs text-[#A69F96] mt-1">{motel.address}</p>
                  </div>

                  {motel.features.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {motel.features.map((feat, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-[#1A171D] text-[#D6CFC6] border border-white/[0.06]"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#D4AF37]" />
                          {feat}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="bg-[#09080A] rounded-xl p-3 border border-white/[0.08] grid grid-cols-2 gap-2 text-center">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#A69F96] block">
                        3 Horas
                      </span>
                      <span className="text-sm font-semibold text-[#F5F1EB] font-mono tabular-nums">
                        {formatCLP(motel.price3HoursCLP)}
                      </span>
                    </div>
                    <div className="border-l border-white/[0.08] pl-2">
                      <span className="text-[10px] uppercase tracking-wider text-[#E5C668] block">
                        Noche Completa
                      </span>
                      <span className="text-sm font-semibold text-[#E5C668] font-mono tabular-nums">
                        {formatCLP(motel.priceOvernightCLP)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0 flex gap-2">
                <a
                  href={`tel:${motel.phone.replace(/\s+/g, '')}`}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Llamar ({motel.phone})</span>
                </a>
                {motel.website && (
                  <a
                    href={motel.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-[#1A171D] hover:bg-white/[0.1] text-[#D6CFC6] border border-white/[0.08]"
                    title="Sitio oficial"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : activeCity ? (
        /* City-specific Anti-Thin-Content Partner Onboarding (ZERO Fake Motels) */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#131115] border border-[#D4AF37]/30 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
                <Building2 className="w-5 h-5" />
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                  Guía Oficial · {activeCity.region}
                </p>
                <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB] mt-1">
                  ¿Administras un motel o cabaña discreta en {activeCity.name}?
                </h2>
                <p className="text-xs sm:text-sm text-[#A69F96] mt-2 leading-relaxed">
                  {activeCity.motelIntro} No inventamos recintos ni copiamos fotos sin permiso:
                  incorporamos únicamente moteles, suites y cabañas verificadas en{' '}
                  {activeCity.comunasRelacionadas.join(', ')}.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#D6CFC6]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>Ficha oficial con fotografías propias y tarifas referenciales en CLP.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>Llamada directa a recepción sin intermediarios ni comisiones por estadía.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>
                    Posicionamiento orgánico dedicado en <span className="font-mono text-[#E5C668]">/moteles/{activeCity.slug}</span>.
                  </span>
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href={`/${activeCity.slug}`}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenCityDirectory?.(activeCity.slug);
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Ver Avisos en {activeCity.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <a
                href="/moteles"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onSelectCityMotels?.(null);
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-[#1A171D] hover:bg-white/[0.1] text-[#F5F1EB] border border-white/[0.08] text-xs font-medium"
              >
                Ver Moteles de Chiloé
              </a>
            </div>
          </div>

          <div className="bg-[#131115] border border-white/[0.08] rounded-2xl p-6 sm:p-7 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
              Sectores de Alojamiento en {activeCity.name}
            </p>
            <h3 className="font-editorial text-2xl font-semibold text-[#F5F1EB]">
              Privacidad y coordinación en {activeCity.region}
            </h3>
            <p className="text-xs sm:text-sm text-[#D6CFC6] leading-relaxed">
              {activeCity.editorialCopy}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {activeCity.comunasRelacionadas.map((sector) => (
                <span
                  key={sector}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-[#09080A] border border-white/[0.08] text-[#D6CFC6]"
                >
                  {sector}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Verified Public Reference & Partner Onboarding for Chiloé (ZERO Fake Motels) */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Verified Public Directory Entry: Motel Muac (Castro) */}
          <article className="bg-[#131115] border border-[#D4AF37]/30 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                  Referencia Pública Real · Castro
                </span>
                <span className="text-[11px] text-[#A69F96] inline-flex items-center gap-1">
                  <Info className="w-3.5 h-3.5" />
                  Sin foto hasta autorización oficial
                </span>
              </div>

              <div>
                <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB]">
                  Motel Muac
                </h2>
                <p className="text-xs text-[#D6CFC6] mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Av. Galvarino Riveros 2617, Castro, Chiloé
                </p>
              </div>

              <p className="text-xs text-[#A69F96] leading-relaxed">
                Establecimiento real ubicado en el acceso norte de Castro. Habitaciones temáticas
                con estacionamiento privado techado, privacidad directa y atención continua.
              </p>

              <div className="bg-[#09080A] rounded-xl p-3.5 border border-white/[0.08] grid grid-cols-2 gap-3 text-center">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#A69F96] block">
                    Referencia 3 Horas
                  </span>
                  <span className="text-base font-semibold text-[#F5F1EB] font-mono tabular-nums">
                    $30.000 CLP
                  </span>
                </div>
                <div className="border-l border-white/[0.08] pl-3">
                  <span className="text-[10px] uppercase tracking-wider text-[#E5C668] block">
                    Referencia 12 Horas
                  </span>
                  <span className="text-base font-semibold text-[#E5C668] font-mono tabular-nums">
                    $50.000 CLP
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href="tel:+56930738722"
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Llamar (+56 9 3073 8722)
              </a>
              <a
                href="https://motelmuac.cl"
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-4 rounded-xl bg-[#1A171D] hover:bg-white/[0.1] text-[#F5F1EB] border border-white/[0.08] text-xs font-medium flex items-center gap-1.5"
              >
                <span>Sitio oficial</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              </a>
            </div>
          </article>

          {/* Official Establishment Onboarding Card */}
          <div className="bg-[#131115] border border-white/[0.08] rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
                <Building2 className="w-5 h-5" />
              </div>

              <div>
                <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB]">
                  ¿Administras un motel o cabaña privada en Chiloé o Chile?
                </h2>
                <p className="text-xs sm:text-sm text-[#A69F96] mt-2 leading-relaxed">
                  En RelaxChiloé no utilizamos fotografías inventadas ni direcciones ficticias.
                  Integramos moteles, suites y cabañas reales en las 10 comunas de Chiloé y en las
                  16 regiones de Chile mediante autorización directa del establecimiento.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#D6CFC6]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>Ficha oficial con fotografías propias y tarifas actualizadas en CLP.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>Botón directo de llamada y reserva sin comisiones por estadía.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>
                    Alta verificada desde la administración con constancia de autorización de uso de
                    marca e imágenes.
                  </span>
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-[#09080A] border border-white/[0.08] text-xs text-[#A69F96]">
              El administrador puede dar de alta y publicar recintos autorizados directamente desde
              el módulo <strong className="text-[#E5C668]">Moteles & Cabañas</strong> de la consola
              privada.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
