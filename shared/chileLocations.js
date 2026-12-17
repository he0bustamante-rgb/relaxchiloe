/**
 * Complete geographic catalog of Chile (all 16 official regions + major cities/communes,
 * explicitly including all 10 communes of the Chiloé Archipelago under Región de Los Lagos).
 * Shared between Express backend (SQLite migrations, SSR, sitemap) and React frontend.
 */

export function normalizeChileSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/gi, 'n')
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyChile(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/gi, 'n')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const CHILE_16_REGIONS = [
  {
    id: 'arica-y-parinacota',
    slug: 'arica-y-parinacota',
    name: 'Región de Arica y Parinacota',
    shortName: 'Arica y Parinacota',
    cities: [
      { name: 'Arica', slug: 'arica', aliases: ['arica'] },
      { name: 'Putre', slug: 'putre', aliases: ['putre'] },
    ],
  },
  {
    id: 'tarapaca',
    slug: 'tarapaca',
    name: 'Región de Tarapacá',
    shortName: 'Tarapacá',
    cities: [
      { name: 'Iquique', slug: 'iquique', aliases: ['iquique', 'cavancha'] },
      { name: 'Alto Hospicio', slug: 'alto-hospicio', aliases: ['alto hospicio'] },
      { name: 'Pozo Almonte', slug: 'pozo-almonte', aliases: ['pozo almonte'] },
    ],
  },
  {
    id: 'antofagasta',
    slug: 'antofagasta',
    name: 'Región de Antofagasta',
    shortName: 'Antofagasta',
    cities: [
      { name: 'Antofagasta', slug: 'antofagasta', aliases: ['antofagasta', 'parque brasil'] },
      { name: 'Calama', slug: 'calama', aliases: ['calama'] },
      { name: 'Mejillones', slug: 'mejillones', aliases: ['mejillones'] },
      { name: 'Tocopilla', slug: 'tocopilla', aliases: ['tocopilla'] },
      { name: 'San Pedro de Atacama', slug: 'san-pedro-de-atacama', aliases: ['san pedro de atacama', 'atacama'] },
    ],
  },
  {
    id: 'atacama',
    slug: 'atacama',
    name: 'Región de Atacama',
    shortName: 'Atacama',
    cities: [
      { name: 'Copiapó', slug: 'copiapo', aliases: ['copiapo'] },
      { name: 'Vallenar', slug: 'vallenar', aliases: ['vallenar'] },
      { name: 'Caldera', slug: 'caldera', aliases: ['caldera', 'bahia inglesa'] },
      { name: 'Chañaral', slug: 'chanaral', aliases: ['chanaral'] },
    ],
  },
  {
    id: 'coquimbo',
    slug: 'coquimbo',
    name: 'Región de Coquimbo',
    shortName: 'Coquimbo',
    cities: [
      { name: 'La Serena', slug: 'la-serena', aliases: ['la serena', 'serena', 'avenida del mar'] },
      { name: 'Coquimbo', slug: 'coquimbo', aliases: ['coquimbo', 'penuelas'] },
      { name: 'Ovalle', slug: 'ovalle', aliases: ['ovalle'] },
      { name: 'Illapel', slug: 'illapel', aliases: ['illapel'] },
      { name: 'Vicuña', slug: 'vicuna', aliases: ['vicuna', 'elqui'] },
    ],
  },
  {
    id: 'valparaiso',
    slug: 'valparaiso',
    name: 'Región de Valparaíso',
    shortName: 'Valparaíso',
    cities: [
      { name: 'Viña del Mar', slug: 'vina-del-mar', aliases: ['vina del mar', 'vina'] },
      { name: 'Valparaíso', slug: 'valparaiso', aliases: ['valparaiso', 'valpo'] },
      { name: 'Reñaca', slug: 'renaca', aliases: ['renaca'] },
      { name: 'Concón', slug: 'concon', aliases: ['concon'] },
      { name: 'Quilpué', slug: 'quilpue', aliases: ['quilpue'] },
      { name: 'Villa Alemana', slug: 'villa-alemana', aliases: ['villa alemana'] },
      { name: 'Quillota', slug: 'quillota', aliases: ['quillota'] },
      { name: 'San Antonio', slug: 'san-antonio', aliases: ['san antonio', 'llolleo'] },
      { name: 'Los Andes', slug: 'los-andes', aliases: ['los andes'] },
      { name: 'San Felipe', slug: 'san-felipe', aliases: ['san felipe'] },
    ],
  },
  {
    id: 'metropolitana',
    slug: 'metropolitana',
    name: 'Región Metropolitana de Santiago',
    shortName: 'Metropolitana (Santiago)',
    cities: [
      { name: 'Santiago Centro', slug: 'santiago', aliases: ['santiago', 'santiago centro', 'stgo'] },
      { name: 'Providencia', slug: 'providencia', aliases: ['providencia'] },
      { name: 'Las Condes', slug: 'las-condes', aliases: ['las condes', 'el golf'] },
      { name: 'Ñuñoa', slug: 'nunoa', aliases: ['nunoa'] },
      { name: 'Vitacura', slug: 'vitacura', aliases: ['vitacura'] },
      { name: 'La Florida', slug: 'la-florida', aliases: ['la florida'] },
      { name: 'Maipú', slug: 'maipu', aliases: ['maipu'] },
      { name: 'Puente Alto', slug: 'puente-alto', aliases: ['puente alto'] },
      { name: 'San Miguel', slug: 'san-miguel', aliases: ['san miguel'] },
      { name: 'Estación Central', slug: 'estacion-central', aliases: ['estacion central'] },
      { name: 'Recoleta', slug: 'recoleta', aliases: ['recoleta'] },
      { name: 'Independencia', slug: 'independencia', aliases: ['independencia'] },
      { name: 'Lo Barnechea', slug: 'lo-barnechea', aliases: ['lo barnechea', 'la dehesa'] },
      { name: 'Peñalolén', slug: 'penalolen', aliases: ['penalolen'] },
      { name: 'San Bernardo', slug: 'san-bernardo', aliases: ['san bernardo'] },
    ],
  },
  {
    id: 'ohiggins',
    slug: 'ohiggins',
    name: "Región del Libertador General Bernardo O'Higgins",
    shortName: "O'Higgins",
    cities: [
      { name: 'Rancagua', slug: 'rancagua', aliases: ['rancagua'] },
      { name: 'Machalí', slug: 'machali', aliases: ['machali'] },
      { name: 'San Fernando', slug: 'san-fernando', aliases: ['san fernando'] },
      { name: 'Rengo', slug: 'rengo', aliases: ['rengo'] },
      { name: 'Santa Cruz', slug: 'santa-cruz', aliases: ['santa cruz', 'colchagua'] },
      { name: 'Pichilemu', slug: 'pichilemu', aliases: ['pichilemu'] },
    ],
  },
  {
    id: 'maule',
    slug: 'maule',
    name: 'Región del Maule',
    shortName: 'Maule',
    cities: [
      { name: 'Talca', slug: 'talca', aliases: ['talca'] },
      { name: 'Curicó', slug: 'curico', aliases: ['curico'] },
      { name: 'Linares', slug: 'linares', aliases: ['linares'] },
      { name: 'Constitución', slug: 'constitucion', aliases: ['constitucion'] },
      { name: 'Cauquenes', slug: 'cauquenes', aliases: ['cauquenes'] },
      { name: 'Parral', slug: 'parral', aliases: ['parral'] },
    ],
  },
  {
    id: 'nuble',
    slug: 'nuble',
    name: 'Región de Ñuble',
    shortName: 'Ñuble',
    cities: [
      { name: 'Chillán', slug: 'chillan', aliases: ['chillan'] },
      { name: 'Chillán Viejo', slug: 'chillan-viejo', aliases: ['chillan viejo'] },
      { name: 'San Carlos', slug: 'san-carlos', aliases: ['san carlos'] },
      { name: 'Bulnes', slug: 'bulnes', aliases: ['bulnes'] },
    ],
  },
  {
    id: 'biobio',
    slug: 'biobio',
    name: 'Región del Biobío',
    shortName: 'Biobío',
    cities: [
      { name: 'Concepción', slug: 'concepcion', aliases: ['concepcion', 'conce'] },
      { name: 'Talcahuano', slug: 'talcahuano', aliases: ['talcahuano'] },
      { name: 'San Pedro de la Paz', slug: 'san-pedro-de-la-paz', aliases: ['san pedro de la paz', 'san pedro'] },
      { name: 'Chiguayante', slug: 'chiguayante', aliases: ['chiguayante'] },
      { name: 'Coronel', slug: 'coronel', aliases: ['coronel'] },
      { name: 'Los Ángeles', slug: 'los-angeles', aliases: ['los angeles'] },
      { name: 'Hualpén', slug: 'hualpen', aliases: ['hualpen'] },
      { name: 'Tomé', slug: 'tome', aliases: ['tome'] },
      { name: 'Lota', slug: 'lota', aliases: ['lota'] },
    ],
  },
  {
    id: 'araucania',
    slug: 'araucania',
    name: 'Región de La Araucanía',
    shortName: 'La Araucanía',
    cities: [
      { name: 'Temuco', slug: 'temuco', aliases: ['temuco', 'avenida alemania'] },
      { name: 'Padre Las Casas', slug: 'padre-las-casas', aliases: ['padre las casas'] },
      { name: 'Villarrica', slug: 'villarrica', aliases: ['villarrica'] },
      { name: 'Pucón', slug: 'pucon', aliases: ['pucon'] },
      { name: 'Angol', slug: 'angol', aliases: ['angol'] },
      { name: 'Victoria', slug: 'victoria', aliases: ['victoria'] },
      { name: 'Lautaro', slug: 'lautaro', aliases: ['lautaro'] },
    ],
  },
  {
    id: 'los-rios',
    slug: 'los-rios',
    name: 'Región de Los Ríos',
    shortName: 'Los Ríos',
    cities: [
      { name: 'Valdivia', slug: 'valdivia', aliases: ['valdivia', 'isla teja'] },
      { name: 'La Unión', slug: 'la-union', aliases: ['la union'] },
      { name: 'Panguipulli', slug: 'panguipulli', aliases: ['panguipulli'] },
      { name: 'Río Bueno', slug: 'rio-bueno', aliases: ['rio bueno'] },
      { name: 'Paillaco', slug: 'paillaco', aliases: ['paillaco'] },
    ],
  },
  {
    id: 'los-lagos',
    slug: 'los-lagos',
    name: 'Región de Los Lagos',
    shortName: 'Los Lagos (incluye Chiloé)',
    includesChiloe: true,
    cities: [
      { name: 'Puerto Montt', slug: 'puerto-montt', aliases: ['puerto montt', 'pelluco'] },
      { name: 'Osorno', slug: 'osorno', aliases: ['osorno', 'rahue'] },
      { name: 'Puerto Varas', slug: 'puerto-varas', aliases: ['puerto varas'] },
      { name: 'Frutillar', slug: 'frutillar', aliases: ['frutillar'] },
      { name: 'Llanquihue', slug: 'llanquihue', aliases: ['llanquihue'] },
      { name: 'Calbuco', slug: 'calbuco', aliases: ['calbuco'] },
      { name: 'Castro (Chiloé)', slug: 'castro', aliases: ['castro', 'castro centro', 'chiloe'], isChiloe: true },
      { name: 'Ancud (Chiloé)', slug: 'ancud', aliases: ['ancud', 'chiloe'], isChiloe: true },
      { name: 'Quellón (Chiloé)', slug: 'quellon', aliases: ['quellon', 'chiloe'], isChiloe: true },
      { name: 'Chonchi (Chiloé)', slug: 'chonchi', aliases: ['chonchi', 'chiloe'], isChiloe: true },
      { name: 'Dalcahue (Chiloé)', slug: 'dalcahue', aliases: ['dalcahue', 'chiloe'], isChiloe: true },
      {
        name: 'Puqueldón / Isla Lemuy (Chiloé)',
        slug: 'puqueldon',
        aliases: ['puqueldon', 'lemuy', 'isla lemuy', 'chiloe'],
        isChiloe: true,
      },
      { name: 'Queilen (Chiloé)', slug: 'queilen', aliases: ['queilen', 'chiloe'], isChiloe: true },
      { name: 'Quemchi (Chiloé)', slug: 'quemchi', aliases: ['quemchi', 'chiloe'], isChiloe: true },
      {
        name: 'Curaco de Vélez (Chiloé)',
        slug: 'curaco-de-velez',
        aliases: ['curaco de velez', 'curaco', 'quinchao', 'chiloe'],
        isChiloe: true,
      },
      {
        name: 'Quinchao / Achao (Chiloé)',
        slug: 'achao',
        aliases: ['achao', 'quinchao', 'isla quinchao', 'chiloe'],
        isChiloe: true,
      },
    ],
  },
  {
    id: 'aysen',
    slug: 'aysen',
    name: 'Región de Aysén',
    shortName: 'Aysén',
    cities: [
      { name: 'Coyhaique', slug: 'coyhaique', aliases: ['coyhaique', 'baquedano', 'balmaceda'] },
      { name: 'Puerto Aysén', slug: 'aysen', aliases: ['puerto aysen', 'aysen'] },
      { name: 'Puerto Chacabuco', slug: 'puerto-chacabuco', aliases: ['puerto chacabuco', 'chacabuco'] },
      { name: 'Chile Chico', slug: 'chile-chico', aliases: ['chile chico'] },
      { name: 'Cochrane', slug: 'cochrane', aliases: ['cochrane'] },
    ],
  },
  {
    id: 'magallanes',
    slug: 'magallanes',
    name: 'Región de Magallanes y de la Antártica Chilena',
    shortName: 'Magallanes',
    cities: [
      { name: 'Punta Arenas', slug: 'punta-arenas', aliases: ['punta arenas', 'magallanes', 'zona franca'] },
      { name: 'Puerto Natales', slug: 'puerto-natales', aliases: ['puerto natales', 'natales'] },
      { name: 'Porvenir', slug: 'porvenir', aliases: ['porvenir', 'tierra del fuego'] },
    ],
  },
];

