'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Pencil, Trash2, Layers } from 'lucide-react';

export default function MenusPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['menus'],
    queryFn: () => apiClient.get('/menus').then((r) => r.data.data),
  });

  const combos: any[] = data ?? [];
  const invalidate = () => qc.invalidateQueries({ queryKey: ['menus'] });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [form, setForm] = useState({
    name: '', slug: '', description: '', price: '', comboPrice: '',
    isAvailable: true, isKioskVisible: true,
  });

  const createMut = useMutation({
    mutationFn: (body: any) => apiClient.post('/menus', body),
    onSuccess: () => { invalidate(); closeModal(); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) => apiClient.patch(`/menus/${id}`, body),
    onSuccess: () => { invalidate(); closeModal(); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/menus/${id}`),
    onSuccess: () => { invalidate(); setDeleteTarget(null); },
  });

  function openCreate() {
    setEditing(null);
    setForm({ name: '', slug: '', description: '', price: '', comboPrice: '', isAvailable: true, isKioskVisible: true });
    setModalOpen(true);
  }

  function openEdit(combo: any) {
    setEditing(combo);
    setForm({
      name:           combo.name,
      slug:           combo.slug ?? '',
      description:    combo.description ?? '',
      price:          String(combo.price ?? ''),
      comboPrice:     String(combo.comboPrice ?? ''),
      isAvailable:    combo.isAvailable ?? true,
      isKioskVisible: combo.isKioskVisible ?? true,
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      ...form,
      price:      parseFloat(form.price) || 0,
      comboPrice: parseFloat(form.comboPrice) || undefined,
    };
    if (editing) updateMut.mutate({ id: editing.id, body });
    else createMut.mutate(body);
  }

  const isSaving = createMut.isPending || updateMut.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Menús / Combos</h1>
          <p className="text-sm text-gray-500">{combos.length} combos</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> Nuevo combo
        </button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card animate-pulse h-32 bg-gray-100" />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {combos.map((combo: any) => (
          <div key={combo.id} className="card flex flex-col gap-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-secondary/15 flex items-center justify-center flex-shrink-0">
                  <Layers size={18} className="text-brand-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 leading-tight">{combo.name}</h3>
                  <p className="text-xs text-gray-400 font-mono">{combo.slug}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => openEdit(combo)} className="text-gray-400 hover:text-brand-primary transition-colors p-1">
                  <Pencil size={14} />
                </button>
                <button onClick={() => setDeleteTarget(combo)} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {combo.description && (
              <p className="text-xs text-gray-500 line-clamp-2">{combo.description}</p>
            )}

            <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-100">
              <div>
                <span className="text-lg font-bold text-gray-900">
                  {Number(combo.price ?? 0).toFixed(2)} €
                </span>
                {combo.comboPrice && (
                  <span className="text-xs text-gray-400 ml-2">
                    combo {Number(combo.comboPrice).toFixed(2)} €
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  combo.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {combo.isAvailable ? 'Disponible' : 'No disp.'}
                </span>
                {combo.items?.length > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
                    {combo.items.length} ítems
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Editar combo' : 'Nuevo combo / menú'}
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
              placeholder="Ej: Menú Crispy"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
            <input
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Precio (€) *</label>
              <input
                required type="number" min="0" step="0.01"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Precio combo (€)</label>
              <input
                type="number" min="0" step="0.01"
                value={form.comboPrice}
                onChange={(e) => setForm((f) => ({ ...f, comboPrice: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isAvailable}
                onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))}
                className="w-4 h-4 accent-brand-primary" />
              <span className="text-sm text-gray-700">Disponible</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isKioskVisible}
                onChange={(e) => setForm((f) => ({ ...f, isKioskVisible: e.target.checked }))}
                className="w-4 h-4 accent-brand-primary" />
              <span className="text-sm text-gray-700">Visible en kiosk</span>
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary text-sm">Cancelar</button>
            <button type="submit" disabled={isSaving} className="btn-primary text-sm">
              {isSaving ? 'Guardando...' : editing ? 'Guardar' : 'Crear combo'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Eliminar combo"
        description={`¿Eliminar "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
