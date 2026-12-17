import type React from 'react';
import { CategoryType } from '../types';
import {
  CITIES_SEO_CONFIG,
  CitySeoConfig,
  findCityByRegionOrComuna,
  findCityBySlug,
  matchesCityListing,
  matchesCityMotel,
} from '../../shared/citiesSeoConfig.js';
import {
  ALL_CHILE_CITIES,
  CHILE_16_REGIONS,
  ChileCityEntry,
  ChileRegionEntry,
  findCityBySlugInChile,
  findRegionByAny,
  matchesCityFilter,
  matchesRegionFilter,
  normalizeChileSearch,
} from '../../shared/chileLocations.js';

export {
  ALL_CHILE_CITIES,
  CHILE_16_REGIONS,
  CITIES_SEO_CONFIG,
  findCityByRegionOrComuna,
  findCityBySlug,
  findCityBySlugInChile,
  findRegionByAny,
  matchesCityFilter,
  matchesCityListing,
  matchesCityMotel,
  matchesRegionFilter,
  normalizeChileSearch,
};
export type { ChileCityEntry, ChileRegionEntry, CitySeoConfig };

export const CANONICAL_ORIGIN = 'https://www.relaxxchiloe.cl';

export interface ChiloeCommuneRoute {
  slug: string;
  label: string;
  match: string;
  regionComuna: string;
  summary: string;
}

export const CHILOE_COMMUNE_ROUTES: ChiloeCommuneRoute[] = [
  {
    slug: 'castro',
    label: 'Castro',
    match: 'castro',
    regionComuna: 'Castro (Centro)',
    summary:
      'Capital provincial de Chiloé: perfiles independientes verificados con E-KYC, atención privada y hoteles/cabañas.',
  },
  {
    slug: 'ancud',
    label: 'Ancud',
    match: 'ancud',
    regionComuna: 'Ancud',
    summary:
      'Puerta norte de la Isla Grande: avisos verificados mayores de 18 años en Ancud con contacto directo por WhatsApp.',
  },
  {
    slug: 'quellon',
    label: 'Quellón',
    match: 'quellón',
    regionComuna: 'Quellón',
    summary:
      'Extremo sur de Chiloé: perfiles verificados en Quellón con disponibilidad diaria y trato directo sin intermediarios.',
  },
  {
    slug: 'dalcahue',
    label: 'Dalcahue',
    match: 'dalcahue',
    regionComuna: 'Dalcahue',
    summary:
      'Avisos verificados E-KYC en Dalcahue y alrededores con atención discreta en cabañas y coordinación por WhatsApp.',
  },
  {
    slug: 'chonchi',
    label: 'Chonchi',
    match: 'chonchi',
    regionComuna: 'Chonchi',
    summary:
      'Directorio privado en Chonchi, Chiloé: perfiles reales mayores de 18 años, fotos sin metadatos y reserva directa.',
  },
  {
    slug: 'quemchi',
    label: 'Quemchi',
    match: 'quemchi',
    regionComuna: 'Quemchi',
    summary:
      'Avisos verificados en Quemchi y costa oriental de Chiloé con control de identidad E-KYC y máxima discreción.',
  },
  {
    slug: 'achao',
    label: 'Achao',
    match: 'achao',
    regionComuna: 'Achao',
    summary:
      'Perfiles verificados en Achao e Isla Quinchao: publicación segura para adultos (+18) y contacto directo.',
  },
  {
    slug: 'curaco-de-velez',
    label: 'Curaco de Vélez',
    match: 'curaco',
    regionComuna: 'Curaco de Vélez',
    summary:
      'Directorio verificado en Curaco de Vélez, Isla Quinchao: privacidad absoluta y coordinación directa por WhatsApp.',
  },
  {
    slug: 'puqueldon',
    label: 'Puqueldón / Isla Lemuy',
    match: 'puqueldón',
    regionComuna: 'Puqueldón / Isla Lemuy (Chiloé)',
    summary:
      'Avisos verificados en Puqueldón e Isla Lemuy, Chiloé: plataforma editorial segura con verificación E-KYC obligatoria.',
  },
  {
    slug: 'queilen',
    label: 'Queilen',
    match: 'queilen',
    regionComuna: 'Queilen (Chiloé)',
    summary:
      'Avisos verificados en Queilen, costa suroriental de Chiloé: discreción absoluta, verificación E-KYC y contacto directo por WhatsApp.',
  },
];

const CATEGORY_TO_SLUG: Partial<Record<CategoryType, string>> = {
  elite: 'elite',
  destacadas_vip: 'destacadas-vip',
  destacadas_top: 'destacadas-top',
  masajistas: 'masajistas',
  destacadas: 'destacadas',
  maduras: 'maduras',
  trans: 'trans',
  fantasias: 'fantasias',
  creadoras_contenido: 'creadoras-contenido',
  chiloe: 'chiloe',
  vina_del_mar: 'vina-del-mar',
  videollamadas: 'videollamadas',
  venta_packs: 'venta-packs',
  fono_erotico: 'fono-erotico',
};

