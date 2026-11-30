import React, { useState } from 'react';
import {
  Server,
  Database,
  Smartphone,
  ShieldCheck,
  Coins,
  Image,
  ChevronRight,
  Copy,
  Check,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles,
} from 'lucide-react';

interface ArchitectureModule {
  id: string;
  icon: 'Smartphone' | 'Server' | 'Database' | 'Image' | 'Coins' | 'ShieldCheck';
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  currentStack: string;
  productionOps: string;
  keyPoints: string[];
  codeSnippet?: string;
}

const ARCHITECTURE_MODULES: ArchitectureModule[] = [
  {
    id: 'frontend',
    icon: 'Smartphone',
    badge: 'Frontend SPA + PWA',
    title: 'Interfaz React 19 + Tailwind v4',
    subtitle: 'Mobile-first optimizada para conexiones 4G/5G del sur de Chile',
    description:
      'Compilada con Vite y separación de módulos bajo demanda (React.lazy) para cargar primero la portada editorial y diferir paneles secundarios.',
    currentStack: 'React 19 · TypeScript estricto · Vite · Tailwind CSS v4',
    productionOps: 'Servido estáticamente desde /dist vía Express + Caddy HTTPS',
    keyPoints: [
      'Rutas limpias SEO (/foro, /relatos, /moteles, /perfil/:id, /admin-portal)',
      'Conversión de fotos a WebP en navegador con eliminación de metadatos EXIF/GPS',
      'Barra inferior móvil fija y soporte PWA instalable',
    ],
  },
  {
    id: 'backend',
    icon: 'Server',
    badge: 'Backend Propio',
    title: 'API REST Node.js + Express',
    subtitle: 'Servidor autónomo sin dependencias externas en la nube',
    description:
      'Centraliza autenticación, validaciones chilenas, moderación E-KYC, métricas y cron horario en un solo proceso ligero administrado con PM2.',
    currentStack: 'Node.js · Express · JWT + bcryptjs · node-cron',
    productionOps: 'PM2 en VPS Ubuntu + Proxy reverso Caddy con TLS automático',
    keyPoints: [
      'Validación de RUT Módulo 11, mayoría de edad (+18) y filtro anti-doxxing en servidor',
      'Sesiones protegidas con JWT en memoria y contraseñas cifradas con bcrypt',
      'Cron horario (America/Santiago) para expiración de planes y estado Disponible hoy',
    ],
  },
  {
    id: 'database',
    icon: 'Database',
    badge: 'Persistencia Local',
    title: 'Base de Datos SQLite (WAL)',
    subtitle: 'Almacenamiento relacional ultrarrápido en /data/relaxchiloe.db',
    description:
      '11 tablas creadas automáticamente al iniciar el servidor con consultas parametrizadas, integridad referencial y respaldo sencillo por archivo.',
    currentStack: 'better-sqlite3 · Modo WAL · Foreign Keys ON',
    productionOps: 'Respaldo diario automatizado con sqlite3 .backup en VPS',
    keyPoints: [
      'Tablas: users, admins, listings, reviews, kyc_verifications, reports, motels, forum_topics, forum_replies, stories, security_logs',
      'Sin límites de lecturas ni costos variables por tráfico',
      'Eliminación transaccional completa al ejercer derechos ARCOP',
    ],
  },
  {
    id: 'storage',
    icon: 'Image',
    badge: 'Almacenamiento Seguro',
    title: 'Archivos Públicos y Bóveda Privada E-KYC',
    subtitle: 'Separación física estricta en disco con verificación por magic bytes',
    description:
      'Las fotos públicas se sirven desde /uploads/public, mientras los documentos E-KYC viven fuera de rutas públicas y se borran físicamente al aprobar.',
    currentStack: 'multer · Verificación de firma binaria (WebP/JPEG/PNG máx. 5 MB)',
    productionOps: 'Streaming privado /api/admin/kyc-file/* con auditoría en security_logs',
    keyPoints: [
      'Carpeta /uploads/private/kyc jamás expuesta como directorio estático',
      'Auto-eliminación física de cédulas y selfies tras aprobar E-KYC',
      'Purga física de carpetas públicas y privadas al eliminar un anuncio',
    ],
  },
  {
    id: 'security',
    icon: 'ShieldCheck',
    badge: 'Cumplimiento Chile',
    title: 'Seguridad Perimetral y Marco Legal',
    subtitle: 'Leyes 19.628, 21.719, 20.526, 21.430 y Art. 367 Código Penal',
    description:
      'Aislamiento de PII, bitácora de accesos administrativos, denuncia prioritaria sin registro y control estricto de roles propietario/moderador.',
    currentStack: 'RBAC en servidor · Auditoría inmutable · Canal de denuncia anónima',
    productionOps: 'Variables de entorno en .env del VPS (ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET)',
    keyPoints: [
      'Secretos y credenciales de administrador siempre en variables de entorno del servidor',
      'Bitácora de cada visualización de documento E-KYC en security_logs',
      'Webhook opcional validado para alertas urgentes (menor de edad, suplantación, doxxing)',
    ],
  },
];

