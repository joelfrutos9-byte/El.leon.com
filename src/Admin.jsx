
import React, { useEffect, useMemo, useState } from 'react';
import {
  Dumbbell,
  Timer,
  ExternalLink,
  CalendarDays,
  Activity,
  Save,
  History,
  TrendingUp,
  Loader2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { supabase } from './supabaseClient';

const RUTINAS = [
  {
    id: 'pesas',
    nombre: 'Pesas',
    descripcion: 'Fuerza y preparación física',
    url: 'https://docs.google.com/spreadsheets/d/1zU0ZdVQufqwAa-KolwznDg0KpSu9-TW2emGF8nvQGHg/edit?usp=drivesdk',
    icono: Dumbbell
  },
  {
    id: 'resistencia',
    nombre: 'Resistencia (Bolsa)',
    descripcion: 'Trabajo de bolsa, rounds y acondicionamiento',
    url: 'https://docs.google.com/spreadsheets/d/1fGP_SLwsMdSaj_1sMEqeyqQv8-9mUz4I/edit?usp=drivesdk&ouid=111845954219088078552&rtpof=true&sd=true',
    icono: Timer
  }
];

const FECHA_HOY = () => {
  const fecha = new Date();
  const local = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const FORMATO_FECHA = (fecha) => {
  if (!fecha) return 'Sin fecha';
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

export default function Entrenamiento() {
  const [sesiones, setSesiones] = useState([]);
  const [tipo, setTipo] = useState('pesas');
  const [fecha, setFecha] = useState(FECHA_HOY());
  const [intensidad, setIntensidad] = useState('7');
  const [peso, setPeso] = useState('');
  const [notas, setNotas] = useState('');
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    cargarSesiones();
  }, []);

  const cargarSesiones = async () => {
    setLoading(true);
    setMensaje(null);

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error('Iniciá sesión para ver tus entrenamientos.');

      const { data, error } = await supabase
        .from('entrenamientos_joel')
        .select('*')
        .order('fecha', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSesiones(data || []);
    } catch (error) {
      setMensaje({
        tipo: 'error',
        texto: error.message || 'No se pudo cargar el historial.'
      });
    } finally {
      setLoading(false);
    }
  };

  const guardarSesion = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error('No hay una sesión iniciada.');

      const registro = {
        user_id: user.id,
        tipo,
        fecha,
        completado: true,
        intensidad: Number(intensidad),
        peso: peso.trim() === '' ? null : Number(peso),
        notas: notas.trim() || null
      };

      const { data, error } = await supabase
        .from('entrenamientos_joel')
        .insert([registro])
        .select()
        .single();

      if (error) throw error;

      setSesiones((actuales) =>
        [data, ...actuales].sort((a, b) =>
          new Date(b.fecha) - new Date(a.fecha)
        )
      );

      setPeso('');
      setNotas('');
      setIntensidad('7');
      setFecha(FECHA_HOY());

      setMensaje({
        tipo: 'success',
        texto: '¡Sesión registrada! Tu progreso se actualizó.'
      });
    } catch (error) {
      setMensaje({
        tipo: 'error',
        texto: error.message || 'No se pudo guardar la sesión.'
      });
    } finally {
      setGuardando(false);
    }
  };

  const resumen = useMemo(() => {
    const pesas = sesiones.filter((s) => s.tipo === 'pesas');
    const resistencia = sesiones.filter((s) => s.tipo === 'resistencia');

    const promedio = (lista) => {
      if (!lista.length) return '—';
      const total = lista.reduce(
        (suma, item) => suma + (Number(item.intensidad) || 0),
        0
      );
      return (total / lista.length).toFixed(1);
    };

    return {
      total: sesiones.length,
      pesas: pesas.length,
      resistencia: resistencia.length,
      promedioPesas: promedio(pesas),
      promedioResistencia: promedio(resistencia)
    };
  }, [sesiones]);

  const abrirRutina = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-white">

      <header className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8">
        <span className="text-[10px] font-black tracking-widest text-yellow-400 uppercase">
          PANEL PERSONAL
        </span>
        <h2 className="text-3xl font-black uppercase mt-2">
          ENTRENAMIENTO
        </h2>
        <p className="text-sm text-zinc-400 mt-2">
          Tus rutinas, tus sesiones y tu evolución.
        </p>
      </header>

      {/* ACCESO A LAS RUTINAS */}
      <section className="space-y-3">
        <h3 className="text-sm font-black uppercase tracking-wider">
          MIS RUTINAS
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {RUTINAS.map((rutina) => {
            const Icono = rutina.icono;

            return (
              <article
                key={rutina.id}
                className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-yellow-400/10 text-yellow-400">
                    <Icono className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-black uppercase">
                      {rutina.nombre}
                    </h4>
                    <p className="text-xs text-zinc-500">
                      {rutina.descripcion}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => abrirRutina(rutina.url)}
                  className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-black py-3.5 rounded-xl text-xs uppercase flex items-center justify-center gap-2 transition-all"
                >
                  ABRIR MI RUTINA
                  <ExternalLink className="w-4 h-4" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* RESUMEN DEL PROGRESO */}
      <section className="space-y-3">
        <h3 className="text-sm font-black uppercase tracking-wider">
          MI PROGRESO
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <TrendingUp className="w-5 h-5 text-yellow-400 mb-2" />
            <p className="text-2xl font-black">{resumen.total}</p>
            <p className="text-[10px] text-zinc-500 uppercase font-bold">
              Sesiones totales
            </p>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <Dumbbell className="w-5 h-5 text-yellow-400 mb-2" />
            <p className="text-2xl font-black">{resumen.pesas}</p>
            <p className="text-[10px] text-zinc-500 uppercase font-bold">
              Sesiones de pesas
            </p>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 col-span-2 sm:col-span-1">
            <Timer className="w-5 h-5 text-yellow-400 mb-2" />
            <p className="text-2xl font-black">{resumen.resistencia}</p>
            <p className="text-[10px] text-zinc-500 uppercase font-bold">
              Resistencia / Bolsa
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <p className="text-xs text-zinc-500 uppercase font-bold">
              Intensidad promedio · Pesas
            </p>
            <p className="text-xl font-black text-yellow-400 mt-1">
              {resumen.promedioPesas}
              {resumen.promedioPesas !== '—' && '/10'}
            </p>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <p className="text-xs text-zinc-500 uppercase font-bold">
              Intensidad promedio · Resistencia
            </p>
            <p className="text-xl font-black text-yellow-400 mt-1">
              {resumen.promedioResistencia}
              {resumen.promedioResistencia !== '—' && '/10'}
            </p>
          </div>
        </div>
      </section>

      {/* REGISTRO DE SESIÓN */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 sm:p-7 space-y-5">
        <div>
          <h3 className="text-lg font-black uppercase flex items-center gap-2">
            <Activity className="w-5 h-5 text-yellow-400" />
            REGISTRAR ENTRENAMIENTO
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            Registrá la sesión después de realizarla. Abrir la planilla no suma progreso.
          </p>
        </div>

        <form onSubmit={guardarSesion} className="space-y-4">
          <div>
            <label className="block text-xs text-zinc-400 font-bold uppercase mb-2">
              Disciplina
            </label>
            <div className="grid grid-cols-2 gap-2">
              {RUTINAS.map((rutina) => (
                <button
                  key={rutina.id}
                  type="button"
                  onClick={() => setTipo(rutina.id)}
                  className={`p-3 rounded-xl border text-xs font-black uppercase transition-all ${
                    tipo === rutina.id
                      ? 'bg-yellow-400 text-black border-yellow-400'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  }`}
                >
                  {rutina.nombre}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 font-bold uppercase mb-2">
                Fecha
              </label>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 font-bold uppercase mb-2">
                Intensidad (1 a 10)
              </label>
              <select
                value={intensidad}
                onChange={(e) => setIntensidad(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}/10</option>
                ))}
              </select>
            </div>
          </div>

          {tipo === 'pesas' && (
            <div>
              <label className="block text-xs text-zinc-400 font-bold uppercase mb-2">
                Peso utilizado (opcional)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
                placeholder="Ej.: 40 kg"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-zinc-400 font-bold uppercase mb-2">
              Notas de la sesión
            </label>
            <textarea
              rows="3"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej.: ejercicios realizados, rounds, sensaciones, marcas..."
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={guardando}
            className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-black font-black py-4 rounded-xl text-xs uppercase flex items-center justify-center gap-2"
          >
            {guardando ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {guardando ? 'GUARDANDO...' : 'GUARDAR SESIÓN'}
          </button>
        </form>

        {mensaje && (
          <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            mensaje.tipo === 'success'
              ? 'bg-emerald-950 text-emerald-400'
              : 'bg-red-950 text-red-400'
          }`}>
            {mensaje.tipo === 'success'
              ? <CheckCircle2 className="w-4 h-4 shrink-0" />
              : <AlertCircle className="w-4 h-4 shrink-0" />
            }
            {mensaje.texto}
          </div>
        )}
      </section>

      {/* HISTORIAL */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 sm:p-7 space-y-4">
        <h3 className="text-lg font-black uppercase flex items-center gap-2">
          <History className="w-5 h-5 text-yellow-400" />
          HISTORIAL DE ENTRENAMIENTOS
        </h3>

        {loading ? (
          <div className="py-8 text-center text-zinc-500 text-xs">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
            Cargando historial...
          </div>
        ) : sesiones.length === 0 ? (
          <p className="text-sm text-zinc-500 text-center py-8">
            Todavía no hay sesiones registradas. Tu progreso empieza con la primera.
          </p>
        ) : (
          <div className="space-y-3">
            {sesiones.map((sesion) => (
              <article
                key={sesion.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-black text-sm uppercase">
                      {sesion.tipo === 'pesas' ? 'Pesas' : 'Resistencia (Bolsa)'}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" />
                      {FORMATO_FECHA(sesion.fecha)}
                    </p>
                  </div>
                  <span className="text-[10px] font-black text-yellow-400 bg-yellow-400/10 px-2.5 py-1 rounded-full">
                    {sesion.intensidad}/10
                  </span>
                </div>

                {sesion.peso !== null && sesion.peso !== undefined && (
                  <p className="text-xs text-zinc-300 mt-3">
                    Peso utilizado: <strong>{sesion.peso} kg</strong>
                  </p>
                )}

                {sesion.notas && (
                  <p className="text-xs text-zinc-400 mt-2 whitespace-pre-line">
                    {sesion.notas}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={cargarSesiones}
          className="text-xs text-yellow-400 font-bold hover:text-yellow-300"
        >
          ACTUALIZAR HISTORIAL
        </button>
      </section>
    </div>
  );
}
