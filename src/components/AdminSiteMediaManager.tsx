import React, { useEffect, useRef, useState } from 'react';
import { Film, Play, RotateCcw, Upload, Video, AlertTriangle } from 'lucide-react';
import {
  deleteAdminSiteMediaVideo,
  SiteMediaMap,
  SiteMediaSlotKey,
  subscribeSiteMedia,
  uploadAdminSiteMediaVideo,
} from '../services/api';
import {
  EXACT_RELAX_SECTIONS,
  MOTEL_SUITE_IMAGE,
  SPOTLIGHT_FOUNDERS_IMAGE,
  STORY_CHILOE_VIP_IMAGE,
  STORY_FOUNDERS_IMAGE,
} from '../constants/catalogConfig';

interface AdminSiteMediaManagerProps {
  onNotify: (msg: string) => void;
}

interface SlotDefinition {
  key: SiteMediaSlotKey;
  title: string;
  description: string;
  group: 'banner' | 'stories';
  fallbackImage: string;
}

const MAX_ADMIN_VIDEO_BYTES = 12 * 1024 * 1024;
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm'];

export const AdminSiteMediaManager: React.FC<AdminSiteMediaManagerProps> = ({ onNotify }) => {
  const [siteMedia, setSiteMedia] = useState<SiteMediaMap>({});
  const [busySlot, setBusySlot] = useState<SiteMediaSlotKey | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputsRef = useRef<Partial<Record<SiteMediaSlotKey, HTMLInputElement | null>>>({});

  useEffect(() => {
    const unsub = subscribeSiteMedia(setSiteMedia);
    return () => unsub();
  }, []);

  const masajesImg =
    EXACT_RELAX_SECTIONS.find((s) => s.id === 'masajistas')?.avatarUrl || STORY_CHILOE_VIP_IMAGE;
  const eliteImg =
    EXACT_RELAX_SECTIONS.find((s) => s.id === 'elite')?.avatarUrl || STORY_FOUNDERS_IMAGE;
  const creadorasImg =
    EXACT_RELAX_SECTIONS.find((s) => s.id === 'creadoras_contenido')?.avatarUrl ||
    SPOTLIGHT_FOUNDERS_IMAGE;

  const slotDefs: SlotDefinition[] = [
    {
      key: 'slide_1_vip',
      title: 'Lámina 1 · Portada VIP (Video Hero)',
      description: 'Video principal de enganche al abrir RelaxChiloé (panorámico 16:9 o 3:2).',
      group: 'banner',
      fallbackImage: SPOTLIGHT_FOUNDERS_IMAGE,
    },
    {
      key: 'slide_2_motels',
      title: 'Lámina 2 · Guía de Moteles y Cabañas',
      description: 'Video oficial autorizado de suites, cabañas o palafitos de Chiloé.',
      group: 'banner',
      fallbackImage: MOTEL_SUITE_IMAGE,
    },
    {
      key: 'slide_3_masajes',
      title: 'Lámina 3 · Masajes & Spa VIP',
      description: 'Loop promocional de ambiente nocturno o colección Masajistas.',
      group: 'banner',
      fallbackImage: masajesImg,
    },
    {
      key: 'slide_4_video',
      title: 'Lámina 4 · Perfiles con Video',
      description: 'Destacado promocional del formato Video 9:16 y filtro Con Video.',
      group: 'banner',
      fallbackImage: creadorasImg,
    },
    {
      key: 'story_founders',
      title: 'Story · Fundadoras E-KYC',
      description: 'Clip vertical 9:16 de bienvenida para primeras anunciantes.',
      group: 'stories',
      fallbackImage: STORY_FOUNDERS_IMAGE,
    },
    {
      key: 'story_chiloe_vip',
      title: 'Story · Chiloé VIP',
      description: 'Clip vertical 9:16 del archipiélago y ambiente nocturno.',
      group: 'stories',
      fallbackImage: STORY_CHILOE_VIP_IMAGE,
    },
    {
      key: 'story_motels',
      title: 'Story · Guía Moteles',
      description: 'Clip vertical 9:16 promocional de moteles y cabañas privadas.',
      group: 'stories',
      fallbackImage: MOTEL_SUITE_IMAGE,
    },
    {
      key: 'story_elite',
      title: 'Story · Elite VIP',
      description: 'Clip vertical 9:16 para la colección Elite.',
      group: 'stories',
      fallbackImage: eliteImg,
    },
    {
      key: 'story_masajes',
      title: 'Story · Masajes VIP',
      description: 'Clip vertical 9:16 para la colección Masajistas.',
      group: 'stories',
      fallbackImage: masajesImg,
    },
    {
      key: 'story_video',
      title: 'Story · Con Video',
      description: 'Clip vertical 9:16 invitando a subir video corto desde celular.',
      group: 'stories',
      fallbackImage: creadorasImg,
    },
  ];

  const handleUpload = async (slotKey: SiteMediaSlotKey, files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setErrorMsg('Solo se permiten archivos MP4 o WebM reales (sin enlaces externos).');
      return;
    }
    if (file.size > MAX_ADMIN_VIDEO_BYTES) {
      setErrorMsg('El video supera el máximo permitido de 12 MB (ideal: 5 a 15 segundos).');
      return;
    }

    setBusySlot(slotKey);
    try {
      await uploadAdminSiteMediaVideo(slotKey, file);
      onNotify('Video de portada actualizado y activo en tiempo real.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo subir el video.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleRemove = async (slotKey: SiteMediaSlotKey) => {
    setErrorMsg(null);
    setBusySlot(slotKey);
    try {
      await deleteAdminSiteMediaVideo(slotKey);
      onNotify('Video quitado. El espacio volvió a su fotografía editorial animada.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo quitar el video.');
    } finally {
      setBusySlot(null);
    }
  };

  const renderSlotCard = (slot: SlotDefinition) => {
    const activeEntry = siteMedia[slot.key];
    const isBusy = busySlot === slot.key;

    return (
      <div
        key={slot.key}
        className="rounded-xl bg-[#09080A] border border-white/[0.08] overflow-hidden flex flex-col justify-between"
      >
        <div
          className={`relative bg-black overflow-hidden ${
            slot.group === 'banner' ? 'aspect-[16/9]' : 'aspect-[9/14] max-h-[240px]'
          }`}
        >
          {activeEntry?.videoUrl ? (
            <video
              key={activeEntry.videoUrl}
              src={activeEntry.videoUrl}
              poster={slot.fallbackImage}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <img
              src={slot.fallbackImage}
              alt={slot.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top opacity-75"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#09080A] via-transparent to-black/25 pointer-events-none" />

          <span
            className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
              activeEntry?.videoUrl
                ? 'bg-[#D4AF37] text-[#09080A]'
                : 'bg-[#09080A]/80 border border-white/15 text-[#D6CFC6]'
            }`}
          >
            {activeEntry?.videoUrl ? '▶ Video Activo' : 'Foto Editorial'}
          </span>
        </div>

        <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
          <div>
            <h4 className="text-xs sm:text-sm font-semibold text-[#F5F1EB]">{slot.title}</h4>
            <p className="text-[11px] text-[#A69F96] mt-0.5 leading-relaxed">{slot.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              ref={(el) => {
                fileInputsRef.current[slot.key] = el;
              }}
              type="file"
              accept="video/mp4,video/webm"
              className="hidden"
              onChange={(e) => {
                handleUpload(slot.key, e.target.files);
                if (e.target) e.target.value = '';
              }}
            />

            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputsRef.current[slot.key]?.click()}
              className="flex-1 py-2 px-3 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {isBusy
                  ? 'Subiendo...'
                  : activeEntry?.videoUrl
                  ? 'Reemplazar MP4'
                  : 'Subir MP4 / WebM'}
              </span>
            </button>

            {activeEntry?.videoUrl && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleRemove(slot.key)}
                title="Quitar video y restaurar fotografía editorial"
                className="py-2 px-3 rounded-lg bg-[#1A171D] hover:bg-rose-900/50 text-[#D6CFC6] hover:text-rose-200 border border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#131115] border border-[#D4AF37]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF37] font-semibold flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5" />
            <span>Gestión Directa Sin Código · MP4 / WebM (Máx. 12 MB)</span>
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F1EB]">
            Video Hero, Banners de Portada y Stories Oficiales
          </h2>
          <p className="text-xs text-[#A69F96] max-w-2xl leading-relaxed">
            Sube clips cortos propios o autorizados (ideal 5 a 15 segundos) directamente desde tu
            computador o celular. Se reproducen en automático (silenciados con botón de audio
            opcional) en iPhone, Android y escritorio, pausándose fuera de pantalla para cuidar el
            4G de Chiloé.
          </p>
        </div>
        <div className="px-3.5 py-2 rounded-xl bg-[#09080A] border border-white/10 text-xs text-[#E5C668] font-mono tabular-nums shrink-0 flex items-center gap-2">
          <Play className="w-3.5 h-3.5 fill-[#E5C668]" />
          <span>{Object.keys(siteMedia).length} / 10 videos activos</span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Group 1: 4 Panoramic Banner Slides */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Video className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-sm font-semibold text-[#F5F1EB]">
            Banner Panorámico Deslizante (4 Láminas · 4,2s)
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {slotDefs.filter((s) => s.group === 'banner').map(renderSlotCard)}
        </div>
      </div>

      {/* Group 2: 6 Official Stories 9:16 */}
      <div className="space-y-3 pt-2 border-t border-white/[0.08]">
        <div className="flex items-center gap-2">
          <Play className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-sm font-semibold text-[#F5F1EB]">
            Stories Oficiales 9:16 (Visor Vertical Fullscreen)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {slotDefs.filter((s) => s.group === 'stories').map(renderSlotCard)}
        </div>
      </div>
    </div>
  );
};