export const CORE_NATIONAL_CITY_SLUGS = [
  'santiago',
  'vina-del-mar',
  'valparaiso',
  'concepcion',
  'temuco',
  'puerto-montt',
  'osorno',
  'valdivia',
  'antofagasta',
  'la-serena',
  'iquique',
  'punta-arenas',
  'coyhaique',
  'aysen',
];

export const CHILOE_COMMUNE_SLUGS = [
  'castro',
  'ancud',
  'quellon',
  'chonchi',
  'dalcahue',
  'puqueldon',
  'queilen',
  'quemchi',
  'curaco-de-velez',
  'achao',
];

// Flat list of every city/commune with parent region metadata
export const ALL_CHILE_CITIES = CHILE_16_REGIONS.flatMap((region) =>
  region.cities.map((city) => ({
    ...city,
    regionId: region.id,
    regionSlug: region.slug,
    regionName: region.name,
    regionShortName: region.shortName,
    isChiloe: Boolean(city.isChiloe),
  }))
);

const LEGACY_REGION_MAP = {
  chiloe: 'los-lagos',
  'archipielago de chiloe': 'los-lagos',
  los_lagos: 'los-lagos',
  'los lagos': 'los-lagos',
  'region de los lagos': 'los-lagos',
  rm: 'metropolitana',
  metropolitana: 'metropolitana',
  'region metropolitana': 'metropolitana',
  'region metropolitana de santiago': 'metropolitana',
  santiago: 'metropolitana',
  valparaiso: 'valparaiso',
  'region de valparaiso': 'valparaiso',
  biobio: 'biobio',
  'region del biobio': 'biobio',
  aysen: 'aysen',
  'region de aysen': 'aysen',
  magallanes: 'magallanes',
  'region de magallanes': 'magallanes',
  'region de magallanes y de la antartica chilena': 'magallanes',
  antofagasta: 'antofagasta',
  'region de antofagasta': 'antofagasta',
  arica: 'arica-y-parinacota',
  'arica y parinacota': 'arica-y-parinacota',
  tarapaca: 'tarapaca',
  atacama: 'atacama',
  coquimbo: 'coquimbo',
  ohiggins: 'ohiggins',
  "o'higgins": 'ohiggins',
  maule: 'maule',
  nuble: 'nuble',
  araucania: 'araucania',
  'la araucania': 'araucania',
  'los rios': 'los-rios',
  los_rios: 'los-rios',
};

