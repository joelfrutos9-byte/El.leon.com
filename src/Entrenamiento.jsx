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
  X,
  BarChart3,
  Target,
  RefreshCw
} from 'lucide-react';
import { supabase } from './supabaseClient';

// =====================================================
// CONFIGURACIÓN
// =====================================================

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

const fechaLocal = (fecha) => new Date(`${fecha}T12:00:00`);

const formatoFecha = (fecha) => {
  if (!fecha) return 'Sin fecha';

  return fechaLocal(fecha).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatoCorto = (fecha) => {
  return fechaLocal(fecha).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit'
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

const obtenerLunes = (fecha) => {
  const dia = new Date(fecha);
  dia.setHours(12, 0, 0, 0);

  const diferencia = (dia.getDay() + 6) % 7;
  dia.setDate(dia.getDate() - diferencia);

  return dia;
};

const claveFecha = (fecha) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
};

const obtenerSemanas = (cantidad = 8) => {
  const lunesActual = obtenerLunes(new Date());

  return Array.from({ length: cantidad }, (_, indice) => {
    const lunes = new Date(lunesActual);
    lunes.setDate(lunes.getDate() - (cantidad - 1 - indice) * 7);

    const domingo = new Date(lunes);
    domingo.setDate(domingo.getDate() + 6);

    return {
      clave: claveFecha(lunes),
      inicio: lunes,
      fin: domingo,
      etiqueta: `${String(lunes.getDate()).padStart(2, '0')}/${String(
        lunes.getMonth() + 1
      ).padStart(2, '0')}`
    };
  });
};

// =====================================================
// GRÁFICO DE LÍNEAS
// =====================================================

function GraficoLinea({
  titulo,
  descripcion,
  datos,
  color = '#facc15',
  unidad = ''
}) {
  const valores = datos.map(dato => Number(dato.valor) || 0);
  const maximo = Math.max(...valores, 1);

  const ancho = 600;
  const alto = 230;
  const izquierda = 48;
  const derecha = 580;
  const arriba = 24;
  const abajo = 170;

  const puntos = datos.map((dato, indice) => {
    const x = datos.length === 1
      ? (izquierda + derecha) / 2
      : izquierda + (indice / (datos.length - 1)) * (derecha - izquierda);

    const y = abajo - (Number(dato.valor || 0) / maximo) * (abajo - arriba);

    return { x, y, ...dato };
  });

  const linea = puntos
    .map((punto, indice) =>
      `${indice === 0 ? 'M' : 'L'} ${punto.x} ${punto.y}`
    )
    .join(' ');

  const area = puntos.length
    ? `${linea} L ${puntos[puntos.length - 1].x} ${abajo} L ${puntos[0].x} ${abajo} Z`
    : '';

  const hayDatos = valores.some(valor => valor > 0);

  return (
    <article className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 sm:p-5 space-y-3">
      <div>
        <h4 className="font-black uppercase text-sm">{titulo}</h4>
        <p className="text-[11px] text-zinc-500 mt-1">{descripcion}</p>
      </div>

      {!hayDatos ? (
        <div className="h-48 flex flex-col items-center justify-center text-zinc-600 gap-2">
          <BarChart3 className="w-8 h-8" />
          <p className="text-xs">Todavía no hay datos suficientes.</p>
        </div>
      ) : (
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${ancho} ${alto}`}
            className="w-full h-auto"
            role="img"
            aria-label={titulo}
          >
            {[0, 1, 2, 3].map(nivel => {
              const y = arriba + (nivel / 3) * (abajo - arriba);

              return (
                <line
                  key={nivel}
                  x1={izquierda}
                  y1={y}
                  x2={derecha}
                  y2={y}
                  stroke="#27272a"
                  strokeDasharray="5 5"
                />
              );
            })}

            <path d={area} fill={color} opacity="0.10" />
            <path
              d={linea}
              fill="none"
              stroke={color}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {puntos.map((punto, indice) => (
              <g key={indice}>
                <circle
                  cx={punto.x}
                  cy={punto.y}
                  r="5"
                  fill={color}
                  stroke="#09090b"
                  strokeWidth="3"
                />
                <text
                  x={punto.x}
                  y={punto.y - 13}
                  fill="#fafafa"
                  fontSize="12"
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {punto.valor}{unidad}
                </text>
                <text
                  x={punto.x}
                  y="198"
                  fill="#71717a"
                  fontSize="11"
                  textAnchor="middle"
                >
                  {punto.etiqueta}
                </text>
              </g>
            ))}
          </svg>
        </div>
      )}
    </article>
  );
}

// =====================================================
// GRÁFICO DE BARRAS
// =====================================================

function GraficoBarras({
  titulo,
  descripcion,
  datos,
  unidad = 'kg'
}) {
  const maximo = Math.max(
    ...datos.map(dato => Number(dato.valor) || 0),
    1
  );

  const hayDatos = datos.some(dato => Number(dato.valor) > 0);

  const ancho = 600;
  const alto = 230;
  const izquierda = 28;
  const base = 170;
  const espacio = 600 / Math.max(datos.length, 1);
  const anchoBarra = Math.min(38, espacio * 0.55);

  return (
    <article className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 sm:p-5 space-y-3">
      <div>
        <h4 className="font-black uppercase text-sm">{titulo}</h4>
        <p className="text-[11px] text-zinc-500 mt-1">{descripcion}</p>
      </div>

      {!hayDatos ? (
        <div className="h-48 flex flex-col items-center justify-center text-zinc-600 gap-2">
          <BarChart3 className="w-8 h-8" />
          <p className="text-xs">Todavía no hay datos suficientes.</p>
        </div>
      ) : (
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${ancho} ${alto}`}
            className="w-full h-auto"
            role="img"
            aria-label={titulo}
          >
            {[0, 1, 2, 3].map(nivel => {
              const y = 24 + (nivel / 3) * (base - 24);

              return (
                <line
                  key={nivel}
                  x1={izquierda}
                  y1={y}
                  x2="580"
                  y2={y}
                  stroke="#27272a"
                  strokeDasharray="5 5"
                />
              );
            })}

            {datos.map((dato, indice) => {
              const valor = Number(dato.valor) || 0;
              const altura = (valor / maximo) * 140;
              const x = espacio * indice + (espacio - anchoBarra) / 2;
              const y = base - altura;

              return (
                <g key={indice}>
                  <rect
                    x={x}
                    y={y}
                    width={anchoBarra}
                    height={Math.max(altura, 1)}
                    rx="6"
                    fill="#facc15"
                    opacity="0.9"
                  />
                  <text
                    x={x + anchoBarra / 2}
                    y={Math.max(y - 9, 14)}
                    fill="#fafafa"
                    fontSize="11"
                    textAnchor="middle"
                    fontWeight="bold"
                  >
                    {Math.round(valor).toLocaleString('es-AR')}
                  </text>
                  <text
                    x={x + anchoBarra / 2}
                    y="198"
                    fill="#71717a"
                    fontSize="11"
                    textAnchor="middle"
                  >
                    {dato.etiqueta}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <p className="text-[10px] text-zinc-600">
        Unidad: {unidad}
      </p>
    </article>
  );
}

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export default function Entrenamiento() {
  const [usuario, setUsuario] = useState(null);
  const [sesiones, setSesiones] = useState([]);

  // Mi progreso aparece primero.
  const [pestana, setPestana] = useState('progreso');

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

  const [ejercicioSeleccionado, setEjercicioSeleccionado] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const mostrarMensaje = (tipoMensaje, texto) => {
    setMensaje({ tipo: tipoMensaje, texto });
  };

  // ===================================================
  // CARGA DE DATOS
  // ===================================================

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
        error.message || 'No se pudieron cargar los entrenamientos.'
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarSesiones();
  }, [cargarSesiones]);

  // ===================================================
  // FORMULARIO: EJERCICIOS Y SERIES
  // ===================================================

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

  // ===================================================
  // FORMULARIO: ROUNDS
  // ===================================================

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

  // ===================================================
  // GUARDAR ENTRENAMIENTO
  // ===================================================

  const guardarSesion = async (evento) => {
    evento.preventDefault();
    setMensaje(null);

    if (!usuario) {
      mostrarMensaje(
        'error',
        'Iniciá sesión para registrar entrenamientos.'
      );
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
          ejercicio =>
            ejercicio.exercise_name.trim() &&
            ejercicio.sets.length > 0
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

      setPestana('progreso');

      mostrarMensaje(
        'success',
        '¡Entrenamiento guardado! Tus gráficos y estadísticas se actualizaron.'
      );
    } catch (error) {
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

  // ===================================================
  // ESTADÍSTICAS GENERALES
  // ===================================================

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
      (suma, sesion) =>
        suma + Number(sesion.duration_minutes || 0),
      0
    );

    const volumen = pesas.reduce((total, sesion) => {
      const series = (sesion.training_exercises || []).flatMap(
        ejercicio => ejercicio.training_sets || []
      );

      return total + series.reduce(
        (suma, serie) =>
          suma +
          Number(serie.reps || 0) * Number(serie.weight_kg || 0),
        0
      );
    }, 0);

    const roundsTotales = bolsa.reduce(
      (total, sesion) =>
        total + (sesion.training_rounds || []).length,
      0
    );

    const segundosBolsa = bolsa.reduce(
      (total, sesion) =>
        total + (sesion.training_rounds || []).reduce(
          (suma, round) =>
            suma + Number(round.duration_seconds || 0),
          0
        ),
      0
    );

    return {
      total: sesiones.length,
      pesas: pesas.length,
      bolsa: bolsa.length,
      promedio: promedio(sesiones),
      minutos,
      volumen,
      roundsTotales,
      segundosBolsa
    };
  }, [sesiones]);

  // ===================================================
  // DATOS PARA GRÁFICOS SEMANALES
  // ===================================================

  const semanas = useMemo(() => obtenerSemanas(8), []);

  const datosSemanales = useMemo(() => {
    return semanas.map(semana => {
      const sesionesSemana = sesiones.filter(sesion => {
        const lunes = claveFecha(obtenerLunes(fechaLocal(sesion.session_date)));
        return lunes === semana.clave;
      });

      const pesasSemana = sesionesSemana.filter(
        sesion => sesion.session_type === 'pesas'
      );

      const bolsaSemana = sesionesSemana.filter(
        sesion => sesion.session_type === 'bolsa'
      );

      const volumen = pesasSemana.reduce((total, sesion) => {
        const series = (sesion.training_exercises || []).flatMap(
          ejercicio => ejercicio.training_sets || []
        );

        return total + series.reduce(
          (suma, serie) =>
            suma +
            Number(serie.reps || 0) * Number(serie.weight_kg || 0),
          0
        );
      }, 0);

      const rounds = bolsaSemana.reduce(
        (total, sesion) =>
          total + (sesion.training_rounds || []).length,
        0
      );

      const minutos = sesionesSemana.reduce(
        (total, sesion) =>
          total + Number(sesion.duration_minutes || 0),
        0
      );

      return {
        ...semana,
        sesiones: sesionesSemana.length,
        pesas: pesasSemana.length,
        bolsa: bolsaSemana.length,
        volumen,
        rounds,
        minutos
      };
    });
  }, [sesiones, semanas]);

  // ===================================================
  // LISTA DE EJERCICIOS PARA SELECCIONAR
  // ===================================================

  const ejerciciosDisponibles = useMemo(() => {
    const nombres = new Map();

    sesiones
      .filter(sesion => sesion.session_type === 'pesas')
      .forEach(sesion => {
        (sesion.training_exercises || []).forEach(ejercicio => {
          const nombre = ejercicio.exercise_name?.trim();

          if (nombre) {
            nombres.set(nombre.toLowerCase(), nombre);
          }
        });
      });

    return Array.from(nombres.values()).sort((a, b) =>
      a.localeCompare(b, 'es')
    );
  }, [sesiones]);

  useEffect(() => {
    if (
      ejerciciosDisponibles.length > 0 &&
      !ejerciciosDisponibles.some(
        nombre => nombre.toLowerCase() === ejercicioSeleccionado.toLowerCase()
      )
    ) {
      setEjercicioSeleccionado(ejerciciosDisponibles[0]);
    }
  }, [ejerciciosDisponibles, ejercicioSeleccionado]);

  // ===================================================
  // EVOLUCIÓN DE UN EJERCICIO
  // ===================================================

  const evolucionEjercicio = useMemo(() => {
    if (!ejercicioSeleccionado) return [];

    const registros = [];

    sesiones
      .filter(sesion => sesion.session_type === 'pesas')
      .slice()
      .sort((a, b) =>
        a.session_date.localeCompare(b.session_date)
      )
      .forEach(sesion => {
        const ejercicio = (sesion.training_exercises || []).find(
          item =>
            item.exercise_name?.trim().toLowerCase() ===
            ejercicioSeleccionado.trim().toLowerCase()
        );

        if (!ejercicio) return;

        const series = ejercicio.training_sets || [];

        if (!series.length) return;

        const mayorPeso = Math.max(
          ...series.map(serie => Number(serie.weight_kg || 0))
        );

        const volumen = series.reduce(
          (total, serie) =>
            total +
            Number(serie.reps || 0) * Number(serie.weight_kg || 0),
          0
        );

        registros.push({
          fecha: sesion.session_date,
          etiqueta: formatoCorto(sesion.session_date),
          valor: mayorPeso,
          volumen
        });
      });

    return registros.slice(-8);
  }, [sesiones, ejercicioSeleccionado]);

  // ===================================================
  // COMPARACIÓN SEMANAL
  // ===================================================

  const comparacionSemanal = useMemo(() => {
    const actual = datosSemanales[datosSemanales.length - 1];
    const anterior = datosSemanales[datosSemanales.length - 2];

    const diferencia = (a, b) => {
      if (!b) return null;
      return a - b;
    };

    return {
      sesiones: diferencia(actual?.sesiones || 0, anterior?.sesiones || 0),
      volumen: diferencia(actual?.volumen || 0, anterior?.volumen || 0),
      rounds: diferencia(actual?.rounds || 0, anterior?.rounds || 0)
    };
  }, [datosSemanales]);

  // ===================================================
  // PANTALLA DE CARGA / ACCESO
  // ===================================================

  if (cargando && !usuario) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center text-white">
        <Loader2 className="w-8 h-8 text-yellow-400 animate-spin mx-auto mb-3" />
        <p className="text-sm text-zinc-400">Cargando tu entrenamiento...</p>
      </div>
    );
  }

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

  // ===================================================
  // COMPONENTES VISUALES
  // ===================================================

  const tarjetaEstadistica = (Icono, valor, etiqueta) => (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
      <Icono className="w-5 h-5 text-yellow-400 mb-2" />
      <p className="text-2xl font-black">
        {valor}
      </p>
      <p className="text-[10px] text-zinc-500 uppercase font-bold">
        {etiqueta}
      </p>
    </div>
  );

  const variacion = (valor) => {
    if (valor === null) return 'Sin comparación';

    if (valor > 0) return `+${Math.round(valor).toLocaleString('es-AR')}`;
    if (valor < 0) return `${Math.round(valor).toLocaleString('es-AR')}`;

    return 'Sin cambios';
  };

  const estiloPestana = nombre =>
    `flex-1 min-w-0 rounded-xl px-3 py-3 text-[10px] sm:text-xs font-black uppercase transition-all border ${
      pestana === nombre
        ? 'bg-yellow-400 text-black border-yellow-400'
        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
    }`;

  // ===================================================
  // RENDER PRINCIPAL
  // ===================================================

  return (
    <div className="max-w-5xl mx-auto space-y-5 text-white">

      <header className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8">
        <span className="text-[10px] font-black tracking-widest text-yellow-400 uppercase">
          PANEL PERSONAL · EL LEÓN
        </span>

        <h2 className="text-3xl font-black uppercase mt-2">
          ENTRENAMIENTO
        </h2>

        <p className="text-sm text-zinc-400 mt-2">
          Tu preparación, tus números y tu evolución.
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
          <span>{mensaje.texto}</span>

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

      {/* NAVEGACIÓN INTERNA */}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setPestana('progreso')}
          className={estiloPestana('progreso')}
        >
          <TrendingUp className="w-4 h-4 inline mr-1" />
          Mi progreso
        </button>

        <button
          type="button"
          onClick={() => setPestana('registro')}
          className={estiloPestana('registro')}
        >
          <Plus className="w-4 h-4 inline mr-1" />
          Registrar
        </button>

        <button
          type="button"
          onClick={() => setPestana('historial')}
          className={estiloPestana('historial')}
        >
          <History className="w-4 h-4 inline mr-1" />
          Historial
        </button>
      </div>

      {/* =================================================
          PESTAÑA: MI PROGRESO
      ================================================= */}

      {pestana === 'progreso' && (
        <div className="space-y-5">

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black uppercase">
                  MI PROGRESO
                </h3>
                <p className="text-xs text-zinc-500">
                  Resumen de toda tu actividad registrada.
                </p>
              </div>

              <button
                type="button"
                onClick={cargarSesiones}
                className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-yellow-400"
                title="Actualizar datos"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {tarjetaEstadistica(
                TrendingUp,
                resumen.total,
                'Sesiones totales'
              )}

              {tarjetaEstadistica(
                Dumbbell,
                resumen.pesas,
                'Sesiones de pesas'
              )}

              {tarjetaEstadistica(
                Timer,
                resumen.bolsa,
                'Sesiones de bolsa'
              )}

              {tarjetaEstadistica(
                Flame,
                resumen.promedio === '—'
                  ? '—'
                  : `${resumen.promedio}/10`,
                'Intensidad media'
              )}

              {tarjetaEstadistica(
                Clock3,
                `${resumen.minutos} min`,
                'Tiempo registrado'
              )}

              {tarjetaEstadistica(
                Activity,
                resumen.roundsTotales,
                'Rounds de bolsa'
              )}
            </div>
          </section>

          {/* VOLUMEN TOTAL */}

          <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-yellow-400/10 rounded-2xl text-yellow-400">
                <Dumbbell className="w-6 h-6" />
              </div>

              <div>
                <p className="text-[10px] text-zinc-500 uppercase font-bold">
                  Volumen acumulado en pesas
                </p>

                <p className="text-2xl font-black text-yellow-400">
                  {Math.round(resumen.volumen).toLocaleString('es-AR')} kg
                </p>
              </div>
            </div>

            <p className="text-[10px] text-zinc-600 mt-3">
              Suma de repeticiones × carga registrada en todas las series.
            </p>
          </section>

          {/* COMPARACIÓN SEMANAL */}

          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-black uppercase">
                COMPARACIÓN SEMANAL
              </h3>

              <p className="text-[11px] text-zinc-500">
                Semana actual contra la semana anterior.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">
                  Sesiones
                </p>
                <p className="text-xl font-black mt-1">
                  {variacion(comparacionSemanal.sesiones)}
                </p>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">
                  Volumen de pesas
                </p>
                <p className="text-xl font-black mt-1">
                  {variacion(comparacionSemanal.volumen)}
                </p>
                <p className="text-[10px] text-zinc-600">kg de diferencia</p>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">
                  Rounds
                </p>
                <p className="text-xl font-black mt-1">
                  {variacion(comparacionSemanal.rounds)}
                </p>
              </div>
            </div>
          </section>

          {/* GRÁFICOS GENERALES */}

          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-black uppercase">
                ACTIVIDAD DE LAS ÚLTIMAS 8 SEMANAS
              </h3>

              <p className="text-[11px] text-zinc-500">
                Seguimiento de la frecuencia de entrenamiento.
              </p>
            </div>

            <GraficoLinea
              titulo="Sesiones por semana"
              descripcion="Cantidad de entrenamientos registrados."
              datos={datosSemanales.map(semana => ({
                etiqueta: semana.etiqueta,
                valor: semana.sesiones
              }))}
              unidad=""
            />

            <GraficoBarras
              titulo="Volumen de pesas"
              descripcion="Carga total acumulada por semana."
              datos={datosSemanales.map(semana => ({
                etiqueta: semana.etiqueta,
                valor: semana.volumen
              }))}
              unidad="kg"
            />

            <GraficoLinea
              titulo="Rounds de bolsa"
              descripcion="Cantidad de rounds realizados por semana."
              datos={datosSemanales.map(semana => ({
                etiqueta: semana.etiqueta,
                valor: semana.rounds
              }))}
              color="#38bdf8"
            />

            <GraficoLinea
              titulo="Minutos entrenados"
              descripcion="Tiempo total registrado por semana."
              datos={datosSemanales.map(semana => ({
                etiqueta: semana.etiqueta,
                valor: semana.minutos
              }))}
              color="#34d399"
              unidad=" min"
            />
          </section>

          {/* EVOLUCIÓN DE PESAS */}

          <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-black uppercase flex items-center gap-2">
                <Target className="w-4 h-4 text-yellow-400" />
                EVOLUCIÓN DE FUERZA
              </h3>

              <p className="text-[11px] text-zinc-500 mt-1">
                Compará la carga máxima registrada en cada sesión.
              </p>
            </div>

            {ejerciciosDisponibles.length === 0 ? (
              <div className="text-center py-8 text-zinc-600">
                <Dumbbell className="w-8 h-8 mx-auto mb-2" />
                <p className="text-xs">
                  Todavía no hay ejercicios registrados.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label className={clasesLabel}>
                    Seleccionar ejercicio
                  </label>

                  <select
                    value={ejercicioSeleccionado}
                    onChange={e => setEjercicioSeleccionado(e.target.value)}
                    className={clasesInput}
                  >
                    {ejerciciosDisponibles.map(nombre => (
                      <option key={nombre} value={nombre}>
                        {nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <GraficoLinea
                  titulo={`Carga máxima · ${ejercicioSeleccionado}`}
                  descripcion="Peso más alto utilizado en una serie de cada sesión."
                  datos={evolucionEjercicio.map(registro => ({
                    etiqueta: registro.etiqueta,
                    valor: registro.valor
                  }))}
                  unidad=" kg"
                />

                {evolucionEjercicio.length > 0 && (
                  <div className="bg-zinc-900 rounded-2xl p-4">
                    <p className="text-[10px] text-zinc-500 uppercase font-bold">
                      Último registro
                    </p>

                    <p className="text-2xl font-black text-yellow-400 mt-1">
                      {evolucionEjercicio[
                        evolucionEjercicio.length - 1
                      ].valor} kg
                    </p>

                    <p className="text-[10px] text-zinc-500 mt-1">
                      {evolucionEjercicio.length} sesiones con este ejercicio.
                    </p>
                  </div>
                )}
              </>
            )}
          </section>

          {/* TIEMPO DE BOLSA */}

          <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5">
            <h3 className="text-sm font-black uppercase">
              TIEMPO EFECTIVO DE BOLSA
            </h3>

            <p className="text-3xl font-black text-sky-400 mt-2">
              {Math.floor(resumen.segundosBolsa / 60)} min
            </p>

            <p className="text-[11px] text-zinc-500 mt-1">
              Tiempo sumado a partir de la duración de los rounds registrados.
            </p>
          </section>

          {/* MIS RUTINAS */}

          <section className="space-y-4">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider">
                MIS RUTINAS
              </h3>
              <p className="text-[11px] text-zinc-500 mt-1">
                Abrí tu planificación y registrá cada sesión para que se refleje en tus estadísticas.
              </p>
            </div>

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
                        <h4 className="font-black uppercase">
                          {rutina.nombre}
                        </h4>
                        <p className="text-xs text-zinc-500">
                          {rutina.descripcion}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      <a
                        href={rutina.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-black py-3.5 rounded-xl text-xs uppercase flex items-center justify-center gap-2 transition-all"
                      >
                        ABRIR MI RUTINA
                        <ExternalLink className="w-4 h-4" />
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          setTipo(rutina.id);
                          setPestana('registro');
                        }}
                        className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-black py-3.5 rounded-xl text-xs uppercase flex items-center justify-center gap-2 transition-all"
                      >
                        REGISTRAR ENTRENAMIENTO
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

        </div>
      )}

      {/* =================================================
          PESTAÑA: REGISTRAR
      ================================================= */}

      {pestana === 'registro' && (
        <div className="space-y-5">

          {/* FORMULARIO */}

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
                      <option key={n} value={n}>
                        {n}/10
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={clasesLabel}>
                    Duración total (min)
                  </label>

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
                              <option key={n} value={n}>
                                {n}/10
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={clasesLabel}>
                          Objetivo técnico
                        </label>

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
                        <label className={clasesLabel}>
                          Observaciones del round
                        </label>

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
                <label className={clasesLabel}>
                  Notas generales de la sesión
                </label>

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

                {guardando
                  ? 'GUARDANDO...'
                  : 'GUARDAR ENTRENAMIENTO'
                }
              </button>
            </form>
          </section>
        </div>
      )}

      {/* =================================================
          PESTAÑA: HISTORIAL
      ================================================= */}

      {pestana === 'historial' && (
        <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-black uppercase flex items-center gap-2">
                <History className="w-5 h-5 text-yellow-400" />
                HISTORIAL
              </h3>

              <p className="text-[11px] text-zinc-500 mt-1">
                Todos tus entrenamientos registrados.
              </p>
            </div>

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
                        <span>{ejerciciosSesion.length} ejercicios</span>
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
                                .slice()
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
                          .slice()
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
      )}

    </div>
  );
         }
