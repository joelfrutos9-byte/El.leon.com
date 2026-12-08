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
  RefreshCw,
  Save,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Zap,
  X
} from 'lucide-react';

import { supabase } from './supabaseClient';
import SelectorRutinaImportada from './SelectorRutinaImportada';

// =====================================================
// CONFIGURACIÓN
// =====================================================

const RUTINAS = [
  {
    id: 'pesas',
    nombre: 'Pesas',
    descripcion: 'Fuerza y preparación física',
    icono: Dumbbell,
    url: 'https://docs.google.com/spreadsheets/d/1zU0ZdVQufqwAa-KolwznDg0KpSu9-TW2emGF8nvQGHg/edit?usp=drivesdk'
  },
  {
    id: 'resistencia',
    nombre: 'Resistencia',
    descripcion: 'Pasadas de velocidad y resistencia',
    icono: Activity,
    url: 'https://docs.google.com/spreadsheets/d/1zU0ZdVQufqwAa-KolwznDg0KpSu9-TW2emGF8nvQGHg/edit?usp=drivesdk'
  },
  {
    id: 'bolsa',
    nombre: 'Bolsa',
    descripcion: 'Rounds, técnica y ritmo',
    icono: Timer,
    url: 'https://docs.google.com/spreadsheets/d/1Dj5r76-EKPYu-rvdxh-Kf20ZI3EbCtIeQsG_xaLl9Lw/edit?usp=drivesdk'
  },
  {
    id: 'circuitos',
    nombre: 'Circuitos',
    descripcion: 'Fuerza, potencia y capacidad física',
    icono: Zap,
    url: null
  },
  {
    id: 'sparring',
    nombre: 'Sparring',
    descripcion: 'Guanteo y ritmo de combate',
    icono: Target,
    url: null
  }
];

const ETIQUETAS = {
  pesas: 'Pesas',
  resistencia: 'Resistencia',
  bolsa: 'Bolsa',
  circuitos: 'Circuitos',
  sparring: 'Sparring'
};

const hoy = () => {
  const fecha = new Date();
  const local = new Date(
    fecha.getTime() - fecha.getTimezoneOffset() * 60000
  );
  return local.toISOString().slice(0, 10);
};

const fechaLocal = fecha => new Date(`${fecha}T12:00:00`);