export function findRegionByAny(input) {
  if (!input) return null;
  const raw = String(input).trim();
  const norm = normalizeChileSearch(raw);
  const slug = slugifyChile(raw);

  const mappedSlug = LEGACY_REGION_MAP[norm] || LEGACY_REGION_MAP[slug] || slug;
  return (
    CHILE_16_REGIONS.find(
      (r) =>
        r.slug === mappedSlug ||
        r.id === mappedSlug ||
        normalizeChileSearch(r.name) === norm ||
        normalizeChileSearch(r.shortName) === norm
    ) || null
  );
}

export function findCityBySlugInChile(rawSlug) {
  const slug = slugifyChile(rawSlug);
  if (!slug) return null;
  // Support quinchao alias for achao
  const effectiveSlug = slug === 'quinchao' ? 'achao' : slug === 'puerto-aysen' ? 'aysen' : slug;
  return ALL_CHILE_CITIES.find((c) => c.slug === effectiveSlug) || null;
}

export function findCityByNameInChile(comunaInput, preferredRegionSlug = null) {
  const norm = normalizeChileSearch(comunaInput);
  if (!norm) return null;

  const pool = preferredRegionSlug
    ? [
        ...ALL_CHILE_CITIES.filter((c) => c.regionSlug === preferredRegionSlug),
        ...ALL_CHILE_CITIES.filter((c) => c.regionSlug !== preferredRegionSlug),
      ]
    : ALL_CHILE_CITIES;

  // 1. Exact name or alias match
  const exact = pool.find((city) => {
    if (normalizeChileSearch(city.name) === norm) return true;
    if (city.slug === slugifyChile(norm)) return true;
    return (city.aliases || []).some((a) => normalizeChileSearch(a) === norm);
  });
  if (exact) return exact;

  // 2. Substring match (e.g. "Castro (Centro)" -> "Castro (Chiloé)", "Isla Lemuy" -> "Puqueldón / Isla Lemuy (Chiloé)")
  const partial = pool.find((city) => {
    const cNorm = normalizeChileSearch(city.name);
    if (cNorm.includes(norm) || norm.includes(cNorm.replace(/\s*\(chiloe\)/g, '').trim())) {
      return true;
    }
    return (city.aliases || []).some((a) => {
      const aNorm = normalizeChileSearch(a);
      return aNorm.length >= 4 && aNorm !== 'chiloe' && (norm.includes(aNorm) || aNorm.includes(norm));
    });
  });
  return partial || null;
}

