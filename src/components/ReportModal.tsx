import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Flag, ShieldAlert, X } from 'lucide-react';
import { AdReport } from '../types';
import { submitAdReport } from '../services/api';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetId: string;
  targetName: string;
  targetType: NonNullable<AdReport['targetType']>;
  defaultReason?: AdReport['reason'];
  initialDetails?: string;
  onSubmitted?: (msg: string) => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  targetId,
  targetName,
  targetType,
  defaultReason = 'fotos_falsas',
  initialDetails = '',
  onSubmitted,
}) => {
  const [reason, setReason] = useState<AdReport['reason']>(defaultReason);
  const [details, setDetails] = useState(initialDetails);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  // Sync default reason & details whenever modal opens or target changes
  useEffect(() => {
    if (isOpen) {
      setReason(defaultReason);
      setDetails(initialDetails);
      setError(null);
      setSent(false);
    }
  }, [isOpen, defaultReason, initialDetails, targetId]);

  // Escape key dismissal + scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (details.trim().length < 5) {
      setError('Describe brevemente el motivo del reporte (mínimo 5 caracteres).');
      return;
    }

    setBusy(true);
    try {
      await submitAdReport(targetId, targetName, reason, details.trim(), targetType);
      setSent(true);
      if (onSubmitted) {
        onSubmitted(
          reason === 'menor_de_edad'
            ? 'Alerta urgente registrada con prioridad máxima en moderación.'
            : 'Denuncia registrada en la consola de moderación.'
        );
      }
      setTimeout(() => {
        onClose();
      }, 1900);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo registrar la denuncia. Intenta nuevamente.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#131115] border border-white/[0.12] rounded-2xl p-6 sm:p-7 shadow-2xl text-[#F5F1EB] my-auto space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#A69F96] hover:text-white transition-colors cursor-pointer"
          aria-label="Cerrar denuncia"
        >
          <X className="w-4 h-4" />
        </button>

        {sent ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-editorial text-2xl font-semibold text-white">
              Denuncia Registrada
            </h3>
            <p className="text-xs text-[#D6CFC6] leading-relaxed">
              Tu reporte sobre <strong className="text-white">{targetName}</strong> ingresó al
              canal prioritario de moderación.
            </p>
          </div>
        ) : (
          <>
            <div className="pr-8">
              <p className="text-[11px] uppercase tracking-[0.16em] text-rose-400 font-semibold flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5" />
                Canal Prioritario de Denuncia y Baja
              </p>
              <h3 className="font-editorial text-2xl font-semibold text-[#F5F1EB] mt-1">
                Reportar: {targetName}
              </h3>
              <p className="text-xs text-[#A69F96] mt-1">
                No necesitas crear cuenta ni iniciar sesión para enviar una denuncia urgente o
                solicitud de remoción de imagen.
              </p>
            </div>

            {reason === 'menor_de_edad' && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/50 text-xs text-rose-200 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Protocolo Leyes 20.526 y 21.430:</strong> Los reportes por sospecha de
                  menor de edad se marcan con prioridad crítica para suspensión inmediata.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-[#D6CFC6] mb-1.5">
                  Motivo de la denuncia *
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as AdReport['reason'])}
                  className="w-full bg-[#09080A] border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="menor_de_edad">
                    Sospecha de menor de edad (Prioridad Urgente)
                  </option>
                  <option value="fotos_falsas">Fotos falsas o uso sin consentimiento</option>
                  <option value="suplantacion">Suplantación de identidad</option>
                  <option value="doxxing">Doxxing / Exposición de datos personales</option>
                  <option value="estafa">Estafa o solicitud de depósito previo</option>
                  <option value="otro">Otro incumplimiento</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#D6CFC6] mb-1.5">
                  Detalles para moderación *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Indica el enlace, perfil o detalles concretos para actuar de inmediato (no expongas datos de terceros innecesarios)..."
                  className="w-full bg-[#09080A] border border-white/[0.12] rounded-xl px-3.5 py-2.5 text-xs text-white resize-none focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[#1A171D] text-[#D6CFC6] font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#9F1239] hover:bg-[#BE123C] text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Enviando...' : 'Enviar Denuncia'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
