import {useState} from 'react';
import {AlertCircle, ArrowRight, Calendar, User} from 'lucide-react';
import {loginSession} from '../api/client';
import type {SessionData} from '../types';

interface SessionGateProps {
  initialNickname?: string;
  initialDate?: string;
  onAuthenticated: (session: SessionData) => void;
}

function getTodayFormatted(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = String(now.getFullYear());
  return `${day}/${month}/${year}`;
}

export function SessionGate({
  initialNickname = '',
  initialDate,
  onAuthenticated,
}: SessionGateProps) {
  const [nickname, setNickname] = useState(initialNickname);
  const [fecha, setFecha] = useState(initialDate || getTodayFormatted());
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const session = await loginSession(nickname, fecha);
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar la sesión');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-6 py-12">
      <div className="mx-auto w-full max-w-4xl">
        <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
          <div className="flex flex-col justify-between bg-slate-900 p-8 text-white lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-amber-400">
                Restaurantes Toks
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance">
                ComandaFacil
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Sistema operativo para toma de comandas en mesas 1 a 30, cálculo automático de
                descuentos, IVA incluido, propinas y resguardo de archivos de turno.
              </p>
            </div>

            <div className="mt-8 border-t border-slate-800 pt-6 text-xs text-slate-300 space-y-2">
              <p>Mesas habilitadas: 1 a 30</p>
              <p>Descuento automático: 5% en cuentas mayores a $1,000</p>
              <p>Control de inactividad: 10 minutos</p>
            </div>
          </div>

          <div className="p-8 lg:col-span-7 lg:p-10">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Inicio de turno
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Ingresa tu nombre o nickname y la fecha de operación en formato dd/mm/aaaa.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="nickname-input"
                  className="block text-sm font-medium text-slate-800"
                >
                  Nombre o nickname del mesero
                </label>
                <div className="relative mt-2">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="nickname-input"
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Ej. Carlos, Ana, Luis"
                    autoFocus
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="fecha-input"
                  className="block text-sm font-medium text-slate-800"
                >
                  Fecha de hoy (dd/mm/aaaa)
                </label>
                <div className="relative mt-2">
                  <Calendar
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="fecha-input"
                    type="text"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    placeholder="20/11/2026"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 font-mono text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-amber-700 focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  El servidor valida la fecha y la almacena internamente como tupla (día, mes, año).
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
              >
                <span>{isLoading ? 'Iniciando ComandaFacil...' : 'Entrar al sistema'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
