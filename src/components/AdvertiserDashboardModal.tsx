import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Clock,
  XCircle,
  PauseCircle,
  PlayCircle,
  Edit3,
  Trash2,
  PlusCircle,
  Crown,
  ShieldCheck,
  Save,
  AlertTriangle,
  Sparkles,
  Upload,
  RefreshCw,
  FileCheck,
  UserCheck,
  Receipt,
  Video,
} from 'lucide-react';
import { Listing } from '../types';
import {
  deleteListingById,
  resubmitRejectedKyc,
  submitPlanRenewalRequest,
  toggleOwnerAvailableToday,
  toggleOwnerListingPause,
  updateListingVideo,
  updateOwnerListingSafeAndPending,
  uploadPublicVideoFile,
} from '../services/api';
import {
  formatRemainingHours,
  isAvailableTodayActive,
} from '../utils/chileValidation';
import { processImageForUpload, uploadBlobWithFallback } from '../utils/imageCompression';
import { useAuth } from '../contexts/AuthContext';
import { ChileLocationPicker } from './ChileLocationPicker';

interface AdvertiserDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  myListings: Listing[];
  userEmail: string;
  onOpenPublish: () => void;
  onNotify: (msg: string) => void;
}

export const AdvertiserDashboardModal: React.FC<AdvertiserDashboardModalProps> = ({
  isOpen,
  onClose,
  myListings,
  userEmail,
  onOpenPublish,
  onNotify,
}) => {
  const { user } = useAuth();
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editHourly, setEditHourly] = useState(50000);
  const [editHalfHour, setEditHalfHour] = useState(35000);
  const [editSchedule, setEditSchedule] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editIncludesPlace, setEditIncludesPlace] = useState(true);
  const [editHomeDelivery, setEditHomeDelivery] = useState(false);
  const [editRegion, setEditRegion] = useState('Región de Los Lagos');
  const [editComuna, setEditComuna] = useState('Castro (Chiloé)');
  const [editIsTouring, setEditIsTouring] = useState(false);
  const [editTouringUntil, setEditTouringUntil] = useState('');
  const [editPhotos, setEditPhotos] = useState<string[]>([]);
  const [photosModified, setPhotosModified] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [videoBusyId, setVideoBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Rejected E-KYC resubmission state
  const [resubmitListing, setResubmitListing] = useState<Listing | null>(null);
  const [resubmitFrontUrl, setResubmitFrontUrl] = useState<string | undefined>(undefined);
  const [resubmitBackUrl, setResubmitBackUrl] = useState<string | undefined>(undefined);
  const [resubmitSelfieUrl, setResubmitSelfieUrl] = useState<string | undefined>(undefined);
  const [resubmitUploading, setResubmitUploading] = useState(false);

  // 1-click plan renewal state (for verified ads without repeating E-KYC)
  const [renewListing, setRenewListing] = useState<Listing | null>(null);
  const [renewPlanId, setRenewPlanId] = useState<'destacado' | 'vip_top'>('vip_top');
  const [renewRefNumber, setRenewRefNumber] = useState('');
  const [renewProofUrl, setRenewProofUrl] = useState<string | undefined>(undefined);
  const [renewUploading, setRenewUploading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const startEdit = (item: Listing) => {
    setEditingListing(item);
    setEditTitle(item.pendingChanges?.title || item.title);
    setEditDesc(item.pendingChanges?.description || item.description);
    setEditHourly(item.hourlyRateCLP);
    setEditHalfHour(item.halfHourRateCLP || 30000);
    setEditSchedule(item.schedule);
    setEditPhone(item.phone);
    setEditWhatsapp(item.whatsapp);
    setEditIncludesPlace(item.includesPlace);
    setEditHomeDelivery(item.doesHomeDelivery);
    setEditRegion(item.region || 'Región de Los Lagos');
    setEditComuna(item.comuna || 'Castro (Chiloé)');
    setEditIsTouring(Boolean(item.isTouring));
    setEditTouringUntil(item.touringUntil || '');
    setEditPhotos(item.pendingChanges?.photos || item.photos);
    setPhotosModified(false);
  };

  const handleAddEditPhoto = async (files: FileList | null) => {
    if (!files || !files.length || !user || !editingListing) return;
    setUploadingPhoto(true);
    try {
      const remaining = Math.max(0, 6 - editPhotos.length);
      const validFiles = Array.from(files)
        .filter((f) => f.type.startsWith('image/'))
        .slice(0, remaining);

      const added: string[] = [];
      for (let i = 0; i < validFiles.length; i += 1) {
        const processed = await processImageForUpload(validFiles[i], {
          maxDimension: 960,
          quality: 0.78,
          watermark: true,
        });
        const url = await uploadBlobWithFallback(
          `public/listings/${user.uid}/${editingListing.id}/edit_${Date.now()}_${i}.webp`,
          processed.fullBlob,
          processed.fullDataUrl,
          processed.mimeType
        );
        added.push(url);
      }
      if (added.length > 0) {
        setEditPhotos((prev) => [...prev, ...added].slice(0, 6));
        setPhotosModified(true);
      }
    } catch {
      onNotify('No se pudo procesar la nueva fotografía.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemoveEditPhoto = (idx: number) => {
    if (editPhotos.length <= 1) {
      onNotify('El anuncio debe mantener al menos 1 fotografía.');
      return;
    }
    setEditPhotos((prev) => prev.filter((_, i) => i !== idx));
    setPhotosModified(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    setBusyId(editingListing.id);
    try {
      const { queuedForModeration } = await updateOwnerListingSafeAndPending(editingListing, {
        title: editTitle,
        description: editDesc,
        photos: photosModified ? editPhotos : undefined,
        region: editRegion,
        comuna: editComuna,
        isTouring: editIsTouring,
        touringUntil: editIsTouring ? editTouringUntil.trim() || undefined : undefined,
        hourlyRateCLP: editHourly,
        halfHourRateCLP: editHalfHour,
        schedule: editSchedule,
        phone: editPhone,
        whatsapp: editWhatsapp,
        includesPlace: editIncludesPlace,
        doesHomeDelivery: editHomeDelivery,
      });
      setEditingListing(null);
      onNotify(
        queuedForModeration
          ? 'Tarifas/horarios actualizados al instante. Cambios de texto/fotos enviados a revisión sin apagar tu perfil activo.'
          : 'Cambios guardados y sincronizados en tiempo real.'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAvailableToday = async (item: Listing) => {
    if (item.status !== 'active') return;
    const currentlyActive = isAvailableTodayActive(item.availableTodayUntil);
    setBusyId(item.id);
    try {
      await toggleOwnerAvailableToday(item.id, !currentlyActive, 6);
      onNotify(
        !currentlyActive
          ? `«Disponible hoy» activado por 6 horas para ${item.name}.`
          : `Estado «Disponible hoy» desactivado para ${item.name}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo actualizar disponibilidad.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePause = async (item: Listing) => {
    if (item.status !== 'active' && item.status !== 'paused') return;
    setBusyId(item.id);
    try {
      await toggleOwnerListingPause(item.id, item.status);
      onNotify(
        item.status === 'active'
          ? `Anuncio "${item.name}" pausado temporalmente.`
          : `Anuncio "${item.name}" nuevamente visible al público.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al cambiar visibilidad.');
    } finally {
      setBusyId(null);
    }
  };

  const handleArcopDelete = async (item: Listing) => {
    setBusyId(item.id);
    try {
      await deleteListingById(item.id, true, item.ownerId);
      setConfirmDeleteId(null);
      onNotify('Anuncio eliminado y expediente E-KYC + fotos/video purgados conforme a derechos ARCOP.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo eliminar el anuncio.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadListingVideo = async (item: Listing, files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      onNotify('Solo se permiten clips cortos en formato MP4 o WebM.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onNotify('El video supera el máximo permitido de 10 MB (ideal: 5 a 15 segundos).');
      return;
    }
    setVideoBusyId(item.id);
    try {
      const uploaded = await uploadPublicVideoFile(file, { targetId: item.id });
      await updateListingVideo(item.id, {
        videoUrl: uploaded.url,
        videoStoragePath: uploaded.storagePath,
      });
      onNotify(
        item.status === 'active'
          ? `Video de presentación activado para ${item.name} (Portada, Cinta Viva, Stories y filtro Con Video).`
          : `Video guardado en ${item.name}. Se mostrará públicamente cuando aprueben tu E-KYC.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo subir el video corto.');
    } finally {
      setVideoBusyId(null);
    }
  };

  const handleRemoveListingVideo = async (item: Listing) => {
    setVideoBusyId(item.id);
    try {
      await updateListingVideo(item.id, { videoUrl: null, videoStoragePath: null });
      onNotify(`Video quitado de ${item.name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo quitar el video.');
    } finally {
      setVideoBusyId(null);
    }
  };

  const handleUploadKycReplacement = async (
    files: FileList | null,
    slot: 'front' | 'back' | 'selfie',
    listingId: string
  ) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/') || !user) return;
    setResubmitUploading(true);
    try {
      const processed = await processImageForUpload(file, {
        maxDimension: 900,
        quality: 0.76,
        watermark: false,
      });
      const url = await uploadBlobWithFallback(
        `private/kyc/${user.uid}/${listingId}/resubmit_${slot}_${Date.now()}.webp`,
        processed.fullBlob,
        processed.fullDataUrl,
        processed.mimeType
      );
      if (slot === 'front') setResubmitFrontUrl(url);
      if (slot === 'back') setResubmitBackUrl(url);
      if (slot === 'selfie') setResubmitSelfieUrl(url);
    } catch {
      onNotify('No se pudo procesar la nueva captura E-KYC.');
    } finally {
      setResubmitUploading(false);
    }
  };

  const handleSubmitKycResubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resubmitListing) return;
    if (!resubmitFrontUrl && !resubmitBackUrl && !resubmitSelfieUrl) {
      onNotify('Adjunta al menos una nueva captura corregida (cédula o prueba de vida).');
      return;
    }
    setBusyId(resubmitListing.id);
    try {
      await resubmitRejectedKyc(resubmitListing.id, {
        idDocumentData: resubmitFrontUrl,
        idDocumentBackData: resubmitBackUrl,
        selfieLivenessData: resubmitSelfieUrl,
      });
      setResubmitListing(null);
      setResubmitFrontUrl(undefined);
      setResubmitBackUrl(undefined);
      setResubmitSelfieUrl(undefined);
      onNotify('Expediente E-KYC corregido y reenviado a revisión.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo reenviar tu verificación.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadRenewProof = async (files: FileList | null, listingId: string) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/') || !user) return;
    setRenewUploading(true);
    try {
      const processed = await processImageForUpload(file, {
        maxDimension: 900,
        quality: 0.76,
        watermark: false,
      });
      const url = await uploadBlobWithFallback(
        `private/kyc/${user.uid}/${listingId}/renew_proof_${Date.now()}.webp`,
        processed.fullBlob,
        processed.fullDataUrl,
        processed.mimeType
      );
      setRenewProofUrl(url);
    } catch {
      onNotify('No se pudo procesar el comprobante.');
    } finally {
      setRenewUploading(false);
    }
  };

  const handleSubmitRenewal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewListing) return;
    setBusyId(renewListing.id);
    try {
      await submitPlanRenewalRequest(renewListing.id, {
        planId: renewPlanId,
        paymentRefNumber: renewRefNumber.trim(),
        paymentProofData: renewProofUrl,
      });
      setRenewListing(null);
      setRenewRefNumber('');
      setRenewProofUrl(undefined);
      onNotify('Solicitud de renovación enviada (sin repetir E-KYC). Moderación la validará pronto.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo enviar la solicitud de renovación.');
    } finally {
      setBusyId(null);
    }
  };

  const renderStatusBadge = (item: Listing) => {
    switch (item.status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
            <CheckCircle2 className="w-3 h-3" /> Publicado
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
            <Clock className="w-3 h-3" /> En Revisión E-KYC
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/10 text-[#D6CFC6] border border-white/15 text-[10px] font-semibold">
            <PauseCircle className="w-3 h-3" /> Pausado
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/10 text-[#A69F96] border border-white/15 text-[10px] font-semibold">
            <Clock className="w-3 h-3" /> Expirado
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-semibold">
            <XCircle className="w-3 h-3" /> Rechazado
          </span>
        );
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl bg-[#131115] border-0 sm:border sm:border-white/[0.1] rounded-none sm:rounded-2xl shadow-2xl p-5 sm:p-8 text-[#F5F1EB] my-auto min-h-screen sm:min-h-0 sm:max-h-[92vh] overflow-y-auto"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#A69F96] hover:text-white transition-colors cursor-pointer"
          aria-label="Cerrar panel de anunciante"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6 pr-10">
          <p className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#D4AF37] mb-1">
            Autogestión de Anunciante · {userEmail}
          </p>
          <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB]">Mis Anuncios</h2>
          <p className="text-xs text-[#A69F96] mt-1">
            Activa tu disponibilidad real de hoy, renueva tu plan sin repetir E-KYC o ejerce tu
            derecho ARCOP de supresión total.
          </p>
        </div>

        {resubmitListing ? (
          <form
            onSubmit={handleSubmitKycResubmission}
            className="space-y-4 bg-[#09080A] p-5 rounded-xl border border-rose-500/40 text-xs"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Corregir y Reenviar E-KYC: <span className="text-[#E5C668]">{resubmitListing.name}</span>
                </h3>
                {resubmitListing.rejectionReason && (
                  <p className="text-[11px] text-rose-300 mt-1">
                    Motivo anterior: {resubmitListing.rejectionReason}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setResubmitListing(null)}
                className="text-xs text-[#A69F96] hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <p className="text-[11px] text-[#A69F96]">
              Adjunta las capturas nítidas solicitadas (se envían de forma privada a moderación y tu
              anuncio vuelve inmediatamente a la cola de aprobación).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className={`py-3 px-3 rounded-lg border text-center font-medium cursor-pointer flex items-center justify-center gap-1.5 ${resubmitFrontUrl ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-[#131115] border-white/10 text-[#D6CFC6] hover:border-[#D4AF37]'}`}>
                <FileCheck className="w-3.5 h-3.5" />
                <span>{resubmitFrontUrl ? '✓ Anverso listo' : 'Nuevo Anverso'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadKycReplacement(e.target.files, 'front', resubmitListing.id)}
                />
              </label>

              <label className={`py-3 px-3 rounded-lg border text-center font-medium cursor-pointer flex items-center justify-center gap-1.5 ${resubmitBackUrl ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-[#131115] border-white/10 text-[#D6CFC6] hover:border-[#D4AF37]'}`}>
                <FileCheck className="w-3.5 h-3.5" />
                <span>{resubmitBackUrl ? '✓ Reverso listo' : 'Nuevo Reverso'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadKycReplacement(e.target.files, 'back', resubmitListing.id)}
                />
              </label>

              <label className={`py-3 px-3 rounded-lg border text-center font-medium cursor-pointer flex items-center justify-center gap-1.5 ${resubmitSelfieUrl ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-[#131115] border-[#D4AF37]/40 text-[#E5C668]'}`}>
                <UserCheck className="w-3.5 h-3.5" />
                <span>{resubmitSelfieUrl ? '✓ Selfie lista' : 'Nueva Selfie Vida'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={(e) => handleUploadKycReplacement(e.target.files, 'selfie', resubmitListing.id)}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResubmitListing(null)}
                className="px-4 py-2 rounded-lg bg-[#1A171D] text-[#D6CFC6] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={resubmitUploading || busyId === resubmitListing.id}
                className="px-5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold cursor-pointer disabled:opacity-50"
              >
                {resubmitUploading ? 'Procesando imagen...' : busyId === resubmitListing.id ? 'Reenviando...' : 'Reenviar E-KYC a Revisión'}
              </button>
            </div>
          </form>
        ) : renewListing ? (
          <form
            onSubmit={handleSubmitRenewal}
            className="space-y-4 bg-[#09080A] p-5 rounded-xl border border-[#D4AF37]/40 text-xs"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Renovar Plan en 1 Clic: <span className="text-[#E5C668]">{renewListing.name}</span>
                </h3>
                <p className="text-[11px] text-emerald-300 mt-0.5">
                  ✓ Tu identidad E-KYC ya está aprobada. No necesitas volver a subir tu cédula.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRenewListing(null)}
                className="text-xs text-[#A69F96] hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRenewPlanId('destacado')}
                className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                  renewPlanId === 'destacado'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                    : 'border-white/10 bg-[#131115]'
                }`}
              >
                <strong className="text-white block">Destacado Oro · 15 días</strong>
                <span className="text-[#E5C668] font-mono font-bold">$18.000 CLP</span>
              </button>
              <button
                type="button"
                onClick={() => setRenewPlanId('vip_top')}
                className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                  renewPlanId === 'vip_top'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                    : 'border-white/10 bg-[#131115]'
                }`}
              >
                <strong className="text-white block">Súper VIP Portada · 30 días</strong>
                <span className="text-[#E5C668] font-mono font-bold">$35.000 CLP</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                minLength={3}
                maxLength={60}
                value={renewRefNumber}
                onChange={(e) => setRenewRefNumber(e.target.value)}
                placeholder="N° de operación / folio transferencia *"
                className="w-full bg-[#131115] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
              />
              <label className={`py-2 px-3 rounded-lg border text-center font-medium cursor-pointer flex items-center justify-center gap-1.5 ${renewProofUrl ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-[#131115] border-white/10 text-[#D6CFC6] hover:border-[#D4AF37]'}`}>
                <Receipt className="w-3.5 h-3.5" />
                <span>{renewUploading ? 'Subiendo...' : renewProofUrl ? '✓ Comprobante adjunto' : 'Adjuntar comprobante (opcional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadRenewProof(e.target.files, renewListing.id)}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRenewListing(null)}
                className="px-4 py-2 rounded-lg bg-[#1A171D] text-[#D6CFC6] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={renewUploading || busyId === renewListing.id}
                className="px-5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold cursor-pointer disabled:opacity-50"
              >
                {busyId === renewListing.id ? 'Enviando...' : 'Solicitar Renovación'}
              </button>
            </div>
          </form>
        ) : editingListing ? (
          <form
            onSubmit={handleSaveEdit}
            className="space-y-4 bg-[#09080A] p-5 rounded-xl border border-white/[0.08]"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Editando: <span className="text-[#E5C668]">{editingListing.name}</span>
                </h3>
                <p className="text-[11px] text-[#A69F96] mt-0.5">
                  Tarifas, horarios y WhatsApp se actualizan al instante. Cambios de texto o fotos
                  pasan por revisión sin desconectar tu anuncio actual.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                className="text-xs text-[#A69F96] hover:text-white cursor-pointer shrink-0 ml-3"
              >
                Cancelar
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                Título del Anuncio (requiere revisión si cambia)
              </label>
              <input
                type="text"
                required
                minLength={5}
                maxLength={160}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-[#131115] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                Descripción (requiere revisión si cambia)
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={2000}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full bg-[#131115] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white resize-none"
              />
            </div>

            {/* Photos Edit Queue */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#D6CFC6]">
                  Fotografías (nuevas fotos pasan por revisión)
                </label>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    handleAddEditPhoto(e.target.files);
                    if (e.target) e.target.value = '';
                  }}
                  className="hidden"
                />
                {editPhotos.length < 6 && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    className="text-[11px] text-[#E5C668] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    {uploadingPhoto ? 'Procesando WebP...' : 'Agregar fotos'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {editPhotos.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-[3/4] rounded-lg overflow-hidden border border-white/10 bg-[#131115]"
                  >
                    <img src={src} alt="" className="w-full h-full object-cover object-top" />
                    <button
                      type="button"
                      onClick={() => handleRemoveEditPhoto(idx)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-700/90 text-white cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                  Tarifa 30 min (CLP)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={editHalfHour}
                  onChange={(e) => setEditHalfHour(Number(e.target.value))}
                  className="w-full bg-[#131115] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                  Tarifa 1 Hora (CLP)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={editHourly}
                  onChange={(e) => setEditHourly(Number(e.target.value))}
                  className="w-full bg-[#131115] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                  Teléfono visible
                </label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-[#131115] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                  WhatsApp (569...)
                </label>
                <input
                  type="text"
                  required
                  value={editWhatsapp}
                  onChange={(e) => setEditWhatsapp(e.target.value)}
                  className="w-full bg-[#131115] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                Horario de atención
              </label>
              <input
                type="text"
                required
                value={editSchedule}
                onChange={(e) => setEditSchedule(e.target.value)}
                className="w-full bg-[#131115] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div className="pt-1">
              <ChileLocationPicker
                compact
                region={editRegion}
                comuna={editComuna}
                onChange={({ region: nextReg, comuna: nextCom }) => {
                  setEditRegion(nextReg);
                  setEditComuna(nextCom);
                }}
                showTouringOption
                isTouring={editIsTouring}
                touringUntil={editTouringUntil}
                onTouringChange={({ isTouring: nextT, touringUntil: nextUntil }) => {
                  setEditIsTouring(nextT);
                  setEditTouringUntil(nextUntil);
                }}
              />
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-[#D6CFC6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIncludesPlace}
                  onChange={(e) => setEditIncludesPlace(e.target.checked)}
                />
                <span>Atiende en lugar propio</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#D6CFC6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editHomeDelivery}
                  onChange={(e) => setEditHomeDelivery(e.target.checked)}
                />
                <span>A domicilio / Hoteles</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                className="px-4 py-2 rounded-lg bg-[#1A171D] text-[#D6CFC6] text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyId === editingListing.id}
                className="px-5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {busyId === editingListing.id ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        ) : myListings.length === 0 ? (
          <div className="p-10 rounded-xl bg-[#09080A] border border-white/[0.08] text-center space-y-4">
            <p className="text-sm text-[#F5F1EB] font-medium">
              Aún no tienes anuncios registrados con esta cuenta.
            </p>
            <p className="text-xs text-[#A69F96] max-w-md mx-auto">
              Publica tu perfil con verificación E-KYC reforzada para aparecer en el directorio
              oficial de Chiloé.
            </p>
            <button
              onClick={() => {
                onClose();
                onOpenPublish();
              }}
              className="px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Publicar Mi Primer Anuncio
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {myListings.map((item) => {
              const availableNow = isAvailableTodayActive(item.availableTodayUntil);
              const expiresLabel = item.expiresAt
                ? new Date(item.expiresAt).toLocaleDateString('es-CL')
                : null;

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-[#09080A] border border-white/[0.08] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={item.thumbPhotos?.[0] || item.photos[0]}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-20 rounded-lg object-cover object-top border border-white/10 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-white text-sm">{item.name}</h3>
                          {renderStatusBadge(item)}
                          {item.pendingChanges && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                              Edición en Revisión
                            </span>
                          )}
                          {item.renewalRequest && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#D4AF37]/15 text-[#E5C668] border border-[#D4AF37]/40 text-[10px] font-semibold">
                              Renovación en Revisión
                            </span>
                          )}
                          {item.isVIP && (
                            <span className="inline-flex items-center gap-1 text-[#E5C668] text-[10px] font-semibold">
                              <Crown className="w-3 h-3" /> VIP
                            </span>
                          )}
                          {item.isVerified && (
                            <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] font-medium">
                              <ShieldCheck className="w-3 h-3" /> Verificada
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#D6CFC6] truncate max-w-md">{item.title}</p>
                        <p className="text-[11px] text-[#A69F96] tabular-nums">
                          {item.comuna} · ${item.hourlyRateCLP.toLocaleString('es-CL')} CLP/hr ·{' '}
                          {item.viewsCount} vistas · {item.whatsappClicks} clics WhatsApp
                          {expiresLabel ? ` · Vence ${expiresLabel}` : ''}
                        </p>
                        {item.status === 'rejected' && item.rejectionReason && (
                          <div className="mt-1 p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 flex items-start gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>Motivo: {item.rejectionReason}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                      {item.status === 'rejected' && (
                        <button
                          type="button"
                          onClick={() => {
                            setResubmitListing(item);
                            setResubmitFrontUrl(undefined);
                            setResubmitBackUrl(undefined);
                            setResubmitSelfieUrl(undefined);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Corregir y Reenviar E-KYC
                        </button>
                      )}

                      {item.isVerified && !item.renewalRequest && (item.status === 'active' || item.status === 'expired' || item.status === 'paused') && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenewListing(item);
                            setRenewPlanId('vip_top');
                            setRenewRefNumber('');
                            setRenewProofUrl(undefined);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#E5C668] border border-[#D4AF37]/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Crown className="w-3.5 h-3.5" />
                          Renovar Plan
                        </button>
                      )}

                      {item.status === 'active' && (
                        <button
                          disabled={busyId === item.id}
                          onClick={() => handleToggleAvailableToday(item)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            availableNow
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-[#1A171D] border-white/10 text-[#E5C668] hover:border-[#D4AF37]'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {availableNow
                            ? `Disponible (${formatRemainingHours(item.availableTodayUntil)})`
                            : 'Disponible hoy (6h)'}
                        </button>
                      )}

                      <button
                        onClick={() => startEdit(item)}
                        className="px-3 py-1.5 rounded-lg bg-[#1A171D] hover:bg-white/[0.1] text-[#F5F1EB] border border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Editar
                      </button>

                      {(item.status === 'active' || item.status === 'paused') && (
                        <button
                          disabled={busyId === item.id}
                          onClick={() => handleTogglePause(item)}
                          className="px-3 py-1.5 rounded-lg bg-[#1A171D] hover:bg-white/[0.1] text-[#E5C668] border border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        >
                          {item.status === 'active' ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" /> Pausar
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5" /> Reactivar
                            </>
                          )}
                        </button>
                      )}

                      {confirmDeleteId === item.id ? (
                        <button
                          disabled={busyId === item.id}
                          onClick={() => handleArcopDelete(item)}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirmar Baja y Purga E-KYC
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-2 rounded-lg bg-[#1A171D] hover:bg-rose-700 text-[#A69F96] hover:text-white border border-white/10 transition-colors cursor-pointer"
                          title="Eliminar anuncio y purgar datos E-KYC (Derecho ARCOP)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Direct Short Presentation Video Manager (5-15s · MP4/WebM · Max 10 MB) */}
                  <div className="pt-2.5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.videoUrl ? (
                        <div className="w-10 h-12 rounded-md overflow-hidden bg-black border border-[#D4AF37]/50 shrink-0">
                          <video
                            src={item.videoUrl}
                            poster={item.thumbPhotos?.[0] || item.photos[0]}
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] shrink-0">
                          <Video className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F1EB] flex items-center gap-1.5">
                          <span>
                            {item.videoUrl
                              ? 'Video de Presentación Activo (▶ VIDEO)'
                              : 'Video Corto de Presentación (5–15 seg)'}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#A69F96] truncate">
                          {item.videoUrl
                            ? 'Visible en tarjeta, Cinta Continua, Stories 9:16 y filtro Con Video'
                            : 'MP4 / WebM desde tu celular (máx. 10 MB) · Se purga al eliminar perfil (ARCOP)'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        ref={(el) => {
                          videoInputRefs.current[item.id] = el;
                        }}
                        type="file"
                        accept="video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) => {
                          handleUploadListingVideo(item, e.target.files);
                          if (e.target) e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        disabled={videoBusyId === item.id}
                        onClick={() => videoInputRefs.current[item.id]?.click()}
                        className="px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#E5C668] border border-[#D4AF37]/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {videoBusyId === item.id
                            ? 'Subiendo...'
                            : item.videoUrl
                            ? 'Cambiar Video'
                            : 'Subir Video'}
                        </span>
                      </button>

                      {item.videoUrl && (
                        <button
                          type="button"
                          disabled={videoBusyId === item.id}
                          onClick={() => handleRemoveListingVideo(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#1A171D] hover:bg-rose-900/50 text-[#A69F96] hover:text-rose-200 border border-white/10 text-xs cursor-pointer disabled:opacity-50"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
