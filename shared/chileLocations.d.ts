export interface ChileCityEntry {
  name: string;
  slug: string;
  aliases?: string[];
  isChiloe?: boolean;
}

export interface ChileRegionEntry {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  includesChiloe?: boolean;
  cities: ChileCityEntry[];
}

export interface ChileCityWithRegion extends ChileCityEntry {
  regionId: string;
  regionSlug: string;
  regionName: string;
  regionShortName: string;
  isChiloe: boolean;
}

export interface ResolvedChileLocation {
  regionName: string;
  regionSlug: string;
  cityName: string;
  canonicalCityName: string;
  citySlug: string;
  isChiloe: boolean;
}

export declare const CHILE_16_REGIONS: ChileRegionEntry[];
export declare const ALL_CHILE_CITIES: ChileCityWithRegion[];
export declare const CORE_NATIONAL_CITY_SLUGS: string[];
export declare const CHILOE_COMMUNE_SLUGS: string[];

export declare function normalizeChileSearch(value: string | null | undefined): string;
export declare function slugifyChile(value: string | null | undefined): string;
export declare function findRegionByAny(input: string | null | undefined): ChileRegionEntry | null;
export declare function findCityBySlugInChile(rawSlug: string | null | undefined): ChileCityWithRegion | null;
export declare function findCityByNameInChile(
  comunaInput: string | null | undefined,
  preferredRegionSlug?: string | null
): ChileCityWithRegion | null;
export declare function resolveChileLocation(
  regionInput?: string | null,
  comunaInput?: string | null
): ResolvedChileLocation;
export declare function isChiloeListing(
  listing: { region?: string; regionSlug?: string; comuna?: string; citySlug?: string } | null | undefined
): boolean;
export declare function matchesRegionFilter(
  listing: { region?: string; regionSlug?: string; comuna?: string; citySlug?: string } | null | undefined,
  regionFilterId: string | null | undefined
): boolean;
export declare function matchesCityFilter(
  listing: { region?: string; regionSlug?: string; comuna?: string; citySlug?: string } | null | undefined,
  citySlugOrQuery: string | null | undefined
): boolean;