const formatoFecha = fecha => {
  if (!fecha) return 'Sin fecha';

  return fechaLocal(fecha).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatoDuracion = segundos => {
  const total = Number(segundos || 0);
  const minutos = Math.floor(total / 60);
  const resto = total % 60;

  return `${minutos}:${String(resto).padStart(2, '0')}`;
};

const nuevoEjercicio = () => ({
  exercise_name: '',
  sets: [
    { reps: '10', weight_kg: '0' },
    { reps: '10', weight_kg: '0' },
    { reps: '10', weight_kg: '0' }
  ]
});

const nuevoRound = numero => ({
  round_number: numero,
  duration_seconds: '180',
  focus: 'Libre',
  intensity: '7',
  notes: ''
});

const clasesInput =
  'w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:border-yellow-400';

const clasesLabel =
  'block text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-2';

// =====================================================
// COMPONENTES VISUALES
// =====================================================

function TarjetaEstadistica({ icono: Icono, valor, etiqueta }) {
  return (
    <article className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
      <Icono className="w-5 h-5 text-yellow-400 mb-3" />
      <p className="text-2xl font-black text-white">{valor}</p>
      <p className="text-[10px] text-zinc-500 font-bold uppercase mt-1">
        {etiqueta}
      </p>
    </article>
  );
}

function GraficoSemanal({ datos }) {
  const maximo = Math.max(
    ...datos.map(dato => dato.valor),
    1
  );

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
      <div>
        <h3 className="font-black text-sm uppercase">
          Actividad semanal
        </h3>
        <p className="text-[11px] text-zinc-500 mt-1">
          Sesiones registradas durante las últimas ocho semanas.
        </p>
      </div>

      <div className="flex items-end gap-2 h-36">
        {datos.map(dato => (
          <div
            key={dato.clave}
            className="flex-1 h-full flex flex-col items-center justify-end gap-2 min-w-0"
          >
            <span className="text-[10px] text-zinc-400 font-bold">
              {dato.valor || ''}
            </span>

            <div className="w-full h-24 flex items-end">
              <div
                className="w-full rounded-t-md bg-yellow-400 transition-all"
                style={{
                  height: `${Math.max((dato.valor / maximo) * 100, dato.valor ? 5 : 0)}%`
                }}
              />
            </div>

            <span className="text-[9px] text-zinc-500">
              {dato.etiqueta}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EstadoVacio({ texto }) {
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-7 text-center">
      <Activity className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
      <p className="text-xs text-zinc-500">{texto}</p>
    </div>
  );
}

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export default function Entrenamiento() {
  const [usuario, setUsuario] = useState(null);
  const [sesiones, setSesiones] = useState([]);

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

  const [protocolo, setProtocolo] = useState('');
  const [descanso, setDescanso] = useState('60');
  const [familiaCircuito, setFamiliaCircuito] = useState('Mixto');
  const [vueltasCircuito, setVueltasCircuito] = useState('3');
  const [companero, setCompanero] = useState('');

  // Conserva la planificación que se utilizó para completar el formulario.
  const [plantillaRutina, setPlantillaRutina] = useState(null);

  const [ejercicioSeleccionado, setEjercicioSeleccionado] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const mostrarMensaje = (tipoMensaje, texto) => {
    setMensaje({
      tipo: tipoMensaje,
      texto
    });
  };

  // ===================================================
  // APLICAR PLANIFICACIÓN IMPORTADA
  // ===================================================

  const aplicarRutinaImportada = rutina => {
    if (!rutina || !rutina.type) return;

    setTipo(rutina.type);
    setPlantillaRutina(rutina.routine_template || null);

    if (
      rutina.routine_template?.session_date &&
      /^\d{4}-\d{2}-\d{2}$/.test(rutina.routine_template.session_date)
    ) {
      setFecha(rutina.routine_template.session_date);
    }

    if (rutina.type === 'pesas') {
      const ejerciciosImportados = (rutina.exercises || []).map(ejercicio => ({
        exercise_name: ejercicio.exercise_name || '',
        planned_instruction: ejercicio.planned_instruction || '',
        planned_group: ejercicio.planned_group || '',
        planned_rir: ejercicio.planned_rir || '',
        sets: (ejercicio.sets || []).map(serie => ({
          reps: String(serie.reps ?? '10'),
          weight_kg: String(serie.weight_kg ?? '0'),
          planned_reps: serie.planned_reps ?? '',
          planned_weight: serie.planned_weight ?? ''
        }))
      }));

      setEjercicios(
        ejerciciosImportados.length
          ? ejerciciosImportados
          : [nuevoEjercicio()]
      );
    }

    if (rutina.type !== 'pesas') {
      const roundsImportados = (rutina.rounds || []).map((round, indice) => ({
        round_number: indice + 1,
        duration_seconds: String(round.duration_seconds ?? '180'),
        focus: round.focus || 'Libre',
        intensity: String(round.intensity ?? '7'),
        notes: round.notes || ''
      }));

      setRounds(
        roundsImportados.length
          ? roundsImportados
          : [nuevoRound(1)]
      );
    }

    if (rutina.type === 'resistencia') {
      setProtocolo(rutina.protocolo || '');
      setDescanso('60');
    }

    if (rutina.type === 'bolsa') {
      setProtocolo(rutina.protocolo || '');
    }

    if (rutina.type === 'circuitos') {
      setProtocolo(rutina.protocolo || '');
      setDescanso(String(rutina.descanso ?? 60));
      setVueltasCircuito(String(rutina.vueltas ?? rutina.rounds?.length ?? 3));
    }

    setMensaje({
      tipo: 'success',
      texto: `Planificación cargada: ${rutina.week_label || ''} ${rutina.session_label || ''}. Revisá los datos y registrá lo que realmente hiciste.`
    });
  };

  // ===================================================
  // CARGAR SESIONES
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
        error.message || 'No se pudieron cargar tus entrenamientos.'
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarSesiones();
  }, [cargarSesiones]);

  // ===================================================
  // MANEJO DE EJERCICIOS Y SERIES
  // ===================================================

  const agregarEjercicio = () => {
    setEjercicios(actuales => [
      ...actuales,
      nuevoEjercicio()
    ]);
  };

  const eliminarEjercicio = indice => {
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

  const agregarSerie = indice => {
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
  // MANEJO DE ROUNDS Y BLOQUES
  // ===================================================

  const agregarRound = () => {
    setRounds(actuales => [
      ...actuales,
      nuevoRound(actuales.length + 1)
    ]);
  };

  const eliminarRound = indice => {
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

  // ===================================================
  // REINICIAR FORMULARIO
  // ===================================================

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

    setProtocolo('');
    setDescanso('60');
    setFamiliaCircuito('Mixto');
    setVueltasCircuito('3');
    setCompanero('');
    setPlantillaRutina(null);
  };

  // ===================================================
  // VALIDACIÓN Y GUARDADO
  // ===================================================

  const guardarSesion = async evento => {
    evento.preventDefault();
    setMensaje(null);

    if (!usuario) {
      mostrarMensaje(
        'error',
        'Iniciá sesión para registrar entrenamientos.'
      );
      return;
    }

    const intensidadGeneral = Number(intensidad);

    if (
      !Number.isInteger(intensidadGeneral) ||
      intensidadGeneral < 1 ||
      intensidadGeneral > 10
    ) {
      mostrarMensaje(
        'error',
        'La intensidad general debe estar entre 1 y 10.'
      );
      return;
    }

    if (
      duracion !== '' &&
      (!Number.isInteger(Number(duracion)) ||
        Number(duracion) < 0)
    ) {
      mostrarMensaje(
        'error',
        'La duración debe ser un número entero válido.'
      );
      return;
    }

    let ejerciciosValidos = [];
    let roundsValidos = [];

    // PESAS
    if (tipo === 'pesas') {
      const conNombre = ejercicios.filter(
        ejercicio => ejercicio.exercise_name.trim()
      );

      if (!conNombre.length) {
        mostrarMensaje(
          'error',
          'Agregá al menos un ejercicio con nombre.'
        );
        return;
      }

      const invalidos = conNombre.some(ejercicio =>
        !ejercicio.sets.length ||
        ejercicio.sets.some(serie =>
          !Number.isInteger(Number(serie.reps)) ||
          Number(serie.reps) <= 0 ||
          !Number.isFinite(Number(serie.weight_kg)) ||
          Number(serie.weight_kg) < 0
        )
      );

      if (invalidos) {
        mostrarMensaje(
          'error',
          'Revisá las repeticiones y los pesos de las series.'
        );
        return;
      }

      ejerciciosValidos = conNombre.map(ejercicio => ({
        exercise_name: ejercicio.exercise_name.trim(),
        sets: ejercicio.sets.map(serie => ({
          reps: Number(serie.reps),
          weight_kg: Number(serie.weight_kg),
          notes: null
        }))
      }));
    }

    // BOLSA, RESISTENCIA, CIRCUITOS Y SPARRING
    if (tipo !== 'pesas') {
      if (!rounds.length) {
        mostrarMensaje(
          'error',
          'Agregá al menos un round o bloque.'
        );
        return;
      }

      const invalidos = rounds.some(round => {
        const segundos = Number(round.duration_seconds);
        const intensidadRound = Number(round.intensity);

        return (
          !Number.isInteger(segundos) ||
          segundos <= 0 ||
          !Number.isInteger(intensidadRound) ||
          intensidadRound < 1 ||
          intensidadRound > 10
        );
      });

      if (invalidos) {
        mostrarMensaje(
          'error',
          'Revisá la duración y la intensidad de cada bloque.'
        );
        return;
      }

      roundsValidos = rounds.map(round => ({
        duration_seconds: Number(round.duration_seconds),
        focus: round.focus || 'Libre',
        intensity: Number(round.intensity),
        notes: round.notes.trim() || null
      }));
    }

    // DETALLES ESPECÍFICOS DE CADA MODALIDAD
    const detalles = {
      protocolo: protocolo.trim() || null,
      descanso_seconds:
        tipo === 'resistencia' || tipo === 'circuitos'
          ? Number(descanso)
          : null,
      familia_circuito:
        tipo === 'circuitos'
          ? familiaCircuito
          : null,
      vueltas_circuito:
        tipo === 'circuitos'
          ? Number(vueltasCircuito)
          : null,
      companero:
        tipo === 'sparring'
          ? companero.trim() || null
          : null,
      routine_template: plantillaRutina
    };

    if (
      (tipo === 'resistencia' || tipo === 'circuitos') &&
      (!Number.isInteger(Number(descanso)) || Number(descanso) < 0)
    ) {
      mostrarMensaje(
        'error',
        'El descanso debe ser un número entero igual o mayor que cero.'
      );
      return;
    }

    if (
      tipo === 'circuitos' &&
      (!Number.isInteger(Number(vueltasCircuito)) ||
        Number(vueltasCircuito) < 1)
    ) {
      mostrarMensaje(
        'error',
        'La cantidad de vueltas debe ser mayor que cero.'
      );
      return;
    }

    setGuardando(true);

    try {
      const payload = {
        session_type: tipo,
        session_date: fecha,
        intensity: intensidadGeneral,
        duration_minutes:
          duracion === '' ? null : Number(duracion),
        notes: notas.trim() || null,
        exercises:
          tipo === 'pesas' ? ejerciciosValidos : [],
        rounds:
          tipo === 'pesas' ? [] : roundsValidos,
        session_details: detalles
      };

      const { data: sessionId, error } = await supabase.rpc(
        'save_training_session',
        { p_payload: payload }
      );

      if (error) throw error;

      if (!sessionId) {
        throw new Error(
          'Supabase no devolvió el identificador del entrenamiento.'
        );
      }

      limpiarFormulario();

      await cargarSesiones();

      setPestana('progreso');

      mostrarMensaje(
        'success',
        '¡Entrenamiento guardado! Tu historial y tus estadísticas se actualizaron.'
      );
    } catch (error) {
      console.error('Error guardando entrenamiento:', error);

      mostrarMensaje(
        'error',
        error.message || 'No se pudo guardar el entrenamiento.'
      );
    } finally {
      setGuardando(false);
    }
  };
    // ===================================================
  // ESTADÍSTICAS
  // ===================================================

  const resumen = useMemo(() => {
    const contar = tipoSesion =>
      sesiones.filter(
        sesion => sesion.session_type === tipoSesion
      ).length;

    const minutos = sesiones.reduce(
      (total, sesion) =>
        total + Number(sesion.duration_minutes || 0),
      0
    );

    const intensidadMedia = sesiones.length
      ? (
          sesiones.reduce(
            (total, sesion) =>
              total + Number(sesion.intensity || 0),
            0
          ) / sesiones.length
        ).toFixed(1)
      : '—';

    const volumenPesas = sesiones
      .filter(sesion => sesion.session_type === 'pesas')
      .reduce((total, sesion) => {
        const series = (sesion.training_exercises || [])
          .flatMap(ejercicio => ejercicio.training_sets || []);

        return total + series.reduce(
          (suma, serie) =>
            suma +
            Number(serie.reps || 0) *
            Number(serie.weight_kg || 0),
          0
        );
      }, 0);

    const roundsTotales = sesiones.reduce(
      (total, sesion) =>
        total + (sesion.training_rounds || []).length,
      0
    );

    const segundosTotales = sesiones.reduce(
      (total, sesion) =>
        total +
        (sesion.training_rounds || []).reduce(
          (suma, round) =>
            suma + Number(round.duration_seconds || 0),
          0
        ),
      0
    );

    return {
      total: sesiones.length,
      pesas: contar('pesas'),
      resistencia: contar('resistencia'),
      bolsa: contar('bolsa'),
      circuitos: contar('circuitos'),
      sparring: contar('sparring'),
      minutos,
      intensidadMedia,
      volumenPesas,
      roundsTotales,
      segundosTotales
    };
  }, [sesiones]);

  // ===================================================
  // ACTIVIDAD DE LAS ÚLTIMAS OCHO SEMANAS
  // ===================================================

  const actividadSemanal = useMemo(() => {
    const semanas = [];

    const lunesActual = new Date();
    lunesActual.setHours(12, 0, 0, 0);

    const diferencia = (lunesActual.getDay() + 6) % 7;
    lunesActual.setDate(lunesActual.getDate() - diferencia);

    for (let i = 7; i >= 0; i--) {
      const inicio = new Date(lunesActual);
      inicio.setDate(inicio.getDate() - i * 7);

      const fin = new Date(inicio);
      fin.setDate(fin.getDate() + 6);

      const clave = inicio.toISOString().slice(0, 10);

      const cantidad = sesiones.filter(sesion => {
        const fechaSesion = fechaLocal(sesion.session_date);
        return fechaSesion >= inicio && fechaSesion <= fin;
      }).length;

      semanas.push({
        clave,
        etiqueta: `${String(inicio.getDate()).padStart(2, '0')}/${String(
          inicio.getMonth() + 1
        ).padStart(2, '0')}`,
        valor: cantidad
      });
    }

    return semanas;
  }, [sesiones]);

  // ===================================================
  // EVOLUCIÓN DE EJERCICIOS
  // ===================================================

  const ejerciciosDisponibles = useMemo(() => {
    const nombres = new Set();

    sesiones
      .filter(sesion => sesion.session_type === 'pesas')
      .forEach(sesion => {
        (sesion.training_exercises || []).forEach(ejercicio => {
          if (ejercicio.exercise_name) {
            nombres.add(ejercicio.exercise_name.trim());
          }
        });
      });

    return Array.from(nombres).sort((a, b) =>
      a.localeCompare(b, 'es')
    );
  }, [sesiones]);

  useEffect(() => {
    if (
      ejerciciosDisponibles.length &&
      !ejerciciosDisponibles.includes(ejercicioSeleccionado)
    ) {
      setEjercicioSeleccionado(ejerciciosDisponibles[0]);
    }
  }, [ejerciciosDisponibles, ejercicioSeleccionado]);

  const evolucionEjercicio = useMemo(() => {
    if (!ejercicioSeleccionado) return [];

    return sesiones
      .filter(sesion => sesion.session_type === 'pesas')
      .slice()
      .sort((a, b) =>
        a.session_date.localeCompare(b.session_date)
      )
      .map(sesion => {
        const ejercicio = (sesion.training_exercises || []).find(
          item =>
            item.exercise_name?.trim().toLowerCase() ===
            ejercicioSeleccionado.trim().toLowerCase()
        );

        if (!ejercicio) return null;

        const series = ejercicio.training_sets || [];

        if (!series.length) return null;

        const mayorPeso = Math.max(
          ...series.map(serie => Number(serie.weight_kg || 0))
        );

        return {
          fecha: sesion.session_date,
          valor: mayorPeso
        };
      })
      .filter(Boolean)
      .slice(-8);
  }, [sesiones, ejercicioSeleccionado]);

  // ===================================================
  // ACCESO Y CARGA
  // ===================================================

  if (cargando && !usuario) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center text-white">
        <Loader2 className="w-8 h-8 text-yellow-400 animate-spin mx-auto mb-3" />
        <p className="text-sm text-zinc-400">
          Cargando tu entrenamiento...
        </p>
      </div>
    );
  }

  if (!usuario && !cargando) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center text-white space-y-3">
        <Dumbbell className="w-10 h-10 text-yellow-400 mx-auto" />
        <h2 className="text-xl font-black uppercase">
          Tu entrenamiento
        </h2>
        <p className="text-sm text-zinc-400">
          Iniciá sesión para acceder a tus rutinas y guardar tu progreso.
        </p>
      </div>
    );
  }

  // ===================================================
  // ELEMENTOS DE INTERFAZ
  // ===================================================

  const estiloPestana = nombre =>
    `flex-1 min-w-0 rounded-xl px-2 py-3 text-[10px] sm:text-xs font-black uppercase border transition-all ${
      pestana === nombre
        ? 'bg-yellow-400 text-black border-yellow-400'
        : 'bg-zinc-900 text-zinc-400 border-zinc-800'
    }`;

  const tarjetaTipo = (tipoSesion, valor) => {
    const rutina = RUTINAS.find(item => item.id === tipoSesion);
    if (!rutina) return null;

    const Icono = rutina.icono;

    return (
      <TarjetaEstadistica
        key={tipoSesion}
        icono={Icono}
        valor={valor}
        etiqueta={rutina.nombre}
      />
    );
  };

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
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 ${
            mensaje.tipo === 'success'
              ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
              : 'bg-red-950 text-red-400 border border-red-500/30'
          }`}
        >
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

      {/* NAVEGACIÓN */}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setPestana('progreso')}
          className={estiloPestana('progreso')}
        >
          <TrendingUp className="w-4 h-4 inline mr-1" />
          Progreso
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
          MI PROGRESO
      ================================================= */}

      {pestana === 'progreso' && (
        <div className="space-y-5">

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black uppercase">
                  MI PROGRESO
                </h3>
                <p className="text-xs text-zinc-500">
                  Resumen de tu actividad registrada.
                </p>
              </div>

              <button
                type="button"
                onClick={cargarSesiones}
                disabled={cargando}
                className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-yellow-400 disabled:opacity-50"
                title="Actualizar"
              >
                <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <TarjetaEstadistica
                icono={TrendingUp}
                valor={resumen.total}
                etiqueta="Sesiones totales"
              />

              {tarjetaTipo('pesas', resumen.pesas)}
              {tarjetaTipo('resistencia', resumen.resistencia)}
              {tarjetaTipo('bolsa', resumen.bolsa)}
              {tarjetaTipo('circuitos', resumen.circuitos)}
              {tarjetaTipo('sparring', resumen.sparring)}

              <TarjetaEstadistica
                icono={Flame}
                valor={`${resumen.intensidadMedia}/10`}
                etiqueta="Intensidad media"
              />

              <TarjetaEstadistica
                icono={Clock3}
                valor={`${resumen.minutos} min`}
                etiqueta="Tiempo registrado"
              />

              <TarjetaEstadistica
                icono={Activity}
                valor={resumen.roundsTotales}
                etiqueta="Rounds y bloques"
              />
            </div>
          </section>

          <GraficoSemanal datos={actividadSemanal} />

          <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-3">
            <div>
              <h3 className="text-sm font-black uppercase">
                VOLUMEN DE PESAS
              </h3>
              <p className="text-[10px] text-zinc-500 mt-1">
                Repeticiones multiplicadas por carga registrada.
              </p>
            </div>

            <p className="text-3xl font-black text-yellow-400">
              {Math.round(resumen.volumenPesas).toLocaleString('es-AR')} kg
            </p>
          </section>

          <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-black uppercase flex items-center gap-2">
                <Target className="w-4 h-4 text-yellow-400" />
                EVOLUCIÓN DE FUERZA
              </h3>

              <p className="text-[11px] text-zinc-500 mt-1">
                Compará el peso máximo que registraste en cada sesión.
              </p>
            </div>

            {!ejerciciosDisponibles.length ? (
              <EstadoVacio texto="Todavía no hay ejercicios de pesas registrados." />
            ) : (
              <>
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

                {evolucionEjercicio.length ? (
                  <div className="space-y-3">
                    {evolucionEjercicio.map((registro, indice) => (
                      <div
                        key={`${registro.fecha}-${indice}`}
                        className="flex items-center gap-3"
                      >
                        <span className="text-[10px] text-zinc-500 w-20 shrink-0">
                          {formatoFecha(registro.fecha)}
                        </span>

                        <div className="flex-1 h-3 bg-zinc-900 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-yellow-400 rounded-full"
                            style={{
                              width: `${Math.max(
                                (registro.valor /
                                  Math.max(
                                    ...evolucionEjercicio.map(item => item.valor),
                                    1
                                  )) * 100,
                                3
                              )}%`
                            }}
                          />
                        </div>

                        <span className="text-xs font-bold text-white w-16 text-right">
                          {registro.valor} kg
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EstadoVacio texto="No hay suficientes registros para mostrar la evolución." />
                )}
              </>
            )}
          </section>

          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-black uppercase">
                MIS PLANIFICACIONES
              </h3>

              <p className="text-[11px] text-zinc-500 mt-1">
                Abrí tu planificación o registrá lo que realizaste.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RUTINAS.map(rutina => {
                const Icono = rutina.icono;

                return (
                  <article
                    key={rutina.id}
                    className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-xl bg-yellow-400/10 text-yellow-400">
                        <Icono className="w-5 h-5" />
                      </div>

                      <div>
                        <h4 className="font-black uppercase text-sm">
                          {rutina.nombre}
                        </h4>
                        <p className="text-[10px] text-zinc-500">
                          {rutina.descripcion}
                        </p>
                      </div>
                    </div>

                    {rutina.url ? (
                      <a
                        href={rutina.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-black py-3 rounded-xl text-[10px] uppercase flex items-center justify-center gap-2"
                      >
                        ABRIR PLANIFICACIÓN
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <p className="text-[10px] text-zinc-500 bg-zinc-900 rounded-xl p-3">
                        Consultá la planificación importada en tu sección de rutinas.
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setTipo(rutina.id);
                        setPestana('registro');
                      }}
                      className="w-full bg-zinc-900 border border-zinc-700 text-white font-black py-3 rounded-xl text-[10px] uppercase flex items-center justify-center gap-2"
                    >
                      REGISTRAR SESIÓN
                      <Plus className="w-4 h-4" />
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* =================================================
          REGISTRAR ENTRENAMIENTO
      ================================================= */}

      {pestana === 'registro' && (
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

            {/* MODALIDAD */}

            <div>
              <label className={clasesLabel}>
                Modalidad
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {RUTINAS.map(rutina => (
                  <button
                    key={rutina.id}
                    type="button"
                    onClick={() => {
                      setTipo(rutina.id);
                      setPlantillaRutina(null);
                    }}
                    className={`p-3 rounded-xl border text-[10px] font-black uppercase transition-all ${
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

            {/* SELECTOR DE PLANIFICACIONES IMPORTADAS */}

            <SelectorRutinaImportada
              tipo={tipo}
              onUseRoutine={aplicarRutinaImportada}
            />

            {plantillaRutina && (
              <div className="rounded-xl border border-yellow-400/30 bg-yellow-400/5 p-3">
                <p className="text-[10px] font-black uppercase text-yellow-400">
                  Planificación aplicada
                </p>
                <p className="mt-1 text-xs text-zinc-300">
                  {plantillaRutina.source_title || 'Planificación de entrenamiento'}
                  {plantillaRutina.display_week
                    ? ` · Semana ${plantillaRutina.display_week}`
                    : ''}
                  {plantillaRutina.session_label
                    ? ` · ${plantillaRutina.session_label}`
                    : ''}
                </p>
                <p className="mt-1 text-[10px] text-zinc-500">
                  Los datos cargados son la referencia planificada. Podés modificarlos para registrar lo que realmente hiciste.
                </p>
              </div>
            )}

            {/* DATOS GENERALES */}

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
                  {Array.from({ length: 10 }, (_, i) => i + 1).map(numero => (
                    <option key={numero} value={numero}>
                      {numero}/10
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={clasesLabel}>Duración total (min)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={duracion}
                  onChange={e => setDuracion(e.target.value)}
                  placeholder="Ej. 60"
                  className={clasesInput}
                />
              </div>
            </div>

            {/* PESAS */}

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
                    <div className="flex items-center justify-between">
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

                    {(ejercicio.planned_instruction ||
                      ejercicio.planned_group ||
                      ejercicio.planned_rir) && (
                      <div className="rounded-lg bg-black/40 border border-zinc-800 p-3 space-y-1">
                        {ejercicio.planned_group && (
                          <p className="text-[10px] text-yellow-400 font-bold">
                            Grupo: {ejercicio.planned_group}
                          </p>
                        )}
                        {ejercicio.planned_instruction && (
                          <p className="text-xs text-zinc-300 whitespace-pre-line">
                            {ejercicio.planned_instruction}
                          </p>
                        )}
                        {ejercicio.planned_rir && (
                          <p className="text-[10px] text-zinc-400">
                            RIR planificado: {ejercicio.planned_rir}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-[0.6fr_1fr_1fr_auto] gap-2 text-[9px] text-zinc-500 uppercase font-bold">
                      <span>Serie</span>
                      <span>Reps</span>
                      <span>Peso kg</span>
                      <span />
                    </div>

                    {ejercicio.sets.map((serie, indiceSerie) => (
                      <div
                        key={indiceSerie}
                        className="grid grid-cols-[0.6fr_1fr_1fr_auto] gap-2 items-center"
                      >
                        <span className="text-xs text-zinc-400 font-bold">
                          {indiceSerie + 1}
                        </span>

                        <div className="min-w-0">
                          {serie.planned_reps !== undefined &&
                            serie.planned_reps !== '' && (
                              <p className="text-[9px] text-yellow-400 mb-1">
                                Plan: {serie.planned_reps}
                              </p>
                            )}
                          <input
                            type="number"
                            min="1"
                            step="1"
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
                            className="w-full min-w-0 bg-black border border-zinc-700 rounded-lg px-2 py-2.5 text-white text-sm"
                          />
                        </div>

                        <div className="min-w-0">
                          {serie.planned_weight !== undefined &&
                            serie.planned_weight !== '' && (
                              <p className="text-[9px] text-yellow-400 mb-1">
                                Plan: {serie.planned_weight}
                              </p>
                            )}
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
                            className="w-full min-w-0 bg-black border border-zinc-700 rounded-lg px-2 py-2.5 text-white text-sm"
                          />
                        </div>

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
                        {/* RESISTENCIA */}

            {tipo === 'resistencia' && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4">
                <div>
                  <h4 className="font-black uppercase text-sm text-yellow-400">
                    TRABAJO DE RESISTENCIA
                  </h4>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Registrá las pasadas, intervalos y tiempos que realizaste.
                  </p>
                </div>

                <div>
                  <label className={clasesLabel}>
                    Protocolo / descripción
                  </label>
                  <textarea
                    rows="3"
                    value={protocolo}
                    onChange={e => setProtocolo(e.target.value)}
                    placeholder="Ej.: 5 pasadas de velocidad, distancia, tiempo o recuperación..."
                    className={`${clasesInput} resize-none`}
                  />
                </div>

                <div>
                  <label className={clasesLabel}>
                    Descanso entre bloques (segundos)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={descanso}
                    onChange={e => setDescanso(e.target.value)}
                    className={clasesInput}
                  />
                </div>
              </div>
            )}

            {/* CIRCUITOS */}

            {tipo === 'circuitos' && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4">
                <div>
                  <h4 className="font-black uppercase text-sm text-yellow-400">
                    CONFIGURACIÓN DEL CIRCUITO
                  </h4>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Cargá la estructura del trabajo realizado.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={clasesLabel}>
                      Familia de ejercicios
                    </label>
                    <select
                      value={familiaCircuito}
                      onChange={e => setFamiliaCircuito(e.target.value)}
                      className={clasesInput}
                    >
                      <option>Mixto</option>
                      <option>Activadores</option>
                      <option>Lanzamientos</option>
                      <option>Dinámicos</option>
                      <option>Azotes</option>
                      <option>Saltos</option>
                      <option>Fuerza</option>
                      <option>Potencia</option>
                    </select>
                  </div>

                  <div>
                    <label className={clasesLabel}>
                      Vueltas del circuito
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={vueltasCircuito}
                      onChange={e => setVueltasCircuito(e.target.value)}
                      className={clasesInput}
                    />
                  </div>
                </div>

                <div>
                  <label className={clasesLabel}>
                    Descanso entre vueltas (segundos)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={descanso}
                    onChange={e => setDescanso(e.target.value)}
                    className={clasesInput}
                  />
                </div>

                <div>
                  <label className={clasesLabel}>
                    Objetivo del circuito
                  </label>
                  <textarea
                    rows="2"
                    value={protocolo}
                    onChange={e => setProtocolo(e.target.value)}
                    placeholder="Ej.: fuerza y potencia, velocidad y resistencia..."
                    className={`${clasesInput} resize-none`}
                  />
                </div>
              </div>
            )}

            {/* SPARRING */}

            {tipo === 'sparring' && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h4 className="font-black uppercase text-sm text-yellow-400">
                  DATOS DEL GUANTEO
                </h4>

                <div>
                  <label className={clasesLabel}>
                    Compañero de guanteo (opcional)
                  </label>
                  <input
                    type="text"
                    value={companero}
                    onChange={e => setCompanero(e.target.value)}
                    placeholder="Nombre del compañero"
                    className={clasesInput}
                  />
                </div>
              </div>
            )}

            {/* ROUNDS / BLOQUES */}

            {tipo !== 'pesas' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black uppercase text-sm">
                      {tipo === 'circuitos'
                        ? 'Bloques del circuito'
                        : tipo === 'resistencia'
                          ? 'Pasadas / intervalos'
                          : tipo === 'sparring'
                            ? 'Rounds de guanteo'
                            : 'Rounds realizados'
                      }
                    </h4>

                    <p className="text-[10px] text-zinc-500 mt-1">
                      Cada bloque queda guardado en tu historial.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={agregarRound}
                    className="text-xs font-black text-yellow-400 flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    AGREGAR
                  </button>
                </div>

                {rounds.map((round, indice) => (
                  <div
                    key={indice}
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-yellow-400 uppercase">
                        {tipo === 'circuitos'
                          ? `BLOQUE ${indice + 1}`
                          : tipo === 'resistencia'
                            ? `PASADA ${indice + 1}`
                            : `ROUND ${indice + 1}`
                        }
                      </span>

                      {rounds.length > 1 && (
                        <button
                          type="button"
                          onClick={() => eliminarRound(indice)}
                          className="text-zinc-500 hover:text-red-400"
                          aria-label="Eliminar bloque"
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
                          step="1"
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
                          {Array.from({ length: 10 }, (_, i) => i + 1).map(numero => (
                            <option key={numero} value={numero}>
                              {numero}/10
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={clasesLabel}>
                        {tipo === 'resistencia'
                          ? 'Tipo de pasada'
                          : tipo === 'circuitos'
                            ? 'Ejercicio / estación'
                            : 'Objetivo del round'
                        }
                      </label>

                      <input
                        type="text"
                        value={round.focus}
                        onChange={e =>
                          actualizarRound(
                            indice,
                            'focus',
                            e.target.value
                          )
                        }
                        placeholder={
                          tipo === 'resistencia'
                            ? 'Ej.: velocidad, recuperación, ritmo...'
                            : tipo === 'circuitos'
                              ? 'Ej.: saltos, lanzamientos, azotes...'
                              : 'Ej.: técnica, defensa, ritmo...'
                        }
                        className={clasesInput}
                      />
                    </div>

                    <div>
                      <label className={clasesLabel}>
                        Observaciones
                      </label>

                      <input
                        type="text"
                        value={round.notes}
                        onChange={e =>
                          actualizarRound(
                            indice,
                            'notes',
                            e.target.value
                          )
                        }
                        placeholder="Tiempo, distancia, repeticiones o sensaciones..."
                        className={clasesInput}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* NOTAS GENERALES */}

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
      )}

      {/* =================================================
          HISTORIAL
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
              disabled={cargando}
              className="text-xs text-yellow-400 font-bold flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
              ACTUALIZAR
            </button>
          </div>

          {cargando ? (
            <div className="py-8 text-center text-zinc-500 text-xs">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
              Cargando historial...
            </div>
          ) : sesiones.length === 0 ? (
            <EstadoVacio texto="Todavía no hay sesiones registradas. Tu progreso empieza acá." />
          ) : (
            <div className="space-y-3">
              {sesiones.map(sesion => {
                const esPesas = sesion.session_type === 'pesas';
                const ejerciciosSesion = sesion.training_exercises || [];
                const roundsSesion = (sesion.training_rounds || [])
                  .slice()
                  .sort((a, b) => a.round_number - b.round_number);

                const detalles = sesion.session_details || {};
                const plantillaGuardada = detalles.routine_template || null;

                return (
                  <article
                    key={sesion.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-black text-sm uppercase">
                          {ETIQUETAS[sesion.session_type] || sesion.session_type}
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

                    {plantillaGuardada && (
                      <div className="rounded-lg border border-yellow-400/20 bg-yellow-400/5 p-3">
                        <p className="text-[9px] font-black uppercase text-yellow-400">
                          Planificación utilizada
                        </p>
                        <p className="mt-1 text-xs text-zinc-300">
                          {plantillaGuardada.source_title || 'Planificación de entrenamiento'}
                          {plantillaGuardada.display_week
                            ? ` · Semana ${plantillaGuardada.display_week}`
                            : ''}
                          {plantillaGuardada.session_label
                            ? ` · ${plantillaGuardada.session_label}`
                            : ''}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3 text-[11px] text-zinc-400">
                      {sesion.duration_minutes !== null &&
                        sesion.duration_minutes !== undefined && (
                          <span className="flex items-center gap-1">
                            <Clock3 className="w-3 h-3" />
                            {sesion.duration_minutes} min
                          </span>
                        )}

                      {esPesas ? (
                        <span>
                          {ejerciciosSesion.length} ejercicios
                        </span>
                      ) : (
                        <span>
                          {roundsSesion.length} bloques
                        </span>
                      )}
                    </div>

                    {/* DETALLES DE PESAS */}

                    {esPesas && ejerciciosSesion.length > 0 && (
                      <div className="space-y-3 border-t border-zinc-800 pt-3">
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

                    {/* DETALLES DE OTRAS MODALIDADES */}

                    {!esPesas && roundsSesion.length > 0 && (
                      <div className="space-y-2 border-t border-zinc-800 pt-3">
                        {roundsSesion.map(round => (
                          <div
                            key={round.id}
                            className="flex items-start justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-zinc-200">
                                Bloque {round.round_number}
                              </span>

                              <span className="text-zinc-500">
                                {' '}· {round.focus}
                              </span>

                              {round.notes && (
                                <p className="text-zinc-500 mt-1 whitespace-pre-line">
                                  {round.notes}
                                </p>
                              )}
                            </div>

                            <span className="text-zinc-400 whitespace-nowrap">
                              {formatoDuracion(round.duration_seconds)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* DATOS ESPECÍFICOS */}

                    {(detalles.protocolo ||
                      detalles.descanso_seconds !== null ||
                      detalles.familia_circuito ||
                      detalles.companero) && (
                      <div className="bg-black/40 rounded-xl p-3 space-y-2">
                        {detalles.protocolo && (
                          <div>
                            <p className="text-[9px] text-zinc-500 uppercase font-bold">
                              Protocolo / objetivo
                            </p>
                            <p className="text-xs text-zinc-300 whitespace-pre-line mt-1">
                              {detalles.protocolo}
                            </p>
                          </div>
                        )}

                        {detalles.descanso_seconds !== null &&
                          detalles.descanso_seconds !== undefined && (
                            <p className="text-[10px] text-zinc-400">
                              Descanso: {detalles.descanso_seconds} segundos
                            </p>
                          )}

                        {detalles.familia_circuito && (
                          <p className="text-[10px] text-zinc-400">
                            Familia: {detalles.familia_circuito}
                          </p>
                        )}

                        {detalles.vueltas_circuito && (
                          <p className="text-[10px] text-zinc-400">
                            Vueltas: {detalles.vueltas_circuito}
                          </p>
                        )}

                        {detalles.companero && (
                          <p className="text-[10px] text-zinc-400">
                            Compañero: {detalles.companero}
                          </p>
                        )}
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
