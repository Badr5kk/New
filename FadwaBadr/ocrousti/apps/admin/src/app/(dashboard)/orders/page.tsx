'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { Badge, ORDER_STATUS_VARIANT, ORDER_STATUS_LABEL } from '@/components/ui/badge';
import { RefreshCw, Eye, Printer, X, ChevronLeft, ChevronRight } from 'lucide-react';
import dayjs from 'dayjs';

const STORE_ID = 'store_main';
const PAGE_SIZE = 30;

const CHANNEL_LABELS: Record<string, string> = {
  POS:    'POS',
  KIOSK:  'Kiosk',
  ONLINE: 'Online',
};

export default function OrdersPage() {
  const qc = useQueryClient();
  const today = dayjs().format('YYYY-MM-DD');
  const [date, setDate]         = useState(today);
  const [statusFilter, setStatus] = useState('');
  const [channelFilter, setChannel] = useState('');
  const [page, setPage]         = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['orders', date, statusFilter, channelFilter, page],
    queryFn: () =>
      apiClient
        .get('/orders', {
          params: {
            storeId:  STORE_ID,
            from:     `${date}T00:00:00Z`,
            to:       `${date}T23:59:59Z`,
            status:   statusFilter || undefined,
            channel:  channelFilter || undefined,
            page,
            limit:    PAGE_SIZE,
          },
        })
        .then((r) => r.data.data),
    refetchInterval: 15_000,
  });

  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: ['orders', 'detail', detailId],
    queryFn: () => apiClient.get(`/orders/${detailId}`).then((r) => r.data.data),
    enabled: !!detailId,
  });

  const cancelMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiClient.post(`/orders/${id}/cancel`, { reason }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      setDetailId(null);
    },
  });

  const reprintMut = useMutation({
    mutationFn: (id: string) =>
      apiClient.post(`/orders/${id}/receipt/generate`).then(() =>
        apiClient.get(`/printers?storeId=${STORE_ID}`),
      ),
  });

  const orders: any[]  = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
  const total: number  = data?.total ?? orders.length;
  const totalPages     = Math.ceil(total / PAGE_SIZE);
  const detail         = detailData;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
          <p className="text-sm text-gray-500">{total} pedidos · auto-refresh 15s</p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="date"
          value={date}
          onChange={(e) => { setDate(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
        <select
          value={statusFilter}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
          <option value="">Todos los estados</option>
          {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          value={channelFilter}
          onChange={(e) => { setChannel(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
          <option value="">Todos los canales</option>
          <option value="POS">POS</option>
          <option value="KIOSK">Kiosk</option>
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Hora</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Canal</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Tipo</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Total</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Estado</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {isLoading && (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">Cargando...</td></tr>
            )}
            {!isLoading && orders.length === 0 && (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">Sin pedidos para los filtros seleccionados</td></tr>
            )}
            {orders.map((order: any) => (
              <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-mono font-semibold text-gray-900">
                  #{order.orderNumber}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {dayjs(order.createdAt).format('HH:mm')}
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">
                  {CHANNEL_LABELS[order.channel] ?? order.channel}
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">
                  {order.serviceType === 'TAKEAWAY' ? 'Para llevar' : 'Aquí'}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">
                  {Number(order.total ?? order.totalAmount ?? 0).toFixed(2)} €
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={ORDER_STATUS_VARIANT[order.status] ?? 'neutral'}>
                    {ORDER_STATUS_LABEL[order.status] ?? order.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setDetailId(order.id)}
                    className="text-gray-400 hover:text-brand-primary transition-colors"
                    title="Ver detalle"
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
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-gray-500">
            Página {page} de {totalPages} · {total} pedidos
          </p>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft size={14} /> Anterior
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
            >
              Siguiente <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Order detail modal */}
      <Modal
        open={!!detailId}
        onClose={() => setDetailId(null)}
        title={detail ? `Pedido #${detail.orderNumber}` : 'Cargando...'}
        size="xl"
      >
        {loadingDetail && (
          <div className="h-40 flex items-center justify-center text-gray-400">Cargando detalle...</div>
        )}
        {detail && (
          <div className="space-y-5">
            {/* Meta */}
            <div className="flex flex-wrap gap-3 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <span className="font-medium">Hora:</span>
                {dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm')}
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <span className="font-medium">Canal:</span>
                {CHANNEL_LABELS[detail.channel] ?? detail.channel}
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <span className="font-medium">Tipo:</span>
                {detail.serviceType === 'TAKEAWAY' ? 'Para llevar' : 'Para aquí'}
              </div>
              <Badge variant={ORDER_STATUS_VARIANT[detail.status] ?? 'neutral'}>
                {ORDER_STATUS_LABEL[detail.status] ?? detail.status}
              </Badge>
            </div>

            {/* Lines */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Artículos</h3>
              <div className="bg-gray-50 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="px-4 py-2 text-left text-xs text-gray-500">Producto</th>
                      <th className="px-4 py-2 text-center text-xs text-gray-500">Cant.</th>
                      <th className="px-4 py-2 text-right text-xs text-gray-500">Precio</th>
                      <th className="px-4 py-2 text-right text-xs text-gray-500">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detail.orderLines?.map((line: any) => (
                      <tr key={line.id}>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-gray-800">{line.productName}</p>
                          {line.variantName && (
                            <p className="text-xs text-gray-400">{line.variantName}</p>
                          )}
                          {line.modifiers?.length > 0 && (
                            <p className="text-xs text-gray-400 mt-0.5">
                              + {line.modifiers.map((m: any) => m.name).join(', ')}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-center text-gray-600">{line.quantity}</td>
                        <td className="px-4 py-2.5 text-right text-gray-600">
                          {Number(line.unitPrice).toFixed(2)} €
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-gray-900">
                          {Number(line.lineTotal).toFixed(2)} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal (sin IVA)</span>
                <span>{Number(detail.subtotal).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>IVA ({(Number(detail.taxRate ?? 0.1) * 100).toFixed(0)}%)</span>
                <span>{Number(detail.taxAmount).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 text-base border-t border-gray-200 pt-2">
                <span>Total</span>
                <span>{Number(detail.total).toFixed(2)} €</span>
              </div>
            </div>

            {/* Payment lines */}
            {detail.payment?.lines?.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Pagos</h3>
                <div className="space-y-1.5">
                  {detail.payment.lines.map((line: any) => (
                    <div key={line.id} className="flex justify-between text-sm bg-gray-50 rounded-lg px-4 py-2">
                      <div className="flex items-center gap-2 text-gray-700">
                        <span>{line.method === 'CASH' ? 'Efectivo' : line.method === 'CARD' ? 'Tarjeta' : 'Manual'}</span>
                        <Badge variant={line.status === 'CONFIRMED' ? 'success' : 'warning'}>
                          {line.status}
                        </Badge>
                      </div>
                      <span className="font-semibold">{Number(line.amount).toFixed(2)} €</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-between items-center pt-2 border-t border-gray-100">
              <div className="flex gap-2">
                {!['CANCELLED', 'REFUNDED', 'DELIVERED'].includes(detail.status) && (
                  <button
                    onClick={() => cancelMut.mutate({ id: detail.id, reason: 'Cancelado desde admin' })}
                    disabled={cancelMut.isPending}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    <X size={14} /> Cancelar pedido
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => reprintMut.mutate(detail.id)}
                  disabled={reprintMut.isPending}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <Printer size={14} /> Reimprimir ticket
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
