'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, ShoppingCart, Package, Layers, Settings,
  Users, BarChart2, Printer, Clock, FileText, Sliders,
  BookOpen, Receipt, ChevronDown, ChevronRight,
} from 'lucide-react';
import { useState } from 'react';

interface NavItem {
  href?: string;
  icon: React.ElementType;
  label: string;
  children?: { href: string; label: string }[];
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/orders',    icon: ShoppingCart,    label: 'Pedidos' },
  { href: '/receipts',  icon: Receipt,         label: 'Tickets' },
  {
    icon: Package,
    label: 'Catálogo',
    children: [
      { href: '/catalog/categories', label: 'Categorías' },
      { href: '/catalog/products',   label: 'Productos' },
      { href: '/catalog/modifiers',  label: 'Modificadores' },
      { href: '/catalog/menus',      label: 'Menús / Combos' },
    ],
  },
  { href: '/reports',  icon: BarChart2,  label: 'Informes' },
  { href: '/shifts',   icon: Clock,      label: 'Turnos' },
  { href: '/printers', icon: Printer,    label: 'Impresoras' },
  { href: '/users',    icon: Users,      label: 'Usuarios' },
  { href: '/settings', icon: Settings,   label: 'Ajustes' },
];

function NavGroup({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const isChildActive = item.children?.some((c) => pathname.startsWith(c.href)) ?? false;
  const [open, setOpen] = useState(isChildActive);
  const Icon = item.icon;

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isChildActive ? 'text-white bg-gray-800' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
        }`}
      >
        <Icon size={16} />
        <span className="flex-1 text-left">{item.label}</span>
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {open && item.children && (
        <div className="ml-7 mt-1 space-y-1">
          {item.children.map((child) => {
            const active = pathname.startsWith(child.href);
            return (
              <Link
                key={child.href}
                href={child.href}
                className={`block px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  active
                    ? 'bg-brand-primary text-white font-medium'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                {child.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col h-full flex-shrink-0">
      <div className="px-5 py-4 border-b border-gray-700">
        <h1 className="text-lg font-bold text-brand-primary font-display tracking-wide">
          O&apos;CROUSTI
        </h1>
        <p className="text-gray-400 text-xs mt-0.5">Administración</p>
      </div>

      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          if (item.children) return <NavGroup key={item.label} item={item} />;
          const isActive = item.href ? pathname.startsWith(item.href) : false;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href!}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-primary text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">v1.0.0 MVP</p>
      </div>
    </aside>
  );
}
