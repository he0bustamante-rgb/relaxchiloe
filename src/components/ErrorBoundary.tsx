import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const msg = error?.message || 'Error inesperado en la aplicación';
    return {
      hasError: true,
      errorMessage: msg,
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09080A] text-[#F5F1EB] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#131115] border border-rose-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="font-editorial text-2xl font-semibold text-white">
              Ocurrió un problema de conexión o permisos
            </h2>
            <p className="text-xs text-[#A69F96] leading-relaxed">
              Se detuvo la operación para proteger la integridad de los datos. Recarga la página o
              verifica tu sesión.
            </p>
            <div className="pt-2">
              <button
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Recargar RelaxChiloé
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
