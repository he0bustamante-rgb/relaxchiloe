import { db, mapListingRow, mapMotelRow } from './db.js';
import {
  CITIES_SEO_CONFIG,
  findCityByRegionOrComuna,
  findCityBySlug,
  matchesCityListing,
  matchesCityMotel,
} from '../shared/citiesSeoConfig.js';
import {
  ALL_CHILE_CITIES,
  CHILE_16_REGIONS,
  findCityBySlugInChile,
  findRegionByAny,
  matchesCityFilter,
  matchesRegionFilter,
} from '../shared/chileLocations.js';

export const CANONICAL_ORIGIN = (
  process.env.SITE_URL || 'https://www.relaxxchiloe.cl'
).replace(/\/+$/, '');

export const DEFAULT_OG_IMAGE = `${CANONICAL_ORIGIN}/og-default.jpg`;

export const CHILOE_COMMUNES_SEO = [
  {
    slug: 'castro',
    name: 'Castro',
    match: 'castro',
    summary:
      'Capital provincial de Chiloé: perfiles independientes con verificación E-KYC, atención en departamento privado, hoteles y cabañas con vista al fiordo.',
  },
  {
    slug: 'ancud',
    name: 'Ancud',
    match: 'ancud',
    summary:
      'Puerta norte de la Isla Grande de Chiloé: avisos verificados mayores de 18 años en Ancud con contacto directo por WhatsApp y máxima discreción.',
  },
  {
    slug: 'quellon',
    name: 'Quellón',
    match: 'quellón',
    summary:
      'Extremo sur de Chiloé: directorio actualizado de perfiles verificados en Quellón con disponibilidad diaria, tarifas transparentes y trato directo.',
  },
  {
    slug: 'dalcahue',
    name: 'Dalcahue',
    match: 'dalcahue',
    summary:
      'Encuentros discretos y avisos verificados en Dalcahue y alrededores, con atención en cabañas privadas y coordinación directa por WhatsApp.',
  },
  {
    slug: 'chonchi',
    name: 'Chonchi',
    match: 'chonchi',
    summary:
      'Avisos reales y verificados E-KYC en Chonchi, Chiloé: privacidad garantizada, fotografía sin metadatos y contacto sin intermediarios.',
  },
  {
    slug: 'quemchi',
    name: 'Quemchi',
    match: 'quemchi',
    summary:
      'Directorio verificado en Quemchi y costa oriental de Chiloé: perfiles reales mayores de 18 años con atención reservada.',
  },
  {
    slug: 'achao',
    name: 'Achao',
    match: 'achao',
    summary:
      'Avisos verificados en Achao e Isla Quinchao, Chiloé: publicación con control de identidad E-KYC y contacto directo por WhatsApp.',
  },
  {
    slug: 'curaco-de-velez',
    name: 'Curaco de Vélez',
    match: 'curaco',
    summary:
      'Directorio privado en Curaco de Vélez, Isla Quinchao: discreción absoluta, perfiles verificados y coordinación directa.',
  },
  {
    slug: 'puqueldon',
    name: 'Puqueldón / Isla Lemuy',
    match: 'puqueldón',
    summary:
      'Avisos verificados en Puqueldón e Isla Lemuy, Chiloé: plataforma editorial segura para mayores de 18 años con verificación E-KYC.',
  },
  {
    slug: 'queilen',
    name: 'Queilen',
    match: 'queilen',
    summary:
      'Avisos verificados en Queilen, costa suroriental de Chiloé: discreción absoluta, verificación E-KYC y contacto directo por WhatsApp.',
  },
];

export const CATEGORIES_SEO = [
  {
    slug: 'elite',
    categoryId: 'elite',
    title: 'Elite',
    description:
      'Selección Elite de RelaxChiloé: perfiles exclusivos en Castro, Ancud, Quellón y Chile con verificación presencial E-KYC y fotografía editorial.',
  },
  {
    slug: 'destacadas-vip',
    categoryId: 'destacadas_vip',
    title: 'Destacadas VIP',
    description:
      'Anunciantes Destacadas VIP con prioridad en portada, disponibilidad confirmada hoy y contacto directo por WhatsApp en Chiloé.',
  },
  {
    slug: 'destacadas-top',
    categoryId: 'destacadas_top',
    title: 'Destacadas Top',
    description:
      'Perfiles Destacadas Top más visitados de la semana en Castro, Ancud, Quellón y la Región de Los Lagos.',
  },
  {
    slug: 'masajistas',
    categoryId: 'masajistas',
    title: 'Masajistas & Spa',
    description:
      'Masajes relajantes, sensitivos y aromaterapia en espacios privados climatizados en Chiloé y Los Lagos.',
  },
  {
    slug: 'destacadas',
    categoryId: 'destacadas',
    title: 'Destacadas',
    description:
      'Perfiles independientes destacados con verificación E-KYC y contacto directo sin intermediarios en Chiloé.',
  },
  {
    slug: 'maduras',
    categoryId: 'maduras',
    title: 'Maduras',
    description:
      'Elegancia, experiencia y discreción absoluta para encuentros sin apuros en Castro, Ancud, Quellón y Chile.',
  },
  {
    slug: 'trans',
    categoryId: 'trans',
    title: 'Trans',
    description:
      'Perfiles Trans verificados E-KYC con fotografía real y atención privada en Chiloé, Los Lagos y Chile.',
  },
  {
    slug: 'fantasias',
    categoryId: 'fantasias',
    title: 'Fantasías & Parejas',
    description:
      'Experiencias temáticas, lencería y atención cordial a parejas adultas verificadas en RelaxChiloé.',
  },
  {
    slug: 'creadoras-contenido',
    categoryId: 'creadoras_contenido',
    title: 'Creadoras de Contenido',
    description:
      'Creadoras de contenido exclusivas verificadas en Chile: galerías privadas, sesiones personalizadas y trato directo.',
  },
  {
    slug: 'chiloe',
    categoryId: 'chiloe',
    title: 'Chiloé Local',
    description:
      'Anunciantes presentes actualmente en Castro, Ancud, Quellón, Dalcahue, Chonchi, Quemchi, Achao, Curaco de Vélez y Puqueldón.',
  },
  {
    slug: 'vina-del-mar',
    categoryId: 'vina_del_mar',
    title: 'Viña del Mar & Costa',
    description:
      'Directorio verificado E-KYC en Viña del Mar, Reñaca, Concón y Valparaíso con contacto directo.',
  },
  {
    slug: 'videollamadas',
    categoryId: 'videollamadas',
    title: 'Videollamadas Privadas',
    description:
      'Sesiones de videollamada privada 1 a 1 con anunciantes verificadas y privacidad asegurada en todo Chile.',
  },
  {
    slug: 'venta-packs',
    categoryId: 'venta_packs',
    title: 'Sets & Fotografía',
    description:
      'Colecciones exclusivas de fotografía y video creadas por anunciantes verificadas E-KYC en RelaxChiloé.',
  },
  {
    slug: 'fono-erotico',
    categoryId: 'fono_erotico',
    title: 'Fono Privado',
    description:
      'Llamadas de voz reservadas con atención directa en horario extendido en RelaxChiloé.',
  },
];

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function toAbsoluteUrl(maybeRelative) {
  if (!maybeRelative || typeof maybeRelative !== 'string') return DEFAULT_OG_IMAGE;
  if (maybeRelative.startsWith('https://') || maybeRelative.startsWith('http://')) {
    return maybeRelative;
  }
  if (maybeRelative.startsWith('/')) {
    return `${CANONICAL_ORIGIN}${maybeRelative}`;
  }
  return DEFAULT_OG_IMAGE;
}

