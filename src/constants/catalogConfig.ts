import heroChiloeLounge from '../assets/images/hero_chiloe_lounge_1795522612954.jpg';
import motelPalafitoSuite from '../assets/images/motel_palafito_suite_1795525526972.jpg';
import storyFoundersPortrait from '../assets/images/portrait_catalina_bloom_1795525523425.jpg';
import storyChiloeVipPortrait from '../assets/images/portrait_giselle_caribe_1795525523917.jpg';
import spotlightFoundersPortrait from '../assets/images/portrait_nicole_1795525523920.jpg';
import imgElite from '../assets/images/editorial_vip_portrait_1_1795522613446.jpg';
import imgDestacadasVip from '../assets/images/editorial_vip_portrait_2_1795522613155.jpg';
import imgDestacadasTop from '../assets/images/editorial_vip_portrait_3_1795522611881.jpg';
import imgMasajistas from '../assets/images/editorial_spa_masajes_1795522611594.jpg';
import imgDestacadas from '../assets/images/portrait_florencia_1795525523028.jpg';
import imgMaduras from '../assets/images/portrait_carolina_1795525519616.jpg';
import imgTrans from '../assets/images/portrait_camila_trans_1795525523819.jpg';
import imgFantasias from '../assets/images/portrait_duo_fuego_1795525525699.jpg';
import imgCreadoras from '../assets/images/editorial_creadoras_studio_1795522614825.jpg';
import imgChiloe from '../assets/images/portrait_constanza_1795525524057.jpg';
import imgVinaDelMar from '../assets/images/portrait_vina_costa_1795525522501.jpg';
import imgVideollamadas from '../assets/images/portrait_sofia_live_1795525523471.jpg';
import imgVentaPacks from '../assets/images/portrait_camila_sets_1795525523670.jpg';
import imgFonoErotico from '../assets/images/portrait_fono_intima_1795525522152.jpg';
import { PricingPlan, RegionData, RelaxChileSection } from '../types';

export const HERO_BANNER_IMAGE = heroChiloeLounge;
export const MOTEL_SUITE_IMAGE = motelPalafitoSuite;
export const STORY_FOUNDERS_IMAGE = storyFoundersPortrait;
export const STORY_CHILOE_VIP_IMAGE = storyChiloeVipPortrait;
export const SPOTLIGHT_FOUNDERS_IMAGE = spotlightFoundersPortrait;

export const CHILE_REGIONS: RegionData[] = [
  {
    id: 'chiloe',
    name: 'Archipiélago de Chiloé',
    comunas: [
      'Castro (Centro)',
      'Ancud',
      'Quellón',
      'Dalcahue',
      'Chonchi',
      'Quemchi',
      'Curaco de Vélez',
      'Achao',
      'Puqueldón',
    ],
  },
  {
    id: 'los_lagos',
    name: 'Región de Los Lagos',
    comunas: ['Puerto Montt', 'Osorno', 'Puerto Varas', 'Frutillar', 'Calbuco'],
  },
  {
    id: 'aysen',
    name: 'Región de Aysén',
    comunas: ['Coyhaique', 'Puerto Aysén', 'Puerto Chacabuco'],
  },
  {
    id: 'magallanes',
    name: 'Región de Magallanes',
    comunas: ['Punta Arenas', 'Puerto Natales'],
  },
  {
    id: 'biobio',
    name: 'Región del Biobío',
    comunas: ['Concepción', 'San Pedro de la Paz', 'Talcahuano'],
  },
  {
    id: 'valparaiso',
    name: 'Región de Valparaíso',
    comunas: ['Viña del Mar', 'Reñaca', 'Concón', 'Valparaíso'],
  },
  {
    id: 'antofagasta',
    name: 'Región de Antofagasta',
    comunas: ['Antofagasta', 'Mejillones', 'Calama'],
  },
  {
    id: 'rm',
    name: 'Región Metropolitana',
    comunas: ['Santiago Centro', 'Providencia', 'Las Condes', 'Ñuñoa', 'Vitacura', 'La Florida'],
  },
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'basic',
    name: 'Plan Básico',
    priceCLP: 0,
    durationDays: 15,
    badgeColor: 'bg-slate-800 text-slate-200',
    features: [
      'Publicación verificada con E-KYC por 15 días',
      'Hasta 5 fotografías optimizadas sin EXIF',
      'Botón directo a WhatsApp y métricas básicas',
      'Estado "Disponible hoy" (auto-expira en 6h)',
    ],
  },
  {
    id: 'destacado',
    name: 'Plan Destacado Top',
    priceCLP: 25000,
    durationDays: 30,
    badgeColor: 'bg-[#D4AF37]/20 text-[#E5C668]',
    isPopular: true,
    features: [
      'Vigencia de 30 días en sección Destacadas Top',
      'Prioridad en resultados de Chiloé y regiones',
      'Hasta 8 fotografías en galería editorial',
      'Insignia Top + renovación en 1 clic',
    ],
  },
  {
    id: 'vip_top',
    name: 'Plan VIP Portada',
    priceCLP: 45000,
    durationDays: 30,
    badgeColor: 'bg-[#D4AF37] text-[#09080A]',
    features: [
      'Posicionamiento preferente en Portada VIP (30 días)',
      'Autosube prioritario automático cada jornada',
      'Insignia VIP Dorada + visibilidad en Elite',
      'Soporte preferente y renovación en 1 clic',
    ],
  },
];

