import heroChiloeLounge from '../assets/images/hero_chiloe_lounge_1795522612954.jpg';
import { PricingPlan, RegionData, RelaxChileSection } from '../types';

export const HERO_BANNER_IMAGE = heroChiloeLounge;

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
    ],
  },
  {
    id: 'los_lagos',
    name: 'Región de Los Lagos',
    comunas: ['Puerto Montt', 'Puerto Varas', 'Osorno', 'Calbuco', 'Frutillar'],
  },
  {
    id: 'valparaiso',
    name: 'Región de Valparaíso',
    comunas: ['Viña del Mar', 'Valparaíso', 'Concón', 'Reñaca'],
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
    avatarUrl: '',
    badge: 'Selección',
  },
  {
    id: 'destacadas_vip',
    title: 'Destacadas VIP',
    subtitle: 'Anunciantes con prioridad en portada, disponibilidad confirmada y reseñas.',
    avatarUrl: '',
    badge: 'VIP',
  },
  {
    id: 'destacadas_top',
    title: 'Destacadas Top',
    subtitle: 'Perfiles más visitados de la semana en Castro, Ancud, Quellón y Chile.',
    avatarUrl: '',
    badge: 'Top',
  },
  {
    id: 'masajistas',
    title: 'Masajistas & Spa',
    subtitle: 'Masajes relajantes, sensitivos y aromaterapia en espacios privados climatizados.',
    avatarUrl: '',
    badge: 'Bienestar',
  },
  {
    id: 'destacadas',
    title: 'Destacadas',
    subtitle: 'Selección verificada con atención independiente y contacto directo.',
    avatarUrl: '',
  },
  {
    id: 'maduras',
    title: 'Maduras',
    subtitle: 'Elegancia, experiencia y discreción absoluta para encuentros sin apuros.',
    avatarUrl: '',
  },
  {
    id: 'trans',
    title: 'Trans',
    subtitle: 'Perfiles verificados con fotografía real y atención privada en el sur y Chile.',
    avatarUrl: '',
  },
  {
    id: 'fantasias',
    title: 'Fantasías & Parejas',
    subtitle: 'Experiencias temáticas, lencería y atención cordial a parejas adultas.',
    avatarUrl: '',
  },
  {
    id: 'creadoras_contenido',
    title: 'Creadoras de Contenido',
    subtitle: 'Galerías privadas, suscripciones y sesiones personalizadas verificadas.',
    avatarUrl: '',
    badge: 'Digital',
  },
  {
    id: 'chiloe',
    title: 'Chiloé Local',
    subtitle: 'Anunciantes presentes actualmente en Castro, Ancud, Quellón, Dalcahue y Chonchi.',
    avatarUrl: '',
    badge: 'Isla Grande',
  },
  {
    id: 'vina_del_mar',
    title: 'Viña del Mar & Costa',
    subtitle: 'Directorio verificado en Viña del Mar, Reñaca, Concón y Valparaíso.',
    avatarUrl: '',
  },
  {
    id: 'videollamadas',
    title: 'Videollamadas Privadas',
    subtitle: 'Sesiones en vivo 1 a 1 con pago directo y privacidad asegurada.',
    avatarUrl: '',
    badge: 'En Vivo',
  },
  {
    id: 'venta_packs',
    title: 'Sets & Fotografía',
    subtitle: 'Colecciones exclusivas de fotografía y video creadas por anunciantes verificadas.',
    avatarUrl: '',
  },
  {
    id: 'fono_erotico',
    title: 'Fono Privado',
    subtitle: 'Llamadas de voz reservadas con atención directa en horario extendido.',
    avatarUrl: '',
  },
];
