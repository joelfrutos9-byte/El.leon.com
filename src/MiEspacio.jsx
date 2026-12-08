
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ChevronRight,
  Dumbbell,
  Flag,
  HeartPulse,
  Loader2,
  Scale,
  ShieldCheck,
  Utensils,
  Droplets
} from 'lucide-react';

import { supabase } from './supabaseClient';
import EntrenamientoPersonal from './EntrenamientoPersonal';
import MiCampamento from './MiCampamento';
import AlimentacionAtleta from './AlimentacionAtleta';
import RecuperacionAtleta from './RecuperacionAtleta';
import MiProgreso from './MiProgreso';
import GoogleSheetsConnect from './componentes/GoogleSheetsConnect';
import NutricionPersonal from './NutricionPersonal';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

const SECCIONES = [
  {
    id: 'entrenamiento',
    titulo: 'Entrenamiento',
    descripcion: 'Rutinas, sesiones y registros',
    icono: Dumbbell
  },
  {
    id: 'campamento',
    titulo: 'Mi Campamento',
    descripcion: 'Objetivos y planificación',
    icono: Flag
  },
  {
    id: 'alimentacion',
    titulo: 'Alimentación',
    descripcion: 'Comidas, peso y agua',
    icono: Utensils
  },
  {
    id: 'recuperacion',
    titulo: 'Recuperación',
    descripcion: 'Sueño, energía y fatiga',
    icono: HeartPulse
  }
];

function AccesoSeccion({ seccion, onClick }) {
  const Icono = seccion.icono;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-36 flex-col justify-between rounded-3xl border border-zinc-800 bg-zinc-950 p-5 text-left transition hover:border-yellow-400/50 hover:bg-zinc-900 active:scale-[0.98]"
    >
      <div className="flex items-start justify-between">
        <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-3 text-yellow-400">
          <Icono className="h-6 w-6" />
        </div>

        <ChevronRight className="h-5 w-5 text-zinc-600 transition group-hover:translate-x-1 group-hover:text-yellow-400" />
      </div>

      <div>
        <h3 className="text-sm font-black uppercase text-white">
          {seccion.titulo}
        </h3>

        <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">
          {seccion.descripcion}
        </p>
      </div>
    </button>
  );
}

function Indicador({ icono: Icono, titulo, valor, unidad = '' }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
      <Icono className="mb-3 h-5 w-5 text-yellow-400" />

      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">
        {titulo}
      </p>

      <p className="mt-1 text-2xl font-black text-white">
        {valor}
        <span className="ml-1 text-xs font-bold text-zinc-500">
          {unidad}
        </span>
      </p>
    </div>
  );
}

