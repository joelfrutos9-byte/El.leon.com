
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Dumbbell,
  ExternalLink,
  Flame,
  History,
  Loader2,
  Plus,
  Save,
  Timer,
  Trash2,
  TrendingUp,
  X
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
    id: 'bolsa',
    nombre: 'Bolsa',
    descripcion: 'Rounds, técnica y resistencia',
    url: 'https://docs.google.com/spreadsheets/d/1fGP_SLwsMdSaj_1sMEqeyqQv8-9mUz4I/edit?usp=drivesdk&ouid=111845954219088078552&rtpof=true&sd=true',
    icono: Timer
  }
];

const hoy = () => {
  const fecha = new Date();
  const local = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const formatoFecha = (fecha) => {
  if (!fecha) return 'Sin fecha';
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const nuevoEjercicio = () => ({
  exercise_name: '',
  sets: [
    { reps: '10', weight_kg: '0' },
    { reps: '10', weight_kg: '0' },
    { reps: '10', weight_kg: '0' }
  ]
});

const nuevoRound = (numero) => ({
  round_number: numero,
  duration_seconds: '180',
  focus: 'Libre',
  intensity: '7',
  notes: ''
});

const clasesInput =
  'w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-yellow-400';

const clasesLabel =
  'block text-[11px] text-zinc-400 font-bold uppercase mb-2';

export default function Entrenamiento() {
  const [usuario, setUsuario] = useState(null);
  const [sesiones, setSesiones] = useState([]);
  const [tipo, setTipo] = useState('pesas');
  const [fecha, setFecha] = useState(hoy());
  const [intensidad, setIntensidad] = useState('7');
  const [duracion, setDuracion] = useState('');
  const [notas, setNotas] = useState('');
  const [ejercicios, setEjercicios] = useState([nuevoEjercicio()]);
  const [rounds, setRounds] = useState([
    nuevoRound(1),
    nuevoRound(2),
    nuevoRound(3)
  ]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const mostrarMensaje = (tipoMensaje, texto) => {
    setMensaje({ tipo: tipoMensaje, texto });
  };

  const cargarSesiones = useCallback(async () => {
    setCargando(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        setUsuario(null);
        setSesiones([]);
        return;
      }

      setUsuario(user);

      const { data, error } = await supabase
        .from('training_sessions')
        .select(`
          *,
          training_exercises (
            *,
            training_sets (*)
          ),
          training_rounds (*)
        `)
        .eq('user_id', user.id)
        .order('session_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSesiones(data || []);
    } catch (error) {
      mostrarMensaje(
        'error',
        error.message || 'No se pudo cargar el historial.'
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarSesiones();
  }, [cargarSesiones]);

  const agregarEjercicio = () => {
    setEjercicios(actuales => [...actuales, nuevoEjercicio()]);
  };

  const eliminarEjercicio = (indice) => {
    setEjercicios(actuales =>
      actuales.filter((_, i) => i !== indice)
    );
  };

  const actualizarEjercicio = (indice, campo, valor) => {
    setEjercicios(actuales =>
      actuales.map((ejercicio, i) =>
        i === indice
          ? { ...ejercicio, [campo]: valor }
          : ejercicio
      )
    );
  };

  const agregarSerie = (indice) => {
    setEjercicios(actuales =>
      actuales.map((ejercicio, i) =>
        i === indice
          ? {
              ...ejercicio,
              sets: [
                ...ejercicio.sets,
                { reps: '10', weight_kg: '0' }
              ]
            }
          : ejercicio
      )
    );
  };

  const eliminarSerie = (indiceEjercicio, indiceSerie) => {
    setEjercicios(actuales =>
      actuales.map((ejercicio, i) =>
        i === indiceEjercicio
          ? {
              ...ejercicio,
              sets: ejercicio.sets.filter(
                (_, j) => j !== indiceSerie
              )
            }
          : ejercicio
      )
    );
  };

  const actualizarSerie = (
    indiceEjercicio,
    indiceSerie,
    campo,
    valor
  ) => {
    setEjercicios(actuales =>
      actuales.map((ejercicio, i) =>
        i === indiceEjercicio
          ? {
              ...ejercicio,
              sets: ejercicio.sets.map((serie, j) =>
                j === indiceSerie
                  ? { ...serie, [campo]: valor }
                  : serie
              )
            }
          : ejercicio
      )
    );
  };

  const agregarRound = () => {
    setRounds(actuales => [
      ...actuales,
      nuevoRound(actuales.length + 1)
    ]);
  };

  const eliminarRound = (indice) => {
    setRounds(actuales =>
      actuales
        .filter((_, i) => i !== indice)
        .map((round, i) => ({
          ...round,
          round_number: i + 1
        }))
    );
  };

  const actualizarRound = (indice, campo, valor) => {
    setRounds(actuales =>
      actuales.map((round, i) =>
        i === indice
          ? { ...round, [campo]: valor }
          : round
      )
    );
  };

  const limpiarFormulario = () => {
    setFecha(hoy());
    setIntensidad('7');
    setDuracion('');
    setNotas('');
    setEjercicios([nuevoEjercicio()]);
    setRounds([
      nuevoRound(1),
      nuevoRound(2),
      nuevoRound(3)
    ]);
  };

  const guardarSesion = async (evento) => {
    evento.preventDefault();
    setMensaje(null);

    if (!usuario) {
      mostrarMensaje('error', 'Iniciá sesión para registrar entrenamientos.');
      return;
    }

    if (tipo === 'pesas') {
      const validos = ejercicios.filter(
        ejercicio =>
          ejercicio.exercise_name.trim() &&
          ejercicio.sets.length > 0 &&
          ejercicio.sets.every(
            serie =>
              Number(serie.reps) > 0 &&
              Number(serie.weight_kg) >= 0
          )
      );

      if (validos.length === 0) {
        mostrarMensaje(
          'error',
          'Agregá al menos un ejercicio con series válidas.'
        );
        return;
      }
    }

    if (tipo === 'bolsa' && rounds.length === 0) {
      mostrarMensaje('error', 'Agregá al menos un round.');
      return;
    }

    setGuardando(true);

    let sessionId = null;

    try {
      const registro = {
        user_id: usuario.id,
        session_type: tipo,
        session_date: fecha,
        intensity: Number(intensidad),
        duration_minutes: duracion ? Number(duracion) : null,
        notes: notas.trim() || null
      };

      const { data: sesion, error: errorSesion } = await supabase
        .from('training_sessions')
        .insert(registro)
        .select()
        .single();

      if (errorSesion) throw errorSesion;

      sessionId = sesion.id;

      if (tipo === 'pesas') {
        const ejerciciosValidos = ejercicios.filter(
          ejercicio => ejercicio.exercise_name.trim()
        );

        const { data: ejerciciosGuardados, error: errorEjercicios } =
          await supabase
            .from('training_exercises')
            .insert(
              ejerciciosValidos.map((ejercicio, indice) => ({
                session_id: sessionId,
                exercise_name: ejercicio.exercise_name.trim(),
                position: indice
              }))
            )
            .select();

        if (errorEjercicios) throw errorEjercicios;

        const seriesParaGuardar = [];

        ejerciciosGuardados.forEach((ejercicioGuardado, indice) => {
          const ejercicioOriginal = ejerciciosValidos[indice];

          ejercicioOriginal.sets.forEach((serie, numero) => {
            seriesParaGuardar.push({
              exercise_id: ejercicioGuardado.id,
              set_number: numero + 1,
              reps: Number(serie.reps),
              weight_kg: Number(serie.weight_kg)
            });
          });
        });

        if (seriesParaGuardar.length > 0) {
          const { error: errorSeries } = await supabase
            .from('training_sets')
            .insert(seriesParaGuardar);

          if (errorSeries) throw errorSeries;
        }
      }

      if (tipo === 'bolsa') {
        const roundsParaGuardar = rounds.map((round, indice) => ({
          session_id: sessionId,
          round_number: indice + 1,
          duration_seconds: Number(round.duration_seconds),
          focus: round.focus,
          intensity: Number(round.intensity),
          notes: round.notes.trim() || null
        }));

        const { error: errorRounds } = await supabase
          .from('training_rounds')
          .insert(roundsParaGuardar);

        if (errorRounds) throw errorRounds;
      }

      limpiarFormulario();
      await cargarSesiones();

      mostrarMensaje(
        'success',
        '¡Entrenamiento guardado! Tu historial y estadísticas se actualizaron.'
      );
    } catch (error) {
      // Si falla el detalle, eliminamos la sesión incompleta.
      if (sessionId) {
        await supabase
          .from('training_sessions')
          .delete()
          .eq('id', sessionId);
      }

      mostrarMensaje(
        'error',
        error.message || 'No se pudo guardar el entrenamiento.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const resumen = useMemo(() => {
    const pesas = sesiones.filter(s => s.session_type === 'pesas');
    const bolsa = sesiones.filter(s => s.session_type === 'bolsa');

    const promedio = lista => {
      if (!lista.length) return '—';
      const total = lista.reduce(
        (suma, sesion) => suma + Number(sesion.intensity || 0),
        0
      );
      return (total / lista.length).toFixed(1);
    };

    const minutos = sesiones.reduce(
      (suma, sesion) => suma + Number(sesion.duration_minutes || 0),
      0
    );

    const volumen = pesas.reduce((total, sesion) => {
      const series = (sesion.training_exercises || []).flatMap(
        ejercicio => ejercicio.training_sets || []
      );

      return total + series.reduce(
        (suma, serie) =>
          suma + Number(serie.reps || 0) * Number(serie.weight_kg || 0),
        0
      );
    }, 0);

    const roundsTotales = bolsa.reduce(
      (total, sesion) =>
        total + (sesion.training_rounds || []).length,
      0
    );

    return {
      total: sesiones.length,
      pesas: pesas.length,
      bolsa: bolsa.length,
      promedio: promedio(sesiones),
      minutos,
      volumen,
      roundsTotales
    };
  }, [sesiones]);

  if (!usuario && !cargando) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center text-white space-y-3">
        <Dumbbell className="w-10 h-10 text-yellow-400 mx-auto" />
        <h2 className="text-xl font-black uppercase">Tu entrenamiento</h2>
        <p className="text-sm text-zinc-400">
          Iniciá sesión para acceder a tus rutinas y guardar tu progreso.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-white">

      <header className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8">
        <span className="text-[10px] font-black tracking-widest text-yellow-400 uppercase">
          PANEL PERSONAL · EL LEÓN
        </span>
        <h2 className="text-3xl font-black uppercase mt-2">
          ENTRENAMIENTO
        </h2>
        <p className="text-sm text-zinc-400 mt-2">
          Planificá, registrá y analizá tu preparación.
        </p>
      </header>

      {mensaje && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 ${
          mensaje.tipo === 'success'
            ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
            : 'bg-red-950 text-red-400 border border-red-500/30'
        }`}>
          {mensaje.tipo === 'success'
            ? <CheckCircle2 className="w-4 h-4 shrink-0" />
            : <Activity className="w-4 h-4 shrink-0" />
          }
          {mensaje.texto}
          <button
            type="button"
            onClick={() => setMensaje(null)}
            className="ml-auto"
            aria-label="Cerrar mensaje"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ACCESO A LAS RUTINAS */}
      <section className="space-y-3">
        <h3 className="text-sm font-black uppercase tracking-wider">
          MIS RUTINAS
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {RUTINAS.map(rutina => {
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
                    <h4 className="font-black uppercase">{rutina.nombre}</h4>
                    <p className="text-xs text-zinc-500">
                      {rutina.descripcion}
                    </p>
                  </div>
                </div>

                <a
                  href={rutina.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-black py-3.5 rounded-xl text-xs uppercase flex items-center justify-center gap-2 transition-all"
                >
                  ABRIR MI RUTINA
                  <ExternalLink className="w-4 h-4" />
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* ESTADÍSTICAS */}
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

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <Timer className="w-5 h-5 text-yellow-400 mb-2" />
            <p className="text-2xl font-black">{resumen.bolsa}</p>
            <p className="text-[10px] text-zinc-500 uppercase font-bold">
              Sesiones de bolsa
            </p>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <Flame className="w-5 h-5 text-yellow-400 mb-2" />
            <p className="text-2xl font-black">
              {resumen.promedio}
              {resumen.promedio !== '—' && '/10'}
            </p>
            <p className="text-[10px] text-zinc-500 uppercase font-bold">
              Intensidad media
            </p>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <Clock3 className="w-5 h-5 text-yellow-400 mb-2" />
            <p className="text-2xl font-black">{resumen.minutos}</p>
            <p className="text-[10px] text-zinc-500 uppercase font-bold">
              Minutos registrados
            </p>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
            <Activity className="w-5 h-5 text-yellow-400 mb-2" />
            <p className="text-2xl font-black">{resumen.roundsTotales}</p>
            <p className="text-[10px] text-zinc-500 uppercase font-bold">
              Rounds de bolsa
            </p>
          </div>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
          <p className="text-xs text-zinc-500 uppercase font-bold">
            Volumen acumulado en pesas
          </p>
          <p className="text-xl font-black text-yellow-400 mt-1">
            {Math.round(resumen.volumen).toLocaleString('es-AR')} kg
          </p>
          <p className="text-[10px] text-zinc-600 mt-1">
            Suma de repeticiones × carga registrada en las series.
          </p>
        </div>
      </section>

      {/* REGISTRO */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 sm:p-7 space-y-5">
        <div>
          <h3 className="text-lg font-black uppercase flex items-center gap-2">
            <Activity className="w-5 h-5 text-yellow-400" />
            REGISTRAR ENTRENAMIENTO
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            Cargá lo que realmente hiciste. Cada registro alimenta tu progreso.
          </p>
        </div>

        <form onSubmit={guardarSesion} className="space-y-5">

          <div>
            <label className={clasesLabel}>Disciplina</label>
            <div className="grid grid-cols-2 gap-2">
              {RUTINAS.map(rutina => (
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={clasesLabel}>Fecha</label>
              <input
                type="date"
                required
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                className={clasesInput}
              />
            </div>

            <div>
              <label className={clasesLabel}>Intensidad general</label>
              <select
                value={intensidad}
                onChange={e => setIntensidad(e.target.value)}
                className={clasesInput}
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
                  <option key={n} value={n}>{n}/10</option>
                ))}
              </select>
            </div>

            <div>
              <label className={clasesLabel}>Duración total (min)</label>
              <input
                type="number"
                min="1"
                value={duracion}
                onChange={e => setDuracion(e.target.value)}
                placeholder="Ej. 60"
                className={clasesInput}
              />
            </div>
          </div>

          {/* FORMULARIO DE PESAS */}
          {tipo === 'pesas' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-black uppercase text-sm">
                  Ejercicios realizados
                </h4>
                <button
                  type="button"
                  onClick={agregarEjercicio}
                  className="text-xs font-black text-yellow-400 flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  AGREGAR EJERCICIO
                </button>
              </div>

              {ejercicios.map((ejercicio, indice) => (
                <div
                  key={indice}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-yellow-400 uppercase">
                      EJERCICIO {indice + 1}
                    </span>
                    {ejercicios.length > 1 && (
                      <button
                        type="button"
                        onClick={() => eliminarEjercicio(indice)}
                        className="text-zinc-500 hover:text-red-400"
                        aria-label="Eliminar ejercicio"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    value={ejercicio.exercise_name}
                    onChange={e =>
                      actualizarEjercicio(
                        indice,
                        'exercise_name',
                        e.target.value
                      )
                    }
                    placeholder="Nombre del ejercicio"
                    className={clasesInput}
                  />

                  <div className="grid grid-cols-[0.7fr_1fr_1fr_auto] gap-2 text-[10px] text-zinc-500 uppercase font-bold">
                    <span>Serie</span>
                    <span>Reps</span>
                    <span>Peso kg</span>
                    <span></span>
                  </div>

                  {ejercicio.sets.map((serie, indiceSerie) => (
                    <div
                      key={indiceSerie}
                      className="grid grid-cols-[0.7fr_1fr_1fr_auto] gap-2 items-center"
                    >
                      <span className="text-xs text-zinc-400 font-bold">
                        {indiceSerie + 1}
                      </span>
                      <input
                        type="number"
                        min="1"
                        required
                        value={serie.reps}
                        onChange={e =>
                          actualizarSerie(
                            indice,
                            indiceSerie,
                            'reps',
                            e.target.value
                          )
                        }
                        className="min-w-0 bg-black border border-zinc-700 rounded-lg px-2 py-2.5 text-white text-sm"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        required
                        value={serie.weight_kg}
                        onChange={e =>
                          actualizarSerie(
                            indice,
                            indiceSerie,
                            'weight_kg',
                            e.target.value
                          )
                        }
                        className="min-w-0 bg-black border border-zinc-700 rounded-lg px-2 py-2.5 text-white text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          eliminarSerie(indice, indiceSerie)
                        }
                        disabled={ejercicio.sets.length === 1}
                        className="text-zinc-500 hover:text-red-400 disabled:opacity-20"
                        aria-label="Eliminar serie"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => agregarSerie(indice)}
                    className="text-xs text-yellow-400 font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    AGREGAR SERIE
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* FORMULARIO DE BOLSA */}
          {tipo === 'bolsa' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-black uppercase text-sm">
                  Rounds realizados
                </h4>
                <button
                  type="button"
                  onClick={agregarRound}
                  className="text-xs font-black text-yellow-400 flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  AGREGAR ROUND
                </button>
              </div>

              {rounds.map((round, indice) => (
                <div
                  key={indice}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-yellow-400 uppercase">
                      ROUND {indice + 1}
                    </span>
                    {rounds.length > 1 && (
                      <button
                        type="button"
                        onClick={() => eliminarRound(indice)}
                        className="text-zinc-500 hover:text-red-400"
                        aria-label="Eliminar round"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={clasesLabel}>
                        Duración (segundos)
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={round.duration_seconds}
                        onChange={e =>
                          actualizarRound(
                            indice,
                            'duration_seconds',
                            e.target.value
                          )
                        }
                        className={clasesInput}
                      />
                    </div>

                    <div>
                      <label className={clasesLabel}>
                        Intensidad (1–10)
                      </label>
                      <select
                        value={round.intensity}
                        onChange={e =>
                          actualizarRound(
                            indice,
                            'intensity',
                            e.target.value
                          )
                        }
                        className={clasesInput}
                      >
                        {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
                          <option key={n} value={n}>{n}/10</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={clasesLabel}>Objetivo técnico</label>
                    <select
                      value={round.focus}
                      onChange={e =>
                        actualizarRound(indice, 'focus', e.target.value)
                      }
                      className={clasesInput}
                    >
                      <option>Libre</option>
                      <option>Técnica</option>
                      <option>Velocidad</option>
                      <option>Potencia</option>
                      <option>Defensa</option>
                      <option>Desplazamientos</option>
                      <option>Combinaciones</option>
                      <option>Resistencia</option>
                      <option>Ritmo de combate</option>
                    </select>
                  </div>

                  <div>
                    <label className={clasesLabel}>Observaciones del round</label>
                    <input
                      type="text"
                      value={round.notes}
                      onChange={e =>
                        actualizarRound(indice, 'notes', e.target.value)
                      }
                      placeholder="Ej.: mantener distancia, trabajar salidas..."
                      className={clasesInput}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className={clasesLabel}>Notas generales de la sesión</label>
            <textarea
              rows="3"
              value={notas}
              onChange={e => setNotas(e.target.value)}
              placeholder="Sensaciones, observaciones, objetivos cumplidos..."
              className={`${clasesInput} resize-none`}
            />
          </div>

          <button
            type="submit"
            disabled={guardando || cargando}
            className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-black font-black py-4 rounded-xl text-xs uppercase flex items-center justify-center gap-2"
          >
            {guardando
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Save className="w-4 h-4" />
            }
            {guardando ? 'GUARDANDO...' : 'GUARDAR ENTRENAMIENTO'}
          </button>
        </form>
      </section>

      {/* HISTORIAL */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-black uppercase flex items-center gap-2">
            <History className="w-5 h-5 text-yellow-400" />
            HISTORIAL
          </h3>
          <button
            type="button"
            onClick={cargarSesiones}
            className="text-xs text-yellow-400 font-bold"
          >
            ACTUALIZAR
          </button>
        </div>

        {cargando ? (
          <div className="py-8 text-center text-zinc-500 text-xs">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
            Cargando historial...
          </div>
        ) : sesiones.length === 0 ? (
          <p className="text-sm text-zinc-500 text-center py-8">
            Todavía no hay sesiones registradas. Tu progreso empieza acá.
          </p>
        ) : (
          <div className="space-y-3">
            {sesiones.map(sesion => {
              const esPesas = sesion.session_type === 'pesas';
              const ejerciciosSesion = sesion.training_exercises || [];
              const roundsSesion = sesion.training_rounds || [];

              return (
                <article
                  key={sesion.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-black text-sm uppercase">
                        {esPesas ? 'Pesas' : 'Bolsa'}
                      </p>
                      <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        {formatoFecha(sesion.session_date)}
                      </p>
                    </div>

                    <span className="text-[10px] font-black text-yellow-400 bg-yellow-400/10 px-2.5 py-1 rounded-full">
                      {sesion.intensity}/10
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px] text-zinc-400">
                    {sesion.duration_minutes && (
                      <span className="flex items-center gap-1">
                        <Clock3 className="w-3 h-3" />
                        {sesion.duration_minutes} min
                      </span>
                    )}

                    {esPesas && (
                      <span>
                        {ejerciciosSesion.length} ejercicios
                      </span>
                    )}

                    {!esPesas && (
                      <span>{roundsSesion.length} rounds</span>
                    )}
                  </div>

                  {esPesas && ejerciciosSesion.length > 0 && (
                    <div className="space-y-2 border-t border-zinc-800 pt-3">
                      {ejerciciosSesion.map(ejercicio => (
                        <div key={ejercicio.id}>
                          <p className="text-xs font-bold text-zinc-200">
                            {ejercicio.exercise_name}
                          </p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(ejercicio.training_sets || [])
                              .sort((a, b) => a.set_number - b.set_number)
                              .map(serie => (
                                <span
                                  key={serie.id}
                                  className="text-[10px] bg-black border border-zinc-800 rounded-md px-2 py-1 text-zinc-400"
                                >
                                  {serie.reps} × {serie.weight_kg} kg
                                </span>
                              ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!esPesas && roundsSesion.length > 0 && (
                    <div className="space-y-2 border-t border-zinc-800 pt-3">
                      {roundsSesion
                        .sort((a, b) => a.round_number - b.round_number)
                        .map(round => (
                          <div
                            key={round.id}
                            className="flex items-start justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-zinc-200">
                                Round {round.round_number}
                              </span>
                              <span className="text-zinc-500">
                                {' '}· {round.focus}
                              </span>
                              {round.notes && (
                                <p className="text-zinc-500 mt-1">
                                  {round.notes}
                                </p>
                              )}
                            </div>
                            <span className="text-zinc-400 whitespace-nowrap">
                              {Math.floor(round.duration_seconds / 60)}:
                              {String(round.duration_seconds % 60).padStart(2, '0')} min
                            </span>
                          </div>
                        ))}
                    </div>
                  )}

                  {sesion.notes && (
                    <p className="text-xs text-zinc-400 border-t border-zinc-800 pt-3 whitespace-pre-line">
                      {sesion.notes}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
