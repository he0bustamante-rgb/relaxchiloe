export interface CityFaqItem {
  question: string;
  answer: string;
}

export interface CitySeoConfig {
  slug:
    | 'puerto-montt'
    | 'osorno'
    | 'coyhaique'
    | 'aysen'
    | 'punta-arenas'
    | 'concepcion'
    | 'vina-del-mar'
    | 'antofagasta'
    | 'santiago'
    | 'valparaiso'
    | 'temuco'
    | 'valdivia'
    | 'la-serena'
    | 'iquique';
  name: string;
  regionId: string;
  regionSlug?: string;
  region: string;
  comunasRelacionadas: string[];
  matchTerms: string[];
  defaultComunaValue: string;
  neighborSlugs: string[];
  title: string;
  metaDescription: string;
  h1: string;
  motelTitle: string;
  motelDescription: string;
  motelIntro: string;
  editorialCopy: string;
  localFaqs: CityFaqItem[];
}

export declare const CITIES_SEO_CONFIG: CitySeoConfig[];
export declare function normalizeCityText(value: string | null | undefined): string;
export declare function findCityBySlug(rawSlug: string | null | undefined): CitySeoConfig | null;
export declare function findCityByRegionOrComuna(
  regionId?: string | null,
  comuna?: string | null
): CitySeoConfig | null;
export declare function matchesCityListing(
  listing: { comuna?: string; region?: string; regionSlug?: string; citySlug?: string } | null | undefined,
  city: CitySeoConfig | null | undefined
): boolean;
export declare function matchesCityMotel(
  motel: { comuna?: string; address?: string } | null | undefined,
  city: CitySeoConfig | null | undefined
): boolean;
