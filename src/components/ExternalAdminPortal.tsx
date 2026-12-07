import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Shield,
  Lock,
  LogOut,
  ExternalLink,
  Crown,
  CheckCircle2,
  XCircle,
  Eye,
  RefreshCw,
  Search,
  DollarSign,
  AlertTriangle,
  Database,
  ArrowLeft,
  ShieldCheck,
  Scale,
  LogIn,
  FileCheck,
  Receipt,
  Flag,
  Trash2,
  Clock,
  X,
  Check,
  Copy,
  Bed,
  MessageSquare,
  BookOpen,
  Upload,
  UserCheck,
  FileEdit,
  EyeOff,
  UserPlus,
  Mail,
  Film,
  Zap,
} from 'lucide-react';
import {
  AdminRecord,
  AdReport,
  ForumTopic,
  KycVerification,
  Listing,
  MotelGuide,
  SecurityAuditLog,
  Story,
} from '../types';
import { ArchitectureView } from './ArchitectureView';
import { BusinessCalculatorView } from './BusinessCalculatorView';
import { AdminSiteMediaManager } from './AdminSiteMediaManager';
import { AdminDirectPublishModule } from './AdminDirectPublishModule';
import { CHILE_REGIONS } from '../constants/catalogConfig';
import { useAuth } from '../contexts/AuthContext';
import { validateChileanRut } from '../utils/chileValidation';
import { processImageForUpload, uploadBlobWithFallback } from '../utils/imageCompression';
import {
  adminApproveListing,
  adminApprovePendingChanges,
  adminApproveRenewal,
  adminCreateMotel,
  adminDeleteForumTopic,
  adminDeleteMotel,
  adminDeleteStory,
  adminGrantModerator,
  adminRejectListing,
  adminRejectPendingChanges,
  adminRejectRenewal,
  adminResolveReport,
  adminRevokeModerator,
  adminRunAutosubeVIP,
  adminToggleForumTopicStatus,
  adminToggleMotelActive,
  adminToggleStoryStatus,
  adminToggleVerified,
  adminToggleVIP,
  deleteListingById,
  fetchProtectedKycBlobUrl,
  subscribeAdminForumTopics,
  subscribeAdminKycList,
  subscribeAdminMotels,
  subscribeAdminReports,
  subscribeAdminsList,
  subscribeAdminStories,
  subscribeAllListingsAdmin,
  subscribeSecurityLogs,
  writeSecurityLog,
} from '../services/api';

interface ExternalAdminPortalProps {
  onExitAdmin: () => void;
}

const REPORT_REASON_LABELS: Record<AdReport['reason'], string> = {
  menor_de_edad: 'Sospecha de Menor de Edad (Urgente)',
  suplantacion: 'Suplantación de Identidad',
  fotos_falsas: 'Fotos Falsas o Sin Consentimiento',
  doxxing: 'Doxxing / Exposición de Datos Privados',
  estafa: 'Estafa / Solicitud de Depósito Previo',
  otro: 'Otro Incumplimiento',
};

const TARGET_TYPE_LABELS: Record<NonNullable<AdReport['targetType']>, string> = {
  listing: 'Anuncio',
  review: 'Reseña',
  forum_topic: 'Tema del Foro',
  general: 'Portal / Canal General',
};

const PLAN_LABELS: Record<string, string> = {
  basic: 'Estándar ($0 / 15d)',
  destacado: 'Destacado Oro ($18.000 / 15d)',
  vip_top: 'Súper VIP Portada ($35.000 / 30d)',
};

type AdminTab =
  | 'direct_publish'
  | 'moderation'
  | 'media'
  | 'reports'
  | 'motels'
  | 'community'
  | 'finances'
  | 'security'
  | 'legal';

