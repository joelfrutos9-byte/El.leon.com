
import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { supabase } from './supabaseClient';

const MODALIDADES = [
  { id: 'pesas', label: 'Pesas' },
  { id: 'resistencia', label: 'Resistencia' },
  { id: 'bolsa', label: 'Bolsa' },
  { id: 'circuitos', label: 'Circuitos' }
];

const leerSemanas = records => {
  const resultado = {
    pesas: [],
    resistencia: [],
    bolsa: [],
    circuitos: []
  };

  (records || []).forEach(record => {
    const rutinas = record.parsed_data?.routines || {};

    if (record.routine_type === 'pesas') {
      resultado.pesas = Array.isArray(rutinas.pesas?.weeks)
        ? rutinas.pesas.weeks
        : [];

      resultado.resistencia = Array.isArray(rutinas.resistencia?.weeks)
        ? rutinas.resistencia.weeks
        : [];
    }

    if (record.routine_type === 'bolsa') {
      resultado.bolsa = Array.isArray(rutinas.bolsa?.weeks)
        ? rutinas.bolsa.weeks
        : [];
    }

    if (record.routine_type === 'circuitos') {
      resultado.circuitos = Array.isArray(rutinas.circuitos?.weeks)
        ? rutinas.circuitos.weeks
        : [];
    }
  });

  return resultado;
};

const texto = value => {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.join(' / ');
  return String(value);
};

const numero = value => {
  const match = String(value ?? '').replace(',', '.').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
};