function toIsoDate(timestampMs) {
  const n = Number(timestampMs);
  if (!n || Number.isNaN(n)) return new Date().toISOString().slice(0, 10);
  return new Date(n).toISOString().slice(0, 10);
}

function getActiveListingsFromDb() {
  const now = Date.now();
  const rows = db
    .prepare(
      `SELECT * FROM listings
       WHERE status = 'active'
         AND (expiresAt IS NULL OR expiresAt = 0 OR expiresAt > ?)
       ORDER BY isVIP DESC, COALESCE(bumpedAt, updatedAt, createdAt) DESC`
    )
    .all(now);
  return rows.map((row) => ({
    listing: mapListingRow(row),
    updatedAt: row.updatedAt || row.createdAt || now,
  }));
}

function getActiveMotelsFromDb() {
  const rows = db
    .prepare('SELECT * FROM motels WHERE active = 1 ORDER BY createdAt DESC')
    .all();
  return rows.map((row) => ({
    motel: mapMotelRow(row),
    updatedAt: row.updatedAt || row.createdAt || Date.now(),
  }));
}

function findCategoryBySlug(rawSlug) {
  const slug = String(rawSlug || '').toLowerCase();
  return CATEGORIES_SEO.find(
    (c) => c.slug === slug || c.categoryId === slug || c.categoryId.replace(/_/g, '-') === slug
  );
}

function findCommuneBySlug(rawSlug) {
  const slug = String(rawSlug || '').toLowerCase();
  const effective = slug === 'quinchao' ? 'achao' : slug;
  return CHILOE_COMMUNES_SEO.find((c) => c.slug === effective);
}

function matchesCategory(listing, categoryId) {
  if (categoryId === 'elite') {
    return Boolean(listing.isElite || listing.tier === 'elite' || listing.category === 'elite');
  }
  if (categoryId === 'destacadas_vip') {
    return Boolean(listing.isVIP || listing.tier === 'vip' || listing.category === 'destacadas_vip');
  }
  if (categoryId === 'destacadas_top') {
    return Boolean(listing.isTop || listing.tier === 'top' || listing.category === 'destacadas_top');
  }
  return listing.category === categoryId;
}

function matchesCommune(listing, communeEntry) {
  if (listing.citySlug && listing.citySlug === communeEntry.slug) return true;
  const itemComuna = normalizeText(listing.comuna);
  const targetMatch = normalizeText(communeEntry.match);
  if (communeEntry.slug === 'puqueldon' && itemComuna.includes('lemuy')) return true;
  if (communeEntry.slug === 'achao' && itemComuna.includes('quinchao')) return true;
  return itemComuna.includes(targetMatch);
}

function buildCommunesNavHtml() {
  const links = CHILOE_COMMUNES_SEO.map(
    (c) => `<a href="/chiloe/${escapeHtml(c.slug)}">${escapeHtml(c.name)}</a>`
  ).join(' · ');
  return `<nav aria-label="Comunas de Chiloé">${links} · <a href="/moteles">Guía de Moteles y Cabañas de Chiloé</a></nav>`;
}

function buildCitiesNavHtml(excludeSlug = null) {
  const links = CITIES_SEO_CONFIG.filter((c) => c.slug !== excludeSlug)
    .map((c) => `<a href="/${escapeHtml(c.slug)}">Avisos en ${escapeHtml(c.name)}</a>`)
    .join(' · ');
  return `<nav aria-label="Cobertura en Chile">${links}</nav>`;
}

function buildListingsLinksHtml(entries, limit = 16, locationLabel = 'Chiloé') {
  if (!entries.length) {
    return `<p>Convocatoria abierta para anunciantes verificadas con E-KYC en ${escapeHtml(
      locationLabel
    )}. Sin perfiles ficticios.</p>`;
  }
  const items = entries
    .slice(0, limit)
    .map(({ listing }) => {
      const shortComuna = listing.comuna.replace(/\s*\(.*?\)\s*/g, '').trim();
      return `<li><a href="/perfil/${escapeHtml(listing.id)}">${escapeHtml(listing.name)} (${escapeHtml(
        listing.age
      )} años) en ${escapeHtml(shortComuna)} — ${escapeHtml(listing.title)}</a></li>`;
    })
    .join('');
  return `<ul>${items}</ul>`;
}

/**
 * Canonical HTTP 301 redirect middleware:
 * - Forces https://www.relaxxchiloe.cl when accessed on apex (relaxxchiloe.cl) or insecure http on www.relaxxchiloe.cl
 * - Normalizes duplicate/trailing slashes on non-API GET routes (e.g. /chiloe/castro/ -> /chiloe/castro)
 */
