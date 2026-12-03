import React from 'react';
import { ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';

interface AgeGateModalProps {
  isOpen: boolean;
  onConfirm: () => void;
}

export const AgeGateModal: React.FC<AgeGateModalProps> = ({ isOpen, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 text-center text-slate-100">
        <div className="mx-auto w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 mb-5">
          <ShieldAlert className="w-9 h-9" />
        </div>

        <span className="inline-block px-3 py-1 bg-rose-500/20 text-rose-300 text-xs font-semibold rounded-full uppercase tracking-wider mb-3">
          Advertencia de Contenido +18
        </span>

        <h2 id="age-gate-title" className="text-2xl font-bold tracking-tight text-white mb-3">
          Bienvenido a RelaxChiloé Portal
        </h2>

        <p className="text-sm text-slate-300 leading-relaxed mb-6">
          Este sitio web contiene clasificados publicitarios y contenido dirigido exclusivamente a 
          <strong className="text-white"> mayores de 18 años</strong>. Al ingresar, certificas bajo declaración jurada 
          que cumples con la mayoría de edad legal en Chile y que accedes de forma voluntaria, informada y consciente.
        </p>

        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 mb-6 text-left space-y-1.5">
          <p className="font-semibold text-rose-400">⚖️ Marco Regulatorio y Tolerancia Cero (Chile):</p>
          <p>• <strong>Leyes 20.526 y 21.430:</strong> Prohibición absoluta e irrestricta de acceso o difusión de menores de edad.</p>
          <p>• <strong>Art. 367 Código Penal:</strong> Plataforma tecnológica y publicitaria neutra. No intermedia ni percibe comisiones directas de terceros.</p>
          <p>• <strong>Ley 19.628:</strong> Protección y confidencialidad estricta de datos personales sensibles.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              window.location.href = 'https://www.google.cl';
            }}
            className="flex-1 px-5 py-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium text-sm transition-all flex items-center justify-center gap-2"
          >
            <XCircle className="w-4 h-4 text-slate-400" />
            Soy menor / Salir
          </button>

          <button
            onClick={onConfirm}
            className="flex-1 px-5 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-semibold text-sm shadow-lg shadow-rose-950/50 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            Soy mayor de 18 años (Ingresar)
          </button>
        </div>
      </div>
    </div>
  );
};