const duracionEnSegundos = value => {
  const raw = String(value ?? '').trim();
  if (!raw) return 180;

  const minutos = raw.match(/(\d+)\s*['´′m]/i);
  const segundos = raw.match(/(\d+)\s*["″s]/i);

  if (minutos || segundos) {
    return Math.max(
      1,
      (minutos ? Number(minutos[1]) * 60 : 0) +
      (segundos ? Number(segundos[1]) : 0)
    );
  }

  const simple = numero(raw);
  return simple ? Math.max(1, Math.round(simple)) : 180;
};

const crearSeries = exercise => {
  const cantidad = Math.max(
    1,
    numero(exercise.sets) ||
    exercise.repetitions?.length ||
    exercise.kilograms?.length ||
    1
  );

  return Array.from({ length: cantidad }, (_, index) => {
    const repsRaw = exercise.repetitions?.[index] ??
      exercise.repetitions?.[0] ??
      '';

    const pesoRaw = exercise.kilograms?.[index] ??
      exercise.kilograms?.[0] ??
      '';

    const reps = numero(repsRaw);
    const peso = numero(pesoRaw);

    return {
      reps: String(reps && reps > 0 ? Math.round(reps) : 1),
      weight_kg: String(peso !== null && peso >= 0 ? peso : 0),
      planned_reps: texto(repsRaw),
      planned_weight: texto(pesoRaw)
    };
  });
};

const prepararPesas = day => ({
  exercises: (day.exercises || [])
    .filter(item => item.name || item.exercise)
    .map(item => ({
      exercise_name: texto(item.name || item.exercise),
      sets: crearSeries(item),
      planned_instruction: texto(item.instruction),
      planned_group: texto(item.group),
      planned_rir: texto(item.rir)
    }))
});

const prepararResistencia = day => {
  const prescripcion = texto(day.prescription).trim();

  const bloques = prescripcion
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean);

  return {
    protocolo: prescripcion,
    rounds: (bloques.length ? bloques : [prescripcion || 'Trabajo de resistencia'])
      .map((bloque, index) => ({
        round_number: index + 1,
        duration_seconds: String(duracionEnSegundos(bloque)),
        focus: `Bloque ${index + 1}`,
        intensity: '7',
        notes: bloque
      }))
  };
};

const prepararBolsa = session => {
  const duracion = duracionEnSegundos(session.duration);

  return {
    protocolo: [
      session.type,
      session.description
    ].filter(Boolean).join('\n'),
    rounds: [{
      round_number: 1,
      duration_seconds: String(duracion),
      focus: texto(session.type) || 'Trabajo de bolsa',
      intensity: String(numero(session.intensity) || 7),
      notes: [
        session.date,
        session.description
      ].filter(Boolean).join('\n')
    }]
  };
};

const prepararCircuitos = day => {
  const rounds = (day.rounds || []).map((round, index) => {
    const ejercicios = (round.exercises || []).map(exercise => {
      return [
        `${texto(exercise.time)} · ${texto(exercise.family)} · ${texto(exercise.exercise)}`,
        exercise.objective ? `Objetivo: ${exercise.objective}` : '',
        exercise.technicalCue ? `Clave técnica: ${exercise.technicalCue}` : '',
        exercise.intensityDose ? `Intensidad: ${exercise.intensityDose}` : '',
        exercise.observations ? `Observaciones: ${exercise.observations}` : ''
      ].filter(Boolean).join('\n');
    }).filter(Boolean);

    return {
      round_number: index + 1,
      duration_seconds: '180',
      focus: texto(round.title) || `Ronda ${index + 1}`,
      intensity: '8',
      notes: ejercicios.join('\n\n')
    };
  });

  return {
    protocolo: texto(day.focus),
    descanso: numero(day.rest) ?? 60,
    vueltas: Math.max(1, rounds.length),
    rounds
  };
};

const obtenerOpciones = (tipo, week) => {
  if (!week) return [];

  if (tipo === 'pesas' || tipo === 'resistencia') {
    return (week.days || []).map((day, index) => ({
      key: `day-${index}`,
      label: day.label || `Día ${day.day ?? index + 1}`,
      date: day.date || '',
      data: day
    }));
  }

  if (tipo === 'bolsa') {
    return (week.sessions || []).map((session, index) => ({
      key: `session-${index}`,
      label: `${session.day || `Sesión ${index + 1}`} · ${session.type || 'Bolsa'}`,
      date: session.date || '',
      data: session
    }));
  }

  if (tipo === 'circuitos') {
    return (week.days || []).map((day, index) => ({
      key: `day-${index}`,
      label: day.day || `Día ${index + 1}`,
      date: day.date || '',
      data: day
    }));
  }

  return [];
};

export default function SelectorRutinaImportada({
  tipo,
  onUseRoutine
}) {
  const [rutinas, setRutinas] = useState({
    pesas: [],
    resistencia: [],
    bolsa: [],
    circuitos: []
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [weekIndex, setWeekIndex] = useState('0');
  const [sessionIndex, setSessionIndex] = useState('0');

  const cargar = async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;
      if (!user) throw new Error('Iniciá sesión para cargar tus planificaciones.');

      const { data, error: queryError } = await supabase
        .from('imported_routine_sets')
        .select('routine_type, parsed_data, updated_at')
        .eq('user_id', user.id);

      if (queryError) throw queryError;

      setRutinas(leerSemanas(data));
    } catch (err) {
      console.error('Error cargando planificaciones:', err);
      setError(err.message || 'No se pudieron cargar las planificaciones.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    setWeekIndex('0');
    setSessionIndex('0');
  }, [tipo]);

  const semanas = rutinas[tipo] || [];

  const semanaActual = semanas[Number(weekIndex)] || null;

  const opciones = useMemo(
    () => obtenerOpciones(tipo, semanaActual),
    [tipo, semanaActual]
  );

  useEffect(() => {
    setSessionIndex('0');
  }, [weekIndex, tipo]);

  const aplicar = () => {
    const opcion = opciones[Number(sessionIndex)];
    if (!opcion || !semanaActual) return;

    const base = {
      type: tipo,
      source_title: `Planificación de ${tipo}`,
      week_index: Number(weekIndex),
      source_week: semanaActual.sourceWeek ?? Number(weekIndex) + 1,
      display_week: semanaActual.displayWeek ?? Number(weekIndex) + 1,
      session_label: opcion.label,
      session_date: opcion.date,
      planned_snapshot: opcion.data
    };

    let resultado;

    if (tipo === 'pesas') {
      resultado = prepararPesas(opcion.data);
    } else if (tipo === 'resistencia') {
      resultado = prepararResistencia(opcion.data);
    } else if (tipo === 'bolsa') {
      resultado = prepararBolsa(opcion.data);
    } else if (tipo === 'circuitos') {
      resultado = prepararCircuitos(opcion.data);
    }

    if (!resultado) return;

    onUseRoutine({
      ...resultado,
      routine_template: base,
      week_label: `Semana ${base.display_week}`,
      session_label: opcion.label
    });
  };

  if (tipo === 'sparring') {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <p className="text-xs text-zinc-400">
          El sparring se registra manualmente. No hay una planilla importada para esta modalidad.
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-yellow-400/20 bg-zinc-900 p-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-yellow-400" />
          <div>
            <h4 className="text-sm font-black uppercase text-white">
              Usar planificación
            </h4>
            <p className="text-[10px] text-zinc-500">
              Cargá una semana y sesión desde tus planillas.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => cargar(true)}
          disabled={refreshing || loading}
          className="rounded-lg border border-zinc-700 p-2 text-yellow-400 disabled:opacity-40"
          title="Actualizar planificaciones"
        >
          {refreshing || loading
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <RefreshCw className="w-4 h-4" />
          }
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-3 text-xs text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          Cargando planificaciones...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3">
          <p className="text-xs text-red-300">{error}</p>
        </div>
      ) : semanas.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-black/30 p-3">
          <p className="text-xs text-zinc-400">
            No encontramos semanas importadas para esta modalidad.
          </p>
        </div>
      ) : (
        <>
          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Semana
            </label>
            <select
              value={weekIndex}
              onChange={event => setWeekIndex(event.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-black px-3 py-3 text-sm text-white"
            >
              {semanas.map((week, index) => (
                <option key={`${week.sourceWeek ?? index}`} value={index}>
                  Semana {week.displayWeek ?? week.sourceWeek ?? index + 1}
                  {week.title ? ` · ${week.title}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {tipo === 'bolsa' ? 'Sesión' : 'Día de entrenamiento'}
            </label>
            <select
              value={sessionIndex}
              onChange={event => setSessionIndex(event.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-black px-3 py-3 text-sm text-white"
            >
              {opciones.map((opcion, index) => (
                <option key={opcion.key} value={index}>
                  {opcion.label}
                  {opcion.date ? ` · ${opcion.date}` : ''}
                </option>
              ))}
            </select>
          </div>

          {opciones[Number(sessionIndex)] && (
            <div className="rounded-xl border border-zinc-800 bg-black/30 p-3">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase text-yellow-400">
                <CalendarDays className="w-4 h-4" />
                Vista previa
              </div>

              <p className="mt-2 text-sm font-bold text-white">
                {opciones[Number(sessionIndex)].label}
              </p>

              {tipo === 'pesas' && (
                <p className="mt-1 text-xs text-zinc-400">
                  {(opciones[Number(sessionIndex)].data.exercises || []).length} ejercicios planificados.
                </p>
              )}

              {tipo === 'resistencia' && (
                <p className="mt-1 text-xs text-zinc-400 whitespace-pre-line">
                  {opciones[Number(sessionIndex)].data.prescription || 'Sin prescripción.'}
                </p>
              )}

              {tipo === 'bolsa' && (
                <p className="mt-1 text-xs text-zinc-400 whitespace-pre-line">
                  {opciones[Number(sessionIndex)].data.description || 'Sin descripción.'}
                </p>
              )}

              {tipo === 'circuitos' && (
                <p className="mt-1 text-xs text-zinc-400">
                  {(opciones[Number(sessionIndex)].data.rounds || []).length} rondas planificadas · {texto(opciones[Number(sessionIndex)].data.focus)}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={aplicar}
            disabled={!opciones.length}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 py-3 text-xs font-black uppercase text-black hover:bg-yellow-300 disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Usar esta rutina
          </button>
        </>
      )}
    </section>
  );
}
