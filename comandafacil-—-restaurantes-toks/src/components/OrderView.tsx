import {useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Minus,
  Plus,
  Printer,
  ReceiptText,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {previewOrder, submitOrder} from '../api/client';
import {DISH_CATALOG} from '../constants/dishes';
import type {
  OrderItemInput,
  OrderResult,
  PaymentMethod,
  SessionData,
  TipPercent,
} from '../types';

interface OrderViewProps {
  session: SessionData;
  onOrderSaved: (archivo: string) => void;
  onUserActivity: () => void;
}

const TIP_OPTIONS: TipPercent[] = [10, 15, 20];
const PAYMENT_OPTIONS: PaymentMethod[] = ['Efectivo', 'Tarjeta', 'Transferencia'];

function formatCurrency(value: number): string {
  return `$${value.toFixed(2).replace(/\.00$/, '')}`;
}

export function OrderView({session, onOrderSaved, onUserActivity}: OrderViewProps) {
  const [mesa, setMesa] = useState<number>(1);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [tipPercent, setTipPercent] = useState<TipPercent>(15);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [preview, setPreview] = useState<OrderResult | null>(null);
  const [savedOrder, setSavedOrder] = useState<OrderResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const items: OrderItemInput[] = useMemo(() => {
    return Object.entries(quantities)
      .map(([id, qty]) => ({platillo_id: Number(id), cantidad: qty}))
      .filter((entry) => entry.cantidad > 0);
  }, [quantities]);

  useEffect(() => {
    let cancelled = false;
    if (items.length === 0) {
      setPreview(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await previewOrder({
          numero_mesa: mesa,
          items,
          porcentaje_propina: tipPercent,
          forma_pago: paymentMethod,
          nickname: session.nickname,
          fecha: session.fechaTexto,
        });
        if (!cancelled) {
          setPreview(res);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Error al calcular comanda');
        }
      }
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [items, mesa, tipPercent, paymentMethod, session.nickname, session.fechaTexto]);

  function updateQuantity(dishId: number, nextQty: number) {
    onUserActivity();
    setSavedOrder(null);
    setError(null);
    const clamped = Math.max(0, Math.min(20, nextQty));
    setQuantities((prev) => {
      if (clamped === 0) {
        const copy = {...prev};
        delete copy[dishId];
        return copy;
      }
      return {...prev, [dishId]: clamped};
    });
  }

  function handleMesaChange(nextMesa: number) {
    onUserActivity();
    setSavedOrder(null);
    if (Number.isNaN(nextMesa)) return;
    setMesa(Math.max(1, Math.min(30, nextMesa)));
  }

  async function handleConfirmOrder() {
    onUserActivity();
    if (items.length === 0) {
      setError('Agrega al menos un platillo del menú antes de guardar la comanda.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await submitOrder({
        numero_mesa: mesa,
        items,
        porcentaje_propina: tipPercent,
        forma_pago: paymentMethod,
        nickname: session.nickname,
        fecha: session.fechaTexto,
      });
      setSavedOrder(result);
      if (result.archivo) {
        onOrderSaved(result.archivo);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la comanda');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleNewOrder() {
    onUserActivity();
    setQuantities({});
    setSavedOrder(null);
    setPreview(null);
    setError(null);
    setCopied(false);
  }

  async function handleCopyTicket() {
    if (!savedOrder) return;
    onUserActivity();
    try {
      await navigator.clipboard.writeText(savedOrder.ticket);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('No se pudo copiar al portapapeles en este navegador.');
    }
  }

  function handlePrintTicket() {
    onUserActivity();
    window.print();
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Columna izquierda: Mesa + Menú Toks */}
      <div className="space-y-8 lg:col-span-7">
        {/* Selector de mesa (1 a 30) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Selección de mesa
              </h2>
              <p className="text-sm text-slate-600">
                Elige una mesa disponible del 1 al 30 para la comanda.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="mesa-number" className="text-xs font-medium text-slate-600">
                Mesa asignada:
              </label>
              <input
                id="mesa-number"
                type="number"
                min={1}
                max={30}
                value={mesa}
                onChange={(e) => handleMesaChange(parseInt(e.target.value, 10))}
                className="w-20 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-amber-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-10">
            {Array.from({length: 30}, (_, index) => index + 1).map((num) => {
              const active = mesa === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleMesaChange(num)}
                  className={`h-9 rounded-lg border font-mono text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </section>

        {/* Menú de 5 platillos */}
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Menú Restaurantes Toks
              </h2>
              <p className="text-sm text-slate-600">
                Agrega de 1 a 20 unidades por platillo. Cuentas mayores a $1,000 reciben 5% de
                descuento.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {DISH_CATALOG.map((dish) => {
              const qty = quantities[dish.id] || 0;
              const imgFailed = failedImages[dish.id];

              return (
                <article
                  key={dish.id}
                  className={`flex flex-col overflow-hidden rounded-xl border bg-white transition-colors ${
                    qty > 0 ? 'border-amber-700' : 'border-slate-200'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    {!imgFailed ? (
                      <img
                        src={dish.imagen}
                        alt={dish.nombre}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({...prev, [dish.id]: true}))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 text-slate-500">
                        <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
                        <span className="mt-2 text-xs font-medium">{dish.nombre}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-slate-900">
                          {dish.id}. {dish.nombre}
                        </h3>
                        <span className="font-mono text-base font-semibold text-slate-900 tabular-nums shrink-0">
                          ${dish.precio}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {dish.descripcion}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {qty > 0 ? `Importe: $${dish.precio * qty}` : 'Sin seleccionar'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Quitar ${dish.nombre}`}
                          onClick={() => updateQuantity(dish.id, qty - 1)}
                          disabled={qty === 0}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <input
                          type="number"
                          aria-label={`Cantidad de ${dish.nombre}`}
                          min={0}
                          max={20}
                          value={qty}
                          onChange={(e) =>
                            updateQuantity(dish.id, parseInt(e.target.value || '0', 10))
                          }
                          className="h-9 w-12 rounded-lg border border-slate-200 bg-slate-50 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-amber-700 focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={`Agregar ${dish.nombre}`}
                          onClick={() => updateQuantity(dish.id, qty + 1)}
                          disabled={qty >= 20}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Columna derecha: Resumen de cuenta, propina, pago y ticket */}
      <aside className="space-y-6 lg:col-span-5 lg:sticky lg:top-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Comanda · Mesa {mesa}
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Mesero: {session.nickname} · {session.fechaTexto}
              </p>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={handleNewOrder}
                className="text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer"
              >
                Limpiar todo
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="py-10 text-center">
              <ReceiptText className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-800">
                No hay platillos en esta comanda
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Usa los botones + en el menú para agregar platillos a la Mesa {mesa}.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {/* Lista de platillos seleccionados */}
              <ul className="divide-y divide-slate-100">
                {items.map((item) => {
                  const dish = DISH_CATALOG.find((d) => d.id === item.platillo_id);
                  if (!dish) return null;
                  return (
                    <li
                      key={item.platillo_id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900">
                          {item.cantidad} × {dish.nombre}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          ${dish.precio} c/u
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          ${dish.precio * item.cantidad}
                        </span>
                        <button
                          type="button"
                          aria-label={`Eliminar ${dish.nombre}`}
                          onClick={() => updateQuantity(item.platillo_id, 0)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Propina elegible: 10%, 15% o 20% */}
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-medium text-slate-700">
                  Propina (sobre total con descuento)
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
                  {TIP_OPTIONS.map((pct) => {
                    const active = tipPercent === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          onUserActivity();
                          setSavedOrder(null);
                          setTipPercent(pct);
                        }}
                        className={`rounded-md py-2 font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Forma de pago */}
              <div>
                <p className="text-xs font-medium text-slate-700">Forma de pago</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
                  {PAYMENT_OPTIONS.map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          onUserActivity();
                          setSavedOrder(null);
                          setPaymentMethod(method);
                        }}
                        className={`rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desglose calculado por Python */}
              {preview && (
                <dl className="space-y-2 border-t border-slate-200 pt-4 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <dt>Subtotal</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(preview.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <dt>
                      Descuento 5%{' '}
                      <span className="text-xs text-slate-500">
                        {preview.aplica_descuento ? '(Aplicado > $1,000)' : '(> $1,000)'}
                      </span>
                    </dt>
                    <dd
                      className={`font-mono tabular-nums ${
                        preview.aplica_descuento ? 'text-emerald-700 font-medium' : 'text-slate-500'
                      }`}
                    >
                      -{formatCurrency(preview.descuento)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <dt>IVA incluido (16%)</dt>
                    <dd className="font-mono tabular-nums text-slate-700">
                      {formatCurrency(preview.iva_incluido)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <dt>Propina ({preview.porcentaje_propina}%)</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(preview.propina)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <dt>Folio / Despacho No.</dt>
                    <dd className="font-mono tabular-nums">{preview.numero_despacho}</dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
                    <dt className="font-display text-base font-bold text-slate-900">
                      TOTAL A PAGAR
                    </dt>
                    <dd className="font-mono text-xl font-bold text-amber-800 tabular-nums">
                      ${preview.total_pagar.toFixed(2)}
                    </dd>
                  </div>
                </dl>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={isSubmitting}
                className="w-full rounded-lg bg-amber-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting
                  ? 'Guardando ticket...'
                  : `Registrar comanda y guardar ticket_mesa_${mesa}.txt`}
              </button>
            </div>
          )}
        </section>

        {/* Vista previa del ticket guardado */}
        {savedOrder && (
          <section className="rounded-xl border border-emerald-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-emerald-900">
                  Ticket guardado en {savedOrder.archivo}
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  Despacho No. {savedOrder.numero_despacho}
                </p>
              </div>
              <button
                type="button"
                onClick={handleNewOrder}
                className="text-xs font-medium text-amber-800 hover:underline cursor-pointer"
              >
                Tomar nueva comanda
              </button>
            </div>

            <pre
              id="printable-ticket"
              className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900 whitespace-pre-wrap"
            >
              {savedOrder.ticket}
            </pre>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyTicket}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar ticket
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handlePrintTicket}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Imprimir ticket
              </button>
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}