export const EXACT_RELAX_SECTIONS: RelaxChileSection[] = [
  {
    id: 'elite',
    title: 'Elite',
    subtitle: 'Perfiles exclusivos con atención de alto estándar y verificación presencial.',
    avatarUrl: imgElite,
    badge: 'Selección',
  },
  {
    id: 'destacadas_vip',
    title: 'Destacadas VIP',
    subtitle: 'Anunciantes con prioridad en portada, disponibilidad confirmada y reseñas.',
    avatarUrl: imgDestacadasVip,
    badge: 'VIP',
  },
  {
    id: 'destacadas_top',
    title: 'Destacadas Top',
    subtitle: 'Perfiles más visitados de la semana en Castro, Ancud, Quellón y Chile.',
    avatarUrl: imgDestacadasTop,
    badge: 'Top',
  },
  {
    id: 'masajistas',
    title: 'Masajistas & Spa',
    subtitle: 'Masajes relajantes, sensitivos y aromaterapia en espacios privados climatizados.',
    avatarUrl: imgMasajistas,
    badge: 'Bienestar',
  },
  {
    id: 'destacadas',
    title: 'Destacadas',
    subtitle: 'Selección verificada con atención independiente y contacto directo.',
    avatarUrl: imgDestacadas,
  },
  {
    id: 'maduras',
    title: 'Maduras',
    subtitle: 'Elegancia, experiencia y discreción absoluta para encuentros sin apuros.',
    avatarUrl: imgMaduras,
  },
  {
    id: 'trans',
    title: 'Trans',
    subtitle: 'Perfiles verificados con fotografía real y atención privada en el sur y Chile.',
    avatarUrl: imgTrans,
  },
  {
    id: 'fantasias',
    title: 'Fantasías & Parejas',
    subtitle: 'Experiencias temáticas, lencería y atención cordial a parejas adultas.',
    avatarUrl: imgFantasias,
  },
  {
    id: 'creadoras_contenido',
    title: 'Creadoras de Contenido',
    subtitle: 'Galerías privadas, suscripciones y sesiones personalizadas verificadas.',
    avatarUrl: imgCreadoras,
    badge: 'Digital',
  },
  {
    id: 'chiloe',
    title: 'Chiloé Local',
    subtitle: 'Anunciantes presentes actualmente en Castro, Ancud, Quellón, Dalcahue y Chonchi.',
    avatarUrl: imgChiloe,
    badge: 'Isla Grande',
  },
  {
    id: 'vina_del_mar',
    title: 'Viña del Mar & Costa',
    subtitle: 'Directorio verificado en Viña del Mar, Reñaca, Concón y Valparaíso.',
    avatarUrl: imgVinaDelMar,
  },
  {
    id: 'videollamadas',
    title: 'Videollamadas Privadas',
    subtitle: 'Sesiones en vivo 1 a 1 con pago directo y privacidad asegurada.',
    avatarUrl: imgVideollamadas,
    badge: 'En Vivo',
  },
  {
    id: 'venta_packs',
    title: 'Sets & Fotografía',
    subtitle: 'Colecciones exclusivas de fotografía y video creadas por anunciantes verificadas.',
    avatarUrl: imgVentaPacks,
  },
  {
    id: 'fono_erotico',
    title: 'Fono Privado',
    subtitle: 'Llamadas de voz reservadas con atención directa en horario extendido.',
    avatarUrl: imgFonoErotico,
  },
];
