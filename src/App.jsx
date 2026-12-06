import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ShoppingBag,
  MessageCircle,
  Instagram,
  Tv,
  Video,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  Send,
  User,
  Home,
  LogOut,
  Truck,
  ExternalLink,
  Check,
  Youtube,
  Copy,
  Trash2,
  Lock
} from 'lucide-react';

import { supabase } from './supabaseClient';
import Admin from './Admin';
import MiEspacio from './MiEspacio';
import AuthModal from './componentes/AuthModal';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

const formatCurrency = (val) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(Number(val) || 0);

const getEmbedYoutubeUrl = (url) => {
  if (!url) return null;
  if (url.includes('youtube.com/embed/')) return url;

  const regExp =
    /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);

  return match && match[2] && match[2].length === 11
    ? `https://www.youtube.com/embed/${match[2]}`
    : null;
};

const CONTACT_DATA = {
  whatsappNumber: '5493425236731',
  instagramUrl: 'https://instagram.com/joelbox_',
  youtubeUrl: 'https://youtube.com/@joel.frutosok?si=wopuwS8XylpehGhn',
  payment: {
    alias: 'joelboxeador',
    titular: 'Joel Frutos',
    banco: 'Banco Galicia'
  }
};

const DEFAULT_PRODUCTS = [
  {
    id: 'original-01',
    name: 'REMERA EL LEÓN — LÍNEA ORIGINAL',
    tagline: 'LA PIEL PERMANENTE DE LA MARCA',
    line: 'LÍNEA ORIGINAL',
    price: 34900,
    deposit: 20000,
    balance: 14900,
    images: ['/1785149020942.png'],
    badge: 'LÍNEA PERMANENTE',
    badgeColor: 'bg-[#FFD400] text-black font-black border-[#FFD400]',
    description:
      'Corte oversize urbano cotidiano. Algodón pesado de alta resistencia. Representa la identidad viva de El León.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL']
  }
];

