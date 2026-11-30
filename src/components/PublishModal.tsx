import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Upload,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Camera,
  Trash2,
  Plus,
  Star,
  FileCheck,
  LogIn,
  AlertTriangle,
  Receipt,
  UserCheck,
  Video,
} from 'lucide-react';
import {
  CHILE_REGIONS,
  EXACT_RELAX_SECTIONS,
  PRICING_PLANS,
} from '../constants/catalogConfig';
import { CategoryType } from '../types';
import { useAuth } from '../contexts/AuthContext';
import {
  generateSafeDocId,
  processImageForUpload,
  uploadBlobWithFallback,
} from '../utils/imageCompression';
import {
  calculateAgeFromBirthDate,
  formatChileanRut,
  getMaxAdultBirthDate,
  isAdultBirthDate,
  validateChileanRut,
} from '../utils/chileValidation';
import { createListingWithKyc, uploadPublicVideoFile } from '../services/api';

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmittedSuccess: (adName: string) => void;
}

interface StagedPhoto {
  previewUrl: string;
  fullBlob: Blob;
  fullDataUrl: string;
  thumbBlob?: Blob;
  thumbDataUrl?: string;
  mimeType: string;
}

interface StagedKycDoc {
  fileName: string;
  blob: Blob;
  dataUrl: string;
  mimeType: string;
}

interface StagedVideo {
  file: File;
  previewUrl: string;
  sizeMB: string;
}

const MAX_VIDEO_BYTES = 10 * 1024 * 1024;
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm'];

const SERVICE_OPTIONS = [
  'Masaje Relajante',
  'Masaje Sensitivo',
  'Aromaterapia',
  'Ducha y Toallas',
  'Atención a Parejas',
  'Acompañamiento Cenas',
  'Fantasías & Lencería',
  'Videollamadas Privadas',
  'Contenido Exclusivo',
];

const CONTROLLED_TAGS = [
  'Discreción total',
  'Estacionamiento privado',
  'Cabaña climatizada',
  'Hoteles y domicilios',
  'Atención VIP',
  'Verificada presencial',
];

