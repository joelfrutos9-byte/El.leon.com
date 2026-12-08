
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarDays,
  Check,
  CheckCircle2,
  Clipboard,
  Droplets,
  FileText,
  Loader2,
  MessageCircle,
  Plus,
  Save,
  Settings,
  Scale,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { supabase } from './supabaseClient';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';
const OBJETIVO_AGUA = 3;

const CATEGORIAS = [
  'Desayuno',
  'Almuerzo',
  'Merienda',
  'Cena',
  'Colación',
];

const COMPOSICION = [
  { key: 'proteinas', label: 'Proteínas' },
  { key: 'carbohidratos', label: 'Carbohidratos' },
  { key: 'verduras', label: 'Verduras' },
  { key: 'grasas', label: 'Grasas' },
];

const fechaLocal = () => {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

const nuevaComida = () => ({
  id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  categoria: 'Desayuno',
  hora: new Date().toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  }),
  alimentos: '',
  cantidad: '',
  proteinas: '',
  carbohidratos: '',
  verduras: '',
  grasas: '',
  observaciones: '',
});

const numero = (valor) => {
  if (valor === '' || valor === null || valor === undefined) return null;
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : null;
};

const formatoFecha = (fecha) => {
  if (!fecha) return '';
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
};

const porcentajeComposicion = (comida) => {
  const valores = COMPOSICION.map((item) => numero(comida[item.key]));
  if (valores.some((valor) => valor === null)) return null;
  return valores.reduce((total, valor) => total + valor, 0);
};

