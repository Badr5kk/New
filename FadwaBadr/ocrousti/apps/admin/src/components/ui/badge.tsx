interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple';
  className?: string;
}

const variants = {
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  danger:  'bg-red-100 text-red-700',
  info:    'bg-blue-100 text-blue-800',
  neutral: 'bg-gray-100 text-gray-600',
  purple:  'bg-purple-100 text-purple-700',
};

export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export const ORDER_STATUS_VARIANT: Record<string, BadgeProps['variant']> = {
  PENDING:             'warning',
  AWAITING_VALIDATION: 'purple',
  PAID:                'info',
  IN_KITCHEN:          'warning',
  READY:               'success',
  DELIVERED:           'neutral',
  CANCELLED:           'danger',
  REFUNDED:            'danger',
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING:             'Pendiente',
  AWAITING_VALIDATION: 'Validar',
  PAID:                'Pagado',
  IN_KITCHEN:          'En cocina',
  READY:               'Listo',
  DELIVERED:           'Entregado',
  CANCELLED:           'Cancelado',
  REFUNDED:            'Reembolsado',
};
