'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { Eye, Printer } from 'lucide-react';
import dayjs from 'dayjs';

const STORE_ID = 'store_main';

export default function ReceiptsPage() {
  const today = dayjs().format('YYYY-MM-DD');
  const [date, setDate] = useState(today);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  // Fetch paid orders for the day to get their receipts
  const { data, isLoading } = useQuery({
    queryKey: ['receipts', date],
    queryFn: () =>
      apiClient
        .get('/orders', {
          params: {
            storeId: STORE_ID,
            from:    `${date}T00:00:00Z`,
            to:      `${date}T23:59:59Z`,
            status:  'DELIVERED',
            limit:   200,
          },
        })
        .then((r) => r.data.data),
  });

  const { data: receiptDetail, isLoading: loadingDetail } = useQuery({
    queryKey: ['receipt', detailOrderId],
    queryFn: () =>
      apiClient.get(`/orders/${detailOrderId}/receipt`).then((r) => r.data.data),
    enabled: !!detailOrderId,
  });

  const orders: any[] = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tickets / Facturas</h1>
        <p className="text-sm text-gray-500">{orders.length} tickets emitidos</p>
      </div>

      <div className="flex gap-3">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Pedido</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Hora</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Canal</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Total</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {isLoading && (
              <tr><td colSpan={5} className="py-8 text-center text-gray-400">Cargando...</td></tr>
            )}
            {!isLoading && orders.length === 0 && (
              <tr><td colSpan={5} className="py-8 text-center text-gray-400">Sin tickets para este día</td></tr>
            )}
            {orders.map((order: any) => (
              <tr key={order.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono font-semibold text-gray-900">
                  #{order.orderNumber}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {dayjs(order.createdAt).format('HH:mm')}
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">{order.channel}</td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">
                  {Number(order.total ?? order.totalAmount ?? 0).toFixed(2)} €
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setDetailOrderId(order.id)}
                    className="text-gray-400 hover:text-brand-primary transition-colors"
                    title="Ver ticket"
                  >
                    <Eye size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Receipt detail modal */}
      <Modal
        open={!!detailOrderId}
        onClose={() => setDetailOrderId(null)}
        title={receiptDetail ? `Ticket ${receiptDetail.receiptNumber}` : 'Ticket'}
        size="md"
      >
        {loadingDetail && (
          <div className="h-32 flex items-center justify-center text-gray-400">Cargando...</div>
        )}
        {receiptDetail && (
          <div className="space-y-4 font-mono text-sm">
            {/* Store info */}
            <div className="text-center border-b border-dashed border-gray-300 pb-4">
              <p className="font-bold text-base text-gray-900">{receiptDetail.storeName}</p>
              {receiptDetail.storeAddress && (
                <p className="text-gray-600 text-xs">{receiptDetail.storeAddress}</p>
              )}
              {receiptDetail.storeTaxId && (
                <p className="text-gray-600 text-xs">NIF: {receiptDetail.storeTaxId}</p>
              )}
              <p className="text-gray-500 text-xs mt-1">
                {dayjs(receiptDetail.createdAt).format('DD/MM/YYYY HH:mm')}
              </p>
              <p className="text-gray-400 text-xs">{receiptDetail.receiptNumber}</p>
            </div>

            {/* Lines */}
            <div className="space-y-1.5">
              {receiptDetail.lines?.map((line: any) => (
                <div key={line.id} className="flex justify-between text-xs">
                  <span className="text-gray-700 flex-1 pr-2">
                    {line.quantity}x {line.description}
                    {line.modifiersSummary && (
                      <span className="text-gray-400 block pl-3">+ {line.modifiersSummary}</span>
                    )}
                  </span>
                  <span className="text-gray-900 font-semibold">
                    {Number(line.lineTotal).toFixed(2)} €
                  </span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t border-dashed border-gray-300 pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Base imponible</span>
                <span>{Number(receiptDetail.subtotal).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>IVA ({(Number(receiptDetail.taxRate ?? 0.1) * 100).toFixed(0)}%)</span>
                <span>{Number(receiptDetail.taxAmount).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 text-sm border-t border-gray-300 pt-1.5">
                <span>TOTAL</span>
                <span>{Number(receiptDetail.total).toFixed(2)} €</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                <Printer size={14} /> Imprimir
              </button>
            </div>
          </div>
        )}
        {!loadingDetail && !receiptDetail && (
          <div className="text-center py-8 text-gray-400">
            <p>No se encontró ticket para este pedido.</p>
            <button
              onClick={() =>
                apiClient
                  .post(`/orders/${detailOrderId}/receipt/generate`)
                  .then(() => setDetailOrderId(detailOrderId))
              }
              className="mt-3 text-sm text-brand-primary hover:underline"
            >
              Generar ticket ahora
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
