'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Pencil, UserX, ShieldCheck, User } from 'lucide-react';
import { toast } from '@/lib/toast';
import dayjs from 'dayjs';

const STORE_ID = 'store_main';

const ROLES = [
  { value: 'SUPER_ADMIN',   label: 'Super Admin',   color: 'bg-red-100 text-red-800' },
  { value: 'STORE_MANAGER', label: 'Manager',        color: 'bg-blue-100 text-blue-800' },
  { value: 'CASHIER',       label: 'Cajero',         color: 'bg-green-100 text-green-800' },
  { value: 'KIOSK',         label: 'Kiosk',          color: 'bg-gray-100 text-gray-600' },
];

const EMPTY_FORM = { name: '', email: '', password: '', role: 'CASHIER', pin: '', storeId: STORE_ID };

export default function UsersPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen]     = useState(false);
  const [editing, setEditing]         = useState<any>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<any>(null);
  const [form, setForm]               = useState(EMPTY_FORM);

  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiClient.get(`/users?storeId=${STORE_ID}`).then((r) => r.data.data),
  });

  const users: any[] = data ?? [];
  const invalidate = () => qc.invalidateQueries({ queryKey: ['users'] });

  const createMut = useMutation({
    mutationFn: (body: any) => apiClient.post('/users', body),
    onSuccess: () => { invalidate(); closeModal(); toast.success('Usuario creado'); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) =>
      apiClient.patch(`/users/${id}`, body),
    onSuccess: () => { invalidate(); closeModal(); toast.success('Usuario actualizado'); },
  });

  const deactivateMut = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/users/${id}`),
    onSuccess: () => { invalidate(); setDeactivateTarget(null); toast.success('Usuario desactivado'); },
  });

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(u: any) {
    setEditing(u);
    setForm({
      name:     u.name,
      email:    u.email,
      password: '',
      role:     u.role,
      pin:      u.pin ?? '',
      storeId:  u.storeId ?? STORE_ID,
    });
    setModalOpen(true);
  }

  function closeModal() { setModalOpen(false); setEditing(null); setForm(EMPTY_FORM); }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body: any = { name: form.name, email: form.email, role: form.role, storeId: form.storeId };
    if (form.password) body.password = form.password;
    if (form.pin) body.pin = form.pin;
    if (editing) updateMut.mutate({ id: editing.id, body });
    else createMut.mutate(body);
  }

  const isSaving = createMut.isPending || updateMut.isPending;
  const saveError = (createMut.error || updateMut.error) as any;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuarios</h1>
          <p className="text-sm text-gray-500">{users.filter((u) => u.isActive !== false).length} usuarios activos</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> Nuevo usuario
        </button>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Usuario</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Rol</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Último acceso</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Estado</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {isLoading && (
              <tr><td colSpan={5} className="py-8 text-center text-gray-400">Cargando...</td></tr>
            )}
            {users.map((u: any) => {
              const role = ROLES.find((r) => r.value === u.role);
              return (
                <tr key={u.id} className={`hover:bg-gray-50 transition-colors ${u.isActive === false ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold text-sm">
                        {u.name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${role?.color ?? 'bg-gray-100 text-gray-600'}`}>
                      {u.role === 'SUPER_ADMIN' ? <ShieldCheck size={11} /> : <User size={11} />}
                      {role?.label ?? u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {u.lastLoginAt ? dayjs(u.lastLoginAt).format('DD/MM/YYYY HH:mm') : 'Nunca'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      u.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {u.isActive !== false ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(u)} className="text-gray-400 hover:text-brand-primary transition-colors">
                        <Pencil size={14} />
                      </button>
                      {u.isActive !== false && (
                        <button onClick={() => setDeactivateTarget(u)} className="text-gray-400 hover:text-red-500 transition-colors" title="Desactivar">
                          <UserX size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Editar usuario' : 'Nuevo usuario'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input
              required type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contraseña {editing ? '(dejar vacío para no cambiar)' : '*'}
            </label>
            <input
              type="password"
              required={!editing}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              placeholder="••••••••"
              minLength={8}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rol *</label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                {ROLES.filter((r) => r.value !== 'KIOSK').map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PIN (4 dígitos)</label>
              <input
                type="text"
                maxLength={4}
                pattern="[0-9]{4}"
                value={form.pin}
                onChange={(e) => setForm((f) => ({ ...f, pin: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-primary"
                placeholder="1234"
              />
            </div>
          </div>

          {saveError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {saveError?.response?.data?.message ?? 'Error al guardar'}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary text-sm">Cancelar</button>
            <button type="submit" disabled={isSaving} className="btn-primary text-sm">
              {isSaving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={() => deactivateTarget && deactivateMut.mutate(deactivateTarget.id)}
        loading={deactivateMut.isPending}
        title="Desactivar usuario"
        description={`¿Desactivar a "${deactivateTarget?.name}"? El usuario no podrá iniciar sesión.`}
        confirmLabel="Desactivar"
      />
    </div>
  );
}