/**
 * Resolves any legacy or modern (region, comuna) pair to canonical Chilean geography:
 * { regionName, regionSlug, cityName, citySlug, isChiloe }
 */
export function resolveChileLocation(regionInput, comunaInput) {
  const regionFromInput = findRegionByAny(regionInput);
  const cityMatch = findCityByNameInChile(comunaInput, regionFromInput?.slug || null);

  if (cityMatch) {
    const region = CHILE_16_REGIONS.find((r) => r.slug === cityMatch.regionSlug) || regionFromInput;
    return {
      regionName: region ? region.name : 'Región de Los Lagos',
      regionSlug: region ? region.slug : 'los-lagos',
      cityName: comunaInput && String(comunaInput).trim() ? String(comunaInput).trim() : cityMatch.name,
      canonicalCityName: cityMatch.name,
      citySlug: cityMatch.slug,
      isChiloe: Boolean(cityMatch.isChiloe),
    };
  }

  if (regionFromInput) {
    const cleanComuna =
      comunaInput && String(comunaInput).trim()
        ? String(comunaInput).trim()
        : regionFromInput.cities[0].name;
    return {
      regionName: regionFromInput.name,
      regionSlug: regionFromInput.slug,
      cityName: cleanComuna,
      canonicalCityName: cleanComuna,
      citySlug: slugifyChile(cleanComuna) || regionFromInput.cities[0].slug,
      isChiloe:
        normalizeChileSearch(regionInput) === 'chiloe' ||
        normalizeChileSearch(cleanComuna).includes('chiloe'),
    };
  }

  // Fallback safely to Región de Los Lagos / Castro (Chiloé)
  const fallbackComuna =
    comunaInput && String(comunaInput).trim() ? String(comunaInput).trim() : 'Castro (Chiloé)';
  return {
    regionName: 'Región de Los Lagos',
    regionSlug: 'los-lagos',
    cityName: fallbackComuna,
    canonicalCityName: fallbackComuna,
    citySlug: slugifyChile(fallbackComuna) || 'castro',
    isChiloe: true,
  };
}

