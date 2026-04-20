'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';
import { Save, CheckCircle } from 'lucide-react';

const STORE_ID = 'store_main';

interface SettingField {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'textarea';
  placeholder?: string;
  section: string;
}

const FIELDS: SettingField[] = [
  // Store info
  { key: 'store_name',      label: 'Nombre del establecimiento', section: 'Información del establecimiento' },
  { key: 'store_address',   label: 'Dirección',    type: 'textarea', section: 'Información del establecimiento' },
  { key: 'store_phone',     label: 'Teléfono',     placeholder: '+34 000 000 000', section: 'Información del establecimiento' },
  { key: 'store_tax_id',    label: 'NIF / CIF',    placeholder: 'B12345678', section: 'Información del establecimiento' },
  // Receipt
  { key: 'receipt_footer',  label: 'Pie de ticket', type: 'textarea', placeholder: 'Gracias por su visita', section: 'Ticket' },
  { key: 'receipt_header',  label: 'Cabecera ticket', section: 'Ticket' },
  // Tax
  { key: 'iva_rate',        label: 'IVA reducido (%)', type: 'number', placeholder: '10', section: 'Fiscal' },
  { key: 'iva_full_rate',   label: 'IVA general (%)',  type: 'number', placeholder: '21', section: 'Fiscal' },
  // Operations
  { key: 'opening_time',    label: 'Horario apertura', placeholder: '10:00', section: 'Operaciones' },
  { key: 'closing_time',    label: 'Horario cierre',   placeholder: '23:00', section: 'Operaciones' },
  { key: 'currency',        label: 'Moneda',           placeholder: 'EUR',   section: 'Operaciones' },
  { key: 'timezone',        label: 'Zona horaria',     placeholder: 'Europe/Madrid', section: 'Operaciones' },
];

const SECTIONS = [...new Set(FIELDS.map((f) => f.section))];

export default function SettingsPage() {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () =>
      apiClient.get(`/settings?storeId=${STORE_ID}`).then((r) => r.data.data),
  });

  useEffect(() => {
    if (!data) return;
    const map: Record<string, string> = {};
    (Array.isArray(data) ? data : Object.entries(data).map(([key, value]) => ({ key, value }))).forEach(
      (s: any) => { map[s.key] = String(s.value ?? ''); },
    );
    setValues(map);
  }, [data]);

  const saveMut = useMutation({
    mutationFn: async (updates: Record<string, string>) => {
      await Promise.all(
        Object.entries(updates).map(([key, value]) =>
          apiClient.put(`/settings/${key}?storeId=${STORE_ID}`, { value }),
        ),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
  });

  function handleSave() {
    saveMut.mutate(values);
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Ajustes</h1>
        <div className="card h-40 flex items-center justify-center text-gray-400">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ajustes</h1>
          <p className="text-sm text-gray-500">Configuración del establecimiento</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saveMut.isPending}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          {saved ? (
            <>
              <CheckCircle size={16} /> Guardado
            </>
          ) : (
            <>
              <Save size={16} /> {saveMut.isPending ? 'Guardando...' : 'Guardar todo'}
            </>
          )}
        </button>
      </div>

      {SECTIONS.map((section) => {
        const sectionFields = FIELDS.filter((f) => f.section === section);
        return (
          <div key={section} className="card space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 border-b border-gray-100 pb-3">
              {section}
            </h2>
            {sectionFields.map((field) => (
              <div key={field.key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label}
                </label>
                {field.type === 'textarea' ? (
                  <textarea
                    rows={3}
                    value={values[field.key] ?? ''}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, [field.key]: e.target.value }))
                    }
                    placeholder={field.placeholder}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary resize-none"
                  />
                ) : (
                  <input
                    type={field.type ?? 'text'}
                    value={values[field.key] ?? ''}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, [field.key]: e.target.value }))
                    }
                    placeholder={field.placeholder}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  />
                )}
              </div>
            ))}
          </div>
        );
      })}

      {saveMut.isError && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-4 py-2">
          Error al guardar los ajustes. Inténtalo de nuevo.
        </p>
      )}
    </div>
  );
}
