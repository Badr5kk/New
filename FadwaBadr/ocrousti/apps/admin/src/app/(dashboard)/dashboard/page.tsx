'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { TrendingUp, ShoppingBag, Euro, Clock } from 'lucide-react';

dayjs.locale('es');

const STORE_ID = 'store_main';
const PIE_COLORS = ['#E8321A', '#3B82F6'];

function StatCard({
  label, value, sub, icon: Icon, color = 'brand-primary',
}: {
  label: string; value: string; sub?: string; icon: React.ElementType; color?: string;
}) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl bg-brand-primary/10 flex items-center justify-center flex-shrink-0`}>
        <Icon size={22} className="text-brand-primary" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 leading-tight">{value}</p>
        {sub && <p className="text-xs text-gray-400">{sub}</p>}
      </div>
    </div>
  );
}

function useTodayReport() {
  const today = dayjs().format('YYYY-MM-DD');
  return useQuery({
    queryKey: ['reports', 'today', today],
    queryFn: () =>
      apiClient
        .get('/reports/sales', {
          params: { storeId: STORE_ID, from: `${today}T00:00:00Z`, to: `${today}T23:59:59Z` },
        })
        .then((r) => r.data.data),
    refetchInterval: 30_000,
  });
}

function useWeekReport() {
  const from = dayjs().subtract(6, 'day').format('YYYY-MM-DD');
  const to   = dayjs().format('YYYY-MM-DD');
  return useQuery({
    queryKey: ['reports', 'week', from],
    queryFn: () =>
      apiClient
        .get('/reports/sales', {
          params: { storeId: STORE_ID, from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` },
        })
        .then((r) => r.data.data),
    refetchInterval: 30_000,
  });
}

function useOpenOrders() {
  const today = dayjs().format('YYYY-MM-DD');
  return useQuery({
    queryKey: ['orders', 'open'],
    queryFn: () =>
      apiClient
        .get('/orders', {
          params: {
            storeId: STORE_ID,
            from: `${today}T00:00:00Z`,
            to: `${today}T23:59:59Z`,
            status: 'IN_KITCHEN',
            limit: 200,
          },
        })
        .then((r) => r.data.data),
    refetchInterval: 15_000,
  });
}

export default function DashboardPage() {
  const { data: todayData, isLoading: loadingToday } = useTodayReport();
  const { data: weekData } = useWeekReport();
  const { data: openData } = useOpenOrders();

  const s = todayData?.summary;
  const openCount = openData?.items?.length ?? openData?.total ?? 0;
  const byDay: any[]     = weekData?.byDay ?? [];
  const topProducts: any[] = todayData?.topProducts ?? [];
  const cashTotal   = Number(s?.cashTotal ?? 0);
  const cardTotal   = Number(s?.cardTotal ?? 0);
  const pieData = [
    { name: 'Efectivo', value: cashTotal },
    { name: 'Tarjeta',  value: cardTotal },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm capitalize">{dayjs().format('dddd, D MMMM YYYY')}</p>
        </div>
        <div className="text-xs text-gray-400 bg-white border border-gray-200 rounded-lg px-3 py-1.5">
          Auto-refresh cada 30s
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Ventas hoy"
          value={loadingToday ? '…' : `${Number(s?.totalRevenue ?? 0).toFixed(2)} €`}
          sub="IVA incluido"
          icon={Euro}
        />
        <StatCard
          label="Pedidos hoy"
          value={loadingToday ? '…' : String(s?.totalOrders ?? 0)}
          sub="completados"
          icon={ShoppingBag}
        />
        <StatCard
          label="Ticket medio"
          value={loadingToday ? '…' : `${Number(s?.averageOrderValue ?? 0).toFixed(2)} €`}
          icon={TrendingUp}
        />
        <StatCard
          label="En cocina"
          value={String(openCount)}
          sub="pedidos activos"
          icon={Clock}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 7-day bar chart */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Ventas — últimos 7 días</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byDay} margin={{ top: 0, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tickFormatter={(d) => dayjs(d).format('ddd D')}
                tick={{ fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(v: any) => [`${Number(v).toFixed(2)} €`, 'Ventas']}
                labelFormatter={(l) => dayjs(l).format('dddd D/MM')}
              />
              <Bar dataKey="revenue" fill="#E8321A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Payment method pie */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Métodos de pago (hoy)</h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => [`${Number(v).toFixed(2)} €`]} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-52 flex items-center justify-center text-sm text-gray-400">
              Sin ventas hoy
            </div>
          )}
          <div className="mt-2 space-y-1">
            {pieData.map((d, i) => (
              <div key={d.name} className="flex justify-between text-xs text-gray-600">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: PIE_COLORS[i] }} />
                  {d.name}
                </span>
                <span className="font-medium">{d.value.toFixed(2)} €</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top products */}
      {topProducts.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Top 5 productos vendidos hoy</h2>
          <div className="space-y-3">
            {topProducts.slice(0, 5).map((p: any, i: number) => {
              const maxQty = topProducts[0]?.qty ?? 1;
              const pct = Math.round((p.qty / maxQty) * 100);
              return (
                <div key={p.productId ?? i} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-4 text-right">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-gray-800 truncate">{p.name}</span>
                      <span className="text-gray-500 ml-2 flex-shrink-0">{p.qty} uds</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-primary rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-gray-700 w-16 text-right">
                    {Number(p.revenue ?? 0).toFixed(2)} €
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
