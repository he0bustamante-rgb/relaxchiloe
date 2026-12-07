import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarPlus,
  Camera,
  Check,
  Clock,
  Copy,
  Crown,
  Edit3,
  Film,
  Flame,
  KeyRound,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { AdminDirectStory, CategoryType, ForumTopic, Listing } from '../types';
import { CHILE_REGIONS, EXACT_RELAX_SECTIONS } from '../constants/catalogConfig';
import {
  adminDeleteDirectStory,
  adminDirectCreateProfile,
  adminDirectEditProfile,
  adminDirectPublishContent,
  adminFetchUsers,
  AdminUserSummary,
  CreatedAccountCredentials,
  deleteListingById,
  subscribeDirectStories,
  uploadPublicFile,
  uploadPublicVideoFile,
} from '../services/api';
import { generateSafeDocId, processImageForUpload } from '../utils/imageCompression';
import { isAvailableTodayActive } from '../utils/chileValidation';

interface AdminDirectPublishModuleProps {
  listings: Listing[];
  onNotify: (msg: string) => void;
}

type DirectSubTab = 'create_profile' | 'direct_content' | 'managed_profiles';
type DirectContentType = 'story_916' | 'banner_slide' | 'forum_topic' | 'relato';

interface StagedDirectPhoto {
  url: string;
  thumbUrl: string;
}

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

const QUICK_TAGS = [
  'Discreción total',
  'Estacionamiento privado',
  'Cabaña climatizada',
  'Hoteles y domicilios',
  'Atención VIP',
  'Verificada presencial',
];

const BANNER_SLOTS: Array<{
  key: 'slide_1_vip' | 'slide_2_motels' | 'slide_3_masajes' | 'slide_4_video';
  label: string;
}> = [
  { key: 'slide_1_vip', label: 'Lámina 1 · Portada VIP (Hero)' },
  { key: 'slide_2_motels', label: 'Lámina 2 · Guía de Moteles y Cabañas' },
  { key: 'slide_3_masajes', label: 'Lámina 3 · Masajes & Spa VIP' },
  { key: 'slide_4_video', label: 'Lámina 4 · Perfiles con Video' },
];

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_VIDEO_BYTES = 10 * 1024 * 1024;

function generateQuickPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = 'RC-';
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export const AdminDirectPublishModule: React.FC<AdminDirectPublishModuleProps> = ({
  listings,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<DirectSubTab>('create_profile');
  const [usersList, setUsersList] = useState<AdminUserSummary[]>([]);
  const [directStories, setDirectStories] = useState<AdminDirectStory[]>([]);

  // =========================================================================
  // SUB-TAB 1: CREATE ACCOUNT + DIRECT PROFILE STATE
  // =========================================================================
  const [targetListingId, setTargetListingId] = useState<string>(() => generateSafeDocId('ad'));
  const [accountMode, setAccountMode] = useState<'create' | 'existing' | 'admin'>('admin');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountDisplayName, setAccountDisplayName] = useState('');
  const [selectedOwnerUid, setSelectedOwnerUid] = useState('');

  const [name, setName] = useState('');
  const [age, setAge] = useState<number>(24);
  const [region, setRegion] = useState('chiloe');
  const [comuna, setComuna] = useState('Castro (Centro)');
  const [category, setCategory] = useState<CategoryType>('elite');
  const [providerType, setProviderType] = useState<'independiente' | 'agencia'>('independiente');
  const [nationality, setNationality] = useState('Chilena');
  const [phone, setPhone] = useState('+56 9 ');
  const [whatsapp, setWhatsapp] = useState('569');
  const [schedule, setSchedule] = useState('Lunes a Domingo 10:00 a 22:00 hrs');
  const [halfHourRateCLP, setHalfHourRateCLP] = useState<number>(35000);
  const [hourlyRateCLP, setHourlyRateCLP] = useState<number>(50000);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [includesPlace, setIncludesPlace] = useState(true);
  const [doesHomeDelivery, setDoesHomeDelivery] = useState(false);
  const [services, setServices] = useState<string[]>(['Masaje Relajante', 'Ducha y Toallas']);
  const [tags, setTags] = useState<string[]>(['Discreción total']);

  const [photos, setPhotos] = useState<StagedDirectPhoto[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoStoragePath, setVideoStoragePath] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const [isVerified, setIsVerified] = useState(true);
  const [isVIP, setIsVIP] = useState(true);
  const [isTop, setIsTop] = useState(false);
  const [isElite, setIsElite] = useState(false);
  const [availableToday, setAvailableToday] = useState(true);
  const [durationDays, setDurationDays] = useState<number>(30);

  const [submittingProfile, setSubmittingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<CreatedAccountCredentials | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // =========================================================================
  // SUB-TAB 2: DIRECT CONTENT STATE (STORIES 9:16, BANNER, FORO, RELATO)
  // =========================================================================
  const [contentType, setContentType] = useState<DirectContentType>('story_916');
  const [contentBusy, setContentBusy] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);

  // Story 9:16 fields
  const [storyLabel, setStoryLabel] = useState('');
  const [storyCaption, setStoryCaption] = useState('');
  const [storyListingId, setStoryListingId] = useState('');
  const [storyImageUrl, setStoryImageUrl] = useState<string | null>(null);
  const [storyVideoUrl, setStoryVideoUrl] = useState<string | null>(null);
  const [storyMediaUploading, setStoryMediaUploading] = useState(false);
  const storyPhotoRef = useRef<HTMLInputElement>(null);
  const storyVideoRef = useRef<HTMLInputElement>(null);

  // Banner slide fields
  const [bannerSlot, setBannerSlot] = useState<
    'slide_1_vip' | 'slide_2_motels' | 'slide_3_masajes' | 'slide_4_video'
  >('slide_1_vip');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerLinkUrl, setBannerLinkUrl] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState<string | null>(null);
  const [bannerVideoUrl, setBannerVideoUrl] = useState<string | null>(null);
  const [bannerMediaUploading, setBannerMediaUploading] = useState(false);
  const bannerPhotoRef = useRef<HTMLInputElement>(null);
  const bannerVideoRef = useRef<HTMLInputElement>(null);

  // Forum topic fields
  const [forumTitle, setForumTitle] = useState('');
  const [forumCategory, setForumCategory] = useState<ForumTopic['category']>('seguridad');
  const [forumComuna, setForumComuna] = useState('Castro');
  const [forumContent, setForumContent] = useState('');
  const [forumPinned, setForumPinned] = useState(true);

  // Relato fields
  const [relatoTitle, setRelatoTitle] = useState('');
  const [relatoComuna, setRelatoComuna] = useState('Castro');
  const [relatoTagsText, setRelatoTagsText] = useState('Chiloé, VIP, Nocturno');
  const [relatoContent, setRelatoContent] = useState('');

  // =========================================================================
  // SUB-TAB 3: MANAGED PROFILES + INLINE DIRECT EDITOR
  // =========================================================================
  const [onlyAdminCreated, setOnlyAdminCreated] = useState(false);
  const [managedBusyId, setManagedBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editUploadingPhoto, setEditUploadingPhoto] = useState(false);
  const [editUploadingVideo, setEditUploadingVideo] = useState(false);
  const editPhotoRef = useRef<HTMLInputElement>(null);
  const editVideoRef = useRef<HTMLInputElement>(null);

  // Edit form fields
  const [editName, setEditName] = useState('');
  const [editAge, setEditAge] = useState(24);
  const [editComuna, setEditComuna] = useState('Castro (Centro)');
  const [editCategory, setEditCategory] = useState<CategoryType>('elite');
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editSchedule, setEditSchedule] = useState('');
  const [editHourly, setEditHourly] = useState(50000);
  const [editHalfHour, setEditHalfHour] = useState(35000);
  const [editPhotos, setEditPhotos] = useState<string[]>([]);
  const [editThumbs, setEditThumbs] = useState<string[]>([]);
  const [editVideoUrl, setEditVideoUrl] = useState<string | null>(null);
  const [editIsVerified, setEditIsVerified] = useState(true);
  const [editIsVIP, setEditIsVIP] = useState(false);
  const [editIsTop, setEditIsTop] = useState(false);
  const [editIsElite, setEditIsElite] = useState(false);

  useEffect(() => {
    adminFetchUsers()
      .then((list) => {
        setUsersList(list);
        if (list.length > 0 && !selectedOwnerUid) {
          setSelectedOwnerUid(list[0].uid);
        }
      })
      .catch(() => {
        // Ignore silent fetch error
      });
    const unsubStories = subscribeDirectStories(setDirectStories);
    return () => unsubStories();
  }, []);

  const selectedRegionData = useMemo(
    () => CHILE_REGIONS.find((r) => r.id === region) || CHILE_REGIONS[0],
    [region]
  );

  const managedListings = useMemo(() => {
    const base = onlyAdminCreated ? listings.filter((l) => l.createdByAdmin) : listings;
    return [...base].sort((a, b) => {
      const aAdm = a.createdByAdmin ? 1 : 0;
      const bAdm = b.createdByAdmin ? 1 : 0;
      if (bAdm !== aAdm) return bAdm - aAdm;
      return (b.bumpedAt || 0) - (a.bumpedAt || 0);
    });
  }, [listings, onlyAdminCreated]);

  // =========================================================================
  // PHOTO & VIDEO UPLOAD HANDLERS (WEBP NO-EXIF + WATERMARK)
  // =========================================================================
  const handleProfilePhotosUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProfileError(null);
    setUploadingPhotos(true);
    try {
      const remaining = Math.max(0, 6 - photos.length);
      const selected = Array.from(files)
        .filter((f) => f.type.startsWith('image/'))
        .slice(0, remaining);

      const uploaded: StagedDirectPhoto[] = [];
      for (let i = 0; i < selected.length; i++) {
        const processed = await processImageForUpload(selected[i], {
          maxDimension: 960,
          thumbDimension: 400,
          quality: 0.74,
          watermark: true,
        });
        const fullUrl = await uploadPublicFile(processed.fullBlob, {
          scope: 'listing',
          targetId: targetListingId,
          kind: `direct_${Date.now()}_${i}`,
        });
        const thumbUrl = await uploadPublicFile(processed.thumbBlob, {
          scope: 'listing',
          targetId: targetListingId,
          kind: `thumb_${Date.now()}_${i}`,
        });
        uploaded.push({ url: fullUrl, thumbUrl });
      }
      setPhotos((prev) => [...prev, ...uploaded].slice(0, 6));
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Error al procesar fotografías.');
    } finally {
      setUploadingPhotos(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleProfileVideoUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setProfileError(null);
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setProfileError('El video debe ser MP4 o WebM.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setProfileError('El video supera el máximo de 10 MB.');
      return;
    }
    setUploadingVideo(true);
    try {
      const res = await uploadPublicVideoFile(file, { targetId: targetListingId });
      setVideoUrl(res.url);
      setVideoStoragePath(res.storagePath);
      onNotify('Video corto cargado y listo para publicar.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'No se pudo subir el video.');
    } finally {
      setUploadingVideo(false);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleDirectProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setCreatedCredentials(null);

    if (age < 18 || age > 80) {
      setProfileError('La edad mínima obligatoria es 18 años.');
      return;
    }
    if (photos.length === 0) {
      setProfileError('Sube al menos 1 fotografía para publicar el perfil.');
      return;
    }
    if (accountMode === 'create') {
      if (!accountEmail.includes('@') || accountPassword.length < 6) {
        setProfileError('Ingresa un correo válido y una contraseña de al menos 6 caracteres para la nueva cuenta.');
        return;
      }
    }

    setSubmittingProfile(true);
    try {
      const result = await adminDirectCreateProfile({
        listingId: targetListingId,
        accountMode,
        account:
          accountMode === 'create'
            ? {
                email: accountEmail.trim().toLowerCase(),
                password: accountPassword,
                displayName: accountDisplayName.trim() || name.trim(),
              }
            : undefined,
        ownerUid: accountMode === 'existing' ? selectedOwnerUid : undefined,
        name: name.trim(),
        age,
        category,
        providerType,
        nationality: nationality.trim() || 'Chilena',
        region,
        comuna,
        title: title.trim(),
        description: description.trim(),
        photos: photos.map((p) => p.url),
        thumbPhotos: photos.map((p) => p.thumbUrl),
        videoUrl,
        videoStoragePath,
        phone: phone.trim(),
        whatsapp: whatsapp.replace(/\D/g, '') || phone.replace(/\D/g, ''),
        schedule: schedule.trim() || 'Lunes a Domingo 10:00 a 22:00 hrs',
        hourlyRateCLP,
        halfHourRateCLP: halfHourRateCLP > 0 ? halfHourRateCLP : null,
        includesPlace,
        doesHomeDelivery,
        services,
        tags,
        isVerified,
        isVIP,
        isTop,
        isElite,
        availableToday,
        durationDays,
      });

      if (result.createdCredentials) {
        setCreatedCredentials(result.createdCredentials);
        adminFetchUsers().then(setUsersList).catch(() => {});
      }

      onNotify(`Perfil "${result.listing.name}" publicado al instante en portada (sin aprobación).`);

      // Reset profile form for rapid consecutive publishing
      setTargetListingId(generateSafeDocId('ad'));
      setName('');
      setTitle('');
      setDescription('');
      setPhotos([]);
      setVideoUrl(null);
      setVideoStoragePath(null);
      setAccountEmail('');
      setAccountPassword('');
      setAccountDisplayName('');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'No se pudo publicar el perfil directo.');
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdCredentials) return;
    const text = `Acceso RelaxChiloé ("Mis Anuncios")\nAlias: ${createdCredentials.displayName}\nCorreo: ${createdCredentials.email}\nContraseña: ${createdCredentials.password}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCreds(true);
    onNotify('Credenciales copiadas al portapapeles.');
    setTimeout(() => setCopiedCreds(false), 2500);
  };

  // =========================================================================
  // SUB-TAB 2 HANDLERS (DIRECT CONTENT)
  // =========================================================================
  const handleSiteMediaPhotoUpload = async (
    files: FileList | null,
    onDone: (url: string) => void,
    setUploading: (v: boolean) => void
  ) => {
    const file = files?.[0];
    if (!file) return;
    setContentError(null);
    setUploading(true);
    try {
      const processed = await processImageForUpload(file, {
        maxDimension: 1200,
        thumbDimension: 480,
        quality: 0.78,
        watermark: false,
      });
      const url = await uploadPublicFile(processed.fullBlob, {
        scope: 'site_media',
        targetId: 'site_media',
        kind: `media_${Date.now()}`,
      });
      onDone(url);
    } catch (err) {
      setContentError(err instanceof Error ? err.message : 'Error al subir fotografía.');
    } finally {
      setUploading(false);
    }
  };

  const handleSiteMediaVideoUpload = async (
    files: FileList | null,
    onDone: (url: string) => void,
    setUploading: (v: boolean) => void
  ) => {
    const file = files?.[0];
    if (!file) return;
    setContentError(null);
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setContentError('Solo se permiten videos MP4 o WebM.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setContentError('El video supera el máximo de 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const res = await uploadPublicVideoFile(file, {
        targetId: 'site_media',
        scope: 'site_media',
      });
      onDone(res.url);
    } catch (err) {
      setContentError(err instanceof Error ? err.message : 'Error al subir video.');
    } finally {
      setUploading(false);
    }
  };

  const handlePublishDirectContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setContentError(null);
    setContentBusy(true);
    try {
      if (contentType === 'story_916') {
        if (!storyImageUrl && !storyVideoUrl) {
          setContentError('Sube una fotografía o un video MP4/WebM para la Story 9:16.');
          return;
        }
        await adminDirectPublishContent({
          contentType: 'story_916',
          label: storyLabel.trim() || 'Chiloé VIP',
          caption: storyCaption.trim() || storyLabel.trim() || 'Destacado RelaxChiloé',
          listingId: storyListingId || undefined,
          imageUrl: storyImageUrl || undefined,
          videoUrl: storyVideoUrl || undefined,
        });
        setStoryLabel('');
        setStoryCaption('');
        setStoryListingId('');
        setStoryImageUrl(null);
        setStoryVideoUrl(null);
        onNotify('Story 9:16 publicada de inmediato en la tira de portada.');
      } else if (contentType === 'banner_slide') {
        if (!bannerImageUrl && !bannerVideoUrl && !bannerTitle.trim()) {
          setContentError('Sube una foto/video o ingresa un título para actualizar la lámina.');
          return;
        }
        await adminDirectPublishContent({
          contentType: 'banner_slide',
          slotKey: bannerSlot,
          imageUrl: bannerImageUrl || undefined,
          videoUrl: bannerVideoUrl || undefined,
          title: bannerTitle.trim() || undefined,
          subtitle: bannerSubtitle.trim() || undefined,
          linkUrl: bannerLinkUrl.trim() || undefined,
        });
        setBannerTitle('');
        setBannerSubtitle('');
        setBannerLinkUrl('');
        setBannerImageUrl(null);
        setBannerVideoUrl(null);
        onNotify('Lámina del banner panorámico actualizada en portada.');
      } else if (contentType === 'forum_topic') {
        await adminDirectPublishContent({
          contentType: 'forum_topic',
          title: forumTitle.trim(),
          category: forumCategory,
          comuna: forumComuna,
          content: forumContent.trim(),
          isPinned: forumPinned,
        });
        setForumTitle('');
        setForumContent('');
        onNotify('Tema publicado directo en el Foro Comunitario.');
      } else if (contentType === 'relato') {
        const parsedTags = relatoTagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        await adminDirectPublishContent({
          contentType: 'relato',
          title: relatoTitle.trim(),
          comuna: relatoComuna,
          content: relatoContent.trim(),
          tags: parsedTags.length > 0 ? parsedTags : ['Chiloé'],
        });
        setRelatoTitle('');
        setRelatoContent('');
        onNotify('Relato publicado de inmediato en portada de Relatos.');
      }
    } catch (err) {
      setContentError(err instanceof Error ? err.message : 'Error al publicar contenido directo.');
    } finally {
      setContentBusy(false);
    }
  };

  // =========================================================================
  // SUB-TAB 3 HANDLERS (QUICK ACTIONS + INLINE DIRECT EDITOR)
  // =========================================================================
  const openDirectEditor = (item: Listing) => {
    setEditingListing(item);
    setEditName(item.name);
    setEditAge(item.age);
    setEditComuna(item.comuna);
    setEditCategory(item.category);
    setEditTitle(item.title);
    setEditDesc(item.description);
    setEditPhone(item.phone);
    setEditWhatsapp(item.whatsapp);
    setEditSchedule(item.schedule);
    setEditHourly(item.hourlyRateCLP);
    setEditHalfHour(item.halfHourRateCLP || 0);
    setEditPhotos(item.photos || []);
    setEditThumbs(item.thumbPhotos || item.photos || []);
    setEditVideoUrl(item.videoUrl || null);
    setEditIsVerified(Boolean(item.isVerified));
    setEditIsVIP(Boolean(item.isVIP));
    setEditIsTop(Boolean(item.isTop));
    setEditIsElite(Boolean(item.isElite));
  };

  const handleEditAddPhotos = async (files: FileList | null) => {
    if (!editingListing || !files || files.length === 0) return;
    setEditUploadingPhoto(true);
    try {
      const remaining = Math.max(0, 8 - editPhotos.length);
      const selected = Array.from(files)
        .filter((f) => f.type.startsWith('image/'))
        .slice(0, remaining);
      const newFull: string[] = [];
      const newThumb: string[] = [];
      for (let i = 0; i < selected.length; i++) {
        const processed = await processImageForUpload(selected[i], {
          maxDimension: 960,
          thumbDimension: 400,
          quality: 0.74,
          watermark: true,
        });
        const fullUrl = await uploadPublicFile(processed.fullBlob, {
          scope: 'listing',
          targetId: editingListing.id,
          kind: `edit_${Date.now()}_${i}`,
        });
        const thumbUrl = await uploadPublicFile(processed.thumbBlob, {
          scope: 'listing',
          targetId: editingListing.id,
          kind: `ethumb_${Date.now()}_${i}`,
        });
        newFull.push(fullUrl);
        newThumb.push(thumbUrl);
      }
      setEditPhotos((prev) => [...prev, ...newFull].slice(0, 8));
      setEditThumbs((prev) => [...prev, ...newThumb].slice(0, 8));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al subir foto.');
    } finally {
      setEditUploadingPhoto(false);
      if (editPhotoRef.current) editPhotoRef.current.value = '';
    }
  };

  const handleEditUploadVideo = async (files: FileList | null) => {
    const file = files?.[0];
    if (!editingListing || !file) return;
    if (!ALLOWED_VIDEO_TYPES.includes(file.type) || file.size > MAX_VIDEO_BYTES) {
      onNotify('Video inválido: usa MP4 o WebM de máximo 10 MB.');
      return;
    }
    setEditUploadingVideo(true);
    try {
      const res = await uploadPublicVideoFile(file, { targetId: editingListing.id });
      setEditVideoUrl(res.url);
      onNotify('Video actualizado. Guarda los cambios para aplicarlo.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al subir video.');
    } finally {
      setEditUploadingVideo(false);
      if (editVideoRef.current) editVideoRef.current.value = '';
    }
  };

  const handleSaveDirectEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    if (editAge < 18) {
      onNotify('La edad mínima obligatoria es 18 años.');
      return;
    }
    setEditSaving(true);
    try {
      await adminDirectEditProfile(editingListing.id, {
        name: editName.trim(),
        age: editAge,
        comuna: editComuna,
        category: editCategory,
        title: editTitle.trim(),
        description: editDesc.trim(),
        phone: editPhone.trim(),
        whatsapp: editWhatsapp.replace(/\D/g, '') || editPhone.replace(/\D/g, ''),
        schedule: editSchedule.trim(),
        hourlyRateCLP: editHourly,
        halfHourRateCLP: editHalfHour > 0 ? editHalfHour : null,
        photos: editPhotos,
        thumbPhotos: editThumbs,
        videoUrl: editVideoUrl,
        isVerified: editIsVerified,
        isVIP: editIsVIP,
        isTop: editIsTop,
        isElite: editIsElite,
      });
      onNotify(`Cambios en "${editName.trim()}" aplicados al instante en portada.`);
      setEditingListing(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al guardar edición directa.');
    } finally {
      setEditSaving(false);
    }
  };

  const runQuickPatch = async (
    item: Listing,
    patch: Parameters<typeof adminDirectEditProfile>[1],
    successMsg: string
  ) => {
    setManagedBusyId(item.id);
    try {
      await adminDirectEditProfile(item.id, patch);
      onNotify(successMsg);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al actualizar el perfil.');
    } finally {
      setManagedBusyId(null);
    }
  };

  const handleDeleteListing = async (item: Listing) => {
    setManagedBusyId(item.id);
    try {
      await deleteListingById(item.id);
      setConfirmDeleteId(null);
      onNotify(`Perfil "${item.name}" eliminado permanentemente.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al eliminar perfil.');
    } finally {
      setManagedBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + 3 Sub-Tabs */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#131115] border border-[#D4AF37]/35 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF37] font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>Modo Exclusivo Administración · Sin Cola de Moderación</span>
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB] mt-0.5">
              Publicación Directa Admin
            </h2>
            <p className="text-xs text-[#A69F96] mt-0.5">
              Crea cuentas verificadas, publica perfiles activos al instante y sube Stories, Banners,
              Foro o Relatos sin pasar por aprobación E-KYC.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            {
              id: 'create_profile' as DirectSubTab,
              label: '1. Crear Cuenta + Subir Perfil',
              icon: UserPlus,
            },
            {
              id: 'direct_content' as DirectSubTab,
              label: '2. Subir Contenido Directo',
              icon: Sparkles,
            },
            {
              id: 'managed_profiles' as DirectSubTab,
              label: `3. Perfiles Gestionados (${listings.length})`,
              icon: Crown,
            },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#D4AF37] text-[#09080A] border-[#D4AF37]'
                    : 'bg-[#09080A] text-[#D6CFC6] border-white/[0.08] hover:border-[#D4AF37]/50 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-TAB 1: CREAR CUENTA + SUBIR PERFIL (1 SOLA PANTALLA)            */}
      {/* =================================================================== */}
      {subTab === 'create_profile' && (
        <form onSubmit={handleDirectProfileSubmit} className="space-y-6">
          {/* Newly Created Credentials Banner (ready to copy & hand to advertiser) */}
          {createdCredentials && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Cuenta creada y verificada al instante — Perfil ya publicado</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCreds ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCreds ? 'Copiado' : 'Copiar credenciales'}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-[#09080A]/80 p-3 rounded-xl border border-white/[0.08]">
                <div>
                  <span className="text-[#A69F96] block text-[10px] uppercase">Alias</span>
                  <strong className="text-white">{createdCredentials.displayName}</strong>
                </div>
                <div>
                  <span className="text-[#A69F96] block text-[10px] uppercase">Correo</span>
                  <strong className="text-[#E5C668] font-mono">{createdCredentials.email}</strong>
                </div>
                <div>
                  <span className="text-[#A69F96] block text-[10px] uppercase">Contraseña</span>
                  <strong className="text-emerald-300 font-mono">{createdCredentials.password}</strong>
                </div>
              </div>
            </div>
          )}

          {profileError && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
              {profileError}
            </div>
          )}

          {/* Block A: Optional Account Mode */}
          <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#D4AF37]" />
                <span>A. Cuenta Asociada al Perfil</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'admin' as const, label: 'Usar cuenta Admin' },
                  { id: 'create' as const, label: 'Crear cuenta nueva' },
                  { id: 'existing' as const, label: 'Cuenta existente' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAccountMode(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                      accountMode === opt.id
                        ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#E5C668]'
                        : 'bg-[#09080A] border-white/[0.08] text-[#A69F96] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {accountMode === 'create' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] text-[#A69F96] mb-1">Correo electrónico *</label>
                  <input
                    type="email"
                    required
                    value={accountEmail}
                    onChange={(e) => setAccountEmail(e.target.value)}
                    placeholder="anunciante@correo.cl"
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A69F96] mb-1">Contraseña *</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      placeholder="Mín. 6 caracteres"
                      className="flex-1 bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setAccountPassword(generateQuickPassword())}
                      className="px-2.5 py-2 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-[#E5C668] text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      title="Generar clave rápida"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Generar</span>
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A69F96] mb-1">Alias de la cuenta</label>
                  <input
                    type="text"
                    value={accountDisplayName}
                    onChange={(e) => setAccountDisplayName(e.target.value)}
                    placeholder="Ej: CamilaCastro (opcional)"
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {accountMode === 'existing' && (
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">
                  Seleccionar cuenta registrada
                </label>
                <select
                  value={selectedOwnerUid}
                  onChange={(e) => setSelectedOwnerUid(e.target.value)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {usersList.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.email}) {u.role === 'admin' ? '· ADMIN' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Block B: Profile Metadata + Media */}
          <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-5">
            <h3 className="text-sm font-semibold text-white">B. Datos del Perfil y Galería</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Nombre artístico *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Valentina VIP"
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Edad (≥ 18) *</label>
                <input
                  type="number"
                  required
                  min={18}
                  max={80}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Región</label>
                <select
                  value={region}
                  onChange={(e) => {
                    const nextReg = e.target.value;
                    setRegion(nextReg);
                    const found = CHILE_REGIONS.find((r) => r.id === nextReg);
                    if (found?.comunas[0]) setComuna(found.comunas[0]);
                  }}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {CHILE_REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Comuna *</label>
                <select
                  value={comuna}
                  onChange={(e) => setComuna(e.target.value)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {selectedRegionData.comunas.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Colección principal</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CategoryType)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {EXACT_RELAX_SECTIONS.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">WhatsApp / Teléfono *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setWhatsapp(e.target.value.replace(/\D/g, ''));
                  }}
                  placeholder="+56 9 1234 5678"
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Tarifa 30 min (CLP)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={halfHourRateCLP}
                  onChange={(e) => setHalfHourRateCLP(Number(e.target.value))}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Tarifa 1 hora (CLP)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={hourlyRateCLP}
                  onChange={(e) => setHourlyRateCLP(Number(e.target.value))}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Horario</label>
                <input
                  type="text"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Nacionalidad</label>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Modalidad</label>
                <div className="flex flex-wrap items-center gap-3 pt-1.5 text-xs text-[#D6CFC6]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includesPlace}
                      onChange={(e) => setIncludesPlace(e.target.checked)}
                    />
                    <span>Lugar propio</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doesHomeDelivery}
                      onChange={(e) => setDoesHomeDelivery(e.target.checked)}
                    />
                    <span>Hoteles/Cabañas</span>
                  </label>
                  <select
                    value={providerType}
                    onChange={(e) => setProviderType(e.target.value as 'independiente' | 'agencia')}
                    className="bg-[#09080A] border border-white/10 rounded px-2 py-0.5 text-[11px] text-white"
                  >
                    <option value="independiente">Independiente</option>
                    <option value="agencia">Agencia</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Titular del anuncio *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Atención VIP en departamento privado en Castro centro"
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Descripción *</label>
                <textarea
                  required
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe estilo de atención, comodidades y horarios..."
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {/* Services & Quick Tags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="block text-[11px] text-[#A69F96] mb-1.5">Servicios</span>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICE_OPTIONS.map((srv) => {
                    const active = services.includes(srv);
                    return (
                      <button
                        key={srv}
                        type="button"
                        onClick={() =>
                          setServices(
                            active ? services.filter((s) => s !== srv) : [...services, srv]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668]'
                            : 'bg-[#09080A] border-white/[0.08] text-[#A69F96]'
                        }`}
                      >
                        {srv}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-[#A69F96] mb-1.5">Etiquetas rápidas</span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TAGS.map((tag) => {
                    const active = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setTags(active ? tags.filter((t) => t !== tag) : [...tags, tag])
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#E5C668]'
                            : 'bg-[#09080A] border-white/[0.08] text-[#A69F96]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Direct Photos (WebP + EXIF stripped + Watermark) & Optional Video */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2 border-t border-white/[0.06]">
              <div className="lg:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Fotografías ({photos.length}/6 · WebP sin EXIF + Marca de Agua) *
                  </span>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleProfilePhotosUpload(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhotos || photos.length >= 6}
                    onClick={() => photoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-[#E5C668] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingPhotos ? 'Procesando WebP...' : 'Subir Fotos'}</span>
                  </button>
                </div>

                {photos.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {photos.map((p, idx) => (
                      <div
                        key={p.url}
                        className="relative aspect-[3/4] rounded-lg overflow-hidden border border-white/10 bg-[#09080A]"
                      >
                        <img
                          src={p.thumbUrl || p.url}
                          alt={`Foto ${idx + 1}`}
                          className="w-full h-full object-cover object-top"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 p-1 rounded-full bg-black/80 text-rose-300 hover:text-white cursor-pointer"
                          aria-label="Quitar foto"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    onClick={() => photoInputRef.current?.click()}
                    className="p-5 rounded-xl border border-dashed border-white/15 bg-[#09080A]/60 text-center text-xs text-[#A69F96] cursor-pointer hover:border-[#D4AF37]/50"
                  >
                    Haz clic para seleccionar hasta 6 fotos desde tu PC o celular
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-white block">
                  Video corto opcional (MP4 / WebM · máx 10 MB)
                </span>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => handleProfileVideoUpload(e.target.files)}
                  className="hidden"
                />
                {videoUrl ? (
                  <div className="space-y-2">
                    <video
                      src={videoUrl}
                      muted
                      loop
                      autoPlay
                      playsInline
                      className="w-full h-32 rounded-xl object-cover border border-[#D4AF37]/40 bg-black"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setVideoUrl(null);
                        setVideoStoragePath(null);
                      }}
                      className="w-full py-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 text-xs font-semibold cursor-pointer"
                    >
                      Quitar Video
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingVideo}
                    onClick={() => videoInputRef.current?.click()}
                    className="w-full h-32 rounded-xl border border-dashed border-white/15 bg-[#09080A]/60 hover:border-[#D4AF37]/50 flex flex-col items-center justify-center gap-1.5 text-xs text-[#A69F96] cursor-pointer"
                  >
                    <Video className="w-5 h-5 text-[#D4AF37]" />
                    <span>{uploadingVideo ? 'Subiendo video...' : 'Subir clip MP4/WebM'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Block C: Direct Badges, Availability & Duration + Publish Button */}
          <div className="p-5 rounded-2xl bg-[#131115] border border-[#D4AF37]/30 space-y-4">
            <h3 className="text-sm font-semibold text-white">
              C. Sellos Inmediatos y Vigencia (Sin Aprobación)
            </h3>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {[
                { label: 'Verificada', checked: isVerified, set: setIsVerified },
                { label: 'VIP Portada', checked: isVIP, set: setIsVIP },
                { label: 'Destacada Top', checked: isTop, set: setIsTop },
                { label: 'Elite', checked: isElite, set: setIsElite },
                { label: 'Disponible hoy (6h)', checked: availableToday, set: setAvailableToday },
              ].map((badge) => (
                <label
                  key={badge.label}
                  className={`px-3 py-2 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
                    badge.checked
                      ? 'bg-[#D4AF37]/15 border-[#D4AF37]/60 text-[#E5C668] font-semibold'
                      : 'bg-[#09080A] border-white/[0.08] text-[#A69F96]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={badge.checked}
                    onChange={(e) => badge.set(e.target.checked)}
                  />
                  <span>{badge.label}</span>
                </label>
              ))}

              <div className="flex items-center gap-2 ml-auto">
                <span className="text-[#A69F96]">Vigencia:</span>
                <select
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="bg-[#09080A] border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono"
                >
                  <option value={15}>15 días</option>
                  <option value={30}>30 días</option>
                  <option value={60}>60 días</option>
                  <option value={90}>90 días</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submittingProfile || uploadingPhotos || uploadingVideo}
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                <span>
                  {submittingProfile
                    ? 'Publicando perfil...'
                    : 'Publicar Perfil Ahora (Sin Aprobación)'}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: SUBIR CONTENIDO DIRECTO (STORIES, BANNER, FORO, RELATO)  */}
      {/* =================================================================== */}
      {subTab === 'direct_content' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              { id: 'story_916' as DirectContentType, label: 'Story 9:16', icon: Flame },
              { id: 'banner_slide' as DirectContentType, label: 'Banner / Video Portada', icon: Film },
              { id: 'forum_topic' as DirectContentType, label: 'Aviso / Tema Foro', icon: MessageSquare },
              { id: 'relato' as DirectContentType, label: 'Relato Editorial', icon: BookOpen },
            ].map((item) => {
              const Icon = item.icon;
              const active = contentType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setContentType(item.id);
                    setContentError(null);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer border transition-colors ${
                    active
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#E5C668]'
                      : 'bg-[#131115] border-white/[0.08] text-[#A69F96] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {contentError && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
              {contentError}
            </div>
          )}

          <form
            onSubmit={handlePublishDirectContent}
            className="p-5 sm:p-6 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-4"
          >
            {/* 1. STORY 9:16 */}
            {contentType === 'story_916' && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-white">
                  Publicar Story 9:16 al Instante (Visible en la Tira de Portada)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">Etiqueta corta *</label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={storyLabel}
                      onChange={(e) => setStoryLabel(e.target.value)}
                      placeholder="Ej: Valentina VIP · Castro"
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">
                      Vincular a perfil (opcional)
                    </label>
                    <select
                      value={storyListingId}
                      onChange={(e) => setStoryListingId(e.target.value)}
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      <option value="">Story General / Promocional</option>
                      {listings
                        .filter((l) => l.status === 'active')
                        .map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name} ({l.comuna})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">Texto breve *</label>
                    <input
                      type="text"
                      required
                      maxLength={240}
                      value={storyCaption}
                      onChange={(e) => setStoryCaption(e.target.value)}
                      placeholder="Ej: Disponible hoy en Castro centro hasta las 23:00 hrs"
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={storyPhotoRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleSiteMediaPhotoUpload(
                        e.target.files,
                        setStoryImageUrl,
                        setStoryMediaUploading
                      )
                    }
                    className="hidden"
                  />
                  <input
                    ref={storyVideoRef}
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) =>
                      handleSiteMediaVideoUpload(
                        e.target.files,
                        setStoryVideoUrl,
                        setStoryMediaUploading
                      )
                    }
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={storyMediaUploading}
                    onClick={() => storyPhotoRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-[#09080A] border border-white/15 hover:border-[#D4AF37] text-xs text-[#E5C668] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{storyImageUrl ? '✓ Foto cargada' : 'Subir Foto 9:16'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={storyMediaUploading}
                    onClick={() => storyVideoRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-[#09080A] border border-white/15 hover:border-[#D4AF37] text-xs text-[#E5C668] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>{storyVideoUrl ? '✓ Video cargado' : 'Subir Video MP4/WebM'}</span>
                  </button>
                  {storyMediaUploading && (
                    <span className="text-xs text-[#A69F96]">Subiendo archivo...</span>
                  )}
                </div>
              </div>
            )}

            {/* 2. BANNER / VIDEO DE PORTADA */}
            {contentType === 'banner_slide' && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-white">
                  Actualizar Lámina del Banner Panorámico de Portada
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">Lámina destino</label>
                    <select
                      value={bannerSlot}
                      onChange={(e) =>
                        setBannerSlot(
                          e.target.value as
                            | 'slide_1_vip'
                            | 'slide_2_motels'
                            | 'slide_3_masajes'
                            | 'slide_4_video'
                        )
                      }
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      {BANNER_SLOTS.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">
                      Enlace opcional (ej. /chiloe/castro, /moteles)
                    </label>
                    <input
                      type="text"
                      value={bannerLinkUrl}
                      onChange={(e) => setBannerLinkUrl(e.target.value)}
                      placeholder="/chiloe/castro"
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">Título editorial</label>
                    <input
                      type="text"
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
                      placeholder="Ej: Noches Exclusivas en Chiloé"
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">Subtítulo breve</label>
                    <input
                      type="text"
                      value={bannerSubtitle}
                      onChange={(e) => setBannerSubtitle(e.target.value)}
                      placeholder="Perfiles verificados en Castro, Ancud y Quellón"
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={bannerPhotoRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleSiteMediaPhotoUpload(
                        e.target.files,
                        setBannerImageUrl,
                        setBannerMediaUploading
                      )
                    }
                    className="hidden"
                  />
                  <input
                    ref={bannerVideoRef}
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) =>
                      handleSiteMediaVideoUpload(
                        e.target.files,
                        setBannerVideoUrl,
                        setBannerMediaUploading
                      )
                    }
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={bannerMediaUploading}
                    onClick={() => bannerPhotoRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-[#09080A] border border-white/15 hover:border-[#D4AF37] text-xs text-[#E5C668] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{bannerImageUrl ? '✓ Foto cargada' : 'Subir Foto de Banner'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={bannerMediaUploading}
                    onClick={() => bannerVideoRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-[#09080A] border border-white/15 hover:border-[#D4AF37] text-xs text-[#E5C668] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>{bannerVideoUrl ? '✓ Video cargado' : 'Subir Video MP4/WebM'}</span>
                  </button>
                  {bannerMediaUploading && (
                    <span className="text-xs text-[#A69F96]">Subiendo archivo...</span>
                  )}
                </div>
              </div>
            )}

            {/* 3. FORUM TOPIC */}
            {contentType === 'forum_topic' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Publicar Aviso o Tema Directo en el Foro (Sin Filtros)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-1">
                    <label className="block text-[11px] text-[#A69F96] mb-1">Categoría</label>
                    <select
                      value={forumCategory}
                      onChange={(e) => setForumCategory(e.target.value as ForumTopic['category'])}
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      <option value="seguridad">Seguridad y Consejos</option>
                      <option value="experiencias">Experiencias</option>
                      <option value="preguntas">Preguntas</option>
                      <option value="lista_negra">Alertas Comunitarias</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">Comuna</label>
                    <select
                      value={forumComuna}
                      onChange={(e) => setForumComuna(e.target.value)}
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      {CHILE_REGIONS.map((reg) => (
                        <optgroup key={reg.id} label={reg.name}>
                          {reg.comunas.map((c) => (
                            <option key={`${reg.id}-${c}`} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-xs text-[#E5C668] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={forumPinned}
                        onChange={(e) => setForumPinned(e.target.checked)}
                      />
                      <span>Fijar arriba en el Foro</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A69F96] mb-1">Título *</label>
                  <input
                    type="text"
                    required
                    value={forumTitle}
                    onChange={(e) => setForumTitle(e.target.value)}
                    placeholder="Ej: Aviso Oficial — Nuevas anunciantes verificadas en Castro"
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A69F96] mb-1">Contenido *</label>
                  <textarea
                    required
                    rows={4}
                    value={forumContent}
                    onChange={(e) => setForumContent(e.target.value)}
                    placeholder="Escribe el comunicado o tema del foro..."
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {/* 4. RELATO */}
            {contentType === 'relato' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Publicar Relato Directo en Portada de Relatos
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] text-[#A69F96] mb-1">Título del relato *</label>
                    <input
                      type="text"
                      required
                      value={relatoTitle}
                      onChange={(e) => setRelatoTitle(e.target.value)}
                      placeholder="Ej: Noche de lluvia frente al fiordo de Castro"
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A69F96] mb-1">Comuna</label>
                    <select
                      value={relatoComuna}
                      onChange={(e) => setRelatoComuna(e.target.value)}
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      {CHILE_REGIONS.map((reg) => (
                        <optgroup key={reg.id} label={reg.name}>
                          {reg.comunas.map((c) => (
                            <option key={`${reg.id}-${c}`} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A69F96] mb-1">
                    Etiquetas (separadas por coma)
                  </label>
                  <input
                    type="text"
                    value={relatoTagsText}
                    onChange={(e) => setRelatoTagsText(e.target.value)}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#A69F96] mb-1">Contenido del relato *</label>
                  <textarea
                    required
                    rows={5}
                    value={relatoContent}
                    onChange={(e) => setRelatoContent(e.target.value)}
                    placeholder="Redacta el relato completo..."
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={contentBusy || storyMediaUploading || bannerMediaUploading}
                className="px-6 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                <span>{contentBusy ? 'Publicando...' : 'Publicar Contenido Ahora'}</span>
              </button>
            </div>
          </form>

          {/* Active Direct 9:16 Stories Management List */}
          {contentType === 'story_916' && directStories.length > 0 && (
            <div className="p-5 rounded-2xl bg-[#131115] border border-white/[0.08] space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                Stories 9:16 Directas Activas ({directStories.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {directStories.map((st) => (
                  <div
                    key={st.id}
                    className="p-3 rounded-xl bg-[#09080A] border border-white/[0.08] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {st.imageUrl ? (
                        <img
                          src={st.imageUrl}
                          alt={st.label}
                          className="w-10 h-10 rounded-full object-cover object-top border border-[#D4AF37]/50 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
                          <Video className="w-4 h-4 text-[#D4AF37]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{st.label}</p>
                        <p className="text-[11px] text-[#A69F96] truncate">{st.caption}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteDirectStory(st.id);
                        onNotify(`Story "${st.label}" eliminada.`);
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer shrink-0"
                      title="Eliminar Story"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 3: PERFILES GESTIONADOS POR ADMIN (ACCIONES 1 CLIC)         */}
      {/* =================================================================== */}
      {subTab === 'managed_profiles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-[#D6CFC6] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAdminCreated}
                onChange={(e) => setOnlyAdminCreated(e.target.checked)}
              />
              <span>Mostrar solo perfiles creados por Publicación Directa Admin</span>
            </label>
            <span className="text-xs text-[#A69F96] font-mono tabular-nums">
              {managedListings.length} perfiles
            </span>
          </div>

          {managedListings.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#131115] border border-white/[0.08] text-center text-xs text-[#A69F96]">
              No hay perfiles en esta vista todavía. Usa la sub-pestaña «1. Crear Cuenta + Subir
              Perfil» para publicar uno al instante.
            </div>
          ) : (
            <div className="space-y-3">
              {managedListings.map((item) => {
                const isToday = isAvailableTodayActive(item.availableTodayUntil);
                const isBusy = managedBusyId === item.id;
                const daysLeft = item.expiresAt
                  ? Math.max(0, Math.ceil((item.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)))
                  : null;

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#131115] border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {item.photos[0] && (
                        <img
                          src={item.thumbPhotos?.[0] || item.photos[0]}
                          alt={item.name}
                          className="w-14 h-18 rounded-xl object-cover object-top border border-white/10 shrink-0"
                        />
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className="text-sm text-white">{item.name}</strong>
                          <span className="text-xs text-[#A69F96]">
                            ({item.age}) · {item.comuna}
                          </span>
                          {item.createdByAdmin && (
                            <span className="px-1.5 py-0.5 rounded bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#E5C668] text-[10px] font-semibold">
                              Directo Admin
                            </span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              item.status === 'active'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#D6CFC6] truncate">{item.title}</p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A69F96] font-mono">
                          <span>${item.hourlyRateCLP.toLocaleString('es-CL')} CLP/h</span>
                          {daysLeft !== null && <span>· {daysLeft}d restantes</span>}
                          {item.isVIP && <span className="text-[#E5C668]">· VIP</span>}
                          {item.isElite && <span className="text-[#E5C668]">· ELITE</span>}
                          {isToday && <span className="text-emerald-400">· HOY 6h</span>}
                        </div>
                      </div>
                    </div>

                    {/* 1-Click Direct Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runQuickPatch(
                            item,
                            { availableToday: !isToday },
                            !isToday
                              ? `«Disponible hoy (6h)» activado para ${item.name}.`
                              : `«Disponible hoy» desactivado para ${item.name}.`
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 border cursor-pointer disabled:opacity-50 ${
                          isToday
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-[#09080A] text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{isToday ? 'Hoy ON' : 'Hoy 6h'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runQuickPatch(
                            item,
                            { bumpNow: true, isVIP: true, status: 'active' },
                            `Autosube VIP ejecutado: ${item.name} subió al primer lugar.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#E5C668] border border-[#D4AF37]/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Autosube VIP</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openDirectEditor(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#09080A] hover:bg-white/[0.08] text-white border border-white/15 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar directo</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runQuickPatch(
                            item,
                            { extendDays: 30, status: 'active' },
                            `Vigencia de ${item.name} extendida en +30 días.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#09080A] hover:bg-white/[0.08] text-[#D6CFC6] border border-white/10 text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>+30 días</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runQuickPatch(
                            item,
                            { status: item.status === 'paused' ? 'active' : 'paused' },
                            item.status === 'paused'
                              ? `Perfil ${item.name} reactivado al instante.`
                              : `Perfil ${item.name} pausado.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#09080A] hover:bg-white/[0.08] text-amber-300 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {item.status === 'paused' ? (
                          <PlayCircle className="w-3.5 h-3.5" />
                        ) : (
                          <PauseCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{item.status === 'paused' ? 'Activar' : 'Pausar'}</span>
                      </button>

                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteListing(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg bg-[#09080A] text-[#A69F96] text-[11px] cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 cursor-pointer"
                          title="Eliminar perfil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* INLINE DIRECT EDIT MODAL (APPLIES INSTANTLY WITHOUT pendingChanges) */}
      {/* =================================================================== */}
      {editingListing && (
        <div
          onClick={() => setEditingListing(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveDirectEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#131115] border border-[#D4AF37]/40 rounded-2xl p-5 sm:p-6 space-y-4 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-semibold text-white">
                Edición Directa: {editingListing.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                className="p-1.5 rounded-full bg-white/10 text-[#A69F96] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Edad (≥ 18)</label>
                <input
                  type="number"
                  required
                  min={18}
                  max={80}
                  value={editAge}
                  onChange={(e) => setEditAge(Number(e.target.value))}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Comuna</label>
                <input
                  type="text"
                  required
                  value={editComuna}
                  onChange={(e) => setEditComuna(e.target.value)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Colección</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as CategoryType)}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  {EXACT_RELAX_SECTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Teléfono / WhatsApp</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => {
                    setEditPhone(e.target.value);
                    setEditWhatsapp(e.target.value.replace(/\D/g, ''));
                  }}
                  className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A69F96] mb-1">Tarifa 1h / 30m (CLP)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    value={editHourly}
                    onChange={(e) => setEditHourly(Number(e.target.value))}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-2 py-2 text-xs text-white font-mono"
                    title="Tarifa 1 hora"
                  />
                  <input
                    type="number"
                    value={editHalfHour}
                    onChange={(e) => setEditHalfHour(Number(e.target.value))}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-2 py-2 text-xs text-white font-mono"
                    title="Tarifa 30 min"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#A69F96] mb-1">Titular</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#A69F96] mb-1">Descripción</label>
              <textarea
                required
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            {/* Photos + Video direct edit */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  Fotos ({editPhotos.length}/8) y Video
                </span>
                <div className="flex gap-2">
                  <input
                    ref={editPhotoRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleEditAddPhotos(e.target.files)}
                    className="hidden"
                  />
                  <input
                    ref={editVideoRef}
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => handleEditUploadVideo(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={editUploadingPhoto}
                    onClick={() => editPhotoRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-[#09080A] border border-white/15 text-[#E5C668] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{editUploadingPhoto ? 'Subiendo...' : 'Agregar Foto'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={editUploadingVideo}
                    onClick={() => editVideoRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-[#09080A] border border-white/15 text-[#E5C668] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Video className="w-3 h-3" />
                    <span>
                      {editUploadingVideo
                        ? 'Subiendo...'
                        : editVideoUrl
                        ? 'Cambiar Video'
                        : 'Agregar Video'}
                    </span>
                  </button>
                  {editVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setEditVideoUrl(null)}
                      className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-[11px] cursor-pointer"
                    >
                      Quitar Video
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {editPhotos.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative aspect-[3/4] rounded-lg overflow-hidden border border-white/10"
                  >
                    <img
                      src={editThumbs[idx] || url}
                      alt=""
                      className="w-full h-full object-cover object-top"
                    />
                    {editPhotos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditPhotos((prev) => prev.filter((_, i) => i !== idx));
                          setEditThumbs((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/80 text-rose-300 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-[#D6CFC6] pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsVerified}
                  onChange={(e) => setEditIsVerified(e.target.checked)}
                />
                <span>Verificada</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsVIP}
                  onChange={(e) => setEditIsVIP(e.target.checked)}
                />
                <span>VIP</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsTop}
                  onChange={(e) => setEditIsTop(e.target.checked)}
                />
                <span>Top</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsElite}
                  onChange={(e) => setEditIsElite(e.target.checked)}
                />
                <span>Elite</span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                className="px-4 py-2 rounded-xl bg-[#09080A] text-[#A69F96] text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="px-5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {editSaving ? 'Guardando...' : 'Guardar Cambios al Instante'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
