import {Clock} from 'lucide-react';

interface InactivityModalProps {
  minutesElapsed: number;
  onContinue: () => void;
  onSwitchUser: () => void;
}

export function InactivityModal({
  minutesElapsed,
  onContinue,
  onSwitchUser,
}: InactivityModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inactivity-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="inactivity-title" className="font-display text-base font-semibold text-slate-900">
              Control de inactividad
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Límite configurado: {minutesElapsed} minutos sin actividad
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-700">
          Pasaron {minutesElapsed} minutos sin elegir una opción. ¿Deseas continuar con tu sesión
          actual?
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onSwitchUser}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            No, cambiar de usuario
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 cursor-pointer"
          >
            Sí, continuar
          </button>
        </div>
      </div>
    </div>
  );
}
