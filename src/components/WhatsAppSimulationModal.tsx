import React, { useState } from 'react';
import { X, MessageSquare, ExternalLink, Check, Copy, ShieldCheck } from 'lucide-react';
import { Listing } from '../types';

interface WhatsAppSimulationModalProps {
  listing: Listing | null;
  onClose: () => void;
}

export const WhatsAppSimulationModal: React.FC<WhatsAppSimulationModalProps> = ({
  listing,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!listing) return null;

  const cleanPhone = listing.whatsapp.replace(/\D/g, '');
  const prefilledMessage = `Hola ${listing.name}, vi tu anuncio en RelaxChiloé y me gustaría consultar tu disponibilidad en ${listing.comuna}.`;
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
    prefilledMessage
  )}`;

  const handleCopyPhone = () => {
    navigator.clipboard.writeText(listing.phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-7 text-slate-100 my-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              Contacto Directo WhatsApp
            </span>
            <h3 className="text-lg font-bold text-white">Escribir a {listing.name}</h3>
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 mb-4 space-y-2.5">
          <div className="flex justify-between items-center text-xs text-slate-300">
            <span>Teléfono:</span>
            <strong className="text-white font-mono">{listing.phone}</strong>
          </div>
          <div className="flex justify-between items-center text-xs text-slate-300">
            <span>Ubicación:</span>
            <strong className="text-amber-300">{listing.comuna}</strong>
          </div>
          <div className="pt-2 border-t border-slate-800/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
              Mensaje sugerido:
            </span>
            <div className="bg-emerald-950/40 border border-emerald-500/30 p-3 rounded-xl text-xs text-emerald-200 leading-relaxed">
              "{prefilledMessage}"
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2 mb-5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Recuerda ser respetuoso y nunca realizar transferencias anticipadas sin verificar identidad.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            onClick={handleCopyPhone}
            className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Número Copiado' : 'Copiar Número'}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition-all"
          >
            <ExternalLink className="w-4 h-4" />
            Abrir WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};
