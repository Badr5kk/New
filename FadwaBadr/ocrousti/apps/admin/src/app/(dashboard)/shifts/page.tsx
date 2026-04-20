'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { Eye, Clock, TrendingUp, Euro, CreditCard } from 'lucide-react';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
// @ts-ignore — dayjs plugin type augmentation
import duration from 'dayjs/plugin/duration';

dayjs.locale('es');
dayjs.extend(duration);

const STORE_ID = 'store_main';

function dur(from: string, to?: string): string {
  const start = dayjs(from);
  const end   = to ? dayjs(to) : dayjs();
  const d     = dayjs.duration(end.diff(start));
  const h     = Math.floor(d.asHours());
  const m     = d.minutes();
  return `${h}h ${m}m`;
}

export default function ShiftsPage() {
  const [detailShift, setDetailShift] = useState<any>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['shifts', page],
    queryFn: () =>
      apiClient
        .get('/shifts', { params: { storeId: STORE_ID, page, limit: 20 } })
        .then((r) => r.data.data),
  });

  const { data: activeShift } = useQuery({
    queryKey: ['shifts', 'current'],
    queryFn: () =>
      apiClient.get('/shifts/current', { params: { storeId: STORE_ID } }).then((r) => r.data.data),
    refetchInterval: 60_000,
  });

  const shifts: any[] = data?.shifts ?? [];
  const total: number = data?.total ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Turnos</h1>
        <p className="text-sm text-gray-500">{total} turnos registrados</p>
      </div>

      {/* Active shift banner */}
      {activeShift && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
            <div>
              <p className="font-semibold text-green-800 text-sm">Turno activo</p>
              <p className="text-xs text-green-600">
                Abierto {dayjs(activeShift.openedAt).format('HH:mm')} ·{' '}
                {dur(activeShift.openedAt)} · por {activeShift.openedBy?.name}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-green-600">Apertura caja</p>
            <p className="font-bold text-green-800">{Number(activeShift.openingCash).toFixed(2)} €</p>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Apertura</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Cierre</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Cajero</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Pedidos</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Ventas</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Estado</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Detalles</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {isLoading && (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">Cargando...</td></tr>
            )}
            {!isLoading && shifts.length === 0 && (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">Sin turnos</td></tr>
            )}
            {shifts.map((s: any) => (
              <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-gray-700">
                  <p>{dayjs(s.openedAt).format('DD/MM/YYYY')}</p>
                  <p className="text-xs text-gray-400">{dayjs(s.openedAt).format('HH:mm')}</p>
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">
                  {s.closedAt ? (
                    <>
                      <p>{dayjs(s.closedAt).format('DD/MM/YYYY')}</p>
                      <p className="text-gray-400">{dayjs(s.closedAt).format('HH:mm')}</p>
                    </>
                  ) : (
                    <span className="text-green-600 font-medium">En curso</span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-700">{s.openedBy?.name ?? '—'}</td>
                <td className="px-4 py-3 text-center text-gray-600">{s.orderCount ?? s._count?.orders ?? '—'}</td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">
                  {s.totalSales != null ? `${Number(s.totalSales).toFixed(2)} €` : '—'}
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                    s.status === 'OPEN'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {s.status === 'OPEN' ? 'Abierto' : 'Cerrado'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setDetailShift(s)}
                    className="text-gray-400 hover:text-brand-primary transition-colors"
                  >
                    <Eye size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex justify-between items-center text-sm text-gray-500">
          <span>Página {page} · {total} turnos</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40">
              ← Anterior
            </button>
            <button disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40">
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Detail modal */}
      <Modal
        open={!!detailShift}
        onClose={() => setDetailShift(null)}
        title="Resumen de turno"
        size="md"
      >
        {detailShift && (
          <div className="space-y-5">
            {/* Times */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Apertura</p>
                <p className="font-semibold text-gray-800">
                  {dayjs(detailShift.openedAt).format('DD/MM/YYYY HH:mm')}
                </p>
                <p className="text-xs text-gray-500 mt-1">por {detailShift.openedBy?.name}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Cierre</p>
                {detailShift.closedAt ? (
                  <>
                    <p className="font-semibold text-gray-800">
                      {dayjs(detailShift.closedAt).format('DD/MM/YYYY HH:mm')}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">por {detailShift.closedBy?.name}</p>
                  </>
                ) : (
                  <p className="font-semibold text-green-600">En curso · {dur(detailShift.openedAt)}</p>
                )}
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: TrendingUp, label: 'Ventas totales', value: detailShift.totalSales != null ? `${Number(detailShift.totalSales).toFixed(2)} €` : '—' },
                { icon: Euro, label: 'Efectivo', value: detailShift.totalCashSales != null ? `${Number(detailShift.totalCashSales).toFixed(2)} €` : '—' },
                { icon: CreditCard, label: 'Tarjeta', value: detailShift.totalCardSales != null ? `${Number(detailShift.totalCardSales).toFixed(2)} €` : '—' },
                { icon: Clock, label: 'Pedidos', value: String(detailShift.orderCount ?? '—') },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
                    <Icon size={15} className="text-brand-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="font-bold text-gray-900 text-sm">{value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Cash variance */}
            {detailShift.status === 'CLOSED' && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Efectivo apertura</span>
                  <span>{Number(detailShift.openingCash).toFixed(2)} €</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Efectivo cierre</span>
                  <span>{Number(detailShift.closingCash ?? 0).toFixed(2)} €</span>
                </div>
                <div className={`flex justify-between font-semibold border-t border-gray-200 pt-2 ${
                  Number(detailShift.cashVariance ?? 0) < 0 ? 'text-red-600' : 'text-green-600'
                }`}>
                  <span>Desviación de caja</span>
                  <span>
                    {Number(detailShift.cashVariance ?? 0) >= 0 ? '+' : ''}
                    {Number(detailShift.cashVariance ?? 0).toFixed(2)} €
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