export function isChiloeListing(listing) {
  if (!listing) return false;
  if (listing.citySlug && CHILOE_COMMUNE_SLUGS.includes(listing.citySlug)) return true;
  if (normalizeChileSearch(listing.region) === 'chiloe') return true;
  const resolved = resolveChileLocation(listing.region, listing.comuna);
  return resolved.isChiloe;
}

export function matchesRegionFilter(listing, regionFilterId) {
  if (!regionFilterId || regionFilterId === 'all') return true;
  if (regionFilterId === 'chiloe') return isChiloeListing(listing);

  const targetRegion = findRegionByAny(regionFilterId);
  if (!targetRegion) return true;

  if (listing.regionSlug) {
    return listing.regionSlug === targetRegion.slug;
  }
  const resolved = resolveChileLocation(listing.region, listing.comuna);
  return resolved.regionSlug === targetRegion.slug;
}

export function matchesCityFilter(listing, citySlugOrQuery) {
  if (!citySlugOrQuery || citySlugOrQuery === 'all') return true;
  const targetCity =
    findCityBySlugInChile(citySlugOrQuery) || findCityByNameInChile(citySlugOrQuery);
  const listingResolved = resolveChileLocation(listing.region, listing.comuna);
  const listingCitySlug = listing.citySlug || listingResolved.citySlug;

  if (targetCity) {
    if (listingCitySlug === targetCity.slug) return true;
    // Santiago metro umbrella when filtering "santiago"
    if (targetCity.slug === 'santiago' && listingResolved.regionSlug === 'metropolitana') {
      return true;
    }
    const normComuna = normalizeChileSearch(listing.comuna);
    return (targetCity.aliases || []).some((a) => {
      const aNorm = normalizeChileSearch(a);
      return aNorm.length >= 4 && aNorm !== 'chiloe' && normComuna.includes(aNorm);
    });
  }

  const q = normalizeChileSearch(citySlugOrQuery);
  return (
    normalizeChileSearch(listing.comuna).includes(q) ||
    normalizeChileSearch(listingCitySlug).includes(q)
  );
}
