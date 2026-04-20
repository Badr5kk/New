'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

export default function ModifiersPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['modifiers'],
    queryFn: () => apiClient.get('/modifiers/groups').then((r) => r.data.data),
  });

  const groups: any[] = data ?? [];
  const invalidate = () => qc.invalidateQueries({ queryKey: ['modifiers'] });

  // Group modal
  const [groupModal, setGroupModal] = useState(false);
  const [editGroup, setEditGroup] = useState<any>(null);
  const [groupForm, setGroupForm] = useState({ name: '', selectionType: 'SINGLE', min: '0', max: '1' });

  // Option modal
  const [optionModal, setOptionModal] = useState(false);
  const [optionGroupId, setOptionGroupId] = useState('');
  const [editOption, setEditOption] = useState<any>(null);
  const [optionForm, setOptionForm] = useState({ name: '', priceModifier: '0', isAvailable: true });

  // Delete
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<any>(null);
  const [deleteOptionTarget, setDeleteOptionTarget] = useState<{ groupId: string; option: any } | null>(null);

  // Expanded groups
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const createGroupMut = useMutation({
    mutationFn: (body: any) => apiClient.post('/modifiers/groups', body),
    onSuccess: () => { invalidate(); setGroupModal(false); },
  });

  const updateGroupMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) =>
      apiClient.patch(`/modifiers/groups/${id}`, body),
    onSuccess: () => { invalidate(); setGroupModal(false); },
  });

  const deleteGroupMut = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/modifiers/groups/${id}`),
    onSuccess: () => { invalidate(); setDeleteGroupTarget(null); },
  });

  const createOptionMut = useMutation({
    mutationFn: ({ groupId, body }: { groupId: string; body: any }) =>
      apiClient.post(`/modifiers/groups/${groupId}/options`, body),
    onSuccess: () => { invalidate(); setOptionModal(false); },
  });

  const updateOptionMut = useMutation({
    mutationFn: ({ groupId, id, body }: { groupId: string; id: string; body: any }) =>
      apiClient.patch(`/modifiers/groups/${groupId}/options/${id}`, body),
    onSuccess: () => { invalidate(); setOptionModal(false); },
  });

  const deleteOptionMut = useMutation({
    mutationFn: ({ groupId, id }: { groupId: string; id: string }) =>
      apiClient.delete(`/modifiers/groups/${groupId}/options/${id}`),
    onSuccess: () => { invalidate(); setDeleteOptionTarget(null); },
  });

  function openCreateGroup() {
    setEditGroup(null);
    setGroupForm({ name: '', selectionType: 'SINGLE', min: '0', max: '1' });
    setGroupModal(true);
  }

  function openEditGroup(g: any) {
    setEditGroup(g);
    setGroupForm({
      name: g.name,
      selectionType: g.selectionType,
      min: String(g.min ?? 0),
      max: String(g.max ?? 1),
    });
    setGroupModal(true);
  }

  function handleGroupSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...groupForm, min: Number(groupForm.min), max: Number(groupForm.max) };
    if (editGroup) updateGroupMut.mutate({ id: editGroup.id, body });
    else createGroupMut.mutate(body);
  }

  function openCreateOption(groupId: string) {
    setOptionGroupId(groupId);
    setEditOption(null);
    setOptionForm({ name: '', priceModifier: '0', isAvailable: true });
    setOptionModal(true);
  }

  function openEditOption(groupId: string, opt: any) {
    setOptionGroupId(groupId);
    setEditOption(opt);
    setOptionForm({
      name: opt.name,
      priceModifier: String(opt.priceModifier ?? 0),
      isAvailable: opt.isAvailable ?? true,
    });
    setOptionModal(true);
  }

  function handleOptionSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...optionForm, priceModifier: parseFloat(optionForm.priceModifier) || 0 };
    if (editOption) updateOptionMut.mutate({ groupId: optionGroupId, id: editOption.id, body });
    else createOptionMut.mutate({ groupId: optionGroupId, body });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Modificadores</h1>
          <p className="text-sm text-gray-500">{groups.length} grupos</p>
        </div>
        <button onClick={openCreateGroup} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> Nuevo grupo
        </button>
      </div>

      {isLoading && (
        <div className="card h-32 flex items-center justify-center text-gray-400">Cargando...</div>
      )}

      <div className="space-y-3">
        {groups.map((g: any) => (
          <div key={g.id} className="card p-0 overflow-hidden">
            {/* Group header */}
            <div className="flex items-center gap-3 px-5 py-4">
              <button
                onClick={() => setExpanded((ex) => ({ ...ex, [g.id]: !ex[g.id] }))}
                className="text-gray-400 hover:text-gray-700 transition-colors"
              >
                {expanded[g.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
              <div className="flex-1">
                <span className="font-semibold text-gray-900">{g.name}</span>
                <span className="ml-3 text-xs text-gray-400">
                  {g.selectionType === 'SINGLE' ? 'Selección única' : 'Múltiple'} · min {g.min ?? 0}, max {g.max ?? 1}
                </span>
              </div>
              <div className="text-xs text-gray-400">{g.options?.length ?? 0} opciones</div>
              <button
                onClick={() => openCreateOption(g.id)}
                className="text-brand-primary hover:underline text-xs font-medium"
              >
                + Opción
              </button>
              <button onClick={() => openEditGroup(g)} className="text-gray-400 hover:text-brand-primary transition-colors">
                <Pencil size={14} />
              </button>
              <button onClick={() => setDeleteGroupTarget(g)} className="text-gray-400 hover:text-red-500 transition-colors">
                <Trash2 size={14} />
              </button>
            </div>

            {/* Options */}
            {expanded[g.id] && g.options?.length > 0 && (
              <div className="border-t border-gray-100">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-2 text-left text-xs font-semibold text-gray-500">Opción</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500">+Precio</th>
                      <th className="px-4 py-2 text-center text-xs font-semibold text-gray-500">Disponible</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {g.options.map((opt: any) => (
                      <tr key={opt.id} className="hover:bg-gray-50">
                        <td className="px-6 py-2.5 font-medium text-gray-800">{opt.name}</td>
                        <td className="px-4 py-2.5 text-right text-gray-600">
                          {Number(opt.priceModifier ?? 0) > 0
                            ? `+${Number(opt.priceModifier).toFixed(2)} €`
                            : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            opt.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {opt.isAvailable ? 'Sí' : 'No'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openEditOption(g.id, opt)} className="text-gray-400 hover:text-brand-primary">
                              <Pencil size={13} />
                            </button>
                            <button onClick={() => setDeleteOptionTarget({ groupId: g.id, option: opt })} className="text-gray-400 hover:text-red-500">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Group modal */}
      <Modal
        open={groupModal}
        onClose={() => setGroupModal(false)}
        title={editGroup ? 'Editar grupo' : 'Nuevo grupo de modificadores'}
        size="sm"
      >
        <form onSubmit={handleGroupSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <input
              required
              value={groupForm.name}
              onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              placeholder="Ej: Elige tu salsa"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
            <select
              value={groupForm.selectionType}
              onChange={(e) => setGroupForm((f) => ({ ...f, selectionType: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              <option value="SINGLE">Selección única</option>
              <option value="MULTIPLE">Múltiple</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mín.</label>
              <input
                type="number" min="0"
                value={groupForm.min}
                onChange={(e) => setGroupForm((f) => ({ ...f, min: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Máx.</label>
              <input
                type="number" min="1"
                value={groupForm.max}
                onChange={(e) => setGroupForm((f) => ({ ...f, max: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={() => setGroupModal(false)} className="btn-secondary text-sm">Cancelar</button>
            <button type="submit" className="btn-primary text-sm">
              {editGroup ? 'Guardar' : 'Crear grupo'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Option modal */}
      <Modal
        open={optionModal}
        onClose={() => setOptionModal(false)}
        title={editOption ? 'Editar opción' : 'Nueva opción'}
        size="sm"
      >
        <form onSubmit={handleOptionSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <input
              required
              value={optionForm.name}
              onChange={(e) => setOptionForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              placeholder="Ej: Salsa Verde"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Precio adicional (€)</label>
            <input
              type="number" min="0" step="0.01"
              value={optionForm.priceModifier}
              onChange={(e) => setOptionForm((f) => ({ ...f, priceModifier: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={optionForm.isAvailable}
              onChange={(e) => setOptionForm((f) => ({ ...f, isAvailable: e.target.checked }))}
              className="w-4 h-4 accent-brand-primary"
            />
            <span className="text-sm text-gray-700">Disponible</span>
          </label>
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={() => setOptionModal(false)} className="btn-secondary text-sm">Cancelar</button>
            <button type="submit" className="btn-primary text-sm">
              {editOption ? 'Guardar' : 'Añadir opción'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteGroupTarget}
        onClose={() => setDeleteGroupTarget(null)}
        onConfirm={() => deleteGroupTarget && deleteGroupMut.mutate(deleteGroupTarget.id)}
        loading={deleteGroupMut.isPending}
        title="Eliminar grupo"
        description={`¿Eliminar "${deleteGroupTarget?.name}" y todas sus opciones?`}
      />
      <ConfirmDialog
        open={!!deleteOptionTarget}
        onClose={() => setDeleteOptionTarget(null)}
        onConfirm={() =>
          deleteOptionTarget &&
          deleteOptionMut.mutate({ groupId: deleteOptionTarget.groupId, id: deleteOptionTarget.option.id })
        }
        loading={deleteOptionMut.isPending}
        title="Eliminar opción"
        description={`¿Eliminar la opción "${deleteOptionTarget?.option?.name}"?`}
      />
    </div>
  );
}