export default function NutricionPersonal() {
  const [usuario, setUsuario] = useState(null);
  const [fecha, setFecha] = useState(fechaLocal());
  const [comidas, setComidas] = useState([]);
  const [agua, setAgua] = useState(0);
  const [peso, setPeso] = useState('');
  const [energia, setEnergia] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [telefono, setTelefono] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [comidaEditando, setComidaEditando] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [mostrarConfiguracion, setMostrarConfiguracion] = useState(false);
  const [aguaPersonalizada, setAguaPersonalizada] = useState('');

  const [mostrarReporte, setMostrarReporte] = useState(false);
  const [reporteRevisado, setReporteRevisado] = useState(false);
  const [reporte, setReporte] = useState('');

  const esPropietario = usuario?.email?.toLowerCase() === ADMIN_EMAIL;

  const avisar = (texto) => {
    setMensaje(texto);
    setTimeout(() => setMensaje(''), 3500);
  };

  const cargarDatos = useCallback(async (userId) => {
    setCargando(true);
    setError('');

    try {
      const { data: registro, error: errorRegistro } = await supabase
        .from('nutrition_daily_logs')
        .select('*')
        .eq('user_id', userId)
        .eq('log_date', fecha)
        .maybeSingle();

      if (errorRegistro) throw errorRegistro;

      setComidas(Array.isArray(registro?.meals) ? registro.meals : []);
      setAgua(Number(registro?.water_liters || 0));
      setPeso(registro?.body_weight_kg ?? '');
      setEnergia(registro?.energy ?? '');
      setObservaciones(registro?.notes ?? '');

      const { data: configuracion, error: errorConfiguracion } =
        await supabase
          .from('nutrition_settings')
          .select('whatsapp_number')
          .eq('user_id', userId)
          .maybeSingle();

      if (errorConfiguracion) throw errorConfiguracion;

      setTelefono(configuracion?.whatsapp_number || '');
    } catch (err) {
      console.error('Error cargando nutrición:', err);
      setError('No se pudieron cargar los datos. Revisá tu conexión e intentá nuevamente.');
    } finally {
      setCargando(false);
    }
  }, [fecha]);

  useEffect(() => {
    let activo = true;

    const iniciar = async () => {
      setCargando(true);
      const { data, error: authError } = await supabase.auth.getUser();

      if (!activo) return;

      if (authError || !data?.user) {
        setError('Necesitás iniciar sesión para acceder a esta sección.');
        setCargando(false);
        return;
      }

      if (data.user.email?.toLowerCase() !== ADMIN_EMAIL) {
        setError('Esta sección es privada y está disponible únicamente para la cuenta personal del propietario.');
        setCargando(false);
        return;
      }

      setUsuario(data.user);
      await cargarDatos(data.user.id);
    };

    iniciar();

    return () => {
      activo = false;
    };
  }, [cargarDatos]);

  const guardarDia = async (cambios = {}) => {
    if (!usuario?.id || !esPropietario) return false;

    setGuardando(true);
    setError('');

    const registro = {
      user_id: usuario.id,
      log_date: fecha,
      meals: cambios.comidas ?? comidas,
      water_liters: cambios.agua ?? agua,
      body_weight_kg:
        cambios.peso !== undefined
          ? numero(cambios.peso)
          : numero(peso),
      energy:
        cambios.energia !== undefined
          ? numero(cambios.energia)
          : numero(energia),
      notes: cambios.observaciones ?? observaciones,
      updated_at: new Date().toISOString(),
    };

    try {
      const { error: guardarError } = await supabase
        .from('nutrition_daily_logs')
        .upsert(registro, { onConflict: 'user_id,log_date' });

      if (guardarError) throw guardarError;

      avisar('Registro guardado correctamente.');
      return true;
    } catch (err) {
      console.error('Error guardando nutrición:', err);
      setError('No se pudieron guardar los cambios. Intentá nuevamente.');
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const guardarComida = async () => {
    if (!comidaEditando) return;

    if (!comidaEditando.alimentos.trim()) {
      setError('Escribí qué alimentos comiste antes de guardar.');
      return;
    }

    const suma = porcentajeComposicion(comidaEditando);
    const tieneComposicion = COMPOSICION.some(
      (item) => comidaEditando[item.key] !== ''
    );

    if (tieneComposicion && suma !== 100) {
      setError('Si completás la composición del plato, los cuatro porcentajes deben sumar 100%.');
      return;
    }

    const actualizadas = comidas.some((item) => item.id === comidaEditando.id)
      ? comidas.map((item) =>
          item.id === comidaEditando.id ? comidaEditando : item
        )
      : [...comidas, comidaEditando];

    const guardado = await guardarDia({ comidas: actualizadas });

    if (guardado) {
      setComidas(actualizadas);
      setComidaEditando(null);
      setMostrarFormulario(false);
    }
  };

  const eliminarComida = async (id) => {
    if (!window.confirm('¿Querés eliminar esta comida del registro?')) return;

    const actualizadas = comidas.filter((item) => item.id !== id);
    const guardado = await guardarDia({ comidas: actualizadas });

    if (guardado) setComidas(actualizadas);
  };

  const sumarAgua = async (cantidad) => {
    const nuevoTotal = Math.max(0, Number((agua + cantidad).toFixed(2)));
    const guardado = await guardarDia({ agua: nuevoTotal });

    if (guardado) setAgua(nuevoTotal);
  };

  const agregarAguaPersonalizada = async () => {
    const cantidad = Number(aguaPersonalizada);

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      setError('Ingresá una cantidad de agua válida.');
      return;
    }

    await sumarAgua(cantidad);
    setAguaPersonalizada('');
  };

  const guardarSeguimiento = async () => {
    if (peso !== '' && (Number(peso) <= 0 || !Number.isFinite(Number(peso)))) {
      setError('Revisá el peso ingresado.');
      return;
    }

    const guardado = await guardarDia();

    if (guardado) avisar('Seguimiento diario guardado.');
  };

  const guardarTelefono = async () => {
    if (!usuario?.id) return;

    const limpio = telefono.replace(/\D/g, '');

    if (limpio.length < 10 || limpio.length > 15) {
      setError('Ingresá el número con código de país. Usá solo números, sin + ni espacios.');
      return;
    }

    setGuardando(true);
    setError('');

    try {
      const { error: guardarError } = await supabase
        .from('nutrition_settings')
        .upsert({
          user_id: usuario.id,
          whatsapp_number: limpio,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' });

      if (guardarError) throw guardarError;

      setTelefono(limpio);
      setMostrarConfiguracion(false);
      avisar('Número de WhatsApp guardado.');
    } catch (err) {
      console.error('Error guardando configuración:', err);
      setError('No se pudo guardar el número de WhatsApp.');
    } finally {
      setGuardando(false);
    }
  };

  const generarReporte = () => {
    if (comidas.length === 0 && agua === 0 && !peso && !energia && !observaciones.trim()) {
      setError('Todavía no hay datos para generar el informe de este día.');
      return;
    }

    const lineas = [
      `📋 REGISTRO DIARIO DE NUTRICIÓN`,
      `📅 Fecha: ${formatoFecha(fecha)}`,
      '',
      '🍽️ COMIDAS',
    ];

    if (comidas.length === 0) {
      lineas.push('No se registraron comidas.');
    } else {
      comidas.forEach((comida, index) => {
        lineas.push(
          `${index + 1}. ${comida.categoria || 'Comida'}${comida.hora ? ` - ${comida.hora}` : ''}`,
          `   Alimentos: ${comida.alimentos || 'Sin detalle'}`,
        );

        if (comida.cantidad) {
          lineas.push(`   Cantidad: ${comida.cantidad}`);
        }

        const suma = porcentajeComposicion(comida);
        if (suma === 100) {
          lineas.push(
            `   Composición visual: Proteínas ${comida.proteinas}%, Carbohidratos ${comida.carbohidratos}%, Verduras ${comida.verduras}%, Grasas ${comida.grasas}%.`
          );
        }

        if (comida.observaciones) {
          lineas.push(`   Observación: ${comida.observaciones}`);
        }

        lineas.push('');
      });
    }

    lineas.push(
      '💧 HIDRATACIÓN',
      `Agua registrada: ${agua.toFixed(2)} L`,
      `Referencia diaria: ${OBJETIVO_AGUA} L`,
      '',
      '📊 SEGUIMIENTO',
      `Peso: ${peso ? `${peso} kg` : 'No registrado'}`,
      `Energía: ${energia ? `${energia}/10` : 'No registrada'}`,
      '',
      '📝 OBSERVACIONES',
      observaciones.trim() || 'Sin observaciones',
      '',
      'Nota: La composición del plato es una estimación visual, no un cálculo de macronutrientes.'
    );

    setReporte(lineas.join('\n'));
    setReporteRevisado(false);
    setMostrarReporte(true);
    setError('');
  };

  const copiarReporte = async () => {
    try {
      await navigator.clipboard.writeText(reporte);
      avisar('Informe copiado.');
    } catch {
      setError('No se pudo copiar automáticamente. Seleccioná y copiá el texto del informe.');
    }
  };

  const enviarAWhatsApp = () => {
    if (!reporteRevisado) {
      setError('Primero confirmá que revisaste el informe.');
      return;
    }

    const numeroWhatsApp = telefono.replace(/\D/g, '');

    if (!numeroWhatsApp) {
      setError('Primero guardá tu número de WhatsApp en configuración.');
      return;
    }

    const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(reporte)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const porcentajeAgua = useMemo(
    () => Math.min((agua / OBJETIVO_AGUA) * 100, 100),
    [agua]
  );

  if (cargando) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-gray-300">
        <Loader2 className="animate-spin" size={32} />
        <p>Cargando tu registro personal...</p>
      </div>
    );
  }

  if (!esPropietario) {
    return (
      <div className="p-6 rounded-2xl bg-gray-900 border border-gray-800 text-center">
        <Activity className="mx-auto mb-3 text-gray-400" size={32} />
        <h2 className="text-xl font-bold text-white">Nutrición personal</h2>
        <p className="mt-2 text-gray-400">
          Esta sección es privada y no está disponible para cuentas de alumnos.
        </p>
        {error && <p className="mt-3 text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 text-white pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-orange-400 font-semibold tracking-wide">
            EL LEÓN · REGISTRO PERSONAL
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">
            Mi nutrición
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Un registro para observar tus hábitos, sin obsesionarte con los números.
          </p>
        </div>

        <button
          onClick={() => setMostrarConfiguracion(!mostrarConfiguracion)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700"
        >
          <Settings size={18} />
          Configuración
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-red-300 text-sm">
          {error}
        </div>
      )}

      {mensaje && (
        <div className="p-3 rounded-xl bg-green-950/50 border border-green-800 text-green-300 text-sm flex items-center gap-2">
          <CheckCircle2 size={18} />
          {mensaje}
        </div>
      )}

      {mostrarConfiguracion && (
        <section className="rounded-2xl border border-gray-700 bg-gray-900 p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold flex items-center gap-2">
              <Settings size={18} /> Configuración de WhatsApp
            </h2>
            <button onClick={() => setMostrarConfiguracion(false)} aria-label="Cerrar">
              <X size={20} />
            </button>
          </div>

          <p className="text-sm text-gray-400">
            Guardá tu número personal una sola vez. El informe se abrirá en ese chat para que puedas copiarlo y compartirlo en tu grupo.
          </p>

          <label className="block text-sm text-gray-300">
            Número con código de país
          </label>
          <input
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="5493411234567"
            inputMode="numeric"
            className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3 text-white outline-none focus:border-orange-500"
          />

          <p className="text-xs text-gray-500">
            Argentina: normalmente comienza con 549, seguido del código de área y número. Sin espacios ni signos.
          </p>

          <button
            onClick={guardarTelefono}
            disabled={guardando}
            className="w-full rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 py-3 font-semibold flex items-center justify-center gap-2"
          >
            <Save size={18} />
            Guardar número
          </button>
        </section>
      )}

      <section className="rounded-2xl bg-gray-900 border border-gray-800 p-4">
        <label className="flex items-center gap-2 text-sm text-gray-300 mb-2">
          <CalendarDays size={17} />
          Día del registro
        </label>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="w-full sm:w-auto rounded-xl bg-gray-800 border border-gray-700 px-3 py-2.5 text-white"
        />
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-gray-900 border border-gray-800 p-4">
          <div className="flex items-center gap-2 text-blue-300 mb-3">
            <Droplets size={21} />
            <h2 className="font-bold">Hidratación</h2>
          </div>

          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold tabular-nums">{agua.toFixed(2)}</span>
            <span className="text-gray-400 mb-1">litros</span>
          </div>

          <div className="h-2.5 rounded-full bg-gray-700 mt-3 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-500 transition-all"
              style={{ width: `${porcentajeAgua}%` }}
            />
          </div>

          <p className="text-xs text-gray-400 mt-2">
            Referencia: {OBJETIVO_AGUA} L. No es un límite máximo.
          </p>

          <div className="grid grid-cols-4 gap-2 mt-4">
            {[0.25, 0.5, 0.75, 1].map((cantidad) => (
              <button
                key={cantidad}
                onClick={() => sumarAgua(cantidad)}
                disabled={guardando}
                className="rounded-lg bg-gray-800 hover:bg-gray-700 py-2 text-sm disabled:opacity-50"
              >
                +{cantidad}
              </button>
            ))}
          </div>

          <div className="flex gap-2 mt-3">
            <input
              type="number"
              min="0.01"
              step="0.05"
              value={aguaPersonalizada}
              onChange={(e) => setAguaPersonalizada(e.target.value)}
              placeholder="Otra cantidad en litros"
              className="min-w-0 flex-1 rounded-xl bg-gray-800 border border-gray-700 px-3 py-2 text-sm"
            />
            <button
              onClick={agregarAguaPersonalizada}
              disabled={guardando}
              className="rounded-xl bg-blue-700 hover:bg-blue-600 px-3"
              aria-label="Agregar agua"
            >
              <Plus size={20} />
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-gray-900 border border-gray-800 p-4">
          <div className="flex items-center gap-2 text-orange-300 mb-3">
            <Utensils size={21} />
            <h2 className="font-bold">Comidas registradas</h2>
          </div>

          <p className="text-3xl font-bold tabular-nums">{comidas.length}</p>
          <p className="text-sm text-gray-400 mt-1">
            Comidas cargadas para el {formatoFecha(fecha)}
          </p>

          <button
            onClick={() => {
              setComidaEditando(nuevaComida());
              setMostrarFormulario(true);
            }}
            className="w-full mt-5 rounded-xl bg-orange-600 hover:bg-orange-500 py-3 font-semibold flex items-center justify-center gap-2"
          >
            <Plus size={18} />
            Registrar comida
          </button>
        </div>
      </section>

      {mostrarFormulario && comidaEditando && (
        <section className="rounded-2xl bg-gray-900 border border-orange-700/60 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg">
              {comidas.some((item) => item.id === comidaEditando.id)
                ? 'Editar comida'
                : 'Nueva comida'}
            </h2>
            <button
              onClick={() => {
                setMostrarFormulario(false);
                setComidaEditando(null);
              }}
              aria-label="Cerrar formulario"
            >
              <X size={21} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Comida</label>
              <select
                value={comidaEditando.categoria}
                onChange={(e) => setComidaEditando({ ...comidaEditando, categoria: e.target.value })}
                className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3"
              >
                {CATEGORIAS.map((categoria) => (
                  <option key={categoria}>{categoria}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Hora</label>
              <input
                type="time"
                value={comidaEditando.hora}
                onChange={(e) => setComidaEditando({ ...comidaEditando, hora: e.target.value })}
                className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">¿Qué comiste?</label>
            <textarea
              rows={3}
              value={comidaEditando.alimentos}
              onChange={(e) => setComidaEditando({ ...comidaEditando, alimentos: e.target.value })}
              placeholder="Ej.: arroz, pollo, ensalada..."
              className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3 resize-y"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Cantidad o porción (opcional)</label>
            <input
              value={comidaEditando.cantidad}
              onChange={(e) => setComidaEditando({ ...comidaEditando, cantidad: e.target.value })}
              placeholder="Ej.: un plato, dos unidades, 150 g..."
              className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3"
            />
          </div>

          <div className="rounded-xl bg-gray-800/70 p-3 space-y-3">
            <div>
              <h3 className="font-semibold">Composición visual del plato</h3>
              <p className="text-xs text-gray-400 mt-1">
                Estimá qué porcentaje ocupa cada grupo en el plato. Si completás estos campos, los cuatro deben sumar 100%.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {COMPOSICION.map((item) => (
                <div key={item.key}>
                  <label className="block text-xs text-gray-300 mb-1">
                    {item.label} (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={comidaEditando[item.key]}
                    onChange={(e) => setComidaEditando({
                      ...comidaEditando,
                      [item.key]: e.target.value,
                    })}
                    placeholder="0"
                    className="w-full rounded-lg bg-gray-900 border border-gray-700 px-3 py-2"
                  />
                </div>
              ))}
            </div>

            <p className={`text-sm ${
              COMPOSICION.every((item) => comidaEditando[item.key] !== '')
                ? porcentajeComposicion(comidaEditando) === 100
                  ? 'text-green-400'
                  : 'text-orange-300'
                : 'text-gray-500'
            }`}>
              {COMPOSICION.every((item) => comidaEditando[item.key] !== '')
                ? `Total: ${porcentajeComposicion(comidaEditando)}%`
                : 'Composición opcional: podés dejarla sin completar.'}
            </p>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Observaciones de esta comida</label>
            <textarea
              rows={2}
              value={comidaEditando.observaciones}
              onChange={(e) => setComidaEditando({ ...comidaEditando, observaciones: e.target.value })}
              placeholder="Sensaciones, hambre, contexto..."
              className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3 resize-y"
            />
          </div>

          <button
            onClick={guardarComida}
            disabled={guardando}
            className="w-full rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 py-3 font-semibold flex items-center justify-center gap-2"
          >
            <Save size={18} />
            Guardar comida
          </button>
        </section>
      )}

      <section className="rounded-2xl bg-gray-900 border border-gray-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <Utensils size={20} className="text-orange-300" />
            Registro de comidas
          </h2>
          <span className="text-xs text-gray-500">{comidas.length} registradas</span>
        </div>

        {comidas.length === 0 ? (
          <p className="text-sm text-gray-500 py-5 text-center">
            Todavía no registraste comidas para este día.
          </p>
        ) : (
          <div className="space-y-3">
            {comidas.map((comida) => (
              <article
                key={comida.id}
                className="rounded-xl bg-gray-800/80 border border-gray-700 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{comida.categoria}</h3>
                      {comida.hora && (
                        <span className="text-xs text-gray-400">{comida.hora}</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-300 mt-2 whitespace-pre-wrap break-words">
                      {comida.alimentos}
                    </p>
                    {comida.cantidad && (
                      <p className="text-xs text-gray-400 mt-1">
                        Cantidad: {comida.cantidad}
                      </p>
                    )}
                    {comida.observaciones && (
                      <p className="text-xs text-gray-400 mt-2">
                        Nota: {comida.observaciones}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setComidaEditando({ ...comida });
                        setMostrarFormulario(true);
                      }}
                      className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => eliminarComida(comida.id)}
                      className="p-2 rounded-lg bg-red-950/60 hover:bg-red-900 text-red-300"
                      aria-label="Eliminar comida"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                {porcentajeComposicion(comida) === 100 && (
                  <div className="mt-3 pt-3 border-t border-gray-700 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-gray-400">
                    {COMPOSICION.map((item) => (
                      <span key={item.key}>
                        {item.label}: <b className="text-gray-200">{comida[item.key]}%</b>
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-gray-900 border border-gray-800 p-4 space-y-4">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <Activity size={20} className="text-orange-300" />
          Seguimiento diario
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm text-gray-300 mb-2">
              <Scale size={17} /> Peso (kg)
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={peso}
              onChange={(e) => setPeso(e.target.value)}
              placeholder="Opcional"
              className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Nivel de energía
            </label>
            <select
              value={energia}
              onChange={(e) => setEnergia(e.target.value)}
              className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3"
            >
              <option value="">Sin registrar</option>
              {Array.from({ length: 10 }, (_, index) => index + 1).map((valor) => (
                <option key={valor} value={valor}>
                  {valor}/10
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm text-gray-300 mb-2">
            Observaciones del día
          </label>
          <textarea
            rows={3}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Cómo te sentiste, entrenamiento, descanso, sensaciones..."
            className="w-full rounded-xl bg-gray-800 border border-gray-700 px-3 py-3 resize-y"
          />
        </div>

        <button
          onClick={guardarSeguimiento}
          disabled={guardando}
          className="w-full rounded-xl bg-gray-700 hover:bg-gray-600 disabled:opacity-50 py-3 font-semibold flex items-center justify-center gap-2"
        >
          <Save size={18} />
          Guardar seguimiento
        </button>
      </section>

      <section className="rounded-2xl bg-gray-900 border border-gray-800 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <FileText className="text-orange-300" size={21} />
          <h2 className="font-bold text-lg">Informe del día</h2>
        </div>

        <p className="text-sm text-gray-400">
          Cuando termines de cargar tus datos, generá el informe. Vas a poder revisarlo antes de abrir WhatsApp.
        </p>

        <button
          onClick={generarReporte}
          className="w-full rounded-xl bg-orange-600 hover:bg-orange-500 py-3 font-semibold flex items-center justify-center gap-2"
        >
          <FileText size={18} />
          Generar informe diario
        </button>
      </section>

      {mostrarReporte && (
        <section className="rounded-2xl bg-gray-900 border border-orange-700/60 p-4 space-y-4">
          <div className="flex justify-between items-center gap-2">
            <h2 className="font-bold text-lg">Revisar informe</h2>
            <button
              onClick={() => {
                setMostrarReporte(false);
                setReporteRevisado(false);
              }}
              aria-label="Cerrar informe"
            >
              <X size={21} />
            </button>
          </div>

          <textarea
            value={reporte}
            onChange={(e) => {
              setReporte(e.target.value);
              setReporteRevisado(false);
            }}
            rows={18}
            className="w-full rounded-xl bg-gray-950 border border-gray-700 p-3 text-sm text-gray-200 leading-relaxed resize-y"
          />

          <button
            onClick={copiarReporte}
            className="w-full rounded-xl bg-gray-700 hover:bg-gray-600 py-3 font-semibold flex items-center justify-center gap-2"
          >
            <Clipboard size={18} />
            Copiar informe
          </button>

          <label className="flex items-start gap-3 rounded-xl bg-gray-800 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={reporteRevisado}
              onChange={(e) => setReporteRevisado(e.target.checked)}
              className="mt-1 accent-orange-500"
            />
            <span className="text-sm text-gray-200">
              Revisé el informe y confirmo que los datos están correctos.
            </span>
          </label>

          <button
            onClick={enviarAWhatsApp}
            disabled={!reporteRevisado || !telefono || guardando}
            className="w-full rounded-xl bg-green-700 hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed py-3 font-semibold flex items-center justify-center gap-2"
          >
            <MessageCircle size={19} />
            Abrir mi WhatsApp
          </button>

          {!telefono && (
            <p className="text-xs text-orange-300">
              Primero guardá tu número personal en Configuración.
            </p>
          )}

          <p className="text-xs text-gray-500">
            La aplicación prepara el mensaje, pero no lo envía automáticamente. Vos decidís cuándo compartirlo.
          </p>
        </section>
      )}

      {guardando && (
        <div className="fixed bottom-4 right-4 z-50 rounded-xl bg-gray-800 border border-gray-700 px-4 py-3 shadow-xl flex items-center gap-2 text-sm">
          <Loader2 className="animate-spin" size={17} />
          Guardando...
        </div>
      )}

      <p className="text-xs text-gray-500 text-center px-3">
        Este registro es una herramienta de seguimiento personal. No reemplaza las indicaciones de tu nutricionista deportivo.
      </p>
    </div>
  );
}
