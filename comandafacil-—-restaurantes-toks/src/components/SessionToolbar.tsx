import {Grid2x2, LogOut} from 'lucide-react';
import type {ActiveView, SessionData} from '../types';

interface SessionToolbarProps {
  session: SessionData;
  inactiveMinutes: number;
  showMatrix: boolean;
  onToggleMatrix: () => void;
  onSelectMatrixOption: (optionNumber: number) => void;
  onExit: () => void;
  activeView: ActiveView;
}

export function SessionToolbar({
  session,
  inactiveMinutes,
  showMatrix,
  onToggleMatrix,
  onSelectMatrixOption,
  onExit,
  activeView,
}: SessionToolbarProps) {
  const activeOptionNumber =
    activeView === 'read' ? 1 : activeView === 'write' ? 2 : activeView === 'create' ? 3 : 4;

  return (
    <div className="border-b border-slate-200 bg-slate-50/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <span className="font-medium text-slate-900">Restaurantes Toks</span>
          <span aria-hidden="true">·</span>
          <span>Mesero: {session.nickname}</span>
          <span aria-hidden="true">·</span>
          <span>Fecha: {session.fechaTexto}</span>
          <span aria-hidden="true">·</span>
          <span>
            Inactividad: {inactiveMinutes}/{session.limiteMinutos} min
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMatrix}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showMatrix
                ? 'border-amber-700 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
            Menú 3×2
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Salir
          </button>
        </div>
      </div>

      {showMatrix && (
        <div className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600">
                Menú principal en matriz (3 filas × 2 columnas)
              </p>
              <span className="text-xs text-slate-500">
                Opción activa: {activeOptionNumber}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {session.matrizMenu.flat().map((label) => {
                const optionNum = Number(label.split('.')[0]);
                const isSelected = optionNum === activeOptionNumber;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onSelectMatrixOption(optionNum)}
                    className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-amber-700 bg-amber-50/70 text-amber-950'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <span className="font-mono text-xs sm:text-sm">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