export const PublishModal: React.FC<PublishModalProps> = ({
  isOpen,
  onClose,
  onSubmittedSuccess,
}) => {
  const { user, openAuthModal } = useAuth();

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('1999-05-15');
  const [category, setCategory] = useState<CategoryType>('elite');
  const [providerType, setProviderType] = useState<'independiente' | 'agencia'>('independiente');
  const [nationality, setNationality] = useState('Chilena');
  const [region, setRegion] = useState('chiloe');
  const [comuna, setComuna] = useState('Castro (Centro)');
  const [phone, setPhone] = useState('+56 9 ');
  const [whatsapp, setWhatsapp] = useState('569');
  const [schedule, setSchedule] = useState('Lunes a Domingo 10:00 a 22:00 hrs');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Discreción total']);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [hourlyRateCLP, setHourlyRateCLP] = useState<number>(50000);
  const [halfHourRateCLP, setHalfHourRateCLP] = useState<number>(35000);
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([]);
  const [stagedVideo, setStagedVideo] = useState<StagedVideo | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const idFrontInputRef = useRef<HTMLInputElement>(null);
  const idBackInputRef = useRef<HTMLInputElement>(null);
  const selfieInputRef = useRef<HTMLInputElement>(null);
  const paymentProofInputRef = useRef<HTMLInputElement>(null);

  const [selectedPlanId, setSelectedPlanId] = useState<'basic' | 'destacado' | 'vip_top'>('basic');
  const [includesPlace, setIncludesPlace] = useState(true);
  const [doesHomeDelivery, setDoesHomeDelivery] = useState(false);
  const [availableServices, setAvailableServices] = useState<string[]>([
    'Masaje Relajante',
    'Ducha y Toallas',
  ]);

  // Reinforced E-KYC v2 state
  const [legalFullName, setLegalFullName] = useState('');
  const [advertiserRUT, setAdvertiserRUT] = useState('');
  const [idFrontDoc, setIdFrontDoc] = useState<StagedKycDoc | null>(null);
  const [idBackDoc, setIdBackDoc] = useState<StagedKycDoc | null>(null);
  const [selfieDoc, setSelfieDoc] = useState<StagedKycDoc | null>(null);
  const [paymentDoc, setPaymentDoc] = useState<StagedKycDoc | null>(null);
  const [paymentRefNumber, setPaymentRefNumber] = useState('');
  const [acceptsLegalAdult, setAcceptsLegalAdult] = useState(false);
  const [acceptsConsentContent, setAcceptsConsentContent] = useState(false);
  const [acceptsNeutralPlatform, setAcceptsNeutralPlatform] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedDone, setSubmittedDone] = useState(false);
  const [submittedAdName, setSubmittedAdName] = useState('');

  const resetFormState = () => {
    setStep(1);
    setName('');
    setBirthDate('1999-05-15');
    setCategory('elite');
    setProviderType('independiente');
    setNationality('Chilena');
    setRegion('chiloe');
    setComuna('Castro (Centro)');
    setPhone('+56 9 ');
    setWhatsapp('569');
    setSchedule('Lunes a Domingo 10:00 a 22:00 hrs');
    setSelectedTags(['Discreción total']);
    setTitle('');
    setDescription('');
    setHourlyRateCLP(50000);
    setHalfHourRateCLP(35000);
    setStagedPhotos([]);
    setStagedVideo((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setSelectedPlanId('basic');
    setIncludesPlace(true);
    setDoesHomeDelivery(false);
    setAvailableServices(['Masaje Relajante', 'Ducha y Toallas']);
    setLegalFullName('');
    setAdvertiserRUT('');
    setIdFrontDoc(null);
    setIdBackDoc(null);
    setSelfieDoc(null);
    setPaymentDoc(null);
    setPaymentRefNumber('');
    setAcceptsLegalAdult(false);
    setAcceptsConsentContent(false);
    setAcceptsNeutralPlatform(false);
    setFormError(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        if (submittedDone) {
          setSubmittedDone(false);
          setSubmittedAdName('');
        }
        setStep(1);
        setFormError(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, submittedDone, onClose]);

  useEffect(() => {
    return () => {
      if (stagedVideo?.previewUrl) {
        URL.revokeObjectURL(stagedVideo.previewUrl);
      }
    };
  }, [stagedVideo?.previewUrl]);

  if (!isOpen) return null;

  const selectedRegionData = CHILE_REGIONS.find((r) => r.id === region) || CHILE_REGIONS[0];
  const selectedPlan = PRICING_PLANS.find((p) => p.id === selectedPlanId) || PRICING_PLANS[0];
  const computedAge = calculateAgeFromBirthDate(birthDate);
  const rutIsValid = advertiserRUT.trim().length >= 8 && validateChileanRut(advertiserRUT);
  const todayLabel = new Date().toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const toggleService = (srv: string) => {
    if (availableServices.includes(srv)) {
      setAvailableServices(availableServices.filter((s) => s !== srv));
    } else if (availableServices.length < 20) {
      setAvailableServices([...availableServices, srv]);
    }
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else if (selectedTags.length < 6) {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleGalleryFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFormError(null);
    setIsProcessingPhotos(true);
    try {
      const remainingSlots = Math.max(0, 6 - stagedPhotos.length);
      const validFiles = Array.from(files)
        .filter((f) => f.type.startsWith('image/'))
        .slice(0, remainingSlots);

      const processedList: StagedPhoto[] = [];
      for (const file of validFiles) {
        const result = await processImageForUpload(file, {
          maxDimension: 960,
          thumbDimension: 400,
          quality: 0.78,
          watermark: true,
        });
        processedList.push({
          previewUrl: result.thumbDataUrl || result.fullDataUrl,
          fullBlob: result.fullBlob,
          fullDataUrl: result.fullDataUrl,
          thumbBlob: result.thumbBlob,
          thumbDataUrl: result.thumbDataUrl,
          mimeType: result.mimeType,
        });
      }
      setStagedPhotos((prev) => [...prev, ...processedList].slice(0, 6));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al procesar las imágenes.');
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handleKycDocFile = async (
    files: FileList | null,
    setter: React.Dispatch<React.SetStateAction<StagedKycDoc | null>>,
    label: string
  ) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setFormError(null);
    try {
      const result = await processImageForUpload(file, {
        maxDimension: 900,
        quality: 0.76,
        watermark: false,
      });
      setter({
        fileName: file.name,
        blob: result.fullBlob,
        dataUrl: result.fullDataUrl,
        mimeType: result.mimeType,
      });
    } catch {
      setFormError(`No se pudo procesar la imagen de ${label}.`);
    }
  };

  const handleRemovePhoto = (indexToRemove: number) => {
    setStagedPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetMainPhoto = (index: number) => {
    if (index === 0) return;
    setStagedPhotos((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      return [item, ...copy];
    });
  };

  const handleVideoFile = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setFormError(null);
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setFormError('Formato de video no permitido. Sube un clip corto en formato MP4 o WebM.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setFormError('El video supera el máximo permitido de 10 MB (recomendado: 5 a 15 segundos).');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setStagedVideo((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return {
        file,
        previewUrl,
        sizeMB: (file.size / (1024 * 1024)).toFixed(1),
      };
    });
  };

  const handleRemoveVideo = () => {
    setStagedVideo((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  };

  const goToStep2 = () => {
    setFormError(null);
    if (name.trim().length < 2) {
      setFormError('Ingresa tu nombre artístico (mínimo 2 caracteres).');
      return;
    }
    if (!isAdultBirthDate(birthDate)) {
      setFormError('Debes acreditar mayoría de edad (+18 años) con una fecha de nacimiento válida.');
      return;
    }
    if (phone.trim().length < 8) {
      setFormError('Ingresa un teléfono de contacto válido.');
      return;
    }
    setStep(2);
  };

  const goToStep3 = () => {
    setFormError(null);
    if (title.trim().length < 5) {
      setFormError('Escribe un título claro (mínimo 5 caracteres).');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Describe tu servicio con al menos 10 caracteres.');
      return;
    }
    if (stagedPhotos.length === 0) {
      setFormError('Debes subir al menos 1 foto real desde tu galería o cámara.');
      return;
    }
    setStep(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      openAuthModal();
      return;
    }
    if (legalFullName.trim().length < 4) {
      setFormError('Ingresa tu nombre legal completo tal como figura en tu cédula.');
      return;
    }
    if (!validateChileanRut(advertiserRUT)) {
      setFormError('El RUT chileno ingresado no es válido (verificación Módulo 11).');
      return;
    }
    if (!idFrontDoc || !idBackDoc) {
      setFormError('Debes adjuntar tu Cédula de Identidad por ambos lados (Anverso y Reverso).');
      return;
    }
    if (!selfieDoc) {
      setFormError(
        `Debes adjuntar tu Selfie de Prueba de Vida sosteniendo tu cédula y la nota "RelaxChiloé ${todayLabel}".`
      );
      return;
    }
    if (!acceptsLegalAdult || !acceptsConsentContent || !acceptsNeutralPlatform) {
      setFormError('Debes aceptar las 3 declaraciones legales obligatorias.');
      return;
    }

    setSubmitting(true);
    try {
      const listingId = generateSafeDocId('ad');

      setUploadStatusText('Subiendo galería protegida en WebP...');
      const finalPhotos: string[] = [];
      const finalThumbPhotos: string[] = [];

      for (let i = 0; i < stagedPhotos.length; i += 1) {
        const photo = stagedPhotos[i];
        const fullUrl = await uploadBlobWithFallback(
          `public/listings/${user.uid}/${listingId}/full_${i}.webp`,
          photo.fullBlob,
          photo.fullDataUrl,
          photo.mimeType
        );
        const thumbUrl = photo.thumbBlob
          ? await uploadBlobWithFallback(
              `public/listings/${user.uid}/${listingId}/thumb_${i}.webp`,
              photo.thumbBlob,
              photo.thumbDataUrl || photo.fullDataUrl,
              photo.mimeType
            )
          : fullUrl;
        finalPhotos.push(fullUrl);
        finalThumbPhotos.push(thumbUrl);
      }

      let finalVideoUrl: string | undefined;
      let finalVideoStoragePath: string | undefined;
      if (stagedVideo) {
        setUploadStatusText('Subiendo video corto de presentación (MP4/WebM)...');
        const uploadedVideo = await uploadPublicVideoFile(stagedVideo.file, {
          targetId: listingId,
        });
        finalVideoUrl = uploadedVideo.url;
        finalVideoStoragePath = uploadedVideo.storagePath;
      }

      setUploadStatusText('Resguardando expediente E-KYC privado...');
      const frontUrl = await uploadBlobWithFallback(
        `private/kyc/${user.uid}/${listingId}/id_front.webp`,
        idFrontDoc.blob,
        idFrontDoc.dataUrl,
        idFrontDoc.mimeType
      );
      const backUrl = await uploadBlobWithFallback(
        `private/kyc/${user.uid}/${listingId}/id_back.webp`,
        idBackDoc.blob,
        idBackDoc.dataUrl,
        idBackDoc.mimeType
      );
      const selfieUrl = await uploadBlobWithFallback(
        `private/kyc/${user.uid}/${listingId}/liveness_selfie.webp`,
        selfieDoc.blob,
        selfieDoc.dataUrl,
        selfieDoc.mimeType
      );
      const paymentUrl = paymentDoc
        ? await uploadBlobWithFallback(
            `private/kyc/${user.uid}/${listingId}/payment_proof.webp`,
            paymentDoc.blob,
            paymentDoc.dataUrl,
            paymentDoc.mimeType
          )
        : undefined;

      setUploadStatusText('Registrando solicitud en el servidor...');
      await createListingWithKyc({
        listingId,
        name: name.trim(),
        age: Math.max(18, computedAge ?? 18),
        birthDate,
        category,
        tags: selectedTags,
        providerType,
        region,
        comuna,
        title: title.trim(),
        description: description.trim(),
        photos: finalPhotos,
        thumbPhotos: finalThumbPhotos,
        videoUrl: finalVideoUrl,
        videoStoragePath: finalVideoStoragePath,
        phone: phone.trim(),
        whatsapp: whatsapp.replace(/\D/g, '') || phone.replace(/\D/g, ''),
        hourlyRateCLP: Number(hourlyRateCLP) || 50000,
        halfHourRateCLP: Number(halfHourRateCLP) || 30000,
        services: availableServices,
        nationality: nationality.trim() || 'Chilena',
        includesPlace,
        doesHomeDelivery,
        schedule: schedule.trim() || 'Lunes a Domingo 10:00 a 22:00 hrs',
        planId: selectedPlanId,
        legalFullName: legalFullName.trim(),
        advertiserRUT: formatChileanRut(advertiserRUT),
        idDocumentData: frontUrl,
        idDocumentBackData: backUrl,
        selfieLivenessData: selfieUrl,
        paymentProofData: paymentUrl,
        paymentRefNumber: paymentRefNumber.trim() || undefined,
        paymentAmountCLP: selectedPlan.priceCLP > 0 ? selectedPlan.priceCLP : undefined,
      });

      const finalName = name.trim();
      setSubmittedAdName(finalName);
      resetFormState();
      setSubmittedDone(true);
      onSubmittedSuccess(finalName);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar tu anuncio. Revisa los datos e intenta nuevamente.'
      );
    } finally {
      setSubmitting(false);
      setUploadStatusText('');
    }
  };

  const resetAndClose = () => {
    if (submitting) return;
    setStep(1);
    setSubmittedDone(false);
    setSubmittedAdName('');
    setFormError(null);
    onClose();
  };

  return (
    <div
      onClick={resetAndClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#131115] border-0 sm:border sm:border-white/[0.1] rounded-none sm:rounded-2xl shadow-2xl p-5 sm:p-8 text-[#F5F1EB] my-auto min-h-screen sm:min-h-0 sm:max-h-[94vh] overflow-y-auto"
      >
        <button
          onClick={resetAndClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#A69F96] hover:text-white transition-colors cursor-pointer"
          aria-label="Cerrar publicación"
        >
          <X className="w-5 h-5" />
        </button>

        {submittedDone ? (
          <div className="py-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB]">
              ¡Anuncio Enviado a Revisión E-KYC!
            </h2>
            <p className="text-xs sm:text-sm text-[#D6CFC6] max-w-md mx-auto leading-relaxed">
              Tu perfil <strong className="text-white">{submittedAdName || 'publicado'}</strong> quedó registrado en estado{' '}
              <span className="text-[#E5C668] font-semibold">Pendiente de Aprobación</span>. El
              equipo verificará tu cédula (ambos lados) y prueba de vida (plazo estimado 2 a 6 horas)
              antes de activarlo en portada.
            </p>
            <p className="text-xs text-[#A69F96]">
              Puedes seguir el estado en tiempo real desde{' '}
              <strong className="text-[#F5F1EB]">Mis Anuncios</strong>.
            </p>
            <div className="pt-3">
              <button
                onClick={resetAndClose}
                className="px-6 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs cursor-pointer"
              >
                Entendido, volver al portal
              </button>
            </div>
          </div>
        ) : !user ? (
          <div className="py-12 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB]">
                Inicia Sesión para Publicar
              </h2>
              <p className="text-xs sm:text-sm text-[#A69F96] max-w-md mx-auto leading-relaxed">
                Ingresa de forma privada con tu correo electrónico y contraseña para completar la
                verificación E-KYC y gestionar tu anuncio cuando quieras.
              </p>
            </div>
            <button
              type="button"
              onClick={openAuthModal}
              className="px-6 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Ingresar o Crear Cuenta Privada
            </button>
          </div>
        ) : (
          <>
            {/* Wizard Header */}
            <div className="mb-6 pr-8">
              <p className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#D4AF37] mb-1.5">
                Paso {step} de 3 · Publicación Oficial RelaxChiloé
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
                {step === 1 && 'Datos del Perfil y Ubicación'}
                {step === 2 && 'Galería Protegida, Servicios y Tarifas'}
                {step === 3 && 'Plan y Verificación E-KYC con Prueba de Vida'}
              </h2>
              <p className="text-xs text-[#A69F96] mt-1">
                Todos los anuncios permanecen ocultos hasta aprobar la verificación +18.
              </p>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {step === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Nombre Artístico *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ej: Sofía R."
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Fecha de Nacimiento (+18) *
                        {computedAge !== null && computedAge >= 18 && (
                          <span className="ml-2 text-[#D4AF37] tabular-nums">
                            ({computedAge} años)
                          </span>
                        )}
                      </label>
                      <input
                        type="date"
                        required
                        max={getMaxAdultBirthDate()}
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Colección Principal *
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as CategoryType)}
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        {EXACT_RELAX_SECTIONS.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Modalidad
                      </label>
                      <select
                        value={providerType}
                        onChange={(e) =>
                          setProviderType(e.target.value as 'independiente' | 'agencia')
                        }
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        <option value="independiente">Independiente</option>
                        <option value="agencia">Agencia / Centro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Nacionalidad
                      </label>
                      <input
                        type="text"
                        maxLength={50}
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Región *
                      </label>
                      <select
                        value={region}
                        onChange={(e) => {
                          const newReg = e.target.value;
                          setRegion(newReg);
                          const regObj = CHILE_REGIONS.find((r) => r.id === newReg);
                          if (regObj && regObj.comunas.length > 0) {
                            setComuna(regObj.comunas[0]);
                          }
                        }}
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        {CHILE_REGIONS.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Comuna / Ciudad *
                      </label>
                      <select
                        value={comuna}
                        onChange={(e) => setComuna(e.target.value)}
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        {selectedRegionData.comunas.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Teléfono / WhatsApp *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={30}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setWhatsapp(e.target.value.replace(/\D/g, ''));
                        }}
                        placeholder="+56 9 8765 4321"
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Horario de Atención
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={schedule}
                        onChange={(e) => setSchedule(e.target.value)}
                        placeholder="Lunes a Domingo 10:00 a 22:00 hrs"
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                      Atributos del Perfil (hasta 6)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {CONTROLLED_TAGS.map((tag) => {
                        const active = selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleTag(tag)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-[#E5C668]'
                                : 'bg-[#09080A] border-white/[0.08] text-[#A69F96] hover:text-white'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={goToStep2}
                      className="px-6 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-sm flex items-center gap-2 cursor-pointer"
                    >
                      Siguiente: Fotos y Tarifas
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                      Título editorial del anuncio *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ej: Masaje sensitivo con aromaterapia en cabaña privada"
                      className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                      Descripción completa del servicio *
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={2000}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe el ambiente, servicios incluidos, sector y detalles importantes..."
                      className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none resize-none"
                    />
                  </div>

                  {/* Direct Photo Uploader with EXIF Strip + WebP + Watermark */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-medium text-[#F5F1EB]">
                        <Camera className="w-4 h-4 text-[#D4AF37]" />
                        Fotos Reales (Galería o Cámara) *
                      </label>
                      <span className="text-[11px] text-[#A69F96] tabular-nums">
                        {stagedPhotos.length} / 6 fotos
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-[#D4AF37]/[0.07] border border-[#D4AF37]/25 text-[11px] text-[#E5DFD7] leading-relaxed">
                      <strong className="text-[#E5C668]">Política de Fotografía Editorial:</strong>{' '}
                      Se permiten retratos sensuales, boudoir o en lencería. No se aceptan desnudos
                      explícitos frontales ni fotografías de terceros o capturas de redes sociales.
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        handleGalleryFiles(e.target.files);
                        if (e.target) e.target.value = '';
                      }}
                      className="hidden"
                    />

                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        handleGalleryFiles(e.dataTransfer.files);
                      }}
                      className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                        isDragging
                          ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                          : 'border-white/15 bg-[#09080A]/70 hover:border-[#D4AF37]/60'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-11 h-11 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
                          <Upload className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-medium text-white">
                          {isProcessingPhotos
                            ? 'Eliminando metadatos EXIF/GPS y aplicando protección WebP...'
                            : 'Toca aquí o arrastra fotos desde tu celular o computador'}
                        </p>
                        <p className="text-[11px] text-[#A69F96]">
                          Eliminación automática de EXIF/GPS · Conversión WebP · Marca de agua
                          discreta RelaxChiloé
                        </p>
                      </div>
                    </div>

                    {stagedPhotos.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {stagedPhotos.map((photo, i) => (
                          <div
                            key={i}
                            className={`group relative aspect-[3/4] rounded-xl overflow-hidden border-2 bg-[#09080A] ${
                              i === 0 ? 'border-[#D4AF37]' : 'border-white/10'
                            }`}
                          >
                            <img
                              src={photo.previewUrl}
                              alt={`Foto ${i + 1}`}
                              className="w-full h-full object-cover object-top"
                            />
                            {i === 0 ? (
                              <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#D4AF37] text-[#09080A] text-[10px] font-bold uppercase">
                                <Star className="w-2.5 h-2.5 fill-[#09080A]" />
                                Portada
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSetMainPhoto(i);
                                }}
                                className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] text-[#F5F1EB] cursor-pointer"
                              >
                                Portada
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemovePhoto(i);
                              }}
                              className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-rose-700/90 hover:bg-rose-600 text-white cursor-pointer"
                              title="Eliminar foto"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        {stagedPhotos.length < 6 && (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="aspect-[3/4] rounded-xl border border-dashed border-white/15 hover:border-[#D4AF37]/60 bg-[#09080A]/50 flex flex-col items-center justify-center gap-1 text-[#A69F96] hover:text-[#E5C668] cursor-pointer"
                          >
                            <Plus className="w-5 h-5" />
                            <span className="text-[10px] font-medium">Agregar más</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Optional Short Presentation Video Uploader (5-15s, MP4/WebM, max 8 MB) */}
                  <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-medium text-[#F5F1EB]">
                        <Video className="w-4 h-4 text-[#D4AF37]" />
                        Video de Presentación (Opcional · 5 a 15 seg)
                      </label>
                      <span className="text-[11px] text-[#A69F96] font-mono tabular-nums">
                        MP4 / WebM · Máx. 10 MB
                      </span>
                    </div>

                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={(e) => {
                        handleVideoFile(e.target.files);
                        if (e.target) e.target.value = '';
                      }}
                      className="hidden"
                    />

                    {stagedVideo ? (
                      <div className="rounded-xl border border-[#D4AF37]/40 bg-[#09080A] p-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <div className="w-24 aspect-[9/16] sm:w-20 sm:aspect-[3/4] rounded-lg overflow-hidden bg-black border border-white/10 shrink-0">
                          <video
                            src={stagedVideo.previewUrl}
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-xs font-semibold text-[#E5C668] truncate">
                            {stagedVideo.file.name}
                          </p>
                          <p className="text-[11px] text-[#A69F96] font-mono tabular-nums">
                            {stagedVideo.sizeMB} MB · Activará insignia «▶ Video», Stories 9:16 y
                            vista previa en portada
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => videoInputRef.current?.click()}
                              className="px-2.5 py-1 rounded-lg bg-[#1A171D] hover:bg-white/10 text-[11px] text-[#F5F1EB] border border-white/10 cursor-pointer"
                            >
                              Cambiar video
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveVideo}
                              className="px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-800/70 text-[11px] text-rose-200 border border-rose-500/30 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Quitar
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        className="w-full rounded-xl border border-dashed border-white/15 hover:border-[#D4AF37]/60 bg-[#09080A]/60 px-4 py-3.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] shrink-0">
                            <Video className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#F5F1EB]">
                              Adjuntar clip vertical o retrato corto (opcional)
                            </p>
                            <p className="text-[11px] text-[#A69F96] truncate">
                              Aumenta clics en Stories 9:16 y filtro «Con Video» · Se elimina al
                              dar de baja el perfil (ARCOP)
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#E5C668] shrink-0">
                          Subir clip
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Services */}
                  <div>
                    <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                      Servicios que ofreces
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SERVICE_OPTIONS.map((srv) => {
                        const active = availableServices.includes(srv);
                        return (
                          <button
                            key={srv}
                            type="button"
                            onClick={() => toggleService(srv)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-[#E5C668]'
                                : 'bg-[#09080A] border-white/[0.08] text-[#A69F96] hover:text-white'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {srv}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Rates */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Tarifa 30 Minutos (CLP)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        min={0}
                        value={halfHourRateCLP}
                        onChange={(e) => setHalfHourRateCLP(Number(e.target.value))}
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2 text-sm text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC6] mb-1.5">
                        Tarifa 1 Hora (CLP) *
                      </label>
                      <input
                        type="number"
                        step={5000}
                        min={0}
                        required
                        value={hourlyRateCLP}
                        onChange={(e) => setHourlyRateCLP(Number(e.target.value))}
                        className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl px-3.5 py-2 text-sm text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs text-[#D6CFC6] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includesPlace}
                        onChange={(e) => setIncludesPlace(e.target.checked)}
                      />
                      <span>Atiende en Lugar Propio</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-[#D6CFC6] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={doesHomeDelivery}
                        onChange={(e) => setDoesHomeDelivery(e.target.checked)}
                      />
                      <span>A Domicilio / Hoteles</span>
                    </label>
                  </div>

                  <div className="pt-4 flex justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-2.5 rounded-xl bg-[#1A171D] text-[#D6CFC6] font-medium text-sm flex items-center gap-2 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Volver
                    </button>
                    <button
                      type="button"
                      onClick={goToStep3}
                      className="px-6 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-sm flex items-center gap-2 cursor-pointer"
                    >
                      Plan y Verificación E-KYC
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  {/* Plans */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {PRICING_PLANS.map((plan) => {
                      const isSelected = selectedPlanId === plan.id;
                      return (
                        <div
                          key={plan.id}
                          onClick={() =>
                            setSelectedPlanId(plan.id as 'basic' | 'destacado' | 'vip_top')
                          }
                          className={`relative p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                              : 'border-white/[0.08] bg-[#09080A] hover:border-white/25'
                          }`}
                        >
                          <div>
                            <h4 className="text-sm font-semibold text-white mb-1">{plan.name}</h4>
                            <div className="text-base font-bold text-[#E5C668] font-mono tabular-nums mb-2">
                              {plan.priceCLP === 0
                                ? 'Gratis'
                                : `$${plan.priceCLP.toLocaleString('es-CL')} CLP`}
                              <span className="text-[11px] font-sans font-normal text-[#A69F96]">
                                {' '}
                                / {plan.durationDays} días
                              </span>
                            </div>
                            <ul className="space-y-1 text-[11px] text-[#D6CFC6] mb-3">
                              {plan.features.slice(0, 3).map((f, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div
                            className={`w-full py-1.5 rounded-lg text-center text-xs font-semibold ${
                              isSelected
                                ? 'bg-[#D4AF37] text-[#09080A]'
                                : 'bg-[#1A171D] text-[#A69F96]'
                            }`}
                          >
                            {isSelected ? 'Seleccionado' : 'Elegir'}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Payment Proof & Operation Number (Paid Plans) */}
                  {selectedPlan.priceCLP > 0 && (
                    <div className="p-4 rounded-xl bg-[#D4AF37]/[0.07] border border-[#D4AF37]/30 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#E5C668] flex items-center gap-1.5">
                          <Receipt className="w-4 h-4" />
                          Comprobante Publicitario (${selectedPlan.priceCLP.toLocaleString('es-CL')} CLP)
                        </span>
                        <span className="text-[10px] text-[#D6CFC6]">
                          Validación estimada: 2 a 6 horas
                        </span>
                      </div>

                      <div className="p-3 rounded-lg bg-[#09080A] border border-white/[0.08] text-[11px] text-[#D6CFC6] space-y-1">
                        <div className="flex flex-wrap justify-between gap-2">
                          <span>
                            <strong className="text-white">Transferencia Electrónica (CLP):</strong>{' '}
                            Cuenta Vista / BancoEstado · RelaxChiloé Publicidad Digital
                          </span>
                          <span className="text-[#E5C668] font-mono">
                            Monto: ${selectedPlan.priceCLP.toLocaleString('es-CL')}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#A69F96]">
                          Indica tu nombre artístico en el asunto. Garantía: si tu verificación E-KYC
                          no es aprobada, se realiza devolución íntegra del monto transferido en 24h.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          maxLength={60}
                          value={paymentRefNumber}
                          onChange={(e) => setPaymentRefNumber(e.target.value)}
                          placeholder="N° de operación / folio transferencia"
                          className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                        />
                        <div>
                          <input
                            ref={paymentProofInputRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleKycDocFile(e.target.files, setPaymentDoc, 'comprobante')
                            }
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => paymentProofInputRef.current?.click()}
                            className={`w-full py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                              paymentDoc
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-[#09080A] border-white/10 text-[#D6CFC6] hover:border-[#D4AF37]'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span className="truncate">
                              {paymentDoc ? `✓ ${paymentDoc.fileName}` : 'Subir Comprobante'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Reinforced E-KYC v2 Section */}
                  <div className="p-4 rounded-xl bg-[#09080A] border border-white/[0.1] space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                        <span className="text-xs font-semibold text-white uppercase tracking-wider">
                          Verificación Reforzada E-KYC (+18)
                        </span>
                      </div>
                      <span className="text-[10px] text-[#A69F96]">
                        Privado · Solo Administración
                      </span>
                    </div>

                    <p className="text-[11px] text-[#A69F96] leading-relaxed">
                      Estos documentos quedan aislados del portal público con auditoría de acceso y
                      derecho de supresión ARCOP (Ley 21.719).
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#D6CFC6] mb-1">
                          Nombre Legal Completo *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={legalFullName}
                          onChange={(e) => setLegalFullName(e.target.value)}
                          placeholder="Tal como figura en tu cédula"
                          className="w-full bg-[#131115] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[#D6CFC6] mb-1">
                          RUT Chileno (Módulo 11) *
                          {advertiserRUT.length >= 8 && (
                            <span
                              className={`ml-2 ${
                                rutIsValid ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {rutIsValid ? '✓ Válido' : '✗ Inválido'}
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={20}
                          value={advertiserRUT}
                          onChange={(e) => setAdvertiserRUT(formatChileanRut(e.target.value))}
                          placeholder="Ej: 18.765.432-K"
                          className="w-full bg-[#131115] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* 3 Required KYC Captures: Front, Back, Liveness Selfie */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <input
                          ref={idFrontInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleKycDocFile(e.target.files, setIdFrontDoc, 'cédula anverso')
                          }
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => idFrontInputRef.current?.click()}
                          className={`w-full py-2.5 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                            idFrontDoc
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-[#131115] border-white/10 text-[#D6CFC6] hover:border-[#D4AF37]'
                          }`}
                        >
                          <FileCheck className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {idFrontDoc ? '✓ Cédula Anverso' : 'Cédula Anverso *'}
                          </span>
                        </button>
                      </div>

                      <div>
                        <input
                          ref={idBackInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleKycDocFile(e.target.files, setIdBackDoc, 'cédula reverso')
                          }
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => idBackInputRef.current?.click()}
                          className={`w-full py-2.5 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                            idBackDoc
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-[#131115] border-white/10 text-[#D6CFC6] hover:border-[#D4AF37]'
                          }`}
                        >
                          <FileCheck className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {idBackDoc ? '✓ Cédula Reverso' : 'Cédula Reverso *'}
                          </span>
                        </button>
                      </div>

                      <div>
                        <input
                          ref={selfieInputRef}
                          type="file"
                          accept="image/*"
                          capture="user"
                          onChange={(e) =>
                            handleKycDocFile(e.target.files, setSelfieDoc, 'selfie prueba de vida')
                          }
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => selfieInputRef.current?.click()}
                          className={`w-full py-2.5 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                            selfieDoc
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-[#131115] border-[#D4AF37]/40 text-[#E5C668] hover:border-[#D4AF37]'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {selfieDoc ? '✓ Selfie Vida' : 'Selfie Prueba Vida *'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#E5C668]/90 bg-[#D4AF37]/[0.07] border border-[#D4AF37]/20 rounded-lg px-3 py-2">
                      Prueba de vida: tómate una selfie sosteniendo tu cédula junto a un papel
                      escrito a mano que diga <strong>«RelaxChiloé {todayLabel}»</strong>.
                    </p>

                    {/* Legal checkboxes */}
                    <div className="pt-2 border-t border-white/[0.08] space-y-2">
                      <label className="flex items-start gap-2 text-[11px] text-[#D6CFC6] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptsLegalAdult}
                          onChange={(e) => setAcceptsLegalAdult(e.target.checked)}
                          className="mt-0.5 shrink-0"
                        />
                        <span>
                          <strong>Declaración Jurada +18 (Leyes 20.526 y 21.430):</strong> Certifico
                          que soy mayor de edad con plena capacidad jurídica en Chile.
                        </span>
                      </label>

                      <label className="flex items-start gap-2 text-[11px] text-[#D6CFC6] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptsConsentContent}
                          onChange={(e) => setAcceptsConsentContent(e.target.checked)}
                          className="mt-0.5 shrink-0"
                        />
                        <span>
                          <strong>Titularidad y Consentimiento:</strong> Todas las fotografías son
                          mías, actuales y autorizo su difusión publicitaria en RelaxChiloé.
                        </span>
                      </label>

                      <label className="flex items-start gap-2 text-[11px] text-[#D6CFC6] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptsNeutralPlatform}
                          onChange={(e) => setAcceptsNeutralPlatform(e.target.checked)}
                          className="mt-0.5 shrink-0"
                        />
                        <span>
                          <strong>Plataforma Neutra y Privacidad (Art. 367 CP · Ley 21.719):</strong>{' '}
                          Acepto que RelaxChiloé es un portal publicitario independiente sin
                          intermediación y conozco mis derechos ARCOP de supresión.
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2.5 rounded-xl bg-[#1A171D] text-[#D6CFC6] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Volver
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {submitting
                        ? uploadStatusText || 'Enviando solicitud...'
                        : 'Enviar a Revisión E-KYC'}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
};