export default function App() {
  // Navegación
  const [activeTab, setActiveTab] = useState('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [storeSubTab, setStoreSubTab] = useState('catalogo');
  const [contentCategory, setContentCategory] = useState('Todos');
  // Tienda y preventa
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSizes, setSelectedSizes] = useState({});
  const [activeImageIndexes, setActiveImageIndexes] = useState({});
  const [checkoutStep, setCheckoutStep] = useState('catalogo');
  const [copiedAlias, setCopiedAlias] = useState(false);

  const [buyerForm, setBuyerForm] = useState({
    nombre: '',
    apellido: '',
    dni: '',
    telefono: '',
    localidad: 'Santo Tomé / Santa Fe'
  });

  // Supabase y autenticación
  const [dbProducts, setDbProducts] = useState([]);
  const [dbPosts, setDbPosts] = useState([]);
  const [cargandoDb, setCargandoDb] = useState(true);
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState('alumno');
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const isAdminUser =
    Boolean(session) &&
    userRole === 'profesor' &&
    session.user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

   // Productos disponibles
const productsList = useMemo(
  () => (dbProducts.length > 0 ? dbProducts : DEFAULT_PRODUCTS),
  [dbProducts]
);

// Categorías automáticas de Contenido
const contentCategories = useMemo(
  () => [
    'Todos',
    ...new Set(
      dbPosts
        .map((post) => post.category)
        .filter(Boolean)
    )
  ],
  [dbPosts]
);

// Publicaciones según la categoría seleccionada
const visibleContentPosts = useMemo(
  () =>
    contentCategory === 'Todos'
      ? dbPosts
      : dbPosts.filter(
          (post) => post.category === contentCategory
        ),
  [dbPosts, contentCategory]
);

  // Perfil del usuario
  const fetchUserProfile = useCallback(async (currentSession) => {
    const userEmail = currentSession?.user?.email?.toLowerCase();

    if (userEmail === ADMIN_EMAIL.toLowerCase()) {
      setUserRole('profesor');
    } else {
      setUserRole('alumno');
    }
  }, []);

  // Carga de publicaciones y productos
  const fetchDatabaseData = useCallback(async () => {
    setCargandoDb(true);

    try {
      const [postsResult, productsResult] = await Promise.all([
        supabase
          .from('posts')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false })
      ]);

      if (postsResult.error) throw postsResult.error;
      if (productsResult.error) throw productsResult.error;

      setDbPosts(postsResult.data || []);
      setDbProducts(productsResult.data || []);
    } catch (err) {
      console.error('Error cargando datos:', err.message);
    } finally {
      setCargandoDb(false);
    }
  }, []);

  // Sesión inicial y cambios de autenticación
  useEffect(() => {
    let mounted = true;

    const initializeSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error('Error obteniendo sesión:', error.message);
        return;
      }

      if (!mounted) return;

      setSession(data.session);

      if (data.session) {
        await fetchUserProfile(data.session);
      }
    };

    initializeSession();
    fetchDatabaseData();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;

      setSession(newSession);

      if (newSession) {
        fetchUserProfile(newSession);
      } else {
        setUserRole('alumno');
        setActiveTab((current) =>
          ['admin', 'espacio'].includes(current) ? 'inicio' : current
        );
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchDatabaseData, fetchUserProfile]);

  // Navegación
  const handleSelectTab = (id) => {
    if (id === 'espacio' && !session) {
      setIsAuthOpen(true);
      return;
    }

    if (id === 'admin' && !isAdminUser) {
      setIsAuthOpen(true);
      return;
    }

    setActiveTab(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogoClick = () => {
    setActiveTab('inicio');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert('No se pudo cerrar la sesión: ' + error.message);
      return;
    }

    setActiveTab('inicio');
    setUserRole('alumno');
  }, []);

  // Selección de talle e imágenes
  const handleSelectSize = (productId, size) => {
    setSelectedSizes((prev) => ({
      ...prev,
      [productId]: size
    }));
  };

  const handleSelectImageIndex = (productId, index) => {
    setActiveImageIndexes((prev) => ({
      ...prev,
      [productId]: index
    }));
  };

  // Inicio de reserva
  const handleStartReservation = (product) => {
    if (!selectedSizes[product.id]) {
      alert('Por favor elegí un talle antes de continuar con la reserva.');
      return;
    }

    setSelectedProduct(product);
    setCheckoutStep('formulario');
  };

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_DATA.payment.alias);
      setCopiedAlias(true);
      setTimeout(() => setCopiedAlias(false), 2500);
    } catch {
      alert('No se pudo copiar el alias.');
    }
  };

  // Eliminar producto: solo administrador autorizado
  const handleDeleteProduct = async (productId, productName) => {
    if (!isAdminUser) {
      alert('No tenés permisos para realizar esta acción.');
      return;
    }

    const confirmDelete = window.confirm(
      `¿Estás seguro de que querés eliminar "${productName}"?`
    );

    if (!confirmDelete) return;

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);

      if (error) throw error;

      setDbProducts((prev) => prev.filter((p) => p.id !== productId));
      alert('Producto eliminado correctamente.');
    } catch (err) {
      console.error('Error al borrar producto:', err.message);
      alert('No se pudo eliminar el producto: ' + err.message);
    }
  };

  // Enviar reserva por WhatsApp
  const handleSendReservationWhatsapp = (e) => {
    e.preventDefault();

    if (!selectedProduct) return;

    const { nombre, apellido, dni, telefono, localidad } = buyerForm;

    if (!nombre || !apellido || !dni || !telefono) {
      alert('Por favor completá todos los datos obligatorios.');
      return;
    }

    const size = selectedSizes[selectedProduct.id] || 'S';

    const lines = [
      '🦁 *NUEVA RESERVA PREVENTA — EL LEÓN*',
      '',
      `👤 *Cliente:* ${nombre} ${apellido}`,
      `🪪 *DNI:* ${dni}`,
      `📱 *WhatsApp:* ${telefono}`,
      `📍 *Zona/Entrega:* ${localidad}`,
      '',
      `📦 *Producto:* ${selectedProduct.name}`,
      `📏 *Talle:* ${size}`,
      '🔢 *Cantidad:* 1',
      '',
      `💰 *Precio Total:* ${formatCurrency(selectedProduct.price)}`,
      `💳 *Seña requerida:* ${formatCurrency(selectedProduct.deposit)}`,
      `💵 *Saldo contra entrega:* ${formatCurrency(selectedProduct.balance)}`,
      '',
      '🏷️ *Colección:* LÍNEA ORIGINAL',
      '',
      '¡Hola Joel! Te envío la reserva desde la app para que me confirmes la recepción de la seña.'
    ];

    const whatsappUrl = `https://wa.me/${CONTACT_DATA.whatsappNumber}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;

    window.open(whatsappUrl, '_blank');
    setCheckoutStep('transferencia');
  };

  // Navegación principal
  const navTabs = useMemo(
    () => [
      {
        id: 'inicio',
        label: 'EL LEÓN',
        sub: 'Boxeo • Entrenamiento • Camino',
        icon: User
      },
      {
        id: 'store',
        label: 'LEÓN STORE',
        sub: 'Indumentaria & Preventa',
        icon: ShoppingBag,
        badge: 'PREVENTA'
      },
      {
        id: 'contenido',
        label: 'SEGUÍ EL CAMINO',
        sub: 'Videos, Vlogs & Redes',
        icon: Tv
      },
      ...(session
        ? [
            {
              id: 'espacio',
              label: 'MI ESPACIO',
              sub: 'Entrenamiento & Progreso',
              icon: User
            }
          ]
        : []),
      ...(isAdminUser
        ? [
            {
              id: 'admin',
              label: 'PANEL CREADOR',
              sub: 'Gestión & Productos',
              icon: ShieldCheck,
              badge: 'ADMIN'
            }
          ]
        : [])
    ],
    [session, isAdminUser]
  );

  return (
    <div className="min-h-screen bg-black text-zinc-100 font-sans selection:bg-[#FFD400] selection:text-black pb-28 sm:pb-12">

      {/* HEADER PRINCIPAL */}
      <header className="sticky top-0 z-50 bg-black/95 backdrop-blur-md border-b border-zinc-800/80 px-4 py-3">
        <div className="max-w-5xl mx-auto flex justify-between items-center">

          <div
            className="flex items-center gap-2 cursor-pointer select-none"
            onClick={handleLogoClick}
            title="El León Boxeo - Inicio"
          >
            <span className="text-xl sm:text-2xl font-black tracking-tighter text-[#FFD400] uppercase font-mono">
              EL LEÓN
            </span>

            <span className="text-[9px] bg-zinc-900 text-zinc-400 font-bold px-2 py-0.5 rounded border border-zinc-800 uppercase tracking-widest hidden sm:inline">
              BOXEO & ENTRENAMIENTO
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={CONTACT_DATA.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 px-3 py-1.5 rounded-full transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-[#FFD400]" />
              <span className="hidden sm:inline">@joelbox_</span>
            </a>

            {session ? (
              <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1 rounded-xl">
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                    isAdminUser
                      ? 'bg-[#FFD400] text-black'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {isAdminUser ? 'Admin' : 'Usuario'}
                </span>

                <button
                  onClick={handleLogout}
                  className="p-1 text-zinc-400 hover:text-white"
                  title="Cerrar Sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAuthOpen(true)}
                className="bg-zinc-900 hover:bg-zinc-800 text-[#FFD400] font-bold border border-zinc-700/80 text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 uppercase"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ingresar</span>
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex items-center gap-1.5 bg-[#FFD400] hover:bg-yellow-400 text-black font-black px-3.5 py-1.5 rounded-xl text-xs uppercase tracking-wider transition-all"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">MENÚ</span>
            </button>
          </div>
        </div>

        {/* NAVEGACIÓN DESKTOP */}
        <div className="hidden sm:flex max-w-5xl mx-auto mt-2.5 items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {navTabs.map((item) => {
            const IconComponent = item.icon;
            const isSelected = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black uppercase whitespace-nowrap transition-all border ${
                  isSelected
                    ? 'bg-[#FFD400] text-black border-[#FFD400] shadow-md shadow-[#FFD400]/10'
                    : 'bg-zinc-900/90 text-zinc-400 border-zinc-800/90 hover:text-white hover:border-zinc-700'
                }`}
              >
                <IconComponent
                  className={`w-3.5 h-3.5 ${
                    isSelected ? 'text-black' : 'text-[#FFD400]'
                  }`}
                />

                <span>{item.label}</span>

                {item.badge && (
                  <span
                    className={`text-[8px] px-1.5 py-0.2 rounded font-mono ${
                      isSelected
                        ? 'bg-black text-[#FFD400]'
                        : 'bg-[#FFD400]/10 text-[#FFD400]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* MENÚ DESPLEGABLE */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex flex-col justify-between p-6 overflow-y-auto animate-fade-in">
          <div>
            <div className="flex justify-between items-center border-b border-zinc-800 pb-4 mb-6">
              <div>
                <span className="text-xl font-black text-[#FFD400] uppercase tracking-wider block">
                  EL LEÓN
                </span>
                <span className="text-xs text-zinc-400">
                  Boxeo • Entrenamiento • Camino
                </span>
              </div>

              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 bg-zinc-900 border border-zinc-700 rounded-full text-zinc-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {navTabs.map((item) => {
                const IconComponent = item.icon;
                const isSelected = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectTab(item.id)}
                    className={`flex items-center justify-between p-4 rounded-2xl text-left border transition-all ${
                      isSelected
                        ? 'bg-[#FFD400] text-black border-[#FFD400] font-bold'
                        : 'bg-zinc-950 text-zinc-200 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2.5 rounded-xl ${
                          isSelected
                            ? 'bg-black text-[#FFD400]'
                            : 'bg-zinc-900 text-[#FFD400]'
                        }`}
                      >
                        <IconComponent className="w-5 h-5" />
                      </div>

                      <div>
                        <span className="block text-sm font-black uppercase leading-tight">
                          {item.label}
                        </span>
                        <span
                          className={`text-[11px] block mt-0.5 ${
                            isSelected ? 'text-zinc-900' : 'text-zinc-400'
                          }`}
                        >
                          {item.sub}
                        </span>
                      </div>
                    </div>

                    <ChevronRight
                      className={`w-4 h-4 ${
                        isSelected ? 'text-black' : 'text-zinc-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-8 border-t border-zinc-900 text-center space-y-2">
            <p className="text-xs text-zinc-400">
              Joel Frutos / Joel Díaz • @joelbox_
            </p>
          </div>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 pt-6">
                {/* AVISO DE ADMINISTRADOR */}
        {isAdminUser && activeTab !== 'admin' && (
          <div className="mb-6 bg-[#FFD400]/10 border border-[#FFD400]/30 p-4 rounded-2xl flex justify-between items-center gap-3">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#FFD400] shrink-0" />
              <div>
                <h4 className="text-xs font-black text-[#FFD400] uppercase">
                  Modo Creador Activado
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Iniciaste sesión como {ADMIN_EMAIL}.
                </p>
              </div>
            </div>

            <button
              onClick={() => handleSelectTab('admin')}
              className="bg-[#FFD400] hover:bg-yellow-400 text-black text-xs font-black px-3 py-1.5 rounded-xl uppercase transition-all whitespace-nowrap"
            >
              Panel
            </button>
          </div>
        )}

        
        {/* 1. INICIO */}
        {activeTab === 'inicio' && (
          <div className="space-y-10 sm:space-y-14 animate-fade-in">

            {/* PRESENTACIÓN PRINCIPAL */}
            <section className="relative min-h-[520px] sm:min-h-[600px] flex items-end overflow-hidden rounded-[2rem] border border-zinc-800 bg-zinc-950">

              <img
                src="/E-576.jpg"
                alt="Joel El León"
                className="absolute inset-0 w-full h-full object-cover object-center grayscale opacity-60"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/10" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent" />

              <div className="relative z-10 w-full p-6 sm:p-12 space-y-6">

                <div className="inline-flex items-center gap-2 bg-[#FFD400] text-black px-3 py-1.5 rounded-full text-[10px] font-black tracking-[0.2em] uppercase">
                  <span className="w-1.5 h-1.5 bg-black rounded-full animate-pulse" />
                  BIENVENIDO A MI MUNDO
                </div>

                <div className="max-w-3xl space-y-3">
                  <p className="text-[#FFD400] font-black uppercase tracking-[0.25em] text-xs sm:text-sm">
                    SOY JOEL.
                  </p>

                  <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-white uppercase tracking-tighter leading-[0.95]">
                    ESTE ES
                    <br />
                    MI <span className="text-[#FFD400]">CAMINO.</span>
                  </h1>

                  <p className="text-zinc-300 text-sm sm:text-base leading-relaxed max-w-xl">
                    Boxeo, entrenamiento, proyectos y vida real.
                    Un chico normal intentando construir algo extraordinario.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">

                  <button
                    onClick={() => handleSelectTab('contenido')}
                    className="bg-[#FFD400] hover:bg-yellow-400 text-black font-black px-6 py-4 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 transition-all"
                  >
                    <Video className="w-4 h-4" />
                    CONOCÉ MI CAMINO
                  </button>

                  <button
                    onClick={() => handleSelectTab('store')}
                    className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white font-black px-6 py-4 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 transition-all"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#FFD400]" />
                    LEÓN STORE
                  </button>

                </div>
              </div>

              <div className="absolute top-5 right-5 hidden sm:block">
                <span className="text-white/40 font-black text-5xl tracking-tighter">
                  EL LEÓN
                </span>
              </div>
            </section>

            {/* IDENTIDAD */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="space-y-2">
                  <span className="text-[#FFD400] text-[10px] font-black tracking-[0.2em] uppercase">
                    UN POCO SOBRE MÍ
                  </span>

                  <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight leading-tight">
                    NO SOY SOLAMENTE
                    <span className="text-[#FFD400]"> BOXEO.</span>
                  </h2>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed">
                  Soy Joel. Entreno, compito, doy clases, trabajo y tengo
                  proyectos que quiero llevar adelante. No tengo todo resuelto
                  ni sé exactamente hasta dónde voy a llegar.
                </p>

                <p className="text-sm text-zinc-400 leading-relaxed">
                  Este espacio es para compartir ese recorrido. Lo bueno,
                  lo difícil, los entrenamientos, las ideas y todo lo que
                  sucede entre una cosa y otra.
                </p>

                <div className="pt-2">
                  <span className="text-white font-black italic text-lg">
                    «Un chico normal viviendo una vida de superhéroe».
                  </span>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 min-h-[280px]">
                <img
                  src="/E-576.jpg"
                  alt="El camino de Joel"
                  className="absolute inset-0 w-full h-full object-cover object-center grayscale opacity-35"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

                <div className="relative z-10 p-6 sm:p-8 h-full min-h-[280px] flex flex-col justify-end">
                  <span className="text-[#FFD400] text-[10px] font-black tracking-[0.2em] uppercase">
                    EL PROCESO
                  </span>

                  <h3 className="text-3xl sm:text-4xl font-black text-white uppercase leading-none mt-2">
                    TODAVÍA
                    <br />
                    <span className="text-[#FFD400]">HAY MUCHO</span>
                    <br />
                    POR HACER.
                  </h3>

                  <p className="text-xs text-zinc-300 mt-4 max-w-xs">
                    No se trata solamente de llegar. También importa todo lo
                    que pasa mientras uno lo intenta.
                  </p>
                </div>
              </div>

            </section>

            {/* HISTORIAL DEPORTIVO */}
            <section className="space-y-5">

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-[#FFD400] text-[10px] font-black tracking-[0.2em] uppercase">
                    MI RECORRIDO DEPORTIVO
                  </span>

                  <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
                    EL BOXEO ES PARTE DE MÍ.
                  </h2>
                </div>

                <span className="text-[10px] text-zinc-500 uppercase font-bold">
                  Desde los 10 años
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-2">
                  <span className="text-3xl sm:text-4xl font-black text-[#FFD400] font-mono">
                    +46
                  </span>
                  <p className="text-[10px] text-zinc-400 font-black uppercase tracking-wider">
                    Peleas amateur
                  </p>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-2">
                  <span className="text-xl sm:text-2xl font-black text-white uppercase">
                    CAMPEÓN
                  </span>
                  <p className="text-[10px] text-zinc-400 font-black uppercase tracking-wider">
                    Provincial
                  </p>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-2">
                  <span className="text-2xl sm:text-3xl font-black text-[#FFD400]">
                    3.º
                  </span>
                  <p className="text-[10px] text-zinc-400 font-black uppercase tracking-wider">
                    Puesto nacional
                  </p>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-2">
                  <span className="text-2xl sm:text-3xl font-black text-white">
                    10 AÑOS
                  </span>
                  <p className="text-[10px] text-zinc-400 font-black uppercase tracking-wider">
                    Cuando empezó todo
                  </p>
                </div>

              </div>
            </section>

            {/* ACCESOS PRINCIPALES */}
            <section className="space-y-5">

              <div className="space-y-1">
                <span className="text-[#FFD400] text-[10px] font-black tracking-[0.2em] uppercase">
                  EXPLORÁ
                </span>

                <h2 className="text-2xl sm:text-3xl font-black text-white uppercase">
                  ¿QUÉ HAY POR ACÁ?
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <button
                  onClick={() => handleSelectTab('contenido')}
                  className="group text-left bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-[#FFD400]/50 rounded-3xl p-6 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-3 rounded-2xl bg-[#FFD400]/10 text-[#FFD400]">
                      <Video className="w-6 h-6" />
                    </div>

                    <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-[#FFD400] group-hover:translate-x-1 transition-all" />
                  </div>

                  <h3 className="text-lg font-black text-white uppercase mt-5">
                    VIDEOS Y CONTENIDO
                  </h3>

                  <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                    Entrenamientos, vlogs, proyectos y momentos del camino.
                  </p>
                </button>

                <button
                  onClick={() => handleSelectTab('store')}
                  className="group text-left bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-[#FFD400]/50 rounded-3xl p-6 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-3 rounded-2xl bg-[#FFD400]/10 text-[#FFD400]">
                      <ShoppingBag className="w-6 h-6" />
                    </div>

                    <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-[#FFD400] group-hover:translate-x-1 transition-all" />
                  </div>

                  <h3 className="text-lg font-black text-white uppercase mt-5">
                    LEÓN STORE
                  </h3>

                  <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                    Indumentaria y productos de la marca El León.
                  </p>
                </button>

              </div>
            </section>

            {/* CIERRE */}
            <section className="border-y border-zinc-800 py-8 text-center space-y-3">
              <span className="text-[#FFD400] text-[10px] font-black tracking-[0.3em] uppercase">
                ESTO RECIÉN EMPIEZA
              </span>

              <h2 className="text-2xl sm:text-4xl font-black text-white uppercase tracking-tight">
                NOS VEMOS EN EL CAMINO.
              </h2>

              <a
                href={CONTACT_DATA.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-[#FFD400] transition-colors"
              >
                <Instagram className="w-4 h-4" />
                @joelbox_
                <ExternalLink className="w-3 h-3" />
              </a>
            </section>

          </div>
        )}
        

        
{/* 2. LEÓN STORE */}
{activeTab === 'store' && (
  <div className="space-y-8 animate-fade-in">

    {/* PORTADA DE MARCA */}
    <section className="relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-zinc-950 min-h-[340px] sm:min-h-[390px] flex items-end">
      <div className="absolute inset-0 bg-gradient-to-br from-[#FFD400]/10 via-transparent to-black" />
      <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full border border-[#FFD400]/10" />
      <div className="absolute -right-8 -top-12 w-56 h-56 rounded-full border border-[#FFD400]/10" />

      <div className="absolute top-6 right-6 sm:top-8 sm:right-10 text-right">
        <span className="text-[9px] sm:text-[10px] tracking-[0.35em] text-zinc-500 font-black uppercase">
          EL LEÓN
        </span>
        <p className="text-4xl sm:text-6xl font-black text-white/5 italic">
          STORE
        </p>
      </div>

      <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-5">
        <span className="inline-flex items-center gap-2 text-[10px] font-black tracking-[0.25em] uppercase text-[#FFD400]">
          <span className="w-2 h-2 rounded-full bg-[#FFD400]" />
          INDUMENTARIA OFICIAL
        </span>

        <div className="space-y-1">
          <h2 className="text-5xl sm:text-7xl font-black text-white uppercase tracking-tighter leading-[0.9]">
            LEÓN
            <span className="block text-[#FFD400]">STORE.</span>
          </h2>
        </div>

        <p className="text-sm sm:text-base text-zinc-300 max-w-md leading-relaxed">
          No es solamente ropa. Es llevar una identidad, una mentalidad y una forma de vivir.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={() => {
              setStoreSubTab('catalogo');
              setCheckoutStep('catalogo');
            }}
            className="bg-[#FFD400] hover:bg-yellow-300 text-black font-black uppercase text-xs tracking-wider px-6 py-4 rounded-xl transition-all"
          >
            VER COLECCIÓN →
          </button>

          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">
            PREVENTA / PRODUCCIÓN BAJO PEDIDO
          </span>
        </div>
      </div>
    </section>

    {/* IDENTIDAD DE MARCA */}
    <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className="sm:col-span-2 bg-zinc-950 border border-zinc-800 rounded-2xl p-5 sm:p-6">
        <span className="text-[9px] text-[#FFD400] font-black tracking-[0.25em] uppercase">
          NUESTRA IDENTIDAD
        </span>
        <h3 className="text-xl sm:text-2xl text-white font-black uppercase mt-2 leading-tight">
          HECHO PARA LOS QUE
          <span className="text-[#FFD400]"> NO AFLOJAN.</span>
        </h3>
        <p className="text-xs sm:text-sm text-zinc-400 mt-3 leading-relaxed max-w-lg">
          León Store nace del camino del entrenamiento, la disciplina y las ganas de ir por más. Una marca con identidad propia.
        </p>
      </div>

      <div className="bg-[#FFD400] rounded-2xl p-5 sm:p-6 flex flex-col justify-between min-h-[145px]">
        <span className="text-[9px] text-black/60 font-black tracking-[0.2em] uppercase">
          EL CONCEPTO
        </span>
        <p className="text-2xl sm:text-3xl text-black font-black uppercase leading-[0.95]">
          ACTITUD.
          <br />
          DISCIPLINA.
          <br />
          IDENTIDAD.
        </p>
      </div>
    </section>

    {/* NAVEGACIÓN DE TIENDA */}
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <span className="text-[9px] text-zinc-500 font-black tracking-[0.25em] uppercase">
            EXPLORÁ LEÓN STORE
          </span>
          <h3 className="text-xl font-black text-white uppercase mt-1">
            LA TIENDA
          </h3>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'catalogo', label: 'Colección' },
            { id: 'como-funciona', label: 'Cómo comprar' },
            { id: 'envios', label: 'Entregas' }
          ].map((sub) => (
            <button
              key={sub.id}
              onClick={() => setStoreSubTab(sub.id)}
              className={`whitespace-nowrap px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                storeSubTab === sub.id
                  ? 'bg-[#FFD400] text-black'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      </div>
    </div>

    {/* CÓMO FUNCIONA */}
    {storeSubTab === 'como-funciona' && (
      <div className="bg-zinc-950 border border-zinc-800 p-5 sm:p-7 rounded-3xl space-y-5 animate-fade-in">
        <div>
          <span className="text-[9px] text-[#FFD400] font-black tracking-[0.2em] uppercase">
            TU COMPRA, PASO A PASO
          </span>
          <h3 className="text-xl font-black text-white uppercase mt-1">
            CÓMO FUNCIONA TU RESERVA
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            Trabajamos mediante preventa y producción bajo pedido.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { n: '01', t: 'Elegís tu producto' },
            { n: '02', t: 'Elegís tu talle' },
            { n: '03', t: 'Completás tus datos' },
            { n: '04', t: 'Enviás por WhatsApp' },
            { n: '05', t: 'Transferís la seña' },
            { n: '06', t: 'Enviás comprobante' },
            { n: '07', t: 'Se manda a producir' },
            { n: '08', t: 'Recibís y pagás el saldo' }
          ].map((step) => (
            <div
              key={step.n}
              className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 space-y-2"
            >
              <span className="text-[#FFD400] font-mono font-black text-lg block">
                {step.n}
              </span>
              <span className="text-zinc-300 font-bold uppercase text-[10px] leading-relaxed block">
                {step.t}
              </span>
            </div>
          ))}
        </div>
      </div>
    )}

    {/* ENTREGAS */}
    {storeSubTab === 'envios' && (
      <div className="bg-zinc-950 border border-zinc-800 p-5 sm:p-7 rounded-3xl space-y-5 animate-fade-in">
        <div>
          <span className="text-[9px] text-[#FFD400] font-black tracking-[0.2em] uppercase">
            RECIBÍ TU PEDIDO
          </span>
          <h3 className="text-xl font-black text-white uppercase mt-1">
            ZONAS DE ENTREGA Y ENVÍOS
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 space-y-2">
            <span className="text-[#FFD400] font-black text-[10px] uppercase tracking-wider">
              SANTO TOMÉ / SANTA FE
            </span>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Entrega en persona en mano sin costo extra.
            </p>
          </div>

          <div className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 space-y-2">
            <span className="text-[#FFD400] font-black text-[10px] uppercase tracking-wider">
              ROSARIO
            </span>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Posibilidad de coordinar entrega en punto acordado.
            </p>
          </div>

          <div className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 space-y-2">
            <span className="text-[#FFD400] font-black text-[10px] uppercase tracking-wider">
              RESTO DEL PAÍS
            </span>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Envío por Correo Argentino. El envío se abona aparte y depende del destino.
            </p>
          </div>
        </div>
      </div>
    )}

                      
            {/* CATÁLOGO */}
            {storeSubTab === 'catalogo' && checkoutStep === 'catalogo' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {productsList.map((p) => {
                  const imageList =
                    Array.isArray(p.images) && p.images.length > 0
                      ? p.images
                      : Array.isArray(p.image) && p.image.length > 0
                        ? p.image
                        : [p.image || p.images || '/1785149020942.png'];

                  const currentImgIdx = activeImageIndexes[p.id] || 0;
                  const currentImg = imageList[currentImgIdx] || imageList[0];

                  return (
                    <div
                      key={p.id}
                      className="bg-zinc-950 border border-zinc-800/90 rounded-3xl overflow-hidden p-5 flex flex-col justify-between space-y-4 hover:border-zinc-700 transition-all relative group"
                    >
                      {isAdminUser && (
                        <button
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="absolute top-3 right-3 z-20 bg-red-600/90 hover:bg-red-500 text-white p-2 rounded-xl transition-all shadow-md backdrop-blur-sm"
                          title="Eliminar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}

                      <div className="space-y-3">
                        <div className="relative aspect-square bg-zinc-900 rounded-2xl overflow-hidden">
                          <img
                            src={currentImg}
                            alt={p.name}
                            className="w-full h-full object-cover transition-all duration-300"
                          />

                          <span
                            className={`absolute top-3 left-3 text-[9px] font-black px-2.5 py-1 rounded-md border ${
                              p.badgeColor ||
                              'bg-[#FFD400] text-black border-[#FFD400]'
                            }`}
                          >
                            {p.badge || 'DISPONIBLE'}
                          </span>
                        </div>

                        {imageList.length > 1 && (
                          <div className="flex gap-2 justify-center pt-1">
                            {imageList.map((imgUrl, idx) => (
                              <button
                                key={idx}
                                onClick={() =>
                                  handleSelectImageIndex(p.id, idx)
                                }
                                className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition-all ${
                                  currentImgIdx === idx
                                    ? 'border-[#FFD400] scale-105'
                                    : 'border-zinc-800 opacity-60 hover:opacity-100'
                                }`}
                              >
                                <img
                                  src={imgUrl}
                                  alt={`Foto ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}

                        <div>
                          <span className="text-[10px] text-zinc-500 font-bold uppercase block tracking-wider">
                            {p.line || 'LÍNEA EL LEÓN'}
                          </span>

                          <h3 className="text-base font-black text-white uppercase leading-tight mt-0.5">
                            {p.name}
                          </h3>

                          {p.tagline && (
                            <p className="text-xs text-zinc-400 italic mt-0.5">
                              {p.tagline}
                            </p>
                          )}
                        </div>

                        <p className="text-xs text-zinc-300 leading-relaxed">
                          {p.description}
                        </p>

                        <div className="pt-1">
                          <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1.5">
                            Elegir Talle:
                          </label>

                          <div className="flex flex-wrap gap-1.5">
                            {(p.sizes || ['S', 'M', 'L', 'XL', 'XXL']).map(
                              (sz) => (
                                <button
                                  key={sz}
                                  onClick={() => handleSelectSize(p.id, sz)}
                                  className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${
                                    selectedSizes[p.id] === sz
                                      ? 'bg-[#FFD400] text-black border-[#FFD400] scale-105 font-black'
                                      : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                                  }`}
                                >
                                  {sz}
                                </button>
                              )
                            )}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-zinc-900 flex justify-between items-end text-xs">
                          <div>
                            <span className="text-zinc-500 block text-[10px] uppercase font-bold">
                              Precio Total
                            </span>
                            <span className="font-black text-white text-base font-mono">
                              {formatCurrency(p.price)}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="text-[#FFD400] font-bold block text-[10px] uppercase">
                              Seña Requerida
                            </span>
                            <span className="font-bold text-[#FFD400] text-sm font-mono">
                              {formatCurrency(p.deposit)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleStartReservation(p)}
                        className="w-full bg-[#FFD400] hover:bg-yellow-400 text-black font-black py-3.5 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#FFD400]/10 transition-all"
                      >
                        QUIERO MI PRENDA
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* FORMULARIO DE RESERVA */}
            {checkoutStep === 'formulario' && selectedProduct && (
              <div className="bg-zinc-950 border border-zinc-800 p-6 sm:p-8 rounded-3xl space-y-6 max-w-lg mx-auto animate-fade-in">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-black text-white uppercase">
                      DATOS DE TU RESERVA
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Completá tus datos para continuar.
                    </p>
                  </div>

                  <button
                    onClick={() => setCheckoutStep('catalogo')}
                    className="text-xs text-zinc-400 hover:text-white underline"
                  >
                    Volver
                  </button>
                </div>

                <form
                  onSubmit={handleSendReservationWhatsapp}
                  className="space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-zinc-400 font-bold uppercase mb-1">
                        Nombre *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: Marcos"
                        value={buyerForm.nombre}
                        onChange={(e) =>
                          setBuyerForm({
                            ...buyerForm,
                            nombre: e.target.value
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FFD400]"
                      />
                    </div>

                    <div>
                      <label className="block text-zinc-400 font-bold uppercase mb-1">
                        Apellido *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: Pérez"
                        value={buyerForm.apellido}
                        onChange={(e) =>
                          setBuyerForm({
                            ...buyerForm,
                            apellido: e.target.value
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FFD400]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-zinc-400 font-bold uppercase mb-1">
                        DNI *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Sin puntos"
                        value={buyerForm.dni}
                        onChange={(e) =>
                          setBuyerForm({
                            ...buyerForm,
                            dni: e.target.value
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FFD400]"
                      />
                    </div>

                    <div>
                      <label className="block text-zinc-400 font-bold uppercase mb-1">
                        WhatsApp *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: 3421234567"
                        value={buyerForm.telefono}
                        onChange={(e) =>
                          setBuyerForm({
                            ...buyerForm,
                            telefono: e.target.value
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FFD400]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-zinc-400 font-bold uppercase mb-1">
                      Zona de Entrega *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Santo Tomé / Rosario / Envíos por Correo Argentino"
                      value={buyerForm.localidad}
                      
                      value={buyerForm.localidad}
                      onChange={(e) =>
                        setBuyerForm({
                          ...buyerForm,
                          localidad: e.target.value
                        })
                      }
                      className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#FFD400]"
                    />
                  </div>

                  <div className="bg-black p-5 rounded-2xl border border-[#FFD400]/30 space-y-2.5 mt-4">
                    <span className="text-[#FFD400] font-black uppercase tracking-wider block text-xs">
                      RESUMEN DE TU PREVENTA
                    </span>

                    <div className="flex justify-between text-zinc-300">
                      <span>Producto:</span>
                      <span className="font-bold text-white">
                        {selectedProduct.name}
                      </span>
                    </div>

                    <div className="flex justify-between text-zinc-300">
                      <span>Talle:</span>
                      <span className="font-bold text-white">
                        {selectedSizes[selectedProduct.id]}
                      </span>
                    </div>

                    <div className="flex justify-between text-zinc-300">
                      <span>Precio Total:</span>
                      <span className="font-bold text-white font-mono">
                        {formatCurrency(selectedProduct.price)}
                      </span>
                    </div>

                    <div className="flex justify-between text-[#FFD400] font-bold">
                      <span>Seña Requerida:</span>
                      <span className="font-mono">
                        {formatCurrency(selectedProduct.deposit)}
                      </span>
                    </div>

                    <div className="flex justify-between text-zinc-400">
                      <span>Saldo contra entrega:</span>
                      <span className="font-mono">
                        {formatCurrency(selectedProduct.balance)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-black py-4 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10"
                  >
                    <MessageCircle className="w-4 h-4 fill-black" />
                    RESERVAR Y ENVIAR POR WHATSAPP
                  </button>
                </form>
              </div>
            )}


{/* 3. CONTENIDO */}
{activeTab === 'contenido' && (
  <div className="space-y-8 max-w-3xl mx-auto animate-fade-in">

    {/* ENCABEZADO */}
    <div className="text-center space-y-2">
      <span className="text-xs font-bold tracking-widest text-[#FFD400] uppercase bg-[#FFD400]/10 border border-[#FFD400]/20 px-3.5 py-1 rounded-full">
        UNIVERSO DE CONTENIDO
      </span>

      <h2 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight">
        SEGUÍ EL CAMINO
      </h2>

      <p className="text-xs text-zinc-400">
        «Acá vas a encontrar todo lo que vaya pasando mientras intento construir esto.»
      </p>
    </div>

    {/* REDES SOCIALES */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <a
        href={CONTACT_DATA.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-zinc-950 border border-zinc-800 p-5 rounded-3xl flex items-center justify-between hover:border-[#FFD400] transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-zinc-900 text-[#FFD400] rounded-2xl group-hover:bg-[#FFD400] group-hover:text-black transition-all">
            <Instagram className="w-6 h-6" />
          </div>

          <div>
            <span className="text-sm font-black text-white uppercase block">
              INSTAGRAM
            </span>
            <span className="text-xs text-zinc-400 font-mono">
              @joelbox_
            </span>
          </div>
        </div>

        <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-[#FFD400]" />
      </a>

      <a
        href={CONTACT_DATA.youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-zinc-950 border border-zinc-800 p-5 rounded-3xl flex items-center justify-between hover:border-red-500 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-zinc-900 text-red-500 rounded-2xl group-hover:bg-red-500 group-hover:text-white transition-all">
            <Youtube className="w-6 h-6" />
          </div>

          <div>
            <span className="text-sm font-black text-white uppercase block">
              YOUTUBE
            </span>
            <span className="text-xs text-zinc-400 font-mono">
              Desde Adentro & Vlogs
            </span>
          </div>
        </div>

        <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-red-500" />
      </a>
    </div>

    {/* PUBLICACIONES */}
    <div className="space-y-6 pt-4">

      <div className="space-y-2">
        <h3 className="text-lg font-black text-white uppercase flex items-center gap-2">
          <Video className="w-5 h-5 text-[#FFD400]" />
          DESDE ADENTRO / MI PROCESO
        </h3>

        <p className="text-xs text-zinc-500">
          Entrenamientos, competencias, proyectos y todo lo que sucede en el camino.
        </p>
      </div>

      {/* CARGANDO */}
      {cargandoDb ? (
        <div className="text-center text-xs text-zinc-500 py-12 font-mono">
          Cargando publicaciones...
        </div>
      ) : dbPosts.length > 0 ? (
        <>
          {/* FILTROS DE CATEGORÍA */}
          <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide">
            {contentCategories.map((category) => (
              <button
                key={category}
                onClick={() => setContentCategory(category)}
                className={`shrink-0 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all ${
                  contentCategory === category
                    ? 'bg-[#FFD400] text-black border-[#FFD400]'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-[#FFD400] hover:text-white'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* PUBLICACIONES FILTRADAS */}
          {visibleContentPosts.length > 0 ? (
            <div className="space-y-6">
              {visibleContentPosts.map((post) => {
                const embedUrl = getEmbedYoutubeUrl(post.video_url);

                const fecha = post.created_at
                  ? new Date(post.created_at).toLocaleDateString('es-AR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })
                  : 'Reciente';

                return (
                  <article
                    key={post.id}
                    className="bg-zinc-950 border border-zinc-800/90 rounded-3xl overflow-hidden shadow-2xl"
                  >
                    {/* CABECERA DE PUBLICACIÓN */}
                    <div className="p-5 flex items-center justify-between border-b border-zinc-900">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#FFD400] text-black font-black flex items-center justify-center text-xs border border-black">
                          EL
                        </div>

                        <div>
                          <h4 className="text-xs font-black uppercase text-white">
                            Joel Frutos — @joelbox_
                          </h4>

                          <p className="text-[10px] text-zinc-500 uppercase font-mono">
                            {fecha}
                          </p>
                        </div>
                      </div>

                      {post.category && (
                        <span className="text-[9px] font-black uppercase tracking-wider bg-[#FFD400]/10 text-[#FFD400] border border-[#FFD400]/20 px-2.5 py-1 rounded-full">
                          {post.category}
                        </span>
                      )}
                    </div>

                    {/* VIDEO */}
                    {embedUrl && (
                      <div className="relative aspect-video bg-zinc-900 border-b border-zinc-900 overflow-hidden">
                        <iframe
                          src={embedUrl}
                          title={post.title || 'Video de Joel'}
                          className="w-full h-full"
                          allowFullScreen
                          loading="lazy"
                        />
                      </div>
                    )}

                    {/* TEXTO */}
                    <div className="p-6 space-y-2">
                      <h3 className="text-lg font-black uppercase text-white">
                        {post.title}
                      </h3>

                      {post.description && (
                        <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                          {post.description}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center space-y-2">
              <span className="text-2xl block">📂</span>

              <h4 className="text-sm font-black text-white uppercase">
                Todavía no hay publicaciones en esta categoría
              </h4>

              <p className="text-xs text-zinc-400">
                Probá seleccionando otra categoría.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center space-y-2">
          <span className="text-2xl block">🎬</span>

          <h4 className="text-sm font-black text-white uppercase">
            Primeros episodios en producción
          </h4>

          <p className="text-xs text-zinc-400">
            Seguí a @joelbox_ en Instagram para no perderte las novedades diarias.
          </p>
        </div>
      )}
    </div>
  </div>
)}


            {/* CONFIRMACIÓN Y DATOS DE TRANSFERENCIA */}
            {checkoutStep === 'transferencia' && (
              <div className="bg-zinc-950 border border-zinc-800 p-6 sm:p-8 rounded-3xl space-y-6 max-w-lg mx-auto text-center animate-fade-in">
                <span className="text-3xl block">🦁</span>

                <h3 className="text-2xl font-black text-white uppercase">
                  RESERVA INICIADA
                </h3>

                <p className="text-xs text-zinc-300">
                  Le enviamos los datos a Joel por WhatsApp. Transferí la seña
                  para ingresar tu orden en el lote de producción.
                </p>

                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl text-left space-y-3.5 text-xs">
                  <span className="text-[#FFD400] font-black uppercase tracking-wider block border-b border-zinc-800 pb-2">
                    DATOS OFICIALES PARA EL PAGO DE SEÑA
                  </span>

                  <div className="flex justify-between items-center bg-black/60 p-3 rounded-xl border border-zinc-800">
                    <div>
                      <span className="text-zinc-500 block text-[10px] font-bold uppercase">
                        Alias
                      </span>
                      <span className="font-mono font-black text-[#FFD400] text-sm">
                        {CONTACT_DATA.payment.alias}
                      </span>
                    </div>

                    <button
                      onClick={handleCopyAlias}
                      className="bg-zinc-800 hover:bg-zinc-700 text-white p-2 rounded-lg transition-all flex items-center gap-1 text-[10px] font-bold uppercase"
                      title="Copiar Alias"
                    >
                      {copiedAlias ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedAlias ? '¡Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <span className="text-zinc-500 block text-[10px] font-bold uppercase">
                        Titular
                      </span>
                      <span className="font-bold text-white text-[11px] block">
                        {CONTACT_DATA.payment.titular}
                      </span>
                    </div>

                    <div>
                      <span className="text-zinc-500 block text-[10px] font-bold uppercase">
                        Banco / Entidad
                      </span>
                      <span className="font-bold text-white text-[11px] block">
                        {CONTACT_DATA.payment.banco}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-zinc-400">
                  El saldo restante se abona contra entrega en mano o envío por
                  correo.
                </p>

                <button
                  onClick={() => {
                    const msg =
                      '¡Hola Joel! Te adjunto el comprobante de pago de la seña para mi reserva.';

                    window.open(
                      `https://wa.me/${CONTACT_DATA.whatsappNumber}?text=${encodeURIComponent(
                        msg
                      )}`,
                      '_blank'
                    );
                  }}
                  className="w-full bg-[#FFD400] hover:bg-yellow-400 text-black font-black py-4 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#FFD400]/10"
                >
                  <Send className="w-4 h-4" />
                  ENVIAR COMPROBANTE DE SEÑA
                </button>

                <button
                  onClick={() => {
                    setCheckoutStep('catalogo');
                    setSelectedProduct(null);
                  }}
                  className="text-xs text-zinc-400 hover:text-white underline"
                >
                  Volver al catálogo
                </button>
              </div>
            )}
          </div>
        )}
                {/* 3. CONTENIDO */}
        {activeTab === 'contenido' && (
          <div className="space-y-8 max-w-3xl mx-auto animate-fade-in">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold tracking-widest text-[#FFD400] uppercase bg-[#FFD400]/10 border border-[#FFD400]/20 px-3.5 py-1 rounded-full">
                UNIVERSO DE CONTENIDO
              </span>

              <h2 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight">
                SEGUÍ EL CAMINO
              </h2>

              <p className="text-xs text-zinc-400">
                «Acá vas a encontrar todo lo que vaya pasando mientras intento
                construir esto.»
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <a
                href={CONTACT_DATA.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-zinc-950 border border-zinc-800 p-5 rounded-3xl flex items-center justify-between hover:border-[#FFD400] transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-zinc-900 text-[#FFD400] rounded-2xl group-hover:bg-[#FFD400] group-hover:text-black transition-all">
                    <Instagram className="w-6 h-6" />
                  </div>

                  <div>
                    <span className="text-sm font-black text-white uppercase block">
                      INSTAGRAM
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                      @joelbox_
                    </span>
                  </div>
                </div>

                <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-[#FFD400]" />
              </a>

              <a
                href={CONTACT_DATA.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-zinc-950 border border-zinc-800 p-5 rounded-3xl flex items-center justify-between hover:border-red-500 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-zinc-900 text-red-500 rounded-2xl group-hover:bg-red-500 group-hover:text-white transition-all">
                    <Youtube className="w-6 h-6" />
                  </div>

                  <div>
                    <span className="text-sm font-black text-white uppercase block">
                      YOUTUBE
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                      Desde Adentro & Vlogs
                    </span>
                  </div>
                </div>

                <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-red-500" />
              </a>
            </div>

            <div className="space-y-6 pt-4">
              <h3 className="text-lg font-black text-white uppercase flex items-center gap-2">
                <Video className="w-5 h-5 text-[#FFD400]" />
                DESDE ADENTRO / MI PROCESO
              </h3>

              {cargandoDb ? (
                <div className="text-center text-xs text-zinc-500 py-12 font-mono">
                  Cargando publicaciones...
                </div>
              ) : dbPosts.length > 0 ? (
                dbPosts.map((post) => {
                  const embedUrl = getEmbedYoutubeUrl(post.video_url);

                  const fecha = post.created_at
                    ? new Date(post.created_at).toLocaleDateString('es-AR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })
                    : 'Reciente';

                  return (
                    <article
                      key={post.id}
                      className="bg-zinc-950 border border-zinc-800/90 rounded-3xl overflow-hidden shadow-2xl"
                    >
                      <div className="p-5 flex items-center justify-between border-b border-zinc-900">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#FFD400] text-black font-black flex items-center justify-center text-xs border border-black">
                            EL
                          </div>

                          <div>
                            <h4 className="text-xs font-black uppercase text-white">
                              Joel Frutos — @joelbox_
                            </h4>
                            <p className="text-[10px] text-zinc-500 uppercase font-mono">
                              {fecha}
                            </p>
                          </div>
                        </div>

                        {post.category && (
                          <span className="text-[9px] font-black uppercase tracking-wider bg-[#FFD400]/10 text-[#FFD400] border border-[#FFD400]/20 px-2.5 py-1 rounded-full">
                            {post.category}
                          </span>
                        )}
                      </div>

                      {embedUrl && (
                        <div className="relative aspect-video bg-zinc-900 border-b border-zinc-900 overflow-hidden">
                          <iframe
                            src={embedUrl}
                            title={post.title}
                            className="w-full h-full"
                            allowFullScreen
                          />
                        </div>
                      )}

                      <div className="p-6 space-y-2">
                        <h3 className="text-lg font-black uppercase text-white">
                          {post.title}
                        </h3>

                        {post.description && (
                          <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                            {post.description}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center space-y-2">
                  <span className="text-2xl block">🎬</span>

                  <h4 className="text-sm font-black text-white uppercase">
                    Primeros episodios en producción
                  </h4>

                  <p className="text-xs text-zinc-400">
                    Seguí a @joelbox_ en Instagram para no perderte las
                    novedades diarias.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. MI ESPACIO — TODOS LOS USUARIOS REGISTRADOS */}
        {activeTab === 'espacio' && (
          <div className="animate-fade-in">
            {session ? (
              <MiEspacio session={session} />
            ) : (
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center max-w-md mx-auto space-y-4">
                <h3 className="text-xl font-black text-white uppercase">
                  INICIÁ SESIÓN
                </h3>

                <p className="text-xs text-zinc-400">
                  Necesitás una cuenta para acceder a tu espacio personal.
                </p>

                <button
                  onClick={() => setIsAuthOpen(true)}
                  className="w-full bg-[#FFD400] text-black font-black py-3 rounded-xl text-xs uppercase"
                >
                  INGRESAR
                </button>
              </div>
            )}
          </div>
        )}

        {/* 5. PANEL CREADOR — SOLO TU CUENTA */}
        {activeTab === 'admin' && (
          <div className="animate-fade-in">
            {isAdminUser ? (
              <Admin />
            ) : (
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 sm:p-12 text-center max-w-md mx-auto space-y-5 my-8">
                <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl flex items-center justify-center mx-auto">
                  <Lock className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-black text-white uppercase">
                    ACCESO RESTRINGIDO
                  </h3>

                  <p className="text-xs text-zinc-400">
                    Únicamente el usuario autorizado ({ADMIN_EMAIL}) puede
                    acceder al Panel Creador.
                  </p>
                </div>

                <button
                  onClick={() => setIsAuthOpen(true)}
                  className="w-full bg-[#FFD400] hover:bg-yellow-400 text-black font-black py-3.5 rounded-2xl text-xs uppercase tracking-wider transition-all"
                >
                  INICIAR SESIÓN CON MI CUENTA
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-zinc-900 py-8 px-4 text-center text-xs text-zinc-600 space-y-2 mt-16">
        <p className="font-bold text-zinc-400 uppercase tracking-widest">
          EL LEÓN — JOEL FRUTOS (@joelbox_)
        </p>
        <p className="text-[10px]">
          Santo Tomé / Santa Fe / Rosario, Argentina • 2026
        </p>
      </footer>

      {/* NAVEGACIÓN INFERIOR PARA CELULARES */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-xl border-t border-zinc-800 px-2 pt-2 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-lg mx-auto grid grid-cols-4 gap-1">
          {[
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
              id: 'espacio',
              label: session ? 'Mi espacio' : 'Ingresar',
              icon: User
            }
          ].map((item) => {
            const IconComponent = item.icon;
            const isSelected = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl transition-all ${
                  isSelected
                    ? 'text-[#FFD400]'
                    : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <IconComponent
                  className={`w-5 h-5 ${
                    isSelected ? 'stroke-[2.5]' : 'stroke-2'
                  }`}
                />

                <span
                  className={`text-[10px] leading-tight ${
                    isSelected ? 'font-black' : 'font-semibold'
                  }`}
                >
                  {item.label}
                </span>

                {isSelected && (
                  <span className="w-1 h-1 rounded-full bg-[#FFD400]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* AUTENTICACIÓN */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />
    </div>
  );
              }
