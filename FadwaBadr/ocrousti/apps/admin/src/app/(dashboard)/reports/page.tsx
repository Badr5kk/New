'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Download, TrendingUp, ShoppingBag, Euro, CreditCard } from 'lucide-react';

dayjs.locale('es');

const STORE_ID  = 'store_main';
const PIE_COLORS = ['#E8321A', '#3B82F6', '#10B981'];

function StatCard({ label, value, sub, icon: Icon }: { label: string; value: string; sub?: string; icon?: React.ElementType }) {
  return (
    <div className="card flex items-center gap-4">
      {Icon && (
        <div className="w-11 h-11 rounded-xl bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
          <Icon size={20} className="text-brand-primary" />
        </div>
      )}
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {sub && <p className="text-xs text-gray-400">{sub}</p>}
      </div>
    </div>
  );
}

const PRESETS = [
  { label: 'Hoy',       from: dayjs().format('YYYY-MM-DD'),                 to: dayjs().format('YYYY-MM-DD') },
  { label: 'Ayer',      from: dayjs().subtract(1,'day').format('YYYY-MM-DD'), to: dayjs().subtract(1,'day').format('YYYY-MM-DD') },
  { label: 'Esta sem.', from: dayjs().startOf('week').format('YYYY-MM-DD'), to: dayjs().format('YYYY-MM-DD') },
  { label: 'Este mes',  from: dayjs().startOf('month').format('YYYY-MM-DD'),to: dayjs().format('YYYY-MM-DD') },
];

export default function ReportsPage() {
  const [from, setFrom] = useState(dayjs().startOf('week').format('YYYY-MM-DD'));
  const [to, setTo]     = useState(dayjs().format('YYYY-MM-DD'));

  const { data, isLoading } = useQuery({
    queryKey: ['reports', from, to],
    queryFn: () =>
      apiClient
        .get('/reports/sales', {
          params: { storeId: STORE_ID, from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` },
        })
        .then((r) => r.data.data),
    enabled: !!from && !!to,
  });

  const s          = data?.summary;
  const byDay: any[]      = data?.byDay ?? [];
  const byHour: any[]     = data?.byHour ?? [];
  const topProducts: any[] = data?.topProducts ?? [];

  const cashTotal = Number(s?.cashTotal ?? 0);
  const cardTotal = Number(s?.cardTotal ?? 0);
  const pieData   = [
    { name: 'Efectivo', value: cashTotal },
    { name: 'Tarjeta',  value: cardTotal },
  ].filter((d) => d.value > 0);

  function exportCSV() {
    if (!byDay.length) return;
    const rows = [
      ['Fecha', 'Ventas (€)', 'Pedidos', 'Ticket medio (€)'],
      ...byDay.map((d: any) => [
        d.date,
        Number(d.revenue).toFixed(2),
        d.orders,
        d.orders > 0 ? (Number(d.revenue) / d.orders).toFixed(2) : '0',
      ]),
    ];
    const csv  = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `ventas_${from}_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Informes</h1>
          <p className="text-sm text-gray-500">Análisis de ventas</p>
        </div>
        <button
          onClick={exportCSV}
          disabled={!byDay.length}
          className="flex items-center gap-2 text-sm btn-secondary disabled:opacity-40"
        >
          <Download size={14} /> Exportar CSV
        </button>
      </div>

      {/* Date filter */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => { setFrom(p.from); setTo(p.to); }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              from === p.from && to === p.to
                ? 'bg-brand-primary text-white border-brand-primary'
                : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {p.label}
          </button>
        ))}
        <div className="flex items-center gap-2 ml-auto">
          <label className="text-sm text-gray-600">Desde</label>
          <input
            type="date" value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
          <label className="text-sm text-gray-600">Hasta</label>
          <input
            type="date" value={to}
            onChange={(e) => setTo(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
        </div>
      </div>

      {isLoading && (
        <div className="card h-32 flex items-center justify-center text-gray-400">Cargando informe...</div>
      )}

      {!isLoading && s && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Ventas totales"
              value={`${Number(s.totalRevenue).toFixed(2)} €`}
              sub="IVA incluido"
              icon={Euro}
            />
            <StatCard
              label="Pedidos"
              value={String(s.totalOrders)}
              icon={ShoppingBag}
            />
            <StatCard
              label="Ticket medio"
              value={`${Number(s.averageOrderValue ?? 0).toFixed(2)} €`}
              icon={TrendingUp}
            />
            <StatCard
              label="IVA recaudado"
              value={`${Number(s.totalIva).toFixed(2)} €`}
              sub="10% reducido"
              icon={CreditCard}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Daily bar */}
            {byDay.length > 0 && (
              <div className="card lg:col-span-2">
                <h2 className="text-sm font-semibold text-gray-700 mb-4">Ventas por día</h2>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={byDay} margin={{ top: 0, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d) => dayjs(d).format('ddd D/M')}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v: any) => [`${Number(v).toFixed(2)} €`, 'Ventas']}
                      labelFormatter={(l) => dayjs(l).format('dddd D MMM')}
                    />
                    <Bar dataKey="revenue" fill="#E8321A" radius={[4, 4, 0, 0]} name="Ventas" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Payment pie */}
            {pieData.length > 0 && (
              <div className="card">
                <h2 className="text-sm font-semibold text-gray-700 mb-4">Desglose de pagos</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      dataKey="value"
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i]} />
                      ))}
                    </Pie>
                    <Legend iconType="circle" iconSize={10} />
                    <Tooltip formatter={(v: any) => [`${Number(v).toFixed(2)} €`]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-3 space-y-1">
                  {pieData.map((d, i) => (
                    <div key={d.name} className="flex justify-between text-xs text-gray-600">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full inline-block" style={{ background: PIE_COLORS[i] }} />
                        {d.name}
                      </span>
                      <span className="font-medium">{d.value.toFixed(2)} €</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Hourly */}
          {byHour.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Pedidos por hora</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={byHour} margin={{ top: 0, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="hour" tickFormatter={(h) => `${h}h`} tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [v, 'Pedidos']} />
                  <Bar dataKey="orders" fill="#F5A623" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top products */}
          {topProducts.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Productos más vendidos</h2>
              <div className="space-y-3">
                {topProducts.slice(0, 10).map((p: any, i: number) => {
                  const max = topProducts[0]?.qty ?? 1;
                  return (
                    <div key={p.productId ?? i} className="flex items-center gap-3">
                      <span className="text-xs text-gray-400 w-5 text-right font-mono">{i + 1}</span>
                      <div className="flex-1">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium text-gray-800">{p.name}</span>
                          <span className="text-gray-500">{p.qty} uds · {Number(p.revenue ?? 0).toFixed(2)} €</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand-primary rounded-full"
                            style={{ width: `${Math.round((p.qty / max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
