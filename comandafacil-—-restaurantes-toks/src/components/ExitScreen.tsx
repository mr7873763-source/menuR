import {RotateCcw} from 'lucide-react';

interface ExitScreenProps {
  lastUser: string;
  onRestart: () => void;
}

export function ExitScreen({lastUser, onRestart}: ExitScreenProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-xs font-medium text-amber-700">Restaurantes Toks</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 text-balance">
          Gracias por usar ComandaFacil
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          La sesión de <span className="font-semibold text-slate-900">{lastUser}</span> ha
          finalizado correctamente. ¡Hasta pronto!
        </p>
        <button
          type="button"
          onClick={onRestart}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Iniciar nueva sesión
        </button>
      </div>
    </div>
  );
}