export const ExternalAdminPortal: React.FC<ExternalAdminPortalProps> = ({ onExitAdmin }) => {
  const {
    user,
    authReady,
    isAdmin,
    isOwnerEmail,
    needsAdminBootstrap,
    authError,
    signInWithEmail,
    bootstrapAdminAccount,
    refreshAdminBootstrapStatus,
    signOutUser,
  } = useAuth();

  // Admin login & first-run bootstrap form state
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showAdminConfirmPassword, setShowAdminConfirmPassword] = useState(false);
  const [adminLoginBusy, setAdminLoginBusy] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);

  // Live SQLite admin data (subscribed only when isAdmin === true)
  const [adminListings, setAdminListings] = useState<Listing[]>([]);
  const [kycRecords, setKycRecords] = useState<KycVerification[]>([]);
  const [reports, setReports] = useState<AdReport[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityAuditLog[]>([]);
  const [adminMotels, setAdminMotels] = useState<MotelGuide[]>([]);
  const [adminTopics, setAdminTopics] = useState<ForumTopic[]>([]);
  const [adminStories, setAdminStories] = useState<Story[]>([]);
  const [secondaryAdmins, setSecondaryAdmins] = useState<AdminRecord[]>([]);

  // Console navigation & filters
  const [activeTab, setActiveTab] = useState<AdminTab>('moderation');
  const [financeSubTab, setFinanceSubTab] = useState<'calculator' | 'architecture'>('calculator');
  const [statusFilter, setStatusFilter] = useState<
    'pending' | 'all' | 'active' | 'paused' | 'rejected'
  >('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Interactive UI states (zero window.alert / confirm / prompt)
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isRunningCron, setIsRunningCron] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    subtitle: string;
    url: string;
    shouldRevoke?: boolean;
  } | null>(null);

  // Secondary moderator form (Owner-only)
  const [newModUid, setNewModUid] = useState('');
  const [newModEmail, setNewModEmail] = useState('');
  const [modSaving, setModSaving] = useState(false);

  // Motel creation form state
  const [motelName, setMotelName] = useState('');
  const [motelComuna, setMotelComuna] = useState('Castro');
  const [motelAddress, setMotelAddress] = useState('');
  const [motelPhone, setMotelPhone] = useState('+56 9 ');
  const [motelWebsite, setMotelWebsite] = useState('');
  const [motelPrice3h, setMotelPrice3h] = useState(30000);
  const [motelPriceNight, setMotelPriceNight] = useState(50000);
  const [motelDiscretion, setMotelDiscretion] = useState<'Máxima' | 'Alta' | 'Privada'>('Máxima');
  const [motelFeaturesText, setMotelFeaturesText] = useState(
    'Estacionamiento privado techado, Calefacción, Atención 24 hrs'
  );
  const [motelAuthorizedBy, setMotelAuthorizedBy] = useState('');
  const [motelAuthConfirmed, setMotelAuthConfirmed] = useState(false);
  const [motelPhotoUrl, setMotelPhotoUrl] = useState('');
  const [motelPhotoBusy, setMotelPhotoBusy] = useState(false);
  const [motelSaving, setMotelSaving] = useState(false);
  const motelPhotoRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Always sync live bootstrap status when opening /admin-portal unauthenticated
  useEffect(() => {
    if (!authReady || user) return;
    void refreshAdminBootstrapStatus();
  }, [authReady, user]);

  // Subscribe to live admin Firestore data when authenticated as verified Admin
  useEffect(() => {
    if (!authReady || !isAdmin) return;

    const unsubListings = subscribeAllListingsAdmin(setAdminListings);
    const unsubKyc = subscribeAdminKycList(setKycRecords);
    const unsubReports = subscribeAdminReports(setReports);
    const unsubLogs = subscribeSecurityLogs(setSecurityLogs);
    const unsubMotels = subscribeAdminMotels(setAdminMotels);
    const unsubTopics = subscribeAdminForumTopics(setAdminTopics);
    const unsubStories = subscribeAdminStories(setAdminStories);
    const unsubAdmins = subscribeAdminsList(setSecondaryAdmins);

    return () => {
      unsubListings();
      unsubKyc();
      unsubReports();
      unsubLogs();
      unsubMotels();
      unsubTopics();
      unsubStories();
      unsubAdmins();
    };
  }, [authReady, isAdmin]);

  const closePreviewDoc = () => {
    setPreviewDoc((prev) => {
      if (prev?.shouldRevoke && prev.url.startsWith('blob:')) {
        URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  };

  // Escape dismissal on PII lightbox
  useEffect(() => {
    if (!previewDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreviewDoc();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDoc]);

  const isOwnerUser = isOwnerEmail;

  const kycByListingId = useMemo(() => {
    const map: Record<string, KycVerification> = {};
    kycRecords.forEach((rec) => {
      map[rec.listingId] = rec;
    });
    return map;
  }, [kycRecords]);

  // Anti-fraud duplicate bank folio detection across all KYC records + pending renewals
  const duplicateFolios = useMemo(() => {
    const counts: Record<string, number> = {};
    kycRecords.forEach((rec) => {
      const ref = rec.paymentRefNumber?.trim().toUpperCase();
      if (ref && ref.length >= 3) {
        counts[ref] = (counts[ref] || 0) + 1;
      }
    });
    adminListings.forEach((l) => {
      const ref = l.renewalRequest?.paymentRefNumber?.trim().toUpperCase();
      if (ref && ref.length >= 3) {
        counts[ref] = (counts[ref] || 0) + 1;
      }
    });
    const dupSet = new Set<string>();
    Object.entries(counts).forEach(([ref, cnt]) => {
      if (cnt > 1) dupSet.add(ref);
    });
    return dupSet;
  }, [kycRecords, adminListings]);

  // Metrics
  const pendingListings = useMemo(
    () => adminListings.filter((l) => l.status === 'pending'),
    [adminListings]
  );
  const pendingEditListings = useMemo(
    () => adminListings.filter((l) => Boolean(l.pendingChanges)),
    [adminListings]
  );
  const pendingRenewalListings = useMemo(
    () => adminListings.filter((l) => Boolean(l.renewalRequest)),
    [adminListings]
  );
  const activeListings = useMemo(
    () => adminListings.filter((l) => l.status === 'active'),
    [adminListings]
  );
  const vipCount = useMemo(
    () => adminListings.filter((l) => l.isVIP && l.status === 'active').length,
    [adminListings]
  );
  const totalWhatsApp = useMemo(
    () => adminListings.reduce((acc, l) => acc + (l.whatsappClicks || 0), 0),
    [adminListings]
  );
  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  // Filtered listings
  const filteredListings = useMemo(() => {
    return adminListings.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      const q = searchFilter.toLowerCase().trim();
      if (q) {
        const kyc = kycByListingId[l.id];
        const matchesSearch =
          l.name.toLowerCase().includes(q) ||
          l.comuna.toLowerCase().includes(q) ||
          l.phone.includes(q) ||
          (kyc?.advertiserRUT?.toLowerCase().includes(q) ?? false) ||
          (kyc?.legalFullName?.toLowerCase().includes(q) ?? false);
        if (!matchesSearch) return false;
      }
      if (categoryFilter !== 'all' && l.category !== categoryFilter) return false;
      return true;
    });
  }, [adminListings, statusFilter, searchFilter, categoryFilter, kycByListingId]);

  const adminDirectUrl = `${window.location.origin}/admin-portal`;

  // Mandatory PII Access Audit Logging & protected Bearer fetch whenever admin opens any KYC document
  const openKycDocumentPreview = async (
    docType: string,
    listing: Listing,
    kyc: KycVerification,
    url: string
  ) => {
    try {
      const { objectUrl, shouldRevoke } = await fetchProtectedKycBlobUrl(url);
      setPreviewDoc({
        title: `${docType} — ${listing.name}`,
        subtitle: `${kyc.legalFullName || kyc.advertiserName} · RUT ${kyc.advertiserRUT} · ${kyc.ownerEmail}`,
        url: objectUrl,
        shouldRevoke,
      });
      if (!url.startsWith('/api/admin/kyc-file/')) {
        writeSecurityLog(
          'Acceso a Documento PII / E-KYC',
          'info',
          `Visualización de ${docType} para "${listing.name}" (RUT ${kyc.advertiserRUT}, listingId: ${listing.id}).`
        ).catch(() => {});
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Documento no disponible o ya auto-eliminado tras aprobación.'
      );
    }
  };

  const handleCopyAdminUrl = () => {
    navigator.clipboard.writeText(adminDirectUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const handleApproveRenewal = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await adminApproveRenewal(listing);
      showToast(`Renovación de "${listing.name}" aprobada y vigencia extendida.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al aprobar renovación.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectRenewal = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await adminRejectRenewal(listing);
      showToast(`Renovación de "${listing.name}" rechazada.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al rechazar renovación.');
    } finally {
      setBusyId(null);
    }
  };

  const handleGrantModerator = async (e: React.FormEvent) => {
    e.preventDefault();
    setModSaving(true);
    try {
      await adminGrantModerator(newModUid, newModEmail);
      setNewModUid('');
      setNewModEmail('');
      showToast('Moderador secundario autorizado en /admins.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo autorizar al moderador.');
    } finally {
      setModSaving(false);
    }
  };

  const handleRevokeModerator = async (mod: AdminRecord) => {
    setBusyId(mod.uid);
    try {
      await adminRevokeModerator(mod.uid, mod.email);
      showToast(`Acceso revocado para ${mod.email}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo revocar acceso.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (listing: Listing, grantVIP: boolean) => {
    setBusyId(listing.id);
    try {
      await adminApproveListing(listing, {
        grantVIP,
        grantTop: grantVIP || listing.planId === 'destacado',
        notes: grantVIP
          ? 'E-KYC con prueba de vida y pago aprobados. Publicado VIP.'
          : 'E-KYC con prueba de vida verificado y aprobado.',
      });
      showToast(`"${listing.name}" aprobado y publicado en el directorio.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al aprobar anuncio.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApprovePendingEdit = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await adminApprovePendingChanges(listing);
      showToast(`Edición de "${listing.name}" aprobada y aplicada en portada.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al aprobar edición.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectPendingEdit = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await adminRejectPendingChanges(listing);
      showToast(`Edición propuesta para "${listing.name}" descartada. Se mantiene versión aprobada.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al descartar edición.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await adminRejectListing(
        listing,
        rejectReason.trim() || 'Documentación E-KYC o fotografías no cumplen las políticas +18.'
      );
      setRejectingId(null);
      setRejectReason('');
      showToast(`Anuncio "${listing.name}" rechazado y retirado de la cola.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al rechazar anuncio.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVIP = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await adminToggleVIP(listing);
      showToast(`VIP ${!listing.isVIP ? 'activado' : 'desactivado'} para ${listing.name}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVerified = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await adminToggleVerified(listing);
      showToast(`Insignia 100% Verificada actualizada para ${listing.name}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      await deleteListingById(listing.id, true, listing.ownerId);
      setConfirmDeleteId(null);
      showToast(`Anuncio "${listing.name}" y su expediente E-KYC eliminados permanentemente.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleRunAutosube = async () => {
    setIsRunningCron(true);
    try {
      const updated = await adminRunAutosubeVIP(adminListings);
      showToast(
        updated > 0
          ? `Autosube ejecutado: ${updated} perfiles VIP reposicionados al inicio.`
          : 'No hay anuncios VIP activos para reposicionar.'
      );
    } finally {
      setIsRunningCron(false);
    }
  };

  const handleResolveReport = async (
    report: AdReport,
    nextStatus: 'resolved' | 'dismissed',
    suspendTarget: boolean
  ) => {
    setBusyId(report.id);
    try {
      const note =
        reportNotes[report.id]?.trim() ||
        (suspendTarget
          ? 'Contenido suspendido inmediatamente por moderación.'
          : 'Reporte revisado y cerrado por administración.');
      await adminResolveReport(report, nextStatus, note, suspendTarget);
      showToast(
        suspendTarget
          ? `"${report.listingName}" suspendido y denuncia resuelta.`
          : `Denuncia marcada como ${nextStatus === 'resolved' ? 'resuelta' : 'desestimada'}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMotelPhotoUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setMotelPhotoBusy(true);
    try {
      const processed = await processImageForUpload(file, {
        maxDimension: 1024,
        quality: 0.8,
        watermark: false,
      });
      const url = await uploadBlobWithFallback(
        `public/motels/motel_${Date.now()}.webp`,
        processed.fullBlob,
        processed.fullDataUrl,
        processed.mimeType
      );
      setMotelPhotoUrl(url);
      showToast('Fotografía oficial del motel procesada en WebP (sin EXIF).');
    } catch {
      showToast('No se pudo procesar la foto del establecimiento.');
    } finally {
      setMotelPhotoBusy(false);
    }
  };

  const handleCreateMotel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!motelAuthConfirmed) {
      showToast('Debes confirmar que cuentas con autorización oficial del establecimiento.');
      return;
    }
    if (!motelPhotoUrl) {
      showToast('Sube una fotografía oficial autorizada del establecimiento antes de publicar.');
      return;
    }
    setMotelSaving(true);
    try {
      await adminCreateMotel({
        name: motelName.trim(),
        comuna: motelComuna.trim(),
        region: 'chiloe',
        address: motelAddress.trim(),
        price3HoursCLP: Number(motelPrice3h) || 0,
        priceOvernightCLP: Number(motelPriceNight) || 0,
        phone: motelPhone.trim(),
        website: motelWebsite.trim() || undefined,
        features: motelFeaturesText
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean),
        photo: motelPhotoUrl,
        discretionLevel: motelDiscretion,
        authorizationConfirmed: motelAuthConfirmed,
        authorizedBy: motelAuthorizedBy.trim(),
      });
      setMotelName('');
      setMotelAddress('');
      setMotelPhone('+56 9 ');
      setMotelWebsite('');
      setMotelAuthorizedBy('');
      setMotelAuthConfirmed(false);
      setMotelPhotoUrl('');
      showToast('Recinto publicado en la Guía Oficial de Moteles.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo guardar el motel.');
    } finally {
      setMotelSaving(false);
    }
  };

  const prefillMotelMuac = () => {
    setMotelName('Motel Muac');
    setMotelComuna('Castro');
    setMotelAddress('Av. Galvarino Riveros 2617, Castro, Chiloé');
    setMotelPhone('+56 9 3073 8722');
    setMotelWebsite('https://motelmuac.cl');
    setMotelPrice3h(30000);
    setMotelPriceNight(50000);
    setMotelFeaturesText('Estacionamiento privado, Habitaciones temáticas, Privacidad total');
    showToast(
      'Datos públicos de Motel Muac precargados. Adjunta su foto oficial y confirma autorización para publicar.'
    );
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);

    if (needsAdminBootstrap && adminPassword !== adminConfirmPassword) {
      setAdminLoginError('Las contraseñas no coinciden. Revísalas e inténtalo de nuevo.');
      return;
    }

    setAdminLoginBusy(true);
    try {
      const res = needsAdminBootstrap
        ? await bootstrapAdminAccount(adminEmail, adminPassword)
        : await signInWithEmail(adminEmail, adminPassword);
      if (!res.ok) {
        const nowNeedsBootstrap = await refreshAdminBootstrapStatus();
        if (!needsAdminBootstrap && nowNeedsBootstrap) {
          setAdminLoginError(
            'La base de datos de vista previa se reinició y aún no tiene un administrador creado. Confirma tu contraseña abajo para crearlo nuevamente.'
          );
        } else {
          setAdminLoginError(res.message || 'Credenciales administrativas inválidas.');
        }
      } else {
        setAdminPassword('');
        setAdminConfirmPassword('');
      }
    } finally {
      setAdminLoginBusy(false);
    }
  };

  // =========================================================================
  // AUTH GATES
  // =========================================================================
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#09080A] text-[#F5F1EB] flex items-center justify-center p-6 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#A69F96]">Verificando sesión administrativa en servidor...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#09080A] text-[#F5F1EB] flex flex-col justify-center items-center px-4 py-12 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] mb-2">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-white">
              {needsAdminBootstrap
                ? 'Configuración Inicial de Administrador'
                : 'Consola de Administración'}
            </h1>
            <p className="text-xs text-[#A69F96]">
              {needsAdminBootstrap
                ? 'Define por única vez las credenciales de propietario en SQLite (o configúralas en .env)'
                : 'Acceso exclusivo propietario · Servidor propio Node.js + SQLite + JWT'}
            </p>
          </div>

          <form
            onSubmit={handleAdminAuthSubmit}
            className="bg-[#131115] border border-white/[0.1] rounded-2xl p-6 space-y-4"
          >
            <p className="text-xs text-[#D6CFC6] leading-relaxed">
              {needsAdminBootstrap
                ? 'Aún no hay una cuenta propietaria configurada. Crea la primera clave administrativa (mín. 8 caracteres); este formulario se bloqueará automáticamente al completarse.'
                : 'Ingresa con tu correo y contraseña de administrador para revisar expedientes E-KYC, gestionar moteles y auditar accesos.'}
            </p>

            <div>
              <label className="block text-[11px] text-[#A69F96] mb-1">Correo de Administrador</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7E7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@relaxchiloe.cl"
                  className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#A69F96] mb-1">Contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7E7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showAdminPassword ? 'text' : 'password'}
                  required
                  minLength={needsAdminBootstrap ? 8 : 6}
                  autoComplete={needsAdminBootstrap ? 'new-password' : 'current-password'}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder={needsAdminBootstrap ? 'Mínimo 8 caracteres' : 'Tu contraseña'}
                  className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl pl-9 pr-10 py-2.5 text-xs text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#A69F96] hover:text-[#D4AF37] cursor-pointer"
                  aria-label={showAdminPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsAdminBootstrap && (
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7E7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showAdminConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    placeholder="Repite la contraseña"
                    className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl pl-9 pr-10 py-2.5 text-xs text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminConfirmPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#A69F96] hover:text-[#D4AF37] cursor-pointer"
                    aria-label={
                      showAdminConfirmPassword
                        ? 'Ocultar confirmación de contraseña'
                        : 'Mostrar confirmación de contraseña'
                    }
                  >
                    {showAdminConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {(adminLoginError || authError) && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{adminLoginError || authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={adminLoginBusy}
              className="w-full py-3 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {adminLoginBusy
                  ? 'Verificando...'
                  : needsAdminBootstrap
                  ? 'Crear Administrador Propietario'
                  : 'Ingresar a Consola Privada'}
              </span>
            </button>
          </form>

          <div className="text-center">
            <button
              onClick={onExitAdmin}
              className="inline-flex items-center gap-2 text-xs text-[#A69F96] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al portal público RelaxChiloé</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#09080A] text-[#F5F1EB] flex flex-col justify-center items-center px-4 py-12 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="w-full max-w-md bg-[#131115] border border-rose-500/40 rounded-2xl p-7 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
            <XCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-editorial text-2xl font-semibold text-white">
              Acceso Denegado (403)
            </h1>
            <p className="text-xs text-[#A69F96] leading-relaxed">
              Has iniciado sesión como <strong className="text-white">{user.email}</strong>, pero
              esta cuenta no cuenta con privilegios administrativos en el servidor.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => signOutUser()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#D4AF37] text-[#09080A] font-semibold text-xs cursor-pointer"
            >
              Cerrar Sesión y Cambiar de Cuenta
            </button>
            <button
              onClick={onExitAdmin}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1A171D] text-[#D6CFC6] text-xs cursor-pointer"
            >
              Volver al Sitio Público
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED OWNER ADMIN CONSOLE (6 FULL MODULES)
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#09080A] text-[#F5F1EB] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1A171D] border border-[#D4AF37]/50 text-[#F5F1EB] px-5 py-3 rounded-xl shadow-2xl text-xs sm:text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Document / KYC Lightbox */}
      {previewDoc && (
        <div
          onClick={closePreviewDoc}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl bg-[#131115] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/[0.08]">
              <div>
                <h3 className="text-sm font-semibold text-white">{previewDoc.title}</h3>
                <p className="text-[11px] text-[#A69F96]">{previewDoc.subtitle}</p>
              </div>
              <button
                onClick={closePreviewDoc}
                className="p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#D6CFC6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-black flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewDoc.url}
                alt={previewDoc.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[68vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Top Console Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#09080A]/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF37] flex items-center justify-center text-[#09080A]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-editorial text-xl font-semibold text-white tracking-wide">
                  RELAX <span className="text-[#D4AF37]">CHILOÉ</span> · Admin
                </span>
              </div>
              <p className="text-[11px] text-[#A69F96]">
                Propietario verificado: <span className="text-[#F5F1EB]">{user.email}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onExitAdmin}
              className="px-3.5 py-1.5 rounded-lg bg-[#1A171D] hover:bg-white/[0.1] text-[#F5F1EB] text-xs font-medium border border-white/10 flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Ver Portal Público</span>
            </button>

            <button
              onClick={() => signOutUser()}
              className="px-3.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 6-Module Navigation */}
      <div className="border-b border-white/[0.08] bg-[#131115]/60 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto py-2.5 scrollbar-none">
          {[
            {
              id: 'direct_publish' as AdminTab,
              label: 'Publicación Directa',
              badge: 0,
              icon: Zap,
              highlight: true,
            },
            {
              id: 'moderation' as AdminTab,
              label: `E-KYC & Anuncios (${adminListings.length})`,
              badge: pendingListings.length + pendingEditListings.length + pendingRenewalListings.length,
              icon: Shield,
              highlight: false,
            },
            {
              id: 'media' as AdminTab,
              label: 'Video Hero & Banners',
              badge: 0,
              icon: Film,
              highlight: false,
            },
            {
              id: 'reports' as AdminTab,
              label: 'Denuncias & Bajas',
              badge: openReportsCount,
              icon: Flag,
              highlight: false,
            },
            {
              id: 'motels' as AdminTab,
              label: `Moteles (${adminMotels.length})`,
              badge: 0,
              icon: Bed,
              highlight: false,
            },
            {
              id: 'community' as AdminTab,
              label: `Comunidad (${adminTopics.length + adminStories.length})`,
              badge: 0,
              icon: MessageSquare,
              highlight: false,
            },
            {
              id: 'finances' as AdminTab,
              label: 'Finanzas & Arq.',
              badge: 0,
              icon: DollarSign,
              highlight: false,
            },
            {
              id: 'security' as AdminTab,
              label: 'Auditoría PII',
              badge: 0,
              icon: ShieldCheck,
              highlight: false,
            },
            {
              id: 'legal' as AdminTab,
              label: 'Legal Chile',
              badge: 0,
              icon: Scale,
              highlight: false,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#D4AF37] text-[#09080A] shadow-[0_0_16px_rgba(212,175,55,0.28)]'
                    : tab.highlight
                    ? 'border border-[#D4AF37]/45 bg-[#D4AF37]/10 text-[#E5C668] hover:bg-[#D4AF37]/20'
                    : 'text-[#A69F96] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* =============================================================== */}
        {/* MODULE 0: PUBLICACIÓN DIRECTA ADMIN (SIN APROBACIÓN / E-KYC)    */}
        {/* =============================================================== */}
        {activeTab === 'direct_publish' && (
          <AdminDirectPublishModule listings={adminListings} onNotify={showToast} />
        )}

        {/* =============================================================== */}
        {/* MODULE 1: MODERATION, E-KYC & PENDING EDITS                     */}
        {/* =============================================================== */}
        {activeTab === 'moderation' && (
          <div className="space-y-6">
            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#131115] border border-white/[0.08]">
                <span className="text-xs text-[#A69F96] block">Pendientes E-KYC</span>
                <span className="text-2xl font-bold text-[#E5C668] font-mono tabular-nums">
                  {pendingListings.length}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#131115] border border-white/[0.08]">
                <span className="text-xs text-[#A69F96] block">Ediciones por Revisar</span>
                <span className="text-2xl font-bold text-amber-300 font-mono tabular-nums">
                  {pendingEditListings.length}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#131115] border border-white/[0.08]">
                <span className="text-xs text-[#A69F96] block">Activos / VIP</span>
                <span className="text-2xl font-bold text-emerald-400 font-mono tabular-nums">
                  {activeListings.length} / {vipCount}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#131115] border border-white/[0.08]">
                <span className="text-xs text-[#A69F96] block">Clics a WhatsApp</span>
                <span className="text-2xl font-bold text-white font-mono tabular-nums">
                  {totalWhatsApp}
                </span>
              </div>
            </div>

            {/* Empty Seed Helper */}
            {adminListings.length === 0 && (
              <div className="p-5 rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-[#E5C668] flex items-center gap-2">
                    <Database className="w-4 h-4" />
                    Base de datos SQLite lista para anunciantes reales
                  </h3>
                  <p className="text-xs text-[#D6CFC6] max-w-2xl">
                    Aún no hay perfiles guardados en la tabla <code>listings</code>. Cuando las
                    anunciantes envíen su solicitud con E-KYC, aparecerán aquí para aprobación.
                  </p>
                </div>
              </div>
            )}

            {/* Pending Plan Renewals Queue (1-Click Approval Without Repeating E-KYC) */}
            {pendingRenewalListings.length > 0 && (
              <div className="p-5 rounded-2xl bg-[#131115] border border-[#D4AF37]/45 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#D4AF37]" />
                    Cola de Renovaciones de Plan ({pendingRenewalListings.length})
                  </h2>
                  <p className="text-xs text-[#A69F96]">
                    Anunciantes ya verificadas E-KYC solicitando extensión de plan VIP o Destacado.
                  </p>
                </div>

                <div className="space-y-3">
                  {pendingRenewalListings.map((listing) => {
                    const rr = listing.renewalRequest!;
                    const isBusy = busyId === listing.id;
                    const isDupFolio = duplicateFolios.has(rr.paymentRefNumber.trim().toUpperCase());
                    return (
                      <div
                        key={listing.id}
                        className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm text-[#E5C668]">{listing.name}</strong>
                            <span className="text-[#D6CFC6]">
                              · {PLAN_LABELS[rr.planId] || rr.planId}
                            </span>
                            {isDupFolio && (
                              <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold uppercase">
                                FOLIO DUPLICADO
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#A69F96]">
                            Folio transferencia:{' '}
                            <strong className="text-white font-mono">{rr.paymentRefNumber}</strong> ·{' '}
                            Enviado: {new Date(rr.submittedAt).toLocaleString('es-CL')}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {rr.paymentProofData && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  title: `Comprobante Renovación — ${listing.name}`,
                                  subtitle: `Plan ${rr.planId} · Folio ${rr.paymentRefNumber}`,
                                  url: rr.paymentProofData!,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold cursor-pointer flex items-center gap-1"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Comprobante
                            </button>
                          )}
                          <button
                            disabled={isBusy}
                            onClick={() => handleRejectRenewal(listing)}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 font-semibold cursor-pointer"
                          >
                            Rechazar
                          </button>
                          <button
                            disabled={isBusy}
                            onClick={() => handleApproveRenewal(listing)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                          >
                            Aprobar Renovación
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pending Re-Moderation Edits Queue */}
            {pendingEditListings.length > 0 && (
              <div className="p-5 rounded-2xl bg-[#131115] border border-amber-500/40 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    <FileEdit className="w-4 h-4 text-[#D4AF37]" />
                    Cola de Ediciones Pendientes ({pendingEditListings.length})
                  </h2>
                  <p className="text-xs text-[#A69F96]">
                    Las ediciones de título, descripción o fotos de perfiles activos requieren tu
                    aprobación antes de reemplazar la versión visible.
                  </p>
                </div>

                <div className="space-y-3">
                  {pendingEditListings.map((listing) => {
                    const pc = listing.pendingChanges!;
                    const isBusy = busyId === listing.id;
                    return (
                      <div
                        key={listing.id}
                        className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] space-y-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-sm text-[#E5C668]">{listing.name}</strong>
                          <span className="text-[11px] text-[#A69F96]">
                            Enviado: {new Date(pc.submittedAt).toLocaleString('es-CL')}
                          </span>
                        </div>
                        {pc.title && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <div className="p-2.5 rounded-lg bg-[#131115] border border-white/[0.06]">
                              <span className="text-[10px] text-[#A69F96] block">Título actual</span>
                              <p className="text-[#D6CFC6]">{listing.title}</p>
                            </div>
                            <div className="p-2.5 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30">
                              <span className="text-[10px] text-[#E5C668] block">Título propuesto</span>
                              <p className="text-white">{pc.title}</p>
                            </div>
                          </div>
                        )}
                        {pc.description && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <div className="p-2.5 rounded-lg bg-[#131115] border border-white/[0.06]">
                              <span className="text-[10px] text-[#A69F96] block">Descripción actual</span>
                              <p className="text-[#D6CFC6] line-clamp-3">{listing.description}</p>
                            </div>
                            <div className="p-2.5 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30">
                              <span className="text-[10px] text-[#E5C668] block">Descripción propuesta</span>
                              <p className="text-white line-clamp-3">{pc.description}</p>
                            </div>
                          </div>
                        )}
                        {pc.photos && pc.photos.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="text-[10px] text-[#E5C668] block">
                              Nuevas fotos propuestas ({pc.photos.length}):
                            </span>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                              {pc.photos.map((src, i) => (
                                <img
                                  key={i}
                                  src={src}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-16 h-20 rounded-lg object-cover object-top border border-[#D4AF37]/40 shrink-0"
                                />
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            disabled={isBusy}
                            onClick={() => handleRejectPendingEdit(listing)}
                            className="px-3.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 font-semibold cursor-pointer"
                          >
                            Descartar
                          </button>
                          <button
                            disabled={isBusy}
                            onClick={() => handleApprovePendingEdit(listing)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                          >
                            Aprobar Edición
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pending E-KYC Approval Queue */}
            {pendingListings.length > 0 && (
              <div className="p-5 sm:p-6 rounded-2xl bg-[#131115] border border-[#D4AF37]/40 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#D4AF37]" />
                    Cola de Aprobación E-KYC ({pendingListings.length} pendientes)
                  </h2>
                  <p className="text-xs text-[#A69F96]">
                    Cada apertura de documento PII queda registrada automáticamente en Auditoría.
                  </p>
                </div>

                <div className="space-y-4">
                  {pendingListings.map((listing) => {
                    const kyc = kycByListingId[listing.id];
                    const isBusy = busyId === listing.id;
                    const isRejecting = rejectingId === listing.id;
                    const rutOk = kyc?.advertiserRUT ? validateChileanRut(kyc.advertiserRUT) : false;

                    return (
                      <div
                        key={listing.id}
                        className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] space-y-4"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          {/* Profile Summary */}
                          <div className="flex items-start gap-3.5">
                            {listing.photos[0] && (
                              <img
                                src={listing.thumbPhotos?.[0] || listing.photos[0]}
                                alt={listing.name}
                                referrerPolicy="no-referrer"
                                className="w-20 h-24 rounded-lg object-cover object-top border border-white/10 shrink-0"
                              />
                            )}
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-2 flex-wrap">
                                <strong className="text-base text-white">{listing.name}</strong>
                                <span className="text-[#E5C668] font-medium">
                                  {listing.age} años
                                </span>
                                <span className="text-[#A69F96]">
                                  · {listing.category} · {listing.comuna}
                                </span>
                              </div>
                              <p className="text-[#E5C668] font-medium">{listing.title}</p>
                              <p className="text-[#A69F96] line-clamp-2 max-w-xl">
                                {listing.description}
                              </p>
                              <div className="flex flex-wrap gap-3 text-[11px] text-[#A69F96] pt-1">
                                <span>Tel: {listing.phone}</span>
                                <span>
                                  1h: ${listing.hourlyRateCLP.toLocaleString('es-CL')} CLP
                                </span>
                                <span>
                                  Plan:{' '}
                                  <strong className="text-white">
                                    {PLAN_LABELS[listing.planId || 'basic'] || 'Estándar'}
                                  </strong>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Reinforced Private E-KYC Box */}
                          <div className="p-3.5 rounded-xl bg-[#131115] border border-white/[0.08] min-w-[300px] space-y-2.5 text-xs">
                            <div className="flex items-center justify-between text-emerald-400 font-semibold text-[11px] uppercase tracking-wider">
                              <span className="flex items-center gap-1.5">
                                <FileCheck className="w-3.5 h-3.5" />
                                Expediente Privado E-KYC
                              </span>
                              {kyc?.termsVersion && (
                                <span className="text-[10px] text-[#A69F96] normal-case">
                                  {kyc.termsVersion}
                                </span>
                              )}
                            </div>

                            {kyc ? (
                              <>
                                <div className="space-y-1 text-[11px] text-[#D6CFC6]">
                                  {kyc.legalFullName && (
                                    <div>
                                      <span className="text-[#A69F96]">Nombre legal:</span>{' '}
                                      <strong className="text-white">{kyc.legalFullName}</strong>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2">
                                    <span className="text-[#A69F96]">RUT:</span>
                                    <strong className="text-white font-mono">
                                      {kyc.advertiserRUT}
                                    </strong>
                                    <span
                                      className={`text-[10px] ${
                                        rutOk ? 'text-emerald-400' : 'text-rose-400'
                                      }`}
                                    >
                                      {rutOk ? '✓ Mód. 11' : '✗ Revisar'}
                                    </span>
                                  </div>
                                  {kyc.birthDate && (
                                    <div>
                                      <span className="text-[#A69F96]">Nacimiento:</span>{' '}
                                      <span className="text-white font-mono">{kyc.birthDate}</span>
                                    </div>
                                  )}
                                  <div>
                                    <span className="text-[#A69F96]">Correo:</span>{' '}
                                    <span>{kyc.ownerEmail}</span>
                                  </div>
                                  {kyc.paymentRefNumber && (
                                    <div className="text-[#E5C668] flex flex-wrap items-center gap-1.5">
                                      <span>
                                        Folio pago:{' '}
                                        <strong className="font-mono">{kyc.paymentRefNumber}</strong>
                                      </span>
                                      {duplicateFolios.has(kyc.paymentRefNumber.trim().toUpperCase()) && (
                                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold uppercase">
                                          FOLIO DUPLICADO
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {kyc.idDocumentData && (
                                    <button
                                      onClick={() =>
                                        openKycDocumentPreview(
                                          'Cédula Anverso',
                                          listing,
                                          kyc,
                                          kyc.idDocumentData!
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                    >
                                      <FileCheck className="w-3 h-3" />
                                      Anverso
                                    </button>
                                  )}

                                  {kyc.idDocumentBackData && (
                                    <button
                                      onClick={() =>
                                        openKycDocumentPreview(
                                          'Cédula Reverso',
                                          listing,
                                          kyc,
                                          kyc.idDocumentBackData!
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                    >
                                      <FileCheck className="w-3 h-3" />
                                      Reverso
                                    </button>
                                  )}

                                  {kyc.selfieLivenessData && (
                                    <button
                                      onClick={() =>
                                        openKycDocumentPreview(
                                          'Selfie Prueba de Vida',
                                          listing,
                                          kyc,
                                          kyc.selfieLivenessData!
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#E5C668] border border-[#D4AF37]/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                    >
                                      <UserCheck className="w-3 h-3" />
                                      Prueba Vida
                                    </button>
                                  )}

                                  {kyc.paymentProofData && (
                                    <button
                                      onClick={() =>
                                        openKycDocumentPreview(
                                          'Comprobante de Pago',
                                          listing,
                                          kyc,
                                          kyc.paymentProofData!
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                    >
                                      <Receipt className="w-3 h-3" />
                                      Pago
                                    </button>
                                  )}
                                </div>
                              </>
                            ) : (
                              <p className="text-[11px] text-[#A69F96]">
                                Expediente KYC no adjuntado.
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Approval / Rejection Bar */}
                        <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                          {isRejecting ? (
                            <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                              <input
                                type="text"
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Motivo del rechazo (visible para la anunciante)..."
                                className="flex-1 bg-[#131115] border border-rose-500/50 rounded-lg px-3 py-1.5 text-xs text-white"
                              />
                              <button
                                onClick={() => handleConfirmReject(listing)}
                                disabled={isBusy}
                                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirmar Rechazo
                              </button>
                              <button
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectReason('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#1A171D] text-[#D6CFC6] text-xs cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="text-[11px] text-[#7E7870] font-mono">
                                {listing.id}
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  onClick={() => handleApprove(listing, false)}
                                  disabled={isBusy}
                                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Aprobar y Publicar
                                </button>
                                <button
                                  onClick={() => handleApprove(listing, true)}
                                  disabled={isBusy}
                                  className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <Crown className="w-3.5 h-3.5" />
                                  Aprobar + VIP
                                </button>
                                <button
                                  onClick={() => setRejectingId(listing.id)}
                                  disabled={isBusy}
                                  className="px-3.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Rechazar
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Status Filters + Search + Actions */}
            <div className="p-4 rounded-xl bg-[#131115] border border-white/[0.08] space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `Todos (${adminListings.length})` },
                  { id: 'pending', label: `Pendientes (${pendingListings.length})` },
                  { id: 'active', label: `Activos (${activeListings.length})` },
                  {
                    id: 'paused',
                    label: `Pausados (${adminListings.filter((l) => l.status === 'paused').length})`,
                  },
                  {
                    id: 'rejected',
                    label: `Rechazados (${adminListings.filter((l) => l.status === 'rejected').length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setStatusFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      statusFilter === f.id
                        ? 'bg-[#D4AF37] text-[#09080A] font-semibold'
                        : 'bg-[#09080A] text-[#A69F96] hover:text-white border border-white/[0.08]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#A69F96] absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      placeholder="Buscar por nombre, nombre legal, comuna, teléfono o RUT..."
                      className="w-full bg-[#09080A] border border-white/[0.08] rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-[#A69F96] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="bg-[#09080A] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-[#D6CFC6]"
                  >
                    <option value="all">Todas las colecciones</option>
                    <option value="elite">Elite</option>
                    <option value="destacadas_vip">Destacadas VIP</option>
                    <option value="destacadas_top">Destacadas Top</option>
                    <option value="creadoras_contenido">Creadoras de Contenido</option>
                    <option value="masajistas">Masajistas</option>
                    <option value="chiloe">Chiloé</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleRunAutosube}
                    disabled={isRunningCron}
                    className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRunningCron ? 'animate-spin' : ''}`} />
                    <span>Autosube VIP</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Listings Table */}
            <div className="bg-[#131115] border border-white/[0.08] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#09080A] border-b border-white/[0.08] text-[11px] uppercase text-[#A69F96]">
                    <tr>
                      <th className="px-4 py-3">Perfil</th>
                      <th className="px-4 py-3">Ubicación</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3">Métricas</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredListings.map((l) => (
                      <tr key={l.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={l.thumbPhotos?.[0] || l.photos[0]}
                              alt={l.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-12 rounded object-cover object-top border border-white/10 shrink-0"
                            />
                            <div>
                              <strong className="text-white block">{l.name}</strong>
                              <span className="text-[11px] text-[#A69F96]">{l.phone}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#D6CFC6]">
                          {l.comuna}
                          <span className="block text-[10px] text-[#A69F96]">{l.category}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="capitalize text-[#E5C668] font-medium">{l.status}</span>
                          {l.expiresAt && (
                            <span className="block text-[10px] text-[#A69F96]">
                              Vence {new Date(l.expiresAt).toLocaleDateString('es-CL')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#A69F96] tabular-nums">
                          <div>{l.viewsCount} vistas</div>
                          <div>{l.whatsappClicks} clics WA</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              disabled={busyId === l.id}
                              onClick={() => handleToggleVIP(l)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer border ${
                                l.isVIP
                                  ? 'bg-[#D4AF37]/20 border-[#D4AF37]/50 text-[#E5C668]'
                                  : 'bg-[#09080A] border-white/10 text-[#A69F96]'
                              }`}
                            >
                              VIP
                            </button>
                            <button
                              disabled={busyId === l.id}
                              onClick={() => handleToggleVerified(l)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer border ${
                                l.isVerified
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                  : 'bg-[#09080A] border-white/10 text-[#A69F96]'
                              }`}
                            >
                              Real
                            </button>
                            {confirmDeleteId === l.id ? (
                              <button
                                disabled={busyId === l.id}
                                onClick={() => handleDelete(l)}
                                className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Confirmar
                              </button>
                            ) : (
                              <button
                                onClick={() => setConfirmDeleteId(l.id)}
                                className="p-1.5 rounded bg-[#1A171D] hover:bg-rose-700 text-[#A69F96] hover:text-white cursor-pointer"
                                title="Eliminar perfil y purgar KYC"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredListings.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#A69F96]">
                          Sin resultados con los filtros actuales.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* MODULE 2: REPORTS & PRIORITY TAKEDOWN                           */}
        {/* =============================================================== */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-white">
                  Denuncias & Canal de Baja Prioritaria
                </h2>
                <p className="text-xs text-[#A69F96]">
                  Los reportes de sospecha de menor de edad aparecen primero con baja en 1 clic.
                </p>
              </div>
            </div>

            {reports.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#131115] border border-white/[0.08] text-center text-xs text-[#A69F96]">
                No hay denuncias registradas actualmente.
              </div>
            ) : (
              <div className="space-y-3">
                {reports.map((report) => {
                  const isUrgent = report.reason === 'menor_de_edad' && report.status === 'open';
                  const isBusy = busyId === report.id;
                  return (
                    <div
                      key={report.id}
                      className={`p-4 rounded-xl border space-y-3 text-xs ${
                        isUrgent
                          ? 'bg-rose-950/35 border-rose-500/60'
                          : 'bg-[#131115] border-white/[0.08]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isUrgent && (
                            <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold uppercase">
                              URGENTE · MENOR
                            </span>
                          )}
                          <strong className="text-sm text-white">{report.listingName}</strong>
                          <span className="text-[11px] text-[#E5C668]">
                            ({TARGET_TYPE_LABELS[report.targetType || 'listing']})
                          </span>
                          <span className="text-[11px] text-rose-300">
                            · {REPORT_REASON_LABELS[report.reason]}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#A69F96]">{report.createdAtLabel}</span>
                      </div>

                      <p className="text-[#D6CFC6] bg-[#09080A] p-3 rounded-lg border border-white/[0.06]">
                        {report.details}
                      </p>

                      {report.status === 'open' ? (
                        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                          <input
                            type="text"
                            value={reportNotes[report.id] || ''}
                            onChange={(e) =>
                              setReportNotes((prev) => ({ ...prev, [report.id]: e.target.value }))
                            }
                            placeholder="Nota interna de resolución..."
                            className="flex-1 bg-[#09080A] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                          <button
                            disabled={isBusy}
                            onClick={() => handleResolveReport(report, 'resolved', true)}
                            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                          >
                            Suspender y Resolver
                          </button>
                          <button
                            disabled={isBusy}
                            onClick={() => handleResolveReport(report, 'dismissed', false)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#1A171D] text-[#D6CFC6] cursor-pointer"
                          >
                            Desestimar
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] text-emerald-400">
                          Estado: {report.status} · Nota: {report.adminNote || 'Cerrado'}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* MODULE 3: AUTHORIZED MOTELS & PRIVATE CABINS (/motels)          */}
        {/* =============================================================== */}
        {activeTab === 'motels' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Authorized Motel Form */}
            <form
              onSubmit={handleCreateMotel}
              className="p-5 sm:p-6 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-white">
                    Alta de Motel / Cabaña Real
                  </h2>
                  <p className="text-[11px] text-[#A69F96]">
                    Solo se publican recintos con autorización expresa del establecimiento.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={prefillMotelMuac}
                  className="px-2.5 py-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#E5C668] text-[11px] font-medium cursor-pointer shrink-0"
                >
                  Cargar Motel Muac
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#D6CFC6] mb-1">Nombre del Recinto *</label>
                  <input
                    type="text"
                    required
                    value={motelName}
                    onChange={(e) => setMotelName(e.target.value)}
                    placeholder="Ej: Motel Muac"
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[#D6CFC6] mb-1">Ciudad / Comuna *</label>
                  <input
                    type="text"
                    required
                    list="admin-motel-comunas"
                    value={motelComuna}
                    onChange={(e) => setMotelComuna(e.target.value)}
                    placeholder="Ej: Castro, Puerto Montt, Punta Arenas..."
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                  />
                  <datalist id="admin-motel-comunas">
                    {CHILE_REGIONS.flatMap((reg) => reg.comunas).map((comunaName) => (
                      <option key={comunaName} value={comunaName} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-[#D6CFC6] mb-1">Dirección Real Verificada *</label>
                <input
                  type="text"
                  required
                  value={motelAddress}
                  onChange={(e) => setMotelAddress(e.target.value)}
                  placeholder="Ej: Av. Galvarino Riveros 2617, Castro"
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#D6CFC6] mb-1">Teléfono Recepción *</label>
                  <input
                    type="text"
                    required
                    value={motelPhone}
                    onChange={(e) => setMotelPhone(e.target.value)}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[#D6CFC6] mb-1">Sitio Web (opcional)</label>
                  <input
                    type="url"
                    value={motelWebsite}
                    onChange={(e) => setMotelWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#D6CFC6] mb-1">3 Horas (CLP)</label>
                  <input
                    type="number"
                    min={0}
                    value={motelPrice3h}
                    onChange={(e) => setMotelPrice3h(Number(e.target.value))}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#D6CFC6] mb-1">Noche (CLP)</label>
                  <input
                    type="number"
                    min={0}
                    value={motelPriceNight}
                    onChange={(e) => setMotelPriceNight(Number(e.target.value))}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#D6CFC6] mb-1">Privacidad</label>
                  <select
                    value={motelDiscretion}
                    onChange={(e) =>
                      setMotelDiscretion(e.target.value as 'Máxima' | 'Alta' | 'Privada')
                    }
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Máxima">Máxima</option>
                    <option value="Alta">Alta</option>
                    <option value="Privada">Privada</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#D6CFC6] mb-1">
                  Características (separadas por coma)
                </label>
                <input
                  type="text"
                  value={motelFeaturesText}
                  onChange={(e) => setMotelFeaturesText(e.target.value)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-[#D6CFC6] mb-1">
                  Fotografía Oficial Autorizada (WebP sin EXIF) *
                </label>
                <input
                  ref={motelPhotoRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleMotelPhotoUpload(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => motelPhotoRef.current?.click()}
                  disabled={motelPhotoBusy}
                  className="w-full py-2.5 px-3 rounded-lg border border-dashed border-white/20 hover:border-[#D4AF37] bg-[#09080A] text-[#D6CFC6] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    {motelPhotoBusy
                      ? 'Optimizando WebP...'
                      : motelPhotoUrl
                      ? '✓ Foto oficial cargada (clic para reemplazar)'
                      : 'Subir foto oficial del recinto'}
                  </span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#09080A] border border-[#D4AF37]/30 space-y-2.5">
                <div>
                  <label className="block text-[#E5C668] mb-1">
                    Representante que autoriza publicación *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={motelAuthorizedBy}
                    onChange={(e) => setMotelAuthorizedBy(e.target.value)}
                    placeholder="Nombre del administrador/dueño o referencia de convenio"
                    className="w-full bg-[#131115] border border-white/10 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <label className="flex items-start gap-2 text-[11px] text-[#D6CFC6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={motelAuthConfirmed}
                    onChange={(e) => setMotelAuthConfirmed(e.target.checked)}
                    className="mt-0.5 shrink-0"
                  />
                  <span>
                    Confirmo que el establecimiento autorizó expresamente la publicación de su
                    marca, dirección, tarifas y fotografía oficial en RelaxChiloé.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={motelSaving}
                className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold cursor-pointer disabled:opacity-50"
              >
                {motelSaving ? 'Publicando...' : 'Publicar Establecimiento Autorizado'}
              </button>
            </form>

            {/* Live Motels List */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-4">
              <h3 className="font-editorial text-2xl font-semibold text-white">
                Recintos en Servidor ({adminMotels.length})
              </h3>
              {adminMotels.length === 0 ? (
                <p className="text-xs text-[#A69F96]">
                  Aún no hay moteles autorizados en la base de datos. Mientras tanto, la vista
                  pública muestra únicamente la ficha de referencia pública de Motel Muac (sin fotos
                  inventadas) y la invitación a establecimientos.
                </p>
              ) : (
                <div className="space-y-3">
                  {adminMotels.map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-[#09080A] border border-white/[0.08] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={m.photo}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <strong className="text-white block truncate">{m.name}</strong>
                          <span className="text-[11px] text-[#A69F96] block truncate">
                            {m.comuna} · Autorizó: {m.authorizedBy}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => adminToggleMotelActive(m)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            m.active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-white/10 text-[#A69F96]'
                          }`}
                        >
                          {m.active ? 'Visible' : 'Oculto'}
                        </button>
                        <button
                          onClick={() => adminDeleteMotel(m)}
                          className="p-1.5 rounded bg-[#1A171D] hover:bg-rose-700 text-[#A69F96] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* MODULE 4: COMMUNITY MODERATION (FORUM & STORIES)                */}
        {/* =============================================================== */}
        {activeTab === 'community' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-4">
              <h2 className="font-editorial text-2xl font-semibold text-white flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#D4AF37]" />
                Temas del Foro ({adminTopics.length})
              </h2>
              {adminTopics.length === 0 ? (
                <p className="text-xs text-[#A69F96]">Sin temas registrados en el servidor aún.</p>
              ) : (
                <div className="space-y-2.5">
                  {adminTopics.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-[#09080A] border border-white/[0.08] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <strong className="text-white block truncate">{t.title}</strong>
                        <span className="text-[11px] text-[#A69F96]">
                          {t.author} · {t.comuna} · Estado: {t.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => adminToggleForumTopicStatus(t)}
                          className="p-1.5 rounded bg-[#1A171D] text-[#E5C668] cursor-pointer"
                          title={t.status === 'visible' ? 'Ocultar tema' : 'Mostrar tema'}
                        >
                          {t.status === 'visible' ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => adminDeleteForumTopic(t)}
                          className="p-1.5 rounded bg-[#1A171D] hover:bg-rose-700 text-[#A69F96] hover:text-white cursor-pointer"
                          title="Eliminar tema"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-4">
              <h2 className="font-editorial text-2xl font-semibold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#D4AF37]" />
                Relatos de Usuarios ({adminStories.length})
              </h2>
              {adminStories.length === 0 ? (
                <p className="text-xs text-[#A69F96]">Sin relatos registrados en el servidor aún.</p>
              ) : (
                <div className="space-y-2.5">
                  {adminStories.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-[#09080A] border border-white/[0.08] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <strong className="text-white block truncate">{s.title}</strong>
                        <span className="text-[11px] text-[#A69F96]">
                          {s.author} · {s.comuna} · Estado: {s.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => adminToggleStoryStatus(s)}
                          className="p-1.5 rounded bg-[#1A171D] text-[#E5C668] cursor-pointer"
                          title={s.status === 'published' ? 'Ocultar relato' : 'Publicar relato'}
                        >
                          {s.status === 'published' ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => adminDeleteStory(s)}
                          className="p-1.5 rounded bg-[#1A171D] hover:bg-rose-700 text-[#A69F96] hover:text-white cursor-pointer"
                          title="Eliminar relato"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* MODULE 5: FINANCES & ARCHITECTURE                               */}
        {/* =============================================================== */}
        {activeTab === 'finances' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFinanceSubTab('calculator')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  financeSubTab === 'calculator'
                    ? 'bg-[#D4AF37] text-[#09080A]'
                    : 'bg-[#131115] text-[#A69F96] border border-white/[0.08]'
                }`}
              >
                Calculadora Financiera (CLP)
              </button>
              <button
                onClick={() => setFinanceSubTab('architecture')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  financeSubTab === 'architecture'
                    ? 'bg-[#D4AF37] text-[#09080A]'
                    : 'bg-[#131115] text-[#A69F96] border border-white/[0.08]'
                }`}
              >
                Arquitectura & Infraestructura
              </button>
            </div>
            {financeSubTab === 'calculator' ? <BusinessCalculatorView /> : <ArchitectureView />}
          </div>
        )}

        {/* =============================================================== */}
        {/* MODULE 6: SECURITY, PII ACCESS AUDIT & PRODUCTION CHECKLIST     */}
        {/* =============================================================== */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-editorial text-2xl font-semibold text-white">
                  URL Privada de Administración & RBAC
                </h2>
                <p className="text-xs text-[#A69F96]">
                  Sesión activa: <strong className="text-white">{user.email}</strong> · Atajo
                  rápido: <code>Ctrl + Alt + A</code>
                </p>
              </div>
              <button
                onClick={handleCopyAdminUrl}
                className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#09080A] text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'URL Copiada' : 'Copiar /admin-portal'}
              </button>
            </div>

            {/* Owner-Only Secondary Moderators RBAC Manager (SQLite admins) */}
            {isOwnerUser && (
              <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#E5C668] flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    Moderadores Secundarios Autorizados (Solo Propietario)
                  </h3>
                  <p className="text-xs text-[#A69F96] mt-0.5">
                    Agrega una cuenta ya registrada en RelaxChiloé por su correo (o UID opcional)
                    para delegar revisión E-KYC y moderación de denuncias.
                  </p>
                </div>

                <form
                  onSubmit={handleGrantModerator}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs"
                >
                  <input
                    type="email"
                    required
                    value={newModEmail}
                    onChange={(e) => setNewModEmail(e.target.value)}
                    placeholder="correo-moderador@ejemplo.cl"
                    className="bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white"
                  />
                  <input
                    type="text"
                    value={newModUid}
                    onChange={(e) => setNewModUid(e.target.value)}
                    placeholder="UID (opcional)"
                    className="bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-white font-mono"
                  />
                  <button
                    type="submit"
                    disabled={modSaving}
                    className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {modSaving ? 'Autorizando...' : 'Autorizar Moderador'}
                  </button>
                </form>

                {secondaryAdmins.length > 0 ? (
                  <div className="divide-y divide-white/[0.06]">
                    {secondaryAdmins.map((mod) => (
                      <div
                        key={mod.uid}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <strong className="text-white">{mod.email}</strong>
                          <span className="block text-[11px] text-[#A69F96] font-mono">
                            UID: {mod.uid} · Alta: {mod.createdAtLabel}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === mod.uid}
                          onClick={() => handleRevokeModerator(mod)}
                          className="px-3 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-semibold cursor-pointer"
                        >
                          Revocar
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#A69F96]">
                    No hay moderadores secundarios asignados. Solo opera tu cuenta propietaria.
                  </p>
                )}
              </div>
            )}

            <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-3">
              <h3 className="text-sm font-semibold text-[#E5C668]">
                Registro Inmutable de Auditoría y Accesos PII ({securityLogs.length})
              </h3>
              <div className="divide-y divide-white/[0.06] max-h-[420px] overflow-y-auto">
                {securityLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span
                        className={`font-semibold ${
                          log.status === 'danger'
                            ? 'text-rose-400'
                            : log.status === 'warning'
                            ? 'text-amber-300'
                            : log.status === 'success'
                            ? 'text-emerald-400'
                            : 'text-[#E5C668]'
                        }`}
                      >
                        {log.event}
                      </span>
                      <p className="text-[#D6CFC6] mt-0.5">{log.details}</p>
                    </div>
                    <div className="text-right text-[11px] text-[#A69F96] shrink-0">
                      <div>{log.actorEmail}</div>
                      <div className="font-mono">{log.timestamp}</div>
                    </div>
                  </div>
                ))}
                {securityLogs.length === 0 && (
                  <p className="text-xs text-[#A69F96] py-4">Aún no hay eventos registrados.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* LEGAL COMPLIANCE CHILE (LEY 21.719 + ARCOP + ART 367)           */}
        {/* =============================================================== */}
        {activeTab === 'legal' && (
          <div className="p-6 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-5 text-xs text-[#D6CFC6] leading-relaxed">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF37] font-semibold">
                Cumplimiento Normativo Chile · v2.0
              </p>
              <h2 className="font-editorial text-3xl font-semibold text-white mt-1">
                Marco Legal, Protección de Datos (Ley 21.719) y Derechos ARCOP
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] space-y-1.5">
                <strong className="text-[#E5C668]">1. Plataforma Publicitaria Neutra (Art. 367 CP)</strong>
                <p>
                  Los ingresos corresponden únicamente a espacios publicitarios digitales en CLP. No
                  existe intermediación, porcentajes por encuentro ni control horario.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] space-y-1.5">
                <strong className="text-rose-300">2. E-KYC con Prueba de Vida (Leyes 20.526 / 21.430)</strong>
                <p>
                  Validación obligatoria de fecha de nacimiento (+18), RUT Módulo 11, cédula anverso
                  y reverso + selfie sosteniendo cédula y fecha manuscrita antes de visibilidad
                  pública.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] space-y-1.5">
                <strong className="text-[#E5C668]">3. Ley 21.719, Auto-Borrado & Derechos ARCOP</strong>
                <p>
                  Aislamiento de PII en <code>/uploads/private/kyc</code> (solo vía endpoint
                  auditado), eliminación física automática de cédula/selfie al aprobar E-KYC y
                  supresión total ARCOP en «Mis Anuncios».
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] space-y-1.5">
                <strong className="text-[#E5C668]">4. Anti-Doxxing y Moteles Autorizados</strong>
                <p>
                  Bloqueo automático en frontend y servidor de RUTs, correos y teléfonos en
                  foro/relatos/reseñas. Guía de moteles gestionada en SQLite con autorización
                  explícita.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* VIDEO HERO, BANNERS DE PORTADA & STORIES OFICIALES              */}
        {/* =============================================================== */}
        {activeTab === 'media' && <AdminSiteMediaManager onNotify={showToast} />}
      </main>
    </div>
  );
};
