'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Pencil, Trash2, Printer, Wifi, WifiOff, PlayCircle } from 'lucide-react';
import { toast } from '@/lib/toast';

const STORE_ID = 'store_main';

const STATIONS = [
  { value: 'HOT_KITCHEN', label: 'Cocina caliente' },
  { value: 'SIDES',       label: 'Complementos' },
  { value: 'DRINKS',      label: 'Bebidas' },
  { value: 'DESSERTS',    label: 'Postres' },
  { value: 'NO_PRINT',    label: 'Caja / Recibo' },
];

const EMPTY_FORM = {
  name: '', connectionType: 'NETWORK', address: '', port: '9100',
  station: 'HOT_KITCHEN', paperWidth: '80',
  isDefault: false, isActive: true,
};

export default function PrintersPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [testResult, setTestResult] = useState<Record<string, 'ok' | 'err' | 'loading'>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['printers'],
    queryFn: () => apiClient.get(`/printers?storeId=${STORE_ID}`).then((r) => r.data.data),
  });

  const printers: any[] = data ?? [];
  const invalidate = () => qc.invalidateQueries({ queryKey: ['printers'] });

  const createMut = useMutation({
    mutationFn: (body: any) => apiClient.post('/printers', body),
    onSuccess: () => { invalidate(); closeModal(); toast.success('Impresora añadida'); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) =>
      apiClient.patch(`/printers/${id}`, body),
    onSuccess: () => { invalidate(); closeModal(); toast.success('Impresora actualizada'); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/printers/${id}`),
    onSuccess: () => { invalidate(); setDeleteTarget(null); toast.success('Impresora eliminada'); },
  });

  async function handleTest(id: string) {
    setTestResult((r) => ({ ...r, [id]: 'loading' }));
    try {
      await apiClient.post(`/printers/${id}/test`);
      setTestResult((r) => ({ ...r, [id]: 'ok' }));
    } catch {
      setTestResult((r) => ({ ...r, [id]: 'err' }));
    }
    setTimeout(() => setTestResult((r) => { const n = { ...r }; delete n[id]; return n; }), 4000);
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(p: any) {
    setEditing(p);
    const [addr, port] = (p.address ?? '').split(':');
    setForm({
      name:           p.name,
      connectionType: p.connectionType ?? 'NETWORK',
      address:        addr ?? '',
      port:           port ?? '9100',
      station:        p.station ?? 'HOT_KITCHEN',
      paperWidth:     String(p.paperWidth ?? 80),
      isDefault:      p.isDefault ?? false,
      isActive:       p.isActive ?? true,
    });
    setModalOpen(true);
  }

  function closeModal() { setModalOpen(false); setEditing(null); setForm(EMPTY_FORM); }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      storeId:        STORE_ID,
      name:           form.name,
      connectionType: form.connectionType,
      address:        `${form.address}:${form.port}`,
      station:        form.station,
      paperWidth:     Number(form.paperWidth),
      isDefault:      form.isDefault,
      isActive:       form.isActive,
    };
    if (editing) updateMut.mutate({ id: editing.id, body });
    else createMut.mutate(body);
  }

  const isSaving = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Impresoras</h1>
          <p className="text-sm text-gray-500">{printers.length} impresoras configuradas</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> Añadir impresora
        </button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card animate-pulse h-36 bg-gray-100" />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {printers.map((p: any) => (
          <div key={p.id} className={`card flex flex-col gap-3 ${!p.isActive ? 'opacity-60' : ''}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  p.isActive ? 'bg-green-100' : 'bg-gray-100'
                }`}>
                  <Printer size={18} className={p.isActive ? 'text-green-700' : 'text-gray-400'} />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{p.name}</p>
                  <p className="text-xs text-gray-400 font-mono">{p.address}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => openEdit(p)} className="text-gray-400 hover:text-brand-primary p-1 transition-colors">
                  <Pencil size={14} />
                </button>
                <button onClick={() => setDeleteTarget(p)} className="text-gray-400 hover:text-red-500 p-1 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                {STATIONS.find((s) => s.value === p.station)?.label ?? p.station}
              </span>
              {p.isDefault && (
                <span className="bg-brand-primary/10 text-brand-primary px-2 py-0.5 rounded-full font-medium">
                  Principal
                </span>
              )}
              <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                {p.paperWidth ?? 80}mm
              </span>
            </div>

            <div className="mt-auto pt-2 border-t border-gray-100 flex items-center justify-between">
              {testResult[p.id] === 'ok' && (
                <span className="text-xs text-green-600 font-medium">✓ Impresión enviada</span>
              )}
              {testResult[p.id] === 'err' && (
                <span className="text-xs text-red-600 font-medium">✗ Error de conexión</span>
              )}
              {!testResult[p.id] && <span />}
              <button
                onClick={() => handleTest(p.id)}
                disabled={testResult[p.id] === 'loading'}
                className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-brand-primary transition-colors font-medium disabled:opacity-50"
              >
                <PlayCircle size={14} />
                {testResult[p.id] === 'loading' ? 'Enviando...' : 'Test'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Editar impresora' : 'Nueva impresora'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              placeholder="Ej: Cocina Caliente"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Dirección IP *</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-primary"
                placeholder="192.168.1.200"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Puerto</label>
              <input
                value={form.port}
                onChange={(e) => setForm((f) => ({ ...f, port: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-primary"
                placeholder="9100"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estación</label>
              <select
                value={form.station}
                onChange={(e) => setForm((f) => ({ ...f, station: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                {STATIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ancho papel</label>
              <select
                value={form.paperWidth}
                onChange={(e) => setForm((f) => ({ ...f, paperWidth: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                <option value="58">58 mm</option>
                <option value="80">80 mm</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isDefault}
                onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                className="w-4 h-4 accent-brand-primary" />
              <span className="text-sm text-gray-700">Impresora principal</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                className="w-4 h-4 accent-brand-primary" />
              <span className="text-sm text-gray-700">Activa</span>
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary text-sm">Cancelar</button>
            <button type="submit" disabled={isSaving} className="btn-primary text-sm">
              {isSaving ? 'Guardando...' : editing ? 'Guardar' : 'Añadir'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Eliminar impresora"
        description={`¿Eliminar "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