export default function MiEspacio({ session }) {
  const [seccion, setSeccion] = useState('inicio');
  const [usuario, setUsuario] = useState(session?.user || null);

  const [campamento, setCampamento] = useState(null);
  const [registros, setRegistros] = useState([]);
  const [registrosNutricion, setRegistrosNutricion] = useState([]);
  const [sesiones, setSesiones] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const esJoel =
    usuario?.email?.toLowerCase() === ADMIN_EMAIL;

  const nombreUsuario = esJoel
    ? 'Joel Díaz'
    : usuario?.user_metadata?.full_name ||
      usuario?.user_metadata?.name ||
      usuario?.email?.split('@')[0] ||
      'Atleta';

  const cargarResumen = useCallback(async () => {
    setCargando(true);
    setError('');

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        setUsuario(null);
        throw new Error('Iniciá sesión para acceder a tu espacio.');
      }

      setUsuario(user);
      setCampamento(user.user_metadata?.mi_campamento || null);

      const cuentaPropietario =
        user.email?.toLowerCase() === ADMIN_EMAIL;

      const [logsResult, sessionsResult] = await Promise.all([
        supabase
          .from('athlete_daily_logs')
          .select('log_date, body_weight_kg, water_liters, sleep_hours, energy, fatigue, soreness')
          .eq('user_id', user.id)
          .order('log_date', { ascending: false })
          .limit(90),

        supabase
          .from('training_sessions')
          .select('id, session_type, session_date, intensity, duration_minutes')
          .eq('user_id', user.id)
          .order('session_date', { ascending: false })
          .limit(200)
      ]);

      if (logsResult.error) throw logsResult.error;
      if (sessionsResult.error) throw sessionsResult.error;

      setRegistros(logsResult.data || []);
      setSesiones(sessionsResult.data || []);

      if (cuentaPropietario) {
        const { data: nutricionData, error: nutricionError } =
          await supabase
            .from('nutrition_daily_logs')
            .select('log_date, meals, water_liters, body_weight_kg, energy, notes')
            .eq('user_id', user.id)
            .order('log_date', { ascending: false })
            .limit(365);

        if (nutricionError) {
          console.error(
            'Error cargando registros de nutrición:',
            nutricionError
          );
          setRegistrosNutricion([]);
        } else {
          setRegistrosNutricion(nutricionData || []);
        }
      } else {
        setRegistrosNutricion([]);
      }
    } catch (err) {
      setError(err.message || 'No se pudo cargar el resumen.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarResumen();
  }, [cargarResumen]);

  // Para Joel se usan los registros de nutrición.
  // Para alumnos se usan los registros generales del atleta.
  const registrosDePesoYAgua = esJoel
    ? registrosNutricion
    : registros;

  const ultimoPeso = useMemo(
    () => registrosDePesoYAgua.find(
      r => r.body_weight_kg !== null && r.body_weight_kg !== undefined
    ),
    [registrosDePesoYAgua]
  );

  const promedioAgua = useMemo(() => {
    const valores = registrosDePesoYAgua
      .filter(r => r.water_liters !== null && r.water_liters !== undefined)
      .slice(0, 7)
      .map(r => Number(r.water_liters))
      .filter(Number.isFinite);

    if (!valores.length) return '—';

    return (
      valores.reduce((total, valor) => total + valor, 0) /
      valores.length
    ).toFixed(1);
  }, [registrosDePesoYAgua]);

  const entrenamientosMes = useMemo(() => {
    const limite = new Date();
    limite.setDate(limite.getDate() - 30);

    return sesiones.filter(
      s => new Date(`${s.session_date}T12:00:00`) >= limite
    ).length;
  }, [sesiones]);

  const campamentoActivo = campamento?.nombre || 'Sin campamento activo';

  const pesoObjetivo = campamento?.pesoObjetivo
    ? `${campamento.pesoObjetivo} kg`
    : 'Sin definir';

  const tituloSeccion = {
    entrenamiento: 'Entrenamiento',
    campamento: 'Mi Campamento',
    alimentacion: esJoel ? 'Mi nutrición' : 'Alimentación',
    recuperacion: 'Recuperación',
    progreso: 'Mi Progreso'
  };

  const volverInicio = () => {
    setSeccion('inicio');
    cargarResumen();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">

      {seccion !== 'inicio' && (
        <button
          type="button"
          onClick={volverInicio}
          className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs font-bold uppercase text-zinc-300 transition hover:border-yellow-400/40 hover:text-yellow-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Mi Espacio
        </button>
      )}

      {seccion === 'inicio' ? (
        <>
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-yellow-400/5 blur-3xl" />

            <div className="relative space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-yellow-400">
                    EL LEÓN BOXEO
                  </p>

                  <h1 className="mt-1 text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
                    MI ESPACIO
                  </h1>
                </div>

                {esJoel && (
                  <span className="flex items-center gap-1.5 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-2 text-[9px] font-black uppercase text-yellow-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Administrador
                  </span>
                )}
              </div>

              <p className="text-sm font-bold text-zinc-300">
                Hola, {nombreUsuario}.
              </p>

              <p className="text-xs text-zinc-500">
                Tu preparación, tus objetivos y tu evolución.
              </p>
            </div>
          </section>

          <button
            type="button"
            onClick={() => setSeccion('campamento')}
            className="relative w-full overflow-hidden rounded-3xl border border-yellow-400/25 bg-gradient-to-br from-yellow-400/10 to-zinc-950 p-5 text-left transition hover:border-yellow-400/50 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-yellow-400">
                Mi campamento actual
              </span>

              <span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1 text-[9px] font-black uppercase text-yellow-400">
                {campamento?.estado || 'Por definir'}
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-black uppercase text-white">
              {campamentoActivo}
            </h2>

            <p className="mt-1 text-xs text-zinc-400">
              {campamento?.objetivoPrincipal ||
                'Definí tus objetivos y organizá tu próxima etapa.'}
            </p>

            <div className="mt-5 flex items-end justify-between gap-3">
              <div>
                <p className="text-[9px] font-bold uppercase text-zinc-500">
                  Peso objetivo
                </p>

                <p className="mt-1 text-2xl font-black text-yellow-400">
                  {pesoObjetivo}
                </p>
              </div>

              <span className="flex items-center gap-2 text-[10px] font-black uppercase text-yellow-400">
                Ver campamento
                <ChevronRight className="h-4 w-4" />
              </span>
            </div>
          </button>

          <section className="space-y-3">
            <div className="px-1">
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                Mi preparación
              </h2>

              <p className="mt-1 text-[10px] text-zinc-500">
                Entrá a cada área de tu espacio personal.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {SECCIONES.map(item => (
                <AccesoSeccion
                  key={item.id}
                  seccion={item}
                  onClick={() => setSeccion(item.id)}
                />
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-white">
                  Mi Progreso
                </h2>

                <p className="mt-1 text-[10px] text-zinc-500">
                  Tu evolución a partir de los registros reales.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSeccion('progreso')}
                className="text-[10px] font-black uppercase text-yellow-400"
              >
                Ver todo →
              </button>
            </div>

            {cargando ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-xs text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin text-yellow-400" />
                Cargando estadísticas...
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-300">
                {error}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Indicador
                  icono={Scale}
                  titulo="Último peso"
                  valor={ultimoPeso?.body_weight_kg ?? '—'}
                  unidad={ultimoPeso ? 'kg' : ''}
                />

                <Indicador
                  icono={Activity}
                  titulo="Entrenamientos"
                  valor={entrenamientosMes}
                  unidad="30 días"
                />

                <Indicador
                  icono={Droplets}
                  titulo="Agua promedio"
                  valor={promedioAgua}
                  unidad={promedioAgua === '—' ? '' : 'L'}
                />
              </div>
            )}
          </section>

          <p className="pt-3 text-center text-[9px] text-zinc-600">
            EL LEÓN · Tu progreso pertenece a tu cuenta.
          </p>
        </>
      ) : (
        <>
          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-yellow-400">
              EL LEÓN · MI ESPACIO
            </p>

            <h1 className="mt-2 text-2xl font-black uppercase text-white">
              {tituloSeccion[seccion] || 'Mi Progreso'}
            </h1>
          </section>

          {seccion === 'entrenamiento' && (
            <div className="space-y-4">
              {esJoel && (
                <GoogleSheetsConnect session={session} />
              )}

              <EntrenamientoPersonal />
            </div>
          )}

          {seccion === 'campamento' && (
            <MiCampamento />
          )}

          {seccion === 'alimentacion' && (
            esJoel ? (
              <NutricionPersonal />
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/5 p-4">
                  <p className="text-xs leading-relaxed text-zinc-300">
                    Registrá tus comidas, peso corporal y consumo de agua. Todo queda asociado a tu cuenta.
                  </p>
                </div>

                <AlimentacionAtleta />
              </div>
            )
          )}

          {seccion === 'recuperacion' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/5 p-4">
                <p className="text-xs leading-relaxed text-zinc-300">
                  Controlá tu descanso, energía, fatiga y molestias musculares para acompañar tu preparación.
                </p>
              </div>

              <RecuperacionAtleta />
            </div>
          )}

          {seccion === 'progreso' && (
            <MiProgreso
              registros={registros}
              sesiones={sesiones}
              registrosNutricion={registrosNutricion}
              mostrarNutricion={esJoel}
            />
          )}
        </>
      )}
    </div>
  );
}