const SQLITE_SCHEMA_SUMMARY = `-- Esquema activo de RelaxChiloé (/data/relaxchiloe.db · SQLite WAL)
-- Tablas inicializadas automáticamente en server/db.js:
-- 1. users (uid, email, passwordHash, displayName, role, isOwner, favoritesJson)
-- 2. admins (uid, email, grantedBy, createdAt)
-- 3. listings (id, ownerId, name, age, birthDate, category, region, comuna, photosJson, status, expiresAt, ...)
-- 4. reviews (id, listingId, authorId, author, rating, comment, replyFromAdvertiser, status)
-- 5. kyc_verifications (listingId, ownerId, legalFullName, advertiserRUT, kycStatus, ...)
-- 6. reports (id, listingId, reporterId, targetType, reason, details, status)
-- 7. motels (id, name, comuna, region, address, price3HoursCLP, priceOvernightCLP, authorizationConfirmed)
-- 8. forum_topics & 9. forum_replies (comunidad moderada anti-doxxing)
-- 10. stories (relatos nocturnos en Chiloé)
-- 11. security_logs (auditoría de accesos KYC, moderación y eliminaciones ARCOP)

-- Comando de despliegue recomendado en VPS Ubuntu:
-- npm run build && pm2 start server/index.js --name relaxchiloe`;