const SLUG_TO_CATEGORY: Record<string, CategoryType> = Object.entries(CATEGORY_TO_SLUG).reduce(
  (acc, [catId, slug]) => {
    acc[slug] = catId as CategoryType;
    acc[catId] = catId as CategoryType;
    return acc;
  },
  {} as Record<string, CategoryType>
);

export function getCategorySlug(categoryId: CategoryType): string {
  if (categoryId === 'todos') return '';
  return CATEGORY_TO_SLUG[categoryId] || categoryId.replace(/_/g, '-');
}

export function getCategoryPath(categoryId: CategoryType): string {
  if (categoryId === 'todos') return '/';
  return `/categoria/${getCategorySlug(categoryId)}`;
}

export function getCategoryIdFromSlug(slug: string | null | undefined): CategoryType | null {
  if (!slug) return null;
  const normalized = slug.trim().toLowerCase();
  return SLUG_TO_CATEGORY[normalized] || null;
}

export function getCommuneBySlug(slug: string | null | undefined): ChiloeCommuneRoute | null {
  if (!slug) return null;
  const normalized = slug.trim().toLowerCase();
  const effective = normalized === 'quinchao' ? 'achao' : normalized;
  return CHILOE_COMMUNE_ROUTES.find((c) => c.slug === effective) || null;
}

export function getCommuneByComunaValue(comunaValue: string | null | undefined): ChiloeCommuneRoute | null {
  if (!comunaValue || comunaValue === 'all') return null;
  const normalized = comunaValue
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return (
    CHILOE_COMMUNE_ROUTES.find((c) => {
      const target = c.match
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return normalized.includes(target);
    }) || null
  );
}

export function getCommuneSlugFromPathname(pathname: string): string | null {
  const match = pathname.toLowerCase().match(/^\/chiloe\/([a-z0-9-]+)\/?$/);
  if (!match) return null;
  return getCommuneBySlug(match[1]) ? match[1] : null;
}

export function getCategoryFromPathname(pathname: string): CategoryType | null {
  const match = pathname.toLowerCase().match(/^\/categoria\/([a-z0-9_-]+)\/?$/);
  if (!match) return null;
  return getCategoryIdFromSlug(match[1]);
}

export function getCityBySlug(slug: string | null | undefined): CitySeoConfig | null {
  return findCityBySlug(slug);
}

export function getCitySlugFromPathname(pathname: string): string | null {
  const match = pathname.toLowerCase().match(/^\/([a-z0-9-]+)\/?$/);
  if (!match) return null;
  const slug = match[1];
  if (['moteles', 'foro', 'relatos', 'admin', 'admin-portal', 'categoria', 'chiloe', 'region', 'perfil'].includes(slug)) {
    return null;
  }
  const coreCity = findCityBySlug(slug);
  if (coreCity) return coreCity.slug;
  const anyChileCity = findCityBySlugInChile(slug);
  if (anyChileCity && !anyChileCity.isChiloe) return anyChileCity.slug;
  return null;
}

export function getRegionSlugFromPathname(pathname: string): string | null {
  const match = pathname.toLowerCase().match(/^\/region\/([a-z0-9-]+)\/?$/);
  if (!match) return null;
  const found = findRegionByAny(match[1]);
  return found ? found.slug : null;
}

export function getMotelCitySlugFromPathname(pathname: string): string | null {
  const match = pathname.toLowerCase().match(/^\/moteles\/([a-z0-9-]+)\/?$/);
  if (!match) return null;
  const found = findCityBySlug(match[1]);
  return found ? found.slug : null;
}

export function getCityByComunaValue(comunaValue: string | null | undefined): CitySeoConfig | null {
  if (!comunaValue || comunaValue === 'all') return null;
  return findCityByRegionOrComuna(null, comunaValue);
}

export function isPlainLeftClick(e: React.MouseEvent): boolean {
  return (
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey
  );
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string, extraAttr?: { name: string; value: string }) {
  const selector = extraAttr
    ? `link[rel="${rel}"][${extraAttr.name}="${extraAttr.value}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (extraAttr) el.setAttribute(extraAttr.name, extraAttr.value);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function syncClientSeoMeta({
  title,
  description,
  canonicalPath,
  robots = 'index, follow',
}: {
  title: string;
  description: string;
  canonicalPath: string;
  robots?: string;
}) {
  if (typeof document === 'undefined') return;
  const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  const canonicalUrl = `${CANONICAL_ORIGIN}${cleanPath === '/' ? '/' : cleanPath.replace(/\/+$/, '')}`;

  document.title = title;
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('name', 'robots', robots);
  upsertLinkTag('canonical', canonicalUrl);
  upsertLinkTag('alternate', canonicalUrl, { name: 'hreflang', value: 'es-CL' });
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', description);
}
