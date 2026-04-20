'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react';
import { toast } from '@/lib/toast';

const KITCHEN_STATIONS = [
  { value: 'HOT_KITCHEN', label: 'Cocina caliente' },
  { value: 'SIDES',       label: 'Complementos' },
  { value: 'DRINKS',      label: 'Bebidas' },
  { value: 'DESSERTS',    label: 'Postres' },
  { value: 'NO_PRINT',    label: 'Sin ticket (caja)' },
];

const EMPTY_FORM = {
  name: '', slug: '', description: '', categoryId: '',
  basePrice: '', taxClassId: '', kitchenStation: 'HOT_KITCHEN',
  isAvailable: true, isKioskVisible: true,
};

export default function ProductsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: catalogData, isLoading } = useQuery({
    queryKey: ['catalog'],
    queryFn: () => apiClient.get('/catalog').then((r) => r.data.data),
  });

  const { data: taxData } = useQuery({
    queryKey: ['catalog', 'taxClasses'],
    queryFn: () => apiClient.get('/catalog/tax-classes').then((r) => r.data.data).catch(() => []),
  });

  const categories: any[] = catalogData?.categories ?? [];
  const taxClasses: any[]  = taxData ?? [];

  const allProducts = useMemo(() => {
    return categories.flatMap((c: any) =>
      (c.products ?? []).map((p: any) => ({ ...p, categoryName: c.name })),
    );
  }, [categories]);

  const filtered = useMemo(() => {
    return allProducts.filter((p) => {
      const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
      const matchCat    = !catFilter || p.categoryId === catFilter;
      return matchSearch && matchCat;
    });
  }, [allProducts, search, catFilter]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['catalog'] });
    qc.invalidateQueries({ queryKey: ['catalog', 'categories'] });
  };

  const createMut = useMutation({
    mutationFn: (body: any) => apiClient.post('/catalog/products', body),
    onSuccess: () => { invalidate(); closeModal(); toast.success('Producto creado'); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) =>
      apiClient.patch(`/catalog/products/${id}`, body),
    onSuccess: () => { invalidate(); closeModal(); toast.success('Producto actualizado'); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/catalog/products/${id}`),
    onSuccess: () => { invalidate(); setDeleteTarget(null); toast.success('Producto eliminado'); },
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      apiClient.patch(`/catalog/products/${id}`, { isAvailable }),
    onSuccess: invalidate,
  });

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: catFilter });
    setModalOpen(true);
  }

  function openEdit(p: any) {
    setEditing(p);
    setForm({
      name:           p.name,
      slug:           p.slug,
      description:    p.description ?? '',
      categoryId:     p.categoryId,
      basePrice:      String(p.basePrice),
      taxClassId:     p.taxClassId ?? '',
      kitchenStation: p.kitchenStation ?? 'HOT_KITCHEN',
      isAvailable:    p.isAvailable ?? true,
      isKioskVisible: p.isKioskVisible ?? true,
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      ...form,
      basePrice: parseFloat(form.basePrice) || 0,
      taxClassId: form.taxClassId || undefined,
    };
    if (editing) updateMut.mutate({ id: editing.id, body });
    else createMut.mutate(body);
  }

  function handleNameChange(name: string) {
    setForm((f) => ({
      ...f,
      name,
      slug: f.slug || name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
    }));
  }

  const isSaving = createMut.isPending || updateMut.isPending;
  const saveError = (createMut.error || updateMut.error) as any;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
          <p className="text-sm text-gray-500">{allProducts.length} productos en catálogo</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> Nuevo producto
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto..."
            className="pl-9 border border-gray-200 rounded-lg px-3 py-2 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Producto</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Categoría</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Estación</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Precio</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Disponible</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {isLoading && (
              <tr><td colSpan={6} className="py-8 text-center text-gray-400">Cargando...</td></tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr><td colSpan={6} className="py-8 text-center text-gray-400">Sin resultados</td></tr>
            )}
            {filtered.map((p: any) => (
              <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                      <Package size={14} className="text-brand-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{p.name}</p>
                      <p className="text-xs text-gray-400 font-mono">{p.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{p.categoryName}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">
                  {KITCHEN_STATIONS.find((s) => s.value === p.kitchenStation)?.label ?? p.kitchenStation}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">
                  {Number(p.basePrice).toFixed(2)} €
                </td>
                <td className="px-4 py-3 text-center">
                  <button
                    onClick={() => toggleMut.mutate({ id: p.id, isAvailable: !p.isAvailable })}
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
                      p.isAvailable
                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {p.isAvailable ? 'Sí' : 'No'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(p)} className="text-gray-400 hover:text-brand-primary transition-colors">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => setDeleteTarget(p)} className="text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input
                required
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slug *</label>
              <input
                required
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Categoría *</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                <option value="">Seleccionar...</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Precio base (€) *</label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={form.basePrice}
                onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estación de cocina</label>
              <select
                value={form.kitchenStation}
                onChange={(e) => setForm((f) => ({ ...f, kitchenStation: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                {KITCHEN_STATIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Clase IVA</label>
              <select
                value={form.taxClassId}
                onChange={(e) => setForm((f) => ({ ...f, taxClassId: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                <option value="">Sin asignar</option>
                {taxClasses.map((t: any) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.rate}%)</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))}
                className="w-4 h-4 accent-brand-primary"
              />
              <span className="text-sm font-medium text-gray-700">Disponible</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isKioskVisible}
                onChange={(e) => setForm((f) => ({ ...f, isKioskVisible: e.target.checked }))}
                className="w-4 h-4 accent-brand-primary"
              />
              <span className="text-sm font-medium text-gray-700">Visible en kiosk</span>
            </label>
          </div>

          {saveError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {saveError?.response?.data?.message ?? 'Error al guardar'}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary text-sm">Cancelar</button>
            <button type="submit" disabled={isSaving} className="btn-primary text-sm">
              {isSaving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Eliminar producto"
        description={`¿Eliminar "${deleteTarget?.name}"? Esta acción no se puede deshacer.`}
      />
    </div>
  );
}
