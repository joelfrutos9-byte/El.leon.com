
import React from 'react';
import {
  Home,
  ShoppingBag,
  Tv,
  UserRound
} from 'lucide-react';

export default function MobileNavigation({
  activeTab,
  onSelectTab,
  session
}) {
  const items = [
    {
      id: 'inicio',
      label: 'Inicio',
      icon: Home
    },
    {
      id: 'store',
      label: 'Tienda',
      icon: ShoppingBag
    },
    {
      id: 'contenido',
      label: 'Contenido',
      icon: Tv
    },
    {
      id: session ? 'espacio' : 'ingresar',
      label: session ? 'Mi espacio' : 'Ingresar',
      icon: UserRound
    }
  ];

  return (
    <nav className="mobile-bottom-nav">
      {items.map((item) => {
        const Icon = item.icon;
        const selected = activeTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.id === 'ingresar') {
                onSelectTab('ingresar');
              } else {
                onSelectTab(item.id);
              }
            }}
            className={`mobile-nav-item ${
              selected ? 'active' : ''
            }`}
          >
            <Icon size={21} strokeWidth={selected ? 2.5 : 2} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