export const ArchitectureView: React.FC = () => {
  const [selectedComponentId, setSelectedComponentId] = useState(ARCHITECTURE_MODULES[0].id);
  const [copiedSQL, setCopiedSQL] = useState(false);

  const selectedComp =
    ARCHITECTURE_MODULES.find((c) => c.id === selectedComponentId) || ARCHITECTURE_MODULES[0];

  const handleCopySQL = () => {
    navigator.clipboard.writeText(SQLITE_SCHEMA_SUMMARY);
    setCopiedSQL(true);
    setTimeout(() => setCopiedSQL(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#131115] via-[#131115] to-[#1D1712] border border-white/[0.08] p-6 sm:p-8 shadow-2xl">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#D4AF37]/15 text-[#E5C668] border border-[#D4AF37]/30 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Arquitectura Propia · VPS Ubuntu + SQLite
          </span>

          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-tight mb-3">
            Infraestructura autónoma de <span className="text-[#D4AF37]">RelaxChiloé</span>
          </h1>

          <p className="text-sm text-[#D6CFC6] leading-relaxed mb-6">
            El portal opera sobre un backend propio en Node.js + Express + SQLite sin dependencias
            de terceros, listo para ejecutarse con PM2 y Caddy HTTPS en un VPS Ubuntu económico y de
            baja latencia en Chile.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#09080A] p-3.5 rounded-2xl border border-white/[0.08]">
              <span className="text-xs text-[#A69F96] block mb-1">Motor de Datos</span>
              <span className="text-sm font-bold text-[#E5C668]">SQLite WAL (/data)</span>
            </div>

            <div className="bg-[#09080A] p-3.5 rounded-2xl border border-white/[0.08]">
              <span className="text-xs text-[#A69F96] block mb-1">Almacenamiento</span>
              <span className="text-sm font-bold text-emerald-400">Disco local + Bóveda KYC</span>
            </div>

            <div className="bg-[#09080A] p-3.5 rounded-2xl border border-white/[0.08]">
              <span className="text-xs text-[#A69F96] block mb-1">Despliegue VPS</span>
              <span className="text-sm font-bold text-white">PM2 + Caddy HTTPS</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#D4AF37]" />
            Módulos del Sistema
          </h2>
          <p className="text-xs sm:text-sm text-[#A69F96] mt-1">
            Revisa cada capa técnica activa en producción:
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-2.5">
            {ARCHITECTURE_MODULES.map((item) => {
              const isSelected = selectedComponentId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedComponentId(item.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-[#1A171D] border-[#D4AF37]/60'
                      : 'bg-[#131115] border-white/[0.08] hover:border-white/[0.2]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#D4AF37] text-[#09080A]'
                          : 'bg-[#09080A] text-[#A69F96] border border-white/[0.08]'
                      }`}
                    >
                      {item.icon === 'Smartphone' && <Smartphone className="w-5 h-5" />}
                      {item.icon === 'Server' && <Server className="w-5 h-5" />}
                      {item.icon === 'Database' && <Database className="w-5 h-5" />}
                      {item.icon === 'Image' && <Image className="w-5 h-5" />}
                      {item.icon === 'Coins' && <Coins className="w-5 h-5" />}
                      {item.icon === 'ShieldCheck' && <ShieldCheck className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{item.title}</h3>
                      <p className="text-[11px] text-[#A69F96] line-clamp-1">{item.subtitle}</p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 transition-transform ${
                      isSelected ? 'text-[#D4AF37] translate-x-1' : 'text-[#7E7870]'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-[#131115] border border-white/[0.08] rounded-3xl p-6 sm:p-8">
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#D4AF37]/15 text-[#E5C668] border border-[#D4AF37]/30 inline-block mb-4">
              {selectedComp.badge}
            </span>

            <h3 className="text-xl font-bold text-white mb-2">{selectedComp.title}</h3>
            <p className="text-sm text-[#D6CFC6] leading-relaxed mb-6">
              {selectedComp.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-[#09080A] border border-white/[0.08]">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-[#D4AF37] block mb-1">
                  Tecnología Activa
                </span>
                <p className="text-xs text-[#D6CFC6] font-mono">{selectedComp.currentStack}</p>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-emerald-400 block mb-1">
                  Operación en VPS
                </span>
                <p className="text-xs text-emerald-100 font-mono">{selectedComp.productionOps}</p>
              </div>
            </div>

            <ul className="space-y-2">
              {selectedComp.keyPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-[#D6CFC6]">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-[#131115] border border-white/[0.08] rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Database className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="text-lg font-bold text-white">Esquema SQLite & Comando de Despliegue</h2>
            </div>
            <p className="text-xs text-[#A69F96]">
              Las 11 tablas se crean automáticamente al iniciar el servidor en el VPS.
            </p>
          </div>

          <button
            onClick={handleCopySQL}
            className="px-4 py-2 rounded-xl bg-[#1A171D] hover:bg-white/[0.1] text-[#F5F1EB] text-xs font-semibold flex items-center gap-2 border border-white/[0.1] transition-colors cursor-pointer shrink-0 self-start sm:self-center"
          >
            {copiedSQL ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copiedSQL ? 'Copiado' : 'Copiar Resumen'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#09080A] border border-white/[0.08] p-5 overflow-x-auto">
          <pre className="font-mono text-xs text-[#D6CFC6] leading-relaxed whitespace-pre">
            {SQLITE_SCHEMA_SUMMARY}
          </pre>
        </div>
      </div>

      <div className="bg-[#131115] border border-white/[0.08] rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#D4AF37] mb-3">
          <Lock className="w-5 h-5" />
          <h3 className="text-lg font-bold text-white">Cumplimiento Operativo en Chile</h3>
        </div>
        <div className="space-y-2.5 text-xs text-[#D6CFC6] leading-relaxed">
          <p>
            <strong className="text-white">1. Plataforma Publicitaria Neutra:</strong> RelaxChiloé
            no intermedia encuentros ni cobra comisiones; ofrece únicamente difusión clasificada.
          </p>
          <p>
            <strong className="text-white">2. Verificación E-KYC +18:</strong> Cédula anverso,
            reverso y selfie con prueba de vida verificadas antes de publicar, con purga física al
            aprobar.
          </p>
          <p>
            <strong className="text-white">3. Derechos ARCOP:</strong> Eliminación completa de
            anuncios, registros de verificación y carpetas de imágenes desde el panel de la
            anunciante o administración.
          </p>
        </div>
      </div>
    </div>
  );
};
