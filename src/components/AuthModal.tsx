import React, { useEffect, useState } from 'react';
import { X, Mail, Lock, User, ShieldCheck, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    signInWithEmail,
    registerWithEmail,
    authError,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (mode === 'register' && password !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Las contraseñas no coinciden. Revísalas e inténtalo de nuevo.' });
      return;
    }
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await signInWithEmail(email, password)
          : await registerWithEmail(email, password, displayName);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.message || 'Error de autenticación.' });
      } else {
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setDisplayName('');
        setShowPassword(false);
        setShowConfirmPassword(false);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={closeAuthModal}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[#131115] border border-white/[0.1] rounded-2xl p-6 sm:p-7 shadow-2xl text-[#F5F1EB] my-auto space-y-5"
      >
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#A69F96] hover:text-white transition-colors cursor-pointer"
          aria-label="Cerrar ventana de acceso"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
            Acceso Privado · RelaxChiloé
          </p>
          <h2 className="font-editorial text-3xl font-semibold text-[#F5F1EB] mt-1">
            {mode === 'login' ? 'Ingresar a tu Cuenta' : 'Crear Cuenta Privada'}
          </h2>
          <p className="text-xs text-[#A69F96] mt-1 leading-relaxed">
            Usa un correo privado exclusivo para gestionar tus anuncios, reseñas o publicaciones
            sin exponer tu identidad personal ni depender de terceros.
          </p>
        </div>

        {/* Segmented Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#09080A] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setFeedback(null);
              setConfirmPassword('');
              setShowPassword(false);
              setShowConfirmPassword(false);
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white/[0.1] text-[#F5F1EB]' : 'text-[#A69F96]'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setFeedback(null);
              setConfirmPassword('');
              setShowPassword(false);
              setShowConfirmPassword(false);
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white/[0.1] text-[#F5F1EB]' : 'text-[#A69F96]'
            }`}
          >
            Crear Cuenta
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="block text-[11px] text-[#A69F96] mb-1">Apodo o Alias</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#7E7870] absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ej: AnuncianteChiloé"
                  className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl pl-9 pr-3 py-2 text-xs text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] text-[#A69F96] mb-1">Correo electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#7E7870] absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu-alias@correo.com"
                className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl pl-9 pr-3 py-2 text-xs text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#A69F96] mb-1">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#7E7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full bg-[#09080A] border border-white/[0.1] rounded-xl pl-9 pr-10 py-2 text-xs text-[#F5F1EB] focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#A69F96] hover:text-[#D4AF37] transition-colors cursor-pointer"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-[11px] text-[#A69F96] mb-1">Confirmar contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7E7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite tu contraseña"
                  className={`w-full bg-[#09080A] border rounded-xl pl-9 pr-10 py-2 text-xs text-[#F5F1EB] focus:outline-none ${
                    confirmPassword.length > 0 && confirmPassword !== password
                      ? 'border-rose-500/60 focus:border-rose-400'
                      : 'border-white/[0.1] focus:border-[#D4AF37]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#A69F96] hover:text-[#D4AF37] transition-colors cursor-pointer"
                  aria-label={
                    showConfirmPassword
                      ? 'Ocultar confirmación de contraseña'
                      : 'Mostrar confirmación de contraseña'
                  }
                  title={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {confirmPassword.length > 0 && confirmPassword !== password && (
                <p className="text-[11px] text-rose-300 mt-1">Las contraseñas aún no coinciden.</p>
              )}
            </div>
          )}

          {(feedback || authError) && (
            <div
              className={`p-3 rounded-xl text-xs leading-relaxed flex items-start gap-2 ${
                feedback?.type === 'success'
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border border-rose-500/30 text-rose-200'
              }`}
            >
              {feedback?.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback?.text || authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            {busy
              ? 'Procesando...'
              : mode === 'login'
              ? 'Ingresar con Correo'
              : 'Crear Cuenta Privada'}
          </button>
        </form>
      </div>
    </div>
  );
};