export function canonicalRedirectMiddleware(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/assets/')) {
    next();
    return;
  }

  const host = String(req.headers.host || '').toLowerCase().split(':')[0];
  const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim()
    .toLowerCase();

  let cleanPath = req.path;
  if (cleanPath.length > 1) {
    cleanPath = cleanPath.replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
  }

  const queryIndex = req.originalUrl.indexOf('?');
  const querySuffix = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';

  const isProductionApex = host === 'relaxxchiloe.cl';
  const isProductionWwwHttp = host === 'www.relaxxchiloe.cl' && forwardedProto !== 'https';

  if (isProductionApex || isProductionWwwHttp) {
    res.redirect(301, `${CANONICAL_ORIGIN}${cleanPath}${querySuffix}`);
    return;
  }

  if (cleanPath !== req.path) {
    res.redirect(301, `${cleanPath}${querySuffix}`);
    return;
  }

  next();
}

/**
 * Dynamic GET /robots.txt
 */
export function handleRobotsTxt(_req, res) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /admin-portal',
      'Disallow: /api/',
      '',
      `Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`,
      '',
    ].join('\n')
  );
}

/**
 * Dynamic GET /sitemap.xml generated directly from SQLite active listings & motels
 */
export function handleSitemapXml(_req, res) {
  const activeListings = getActiveListingsFromDb();
  const activeMotels = getActiveMotelsFromDb();
  const latestListingMs = activeListings[0]?.updatedAt || Date.now();
  const latestMotelMs = activeMotels[0]?.updatedAt || latestListingMs;
  const todayIso = toIsoDate(Date.now());

  const urls = [
    {
      loc: `${CANONICAL_ORIGIN}/`,
      lastmod: toIsoDate(latestListingMs),
      changefreq: 'daily',
      priority: '1.0',
    },
    {
      loc: `${CANONICAL_ORIGIN}/moteles`,
      lastmod: toIsoDate(latestMotelMs),
      changefreq: 'weekly',
      priority: '0.85',
    },
    {
      loc: `${CANONICAL_ORIGIN}/foro`,
      lastmod: todayIso,
      changefreq: 'daily',
      priority: '0.7',
    },
    {
      loc: `${CANONICAL_ORIGIN}/relatos`,
      lastmod: todayIso,
      changefreq: 'weekly',
      priority: '0.7',
    },
  ];

  // All 10 Chiloé commune landing pages (always included)
  for (const commune of CHILOE_COMMUNES_SEO) {
    const matching = activeListings.filter(({ listing }) => matchesCommune(listing, commune));
    urls.push({
      loc: `${CANONICAL_ORIGIN}/chiloe/${commune.slug}`,
      lastmod: toIsoDate(matching[0]?.updatedAt || latestListingMs),
      changefreq: 'daily',
      priority: commune.slug === 'castro' || commune.slug === 'ancud' || commune.slug === 'quellon' ? '0.9' : '0.8',
    });
  }

  // All 14 core national Chilean city landing pages + their dedicated /moteles/:citySlug guides (always included)
  const coreCitySlugs = new Set();
  for (const city of CITIES_SEO_CONFIG) {
    coreCitySlugs.add(city.slug);
    const matchingCityListings = activeListings.filter(({ listing }) =>
      matchesCityListing(listing, city)
    );
    urls.push({
      loc: `${CANONICAL_ORIGIN}/${city.slug}`,
      lastmod: toIsoDate(matchingCityListings[0]?.updatedAt || latestListingMs),
      changefreq: 'daily',
      priority: '0.9',
    });

    const matchingCityMotels = activeMotels.filter(({ motel }) => matchesCityMotel(motel, city));
    urls.push({
      loc: `${CANONICAL_ORIGIN}/moteles/${city.slug}`,
      lastmod: toIsoDate(matchingCityMotels[0]?.updatedAt || latestMotelMs),
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  // Progressive SEO: automatically include any of the 16 regions with >= 1 active listing (plus Los Lagos always)
  for (const region of CHILE_16_REGIONS) {
    const matchingRegion = activeListings.filter(({ listing }) =>
      matchesRegionFilter(listing, region.slug)
    );
    if (region.slug === 'los-lagos' || matchingRegion.length > 0) {
      urls.push({
        loc: `${CANONICAL_ORIGIN}/region/${region.slug}`,
        lastmod: toIsoDate(matchingRegion[0]?.updatedAt || latestListingMs),
        changefreq: 'daily',
        priority: '0.8',
      });
    }
  }

  // Progressive SEO: automatically include any other Chilean city/commune once it has >= 1 active listing
  const seenExtraCities = new Set();
  for (const city of ALL_CHILE_CITIES) {
    if (city.isChiloe || coreCitySlugs.has(city.slug) || seenExtraCities.has(city.slug)) continue;
    const matching = activeListings.filter(({ listing }) => matchesCityFilter(listing, city.slug));
    if (matching.length > 0) {
      seenExtraCities.add(city.slug);
      urls.push({
        loc: `${CANONICAL_ORIGIN}/${city.slug}`,
        lastmod: toIsoDate(matching[0]?.updatedAt || latestListingMs),
        changefreq: 'daily',
        priority: '0.8',
      });
    }
  }

  // All 14 public category pages
  for (const cat of CATEGORIES_SEO) {
    const matching = activeListings.filter(({ listing }) => matchesCategory(listing, cat.categoryId));
    urls.push({
      loc: `${CANONICAL_ORIGIN}/categoria/${cat.slug}`,
      lastmod: toIsoDate(matching[0]?.updatedAt || latestListingMs),
      changefreq: 'daily',
      priority: '0.75',
    });
  }

  // Every active non-expired profile in SQLite
  for (const { listing, updatedAt } of activeListings) {
    urls.push({
      loc: `${CANONICAL_ORIGIN}/perfil/${listing.id}`,
      lastmod: toIsoDate(updatedAt),
      changefreq: 'daily',
      priority: listing.isVIP || listing.isElite ? '0.85' : '0.75',
    });
  }

  const xmlBody = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(
          u.lastmod
        )}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${
          u.priority
        }</priority>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=900');
  res.send(xml);
}

/**
 * Resolves full dynamic SEO payload (HTTP status, head meta, JSON-LD schemas, and semantic #root HTML)
 */
export function resolveSeoRoute(rawPath) {
  const cleanPath =
    rawPath && rawPath.length > 1 ? rawPath.replace(/\/{2,}/g, '/').replace(/\/+$/, '') : '/';
  const lowerPath = cleanPath.toLowerCase();

  // Admin routes: never indexed, never leak public listings
  if (lowerPath === '/admin' || lowerPath === '/admin-portal' || lowerPath.startsWith('/admin/')) {
    return {
      status: 200,
      canonicalPath: cleanPath,
      robots: 'noindex, nofollow',
      title: 'Consola Privada — RelaxChiloé',
      description: 'Acceso administrativo restringido de RelaxChiloé.',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLdList: [],
      semanticHtml: '<main><h1>Consola Privada RelaxChiloé</h1></main>',
      xRobotsHeader: 'noindex, nofollow',
    };
  }

  const activeListings = getActiveListingsFromDb();

  // 1. Home (/)
  if (cleanPath === '/') {
    const title = 'RelaxChiloé | Avisos Verificados y Acompañantes en Todo Chile (+18)';
    const description =
      'Portal nacional de avisos verificados para adultos (+18) en todo Chile: Santiago, Viña del Mar, Concepción, Puerto Montt, Osorno, Antofagasta, Punta Arenas, Chiloé y las 16 regiones.';

    const websiteSchema = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'RelaxChiloé',
      alternateName: 'RelaxXChiloé',
      url: `${CANONICAL_ORIGIN}/`,
      inLanguage: 'es-CL',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${CANONICAL_ORIGIN}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    };

    const orgSchema = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'RelaxChiloé',
      url: `${CANONICAL_ORIGIN}/`,
      logo: `${CANONICAL_ORIGIN}/icon.svg`,
      areaServed: [
        {
          '@type': 'Country',
          name: 'Chile',
        },
        ...CHILE_16_REGIONS.map((region) => ({
          '@type': 'AdministrativeArea',
          name: `${region.name}, Chile`,
        })),
      ],
    };

    const categoriesLinks = CATEGORIES_SEO.map(
      (c) => `<a href="/categoria/${escapeHtml(c.slug)}">${escapeHtml(c.title)}</a>`
    ).join(' · ');

    const regionsLinks = CHILE_16_REGIONS.map(
      (r) => `<a href="/region/${escapeHtml(r.slug)}">${escapeHtml(r.shortName)}</a>`
    ).join(' · ');

    const semanticHtml = `
      <main>
        <h1>RelaxChiloé — Avisos Verificados y Acompañantes en Todo Chile (+18)</h1>
        <p>${escapeHtml(description)}</p>
        ${buildCitiesNavHtml()}
        ${buildCommunesNavHtml()}
        <nav aria-label="16 Regiones de Chile">${regionsLinks}</nav>
        <section>
          <h2>Perfiles Verificados en las 16 Regiones de Chile</h2>
          ${buildListingsLinksHtml(activeListings, 24, 'Todo Chile')}
        </section>
        <section>
          <h2>Colecciones Oficiales</h2>
          <p>${categoriesLinks}</p>
        </section>
      </main>
    `.trim();

    return {
      status: 200,
      canonicalPath: '/',
      robots: 'index, follow',
      title,
      description,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLdList: [websiteSchema, orgSchema],
      semanticHtml,
    };
  }

  // 1B. Regional Landing Pages (/region/:regionSlug for all 16 official regions of Chile)
  const regionMatch = lowerPath.match(/^\/region\/([a-z0-9-]+)$/);
  if (regionMatch) {
    const region = findRegionByAny(regionMatch[1]);
    if (!region) {
      return buildNotFoundSeo(cleanPath, 'Región no encontrada en RelaxChiloé.');
    }
    const matching = activeListings.filter(({ listing }) => matchesRegionFilter(listing, region.slug));
    const canonicalPath = `/region/${region.slug}`;
    const shouldIndex = region.slug === 'los-lagos' || matching.length > 0;
    const robots = shouldIndex ? 'index, follow' : 'noindex, follow';
    const title = `Avisos Verificados en ${region.shortName}, Chile (+18) | RelaxChiloé`;
    const cityNamesSample = region.cities
      .slice(0, 5)
      .map((c) => c.name.replace(/\s*\(Chiloé\)/g, ''))
      .join(', ');
    const description = `Directorio verificado (+18) en ${region.name}: ${cityNamesSample}. Control E-KYC, fotos sin metadatos GPS y trato directo por WhatsApp.`;

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: region.name,
          item: `${CANONICAL_ORIGIN}${canonicalPath}`,
        },
      ],
    };

    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `Avisos Verificados en ${region.name}`,
      numberOfItems: matching.length,
      itemListElement: matching.slice(0, 20).map(({ listing }, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${CANONICAL_ORIGIN}/perfil/${listing.id}`,
        name: `${listing.name} en ${listing.comuna}`,
      })),
    };

    const regionCitiesNav = region.cities
      .map((c) => {
        const href = c.isChiloe ? `/chiloe/${c.slug}` : `/${c.slug}`;
        return `<a href="${escapeHtml(href)}">${escapeHtml(c.name)}</a>`;
      })
      .join(' · ');

    const firstPhoto = matching[0]?.listing?.photos?.[0];
    const semanticHtml = `
      <main>
        <h1>Avisos Verificados en ${escapeHtml(region.name)}</h1>
        <p>${escapeHtml(description)}</p>
        <nav aria-label="Ciudades de ${escapeHtml(region.name)}">${regionCitiesNav}</nav>
        ${buildListingsLinksHtml(matching, 20, region.name)}
        ${buildCitiesNavHtml()}
      </main>
    `.trim();

    return {
      status: 200,
      canonicalPath,
      robots,
      xRobotsHeader: shouldIndex ? undefined : 'noindex, follow',
      title,
      description,
      ogType: 'website',
      ogImage: firstPhoto ? toAbsoluteUrl(firstPhoto) : DEFAULT_OG_IMAGE,
      jsonLdList: [breadcrumbSchema, itemListSchema],
      semanticHtml,
    };
  }

  // 2. Commune Landing Pages (/chiloe/:comunaSlug)
  const comunaMatch = lowerPath.match(/^\/chiloe\/([a-z0-9-]+)$/);
  if (comunaMatch) {
    const commune = findCommuneBySlug(comunaMatch[1]);
    if (!commune) {
      return buildNotFoundSeo(cleanPath, 'Comuna no encontrada en RelaxChiloé.');
    }

    const matching = activeListings.filter(({ listing }) => matchesCommune(listing, commune));
    const canonicalPath = `/chiloe/${commune.slug}`;
    const title = `Avisos Verificados en ${commune.name}, Chiloé | RelaxChiloé`;
    const countPart =
      matching.length > 0
        ? `${matching.length} ${matching.length === 1 ? 'perfil activo verificado' : 'perfiles activos verificados'} en ${commune.name}. `
        : '';
    const description = `${countPart}${commune.summary}`;

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: `Chiloé — ${commune.name}`,
          item: `${CANONICAL_ORIGIN}${canonicalPath}`,
        },
      ],
    };

    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `Avisos Verificados en ${commune.name}, Chiloé`,
      numberOfItems: matching.length,
      itemListElement: matching.slice(0, 20).map(({ listing }, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${CANONICAL_ORIGIN}/perfil/${listing.id}`,
        name: `${listing.name} en ${commune.name}`,
      })),
    };

    const firstPhoto = matching[0]?.listing?.photos?.[0];
    const semanticHtml = `
      <main>
        <h1>Avisos Verificados en ${escapeHtml(commune.name)}, Chiloé</h1>
        <p>${escapeHtml(description)}</p>
        ${buildListingsLinksHtml(matching, 20)}
        ${buildCommunesNavHtml()}
      </main>
    `.trim();

    return {
      status: 200,
      canonicalPath,
      robots: 'index, follow',
      title,
      description,
      ogType: 'website',
      ogImage: firstPhoto ? toAbsoluteUrl(firstPhoto) : DEFAULT_OG_IMAGE,
      jsonLdList: [breadcrumbSchema, itemListSchema],
      semanticHtml,
    };
  }

  // 3. Category Landing Pages (/categoria/:slug)
  const catMatch = lowerPath.match(/^\/categoria\/([a-z0-9_-]+)$/);
  if (catMatch) {
    const category = findCategoryBySlug(catMatch[1]);
    if (!category) {
      return buildNotFoundSeo(cleanPath, 'Colección no encontrada en RelaxChiloé.');
    }

    const matching = activeListings.filter(({ listing }) =>
      matchesCategory(listing, category.categoryId)
    );
    const canonicalPath = `/categoria/${category.slug}`;
    const title = `${category.title} en Chiloé y Chile | RelaxChiloé`;
    const description = category.description;

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: category.title,
          item: `${CANONICAL_ORIGIN}${canonicalPath}`,
        },
      ],
    };

    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${category.title} — RelaxChiloé`,
      numberOfItems: matching.length,
      itemListElement: matching.slice(0, 20).map(({ listing }, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${CANONICAL_ORIGIN}/perfil/${listing.id}`,
        name: `${listing.name} — ${category.title}`,
      })),
    };

    const firstPhoto = matching[0]?.listing?.photos?.[0];
    const semanticHtml = `
      <main>
        <h1>${escapeHtml(category.title)} en Chiloé y Chile — RelaxChiloé</h1>
        <p>${escapeHtml(description)}</p>
        ${buildListingsLinksHtml(matching, 20)}
        ${buildCommunesNavHtml()}
      </main>
    `.trim();

    return {
      status: 200,
      canonicalPath,
      robots: 'index, follow',
      title,
      description,
      ogType: 'website',
      ogImage: firstPhoto ? toAbsoluteUrl(firstPhoto) : DEFAULT_OG_IMAGE,
      jsonLdList: [breadcrumbSchema, itemListSchema],
      semanticHtml,
    };
  }

  // 4. Motels Guide (/moteles)
  if (lowerPath === '/moteles') {
    const activeMotels = getActiveMotelsFromDb();
    const title =
      'Guía de Moteles y Cabañas Discretas en Chiloé, Castro y Ancud | RelaxChiloé';
    const description =
      'Encuentra moteles, suites y cabañas discretas con estacionamiento privado en Castro, Ancud, Quellón, Dalcahue y todo Chiloé. Tarifas referenciales y contacto directo.';

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Guía de Moteles y Cabañas en Chiloé',
          item: `${CANONICAL_ORIGIN}/moteles`,
        },
      ],
    };

    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Guía de Moteles y Cabañas Discretas en Chiloé',
      numberOfItems: activeMotels.length,
      itemListElement: activeMotels.map(({ motel }, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'LodgingBusiness',
          name: motel.name,
          telephone: motel.phone,
          image: toAbsoluteUrl(motel.photo),
          address: {
            '@type': 'PostalAddress',
            streetAddress: motel.address,
            addressLocality: motel.comuna,
            addressRegion: 'Los Lagos',
            addressCountry: 'CL',
          },
          priceRange:
            motel.price3HoursCLP > 0
              ? `$${motel.price3HoursCLP.toLocaleString('es-CL')} CLP`
              : 'CLP',
        },
      })),
    };

    const motelsListHtml = activeMotels.length
      ? `<ul>${activeMotels
          .map(
            ({ motel }) =>
              `<li><strong>${escapeHtml(motel.name)}</strong> (${escapeHtml(
                motel.comuna
              )}) — ${escapeHtml(motel.address)}</li>`
          )
          .join('')}</ul>`
      : '<p>Guía oficial de moteles y cabañas autorizadas en Chiloé.</p>';

    const cityMotelsNav = CITIES_SEO_CONFIG.map(
      (c) => `<a href="/moteles/${escapeHtml(c.slug)}">Moteles en ${escapeHtml(c.name)}</a>`
    ).join(' · ');

    const semanticHtml = `
      <main>
        <h1>Guía de Moteles y Cabañas Discretas en Chiloé, Castro y Ancud</h1>
        <p>${escapeHtml(description)}</p>
        ${motelsListHtml}
        <nav aria-label="Guías de moteles en Chile">${cityMotelsNav}</nav>
        ${buildCommunesNavHtml()}
      </main>
    `.trim();

    return {
      status: 200,
      canonicalPath: '/moteles',
      robots: 'index, follow',
      title,
      description,
      ogType: 'website',
      ogImage: activeMotels[0]?.motel?.photo
        ? toAbsoluteUrl(activeMotels[0].motel.photo)
        : DEFAULT_OG_IMAGE,
      jsonLdList: [breadcrumbSchema, itemListSchema],
      semanticHtml,
    };
  }

  // 4B. City-Specific Motels Guide (/moteles/:citySlug — SafeSearch-friendly local lodging hub)
  const motelCityMatch = lowerPath.match(/^\/moteles\/([a-z0-9-]+)$/);
  if (motelCityMatch) {
    const city = findCityBySlug(motelCityMatch[1]);
    if (!city) {
      return buildNotFoundSeo(cleanPath, 'Guía de moteles no encontrada en RelaxChiloé.');
    }

    const activeMotels = getActiveMotelsFromDb().filter(({ motel }) => matchesCityMotel(motel, city));
    const canonicalPath = `/moteles/${city.slug}`;
    const h1Text = city.motelTitle.split(' | ')[0];

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Guía de Moteles', item: `${CANONICAL_ORIGIN}/moteles` },
        {
          '@type': 'ListItem',
          position: 3,
          name: `Moteles en ${city.name}`,
          item: `${CANONICAL_ORIGIN}${canonicalPath}`,
        },
      ],
    };

    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: h1Text,
      numberOfItems: activeMotels.length,
      itemListElement: activeMotels.map(({ motel }, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'LodgingBusiness',
          name: motel.name,
          telephone: motel.phone,
          image: toAbsoluteUrl(motel.photo),
          address: {
            '@type': 'PostalAddress',
            streetAddress: motel.address,
            addressLocality: motel.comuna || city.name,
            addressRegion: city.region,
            addressCountry: 'CL',
          },
          priceRange:
            motel.price3HoursCLP > 0
              ? `$${motel.price3HoursCLP.toLocaleString('es-CL')} CLP`
              : 'CLP',
        },
      })),
    };

    const motelsListHtml = activeMotels.length
      ? `<ul>${activeMotels
          .map(
            ({ motel }) =>
              `<li><strong>${escapeHtml(motel.name)}</strong> (${escapeHtml(
                motel.comuna
              )}) — ${escapeHtml(motel.address)} · Tel: ${escapeHtml(motel.phone)}</li>`
          )
          .join('')}</ul>`
      : `<p>Guía oficial de alojamientos discretos en ${escapeHtml(
          city.name
        )} (${escapeHtml(
          city.region
        )}). Integramos exclusivamente establecimientos reales con dirección verificada y fotografía oficial autorizada.</p>`;

    const neighborMotelLinks = city.neighborSlugs
      .map((s) => findCityBySlug(s))
      .filter(Boolean)
      .map((n) => `<a href="/moteles/${escapeHtml(n.slug)}">Moteles en ${escapeHtml(n.name)}</a>`)
      .join(' · ');

    const semanticHtml = `
      <main>
        <h1>${escapeHtml(h1Text)}</h1>
        <p>${escapeHtml(city.motelIntro)}</p>
        ${motelsListHtml}
        <p><a href="/${escapeHtml(city.slug)}">Ver avisos verificados en ${escapeHtml(
          city.name
        )}</a> · <a href="/moteles">Guía de Moteles de Chiloé y Chile</a></p>
        ${neighborMotelLinks ? `<nav aria-label="Moteles en ciudades cercanas">${neighborMotelLinks}</nav>` : ''}
      </main>
    `.trim();

    return {
      status: 200,
      canonicalPath,
      robots: 'index, follow',
      title: city.motelTitle,
      description: city.motelDescription,
      ogType: 'website',
      ogImage: activeMotels[0]?.motel?.photo
        ? toAbsoluteUrl(activeMotels[0].motel.photo)
        : DEFAULT_OG_IMAGE,
      jsonLdList: [breadcrumbSchema, itemListSchema],
      semanticHtml,
    };
  }

  // 5. Forum (/foro) & Stories (/relatos)
  if (lowerPath === '/foro') {
    const title = 'Foro & Seguridad Comunitaria en Chiloé | RelaxChiloé';
    const description =
      'Comunidad privada (+18) de RelaxChiloé: consejos de seguridad, experiencias reales y moderación anti-doxxing en Castro, Ancud y Quellón.';
    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Foro & Seguridad', item: `${CANONICAL_ORIGIN}/foro` },
      ],
    };
    return {
      status: 200,
      canonicalPath: '/foro',
      robots: 'index, follow',
      title,
      description,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLdList: [breadcrumbSchema],
      semanticHtml: `<main><h1>Foro & Seguridad Comunitaria — RelaxChiloé</h1><p>${escapeHtml(
        description
      )}</p>${buildCommunesNavHtml()}</main>`,
    };
  }

  if (lowerPath === '/relatos') {
    const title = 'Relatos y Experiencias Reales en Chiloé | RelaxChiloé';
    const description =
      'Lee y comparte relatos editoriales (+18) y experiencias en la Isla Grande de Chiloé dentro de RelaxChiloé.';
    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Relatos', item: `${CANONICAL_ORIGIN}/relatos` },
      ],
    };
    return {
      status: 200,
      canonicalPath: '/relatos',
      robots: 'index, follow',
      title,
      description,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      jsonLdList: [breadcrumbSchema],
      semanticHtml: `<main><h1>Relatos y Experiencias en Chiloé — RelaxChiloé</h1><p>${escapeHtml(
        description
      )}</p>${buildCommunesNavHtml()}</main>`,
    };
  }

  // 6. Profile Pages (/perfil/:slugOrId) — STRICT ZERO SOFT-404
  const profileMatch = cleanPath.match(/^\/perfil\/([a-zA-Z0-9_-]+)$/);
  if (profileMatch) {
    const slugOrId = profileMatch[1];
    const now = Date.now();
    // Exact id lookup (supports both /perfil/ad_xxx and future slug-ad_xxx)
    let row = db.prepare('SELECT * FROM listings WHERE id = ?').get(slugOrId);
    if (!row && slugOrId.includes('-')) {
      const candidateId = slugOrId.split('-').pop();
      if (candidateId) {
        row = db.prepare('SELECT * FROM listings WHERE id = ?').get(candidateId);
      }
    }

    const isExpired = Boolean(row?.expiresAt && row.expiresAt > 0 && row.expiresAt <= now);
    if (!row || row.status !== 'active' || isExpired) {
      return buildNotFoundSeo(
        cleanPath,
        'Este perfil no existe, fue dado de baja o aún no se encuentra activo en RelaxChiloé.'
      );
    }

    const listing = mapListingRow(row);
    const shortComuna = listing.comuna.replace(/\s*\(.*?\)\s*/g, '').trim();
    const catInfo = CATEGORIES_SEO.find((c) => c.categoryId === listing.category);
    const catTitle = catInfo ? catInfo.title : 'Destacadas';
    const canonicalPath = `/perfil/${listing.id}`;
    const title = `${listing.name} (${listing.age} años) en ${shortComuna} — ${catTitle} | RelaxChiloé`;
    const snippet = listing.title || listing.description.slice(0, 110);
    const matchedCommune = CHILOE_COMMUNES_SEO.find((c) => matchesCommune(listing, c));
    const matchedCity = matchedCommune
      ? null
      : findCityByRegionOrComuna(listing.region, listing.comuna);
    const locationSuffix = matchedCommune
      ? `${shortComuna}, Chiloé`
      : matchedCity
      ? `${shortComuna}, ${matchedCity.region}`
      : `${shortComuna}, Chile`;
    const description = `${snippet}. Perfil verificado E-KYC en ${locationSuffix}. Contacto directo por WhatsApp en RelaxChiloé.`;
    const ogImage = listing.photos?.[0]
      ? toAbsoluteUrl(listing.photos[0])
      : DEFAULT_OG_IMAGE;
    const breadcrumbElements = [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
    ];
    if (matchedCommune) {
      breadcrumbElements.push({
        '@type': 'ListItem',
        position: 2,
        name: matchedCommune.name,
        item: `${CANONICAL_ORIGIN}/chiloe/${matchedCommune.slug}`,
      });
    } else if (matchedCity) {
      breadcrumbElements.push({
        '@type': 'ListItem',
        position: 2,
        name: matchedCity.name,
        item: `${CANONICAL_ORIGIN}/${matchedCity.slug}`,
      });
    }
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: breadcrumbElements.length + 1,
      name: listing.name,
      item: `${CANONICAL_ORIGIN}${canonicalPath}`,
    });

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbElements,
    };

    const profileSchema = {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: `${CANONICAL_ORIGIN}${canonicalPath}`,
      name: title,
      mainEntity: {
        '@type': 'Person',
        name: listing.name,
        description: snippet,
        image: ogImage,
        homeLocation: {
          '@type': 'Place',
          name: `${locationSuffix}, Chile`,
        },
      },
    };

    const semanticHtml = `
      <main>
        <h1>${escapeHtml(listing.name)} (${escapeHtml(listing.age)} años) en ${escapeHtml(
          locationSuffix
        )}</h1>
        <p>${escapeHtml(listing.title)}</p>
        <p>${escapeHtml(listing.description.slice(0, 400))}</p>
        ${buildCommunesNavHtml()}
        ${buildCitiesNavHtml()}
      </main>
    `.trim();

    return {
      status: 200,
      canonicalPath,
      robots: 'index, follow',
      title,
      description,
      ogType: 'profile',
      ogImage,
      jsonLdList: [breadcrumbSchema, profileSchema],
      semanticHtml,
    };
  }

  // 7. National Strategic City Landing Pages (/:citySlug for the 14 core cities + progressive indexing for all Chilean cities)
  const citySlugMatch = lowerPath.match(/^\/([a-z0-9-]+)$/);
  if (citySlugMatch) {
    const city = findCityBySlug(citySlugMatch[1]);
    if (city) {
      const matching = activeListings.filter(({ listing }) => matchesCityListing(listing, city));
      const canonicalPath = `/${city.slug}`;
      const firstPhoto = matching[0]?.listing?.photos?.[0];

      const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: city.region,
            item: `${CANONICAL_ORIGIN}/region/${city.regionId === 'los_lagos' ? 'los-lagos' : city.regionId}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: city.name,
            item: `${CANONICAL_ORIGIN}${canonicalPath}`,
          },
        ],
      };

      const itemListSchema = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: city.h1,
        numberOfItems: matching.length,
        itemListElement: matching.slice(0, 20).map(({ listing }, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${CANONICAL_ORIGIN}/perfil/${listing.id}`,
          name: `${listing.name} en ${city.name}`,
        })),
      };

      const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: city.localFaqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      };

      const neighborLinks = city.neighborSlugs
        .map((s) => findCityBySlug(s))
        .filter(Boolean)
        .map((n) => `<a href="/${escapeHtml(n.slug)}">Avisos en ${escapeHtml(n.name)}</a>`)
        .join(' · ');

      const faqsHtml = city.localFaqs
        .map(
          (f) =>
            `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`
        )
        .join('');

      const semanticHtml = `
        <main>
          <h1>${escapeHtml(city.h1)}</h1>
          <p>${escapeHtml(city.editorialCopy)}</p>
          <section>
            <h2>Perfiles Verificados en ${escapeHtml(city.name)} (${escapeHtml(city.region)})</h2>
            ${buildListingsLinksHtml(matching, 20, city.name)}
          </section>
          <p><a href="/moteles/${escapeHtml(city.slug)}">Guía de Moteles y Cabañas Discretas en ${escapeHtml(
            city.name
          )}</a></p>
          <section>
            <h2>Preguntas Frecuentes en ${escapeHtml(city.name)}</h2>
            <dl>${faqsHtml}</dl>
          </section>
          ${neighborLinks ? `<nav aria-label="Ciudades cercanas">${neighborLinks}</nav>` : ''}
          ${buildCommunesNavHtml()}
        </main>
      `.trim();

      return {
        status: 200,
        canonicalPath,
        robots: 'index, follow',
        title: city.title,
        description: city.metaDescription,
        ogType: 'website',
        ogImage: firstPhoto ? toAbsoluteUrl(firstPhoto) : DEFAULT_OG_IMAGE,
        jsonLdList: [breadcrumbSchema, itemListSchema, faqSchema],
        semanticHtml,
      };
    }

    // 7B. Progressive SEO for any other valid Chilean commune/city across the 16 regions
    const chileCity = findCityBySlugInChile(citySlugMatch[1]);
    if (chileCity && !chileCity.isChiloe) {
      const matching = activeListings.filter(({ listing }) =>
        matchesCityFilter(listing, chileCity.slug)
      );
      const hasProfiles = matching.length > 0;
      const canonicalPath = `/${chileCity.slug}`;
      const cleanName = chileCity.name.replace(/\s*\(Chiloé\)/g, '').trim();
      const title = `Avisos Verificados en ${cleanName}, ${chileCity.regionShortName} (+18) | RelaxChiloé`;
      const description = hasProfiles
        ? `${matching.length} ${matching.length === 1 ? 'perfil activo verificado' : 'perfiles activos verificados'} (+18) en ${cleanName}, ${chileCity.regionName}. Control E-KYC, fotos sin GPS y trato directo por WhatsApp.`
        : `Directorio verificado (+18) en ${cleanName}, ${chileCity.regionName}. Convocatoria abierta para anunciantes independientes con verificación E-KYC y baja en 1 clic.`;

      const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${CANONICAL_ORIGIN}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: chileCity.regionName,
            item: `${CANONICAL_ORIGIN}/region/${chileCity.regionSlug}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: cleanName,
            item: `${CANONICAL_ORIGIN}${canonicalPath}`,
          },
        ],
      };

      const itemListSchema = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Avisos Verificados en ${cleanName}`,
        numberOfItems: matching.length,
        itemListElement: matching.slice(0, 20).map(({ listing }, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${CANONICAL_ORIGIN}/perfil/${listing.id}`,
          name: `${listing.name} en ${cleanName}`,
        })),
      };

      const firstPhoto = matching[0]?.listing?.photos?.[0];
      const semanticHtml = `
        <main>
          <h1>Avisos Verificados en ${escapeHtml(cleanName)} (${escapeHtml(chileCity.regionName)})</h1>
          <p>${escapeHtml(description)}</p>
          ${buildListingsLinksHtml(matching, 20, cleanName)}
          <p><a href="/region/${escapeHtml(chileCity.regionSlug)}">Ver toda la ${escapeHtml(
            chileCity.regionName
          )}</a></p>
          ${buildCitiesNavHtml()}
        </main>
      `.trim();

      return {
        status: 200,
        canonicalPath,
        robots: hasProfiles ? 'index, follow' : 'noindex, follow',
        xRobotsHeader: hasProfiles ? undefined : 'noindex, follow',
        title,
        description,
        ogType: 'website',
        ogImage: firstPhoto ? toAbsoluteUrl(firstPhoto) : DEFAULT_OG_IMAGE,
        jsonLdList: [breadcrumbSchema, itemListSchema],
        semanticHtml,
      };
    }
  }

  // Any other unmatched HTML route -> Real HTTP 404 (Zero Soft 404)
  return buildNotFoundSeo(cleanPath, 'La página solicitada no existe en RelaxChiloé.');
}

function buildNotFoundSeo(cleanPath, message) {
  return {
    status: 404,
    canonicalPath: cleanPath,
    robots: 'noindex, nofollow',
    title: 'Página no encontrada (404) | RelaxChiloé',
    description: message,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    jsonLdList: [],
    semanticHtml: `<main><h1>Contenido no disponible (404)</h1><p>${escapeHtml(
      message
    )}</p>${buildCommunesNavHtml()}</main>`,
    xRobotsHeader: 'noindex, nofollow',
  };
}

/**
 * Injects dynamic SEO head tags, JSON-LD scripts, and semantic #root fallback HTML into index.html
 */
export function injectSeoIntoHtml(templateHtml, seo) {
  const canonicalUrl = `${CANONICAL_ORIGIN}${seo.canonicalPath}`;
  const jsonLdScripts = (seo.jsonLdList || [])
    .map((schema) => `<script type="application/ld+json">${safeJsonLd(schema)}</script>`)
    .join('\n    ');

  const headBlock = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="es-CL" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:site_name" content="RelaxChiloé" />`,
    `<meta property="og:locale" content="es_CL" />`,
    `<meta property="og:type" content="${escapeHtml(seo.ogType || 'website')}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(seo.ogImage || DEFAULT_OG_IMAGE)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImage || DEFAULT_OG_IMAGE)}" />`,
    jsonLdScripts,
  ]
    .filter(Boolean)
    .join('\n    ');

  let html = templateHtml;

  const headMarkerRegex = /<!--SSR_SEO_HEAD_START-->[\s\S]*?<!--SSR_SEO_HEAD_END-->/;
  if (headMarkerRegex.test(html)) {
    html = html.replace(
      headMarkerRegex,
      `<!--SSR_SEO_HEAD_START-->\n    ${headBlock}\n    <!--SSR_SEO_HEAD_END-->`
    );
  } else {
    html = html.replace('</head>', `    ${headBlock}\n  </head>`);
  }

  if (html.includes('<!--SSR_SEO_ROOT-->')) {
    html = html.replace('<!--SSR_SEO_ROOT-->', seo.semanticHtml || '');
  } else if (html.includes('<div id="root"></div>')) {
    html = html.replace('<div id="root"></div>', `<div id="root">${seo.semanticHtml || ''}</div>`);
  }

  return html;
}
