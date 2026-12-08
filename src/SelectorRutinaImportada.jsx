import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { supabase } from './supabaseClient';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

const texto = value => {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.join(' / ');
  return String(value);
};

const numero = value => {
  const match = String(value ?? '')
    .replace(',', '.')
    .match(/\d+(?:\.\d+)?/);

  return match ? Number(match[0]) : null;
};

const segundos = value => {
  const raw = String(value ?? '').trim();
  const min = raw.match(/(\d+)\s*(?:min|m|')/i);
  const sec = raw.match(/(\d+)\s*(?:seg|s|")/i);

  if (min || sec) {
    return Math.max(
      1,
      (min ? Number(min[1]) * 60 : 0) +
      (sec ? Number(sec[1]) : 0)
    );
  }

  return 180;
};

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
      resultado.pesas = rutinas.pesas?.weeks || [];
      resultado.resistencia = rutinas.resistencia?.weeks || [];
    }

    if (record.routine_type === 'bolsa') {
      resultado.bolsa = rutinas.bolsa?.weeks || [];
    }

    if (record.routine_type === 'circuitos') {
      resultado.circuitos = rutinas.circuitos?.weeks || [];
    }
  });

  return resultado;
};

const prepararPesas = day => ({
  exercises: (day.exercises || [])
    .filter(item => item.name || item.exercise)
    .map(item => {
      const cantidad = Math.max(
        1,
        numero(item.sets) ||
        item.repetitions?.length ||
        item.kilograms?.length ||
        1
      );

      const sets = Array.from({ length: cantidad }, (_, index) => {
        const repsPlan = texto(
          item.repetitions?.[index] ??
          item.repetitions?.[0] ??
          ''
        );

        const pesoPlan = texto(
          item.kilograms?.[index] ??
          item.kilograms?.[0] ??
          ''
        );

        return {
          reps: String(Math.max(1, numero(repsPlan) || 1)),
          weight_kg: String(Math.max(0, numero(pesoPlan) ?? 0)),
          planned_reps: repsPlan,
          planned_weight: pesoPlan
        };
      });

      return {
        exercise_name: texto(item.name || item.exercise),
        sets,
        planned_instruction: texto(item.instruction),
        planned_group: texto(item.group),
        planned_rir: texto(item.rir)
      };
    })
});

const prepararResistencia = day => {
  const prescripcion = texto(day.prescription).trim();

  const bloques = prescripcion
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean);

  return {
    protocolo: prescripcion,
    rounds: (
      bloques.length
        ? bloques
        : [prescripcion || 'Trabajo de resistencia']
    ).map((bloque, index) => ({
      round_number: index + 1,
      duration_seconds: '180',
      focus: `Bloque ${index + 1}`,
      intensity: '7',
      notes: bloque
    }))
  };
};

const prepararBolsa = session => ({
  protocolo: [
    session.type,
    session.description
  ].filter(Boolean).join('\n'),

  rounds: [{
    round_number: 1,
    duration_seconds: String(segundos(session.duration)),
    focus: texto(session.type) || 'Trabajo de bolsa',
    intensity: String(numero(session.intensity) || 7),
    notes: [
      session.date,
      session.description
    ].filter(Boolean).join('\n')
  }]
});

const prepararCircuitos = day => {
  const rounds = (day.rounds || []).map((round, index) => {
    const ejercicios = (round.exercises || []).map(exercise => [
      [
        texto(exercise.time),
        texto(exercise.family),
        texto(exercise.exercise)
      ].filter(Boolean).join(' · '),

      exercise.objective
        ? `Objetivo: ${exercise.objective}`
        : '',

      exercise.technicalCue
        ? `Clave técnica: ${exercise.technicalCue}`
        : '',

      exercise.intensityDose
        ? `Intensidad: ${exercise.intensityDose}`
        : '',

      exercise.observations
        ? `Observaciones: ${exercise.observations}`
        : ''
    ].filter(Boolean).join('\n'));

    return {
      round_number: index + 1,
      duration_seconds: '180',
      focus: texto(round.title) || `Ronda ${index + 1}`,
      intensity: '8',
      notes: ejercicios.filter(Boolean).join('\n\n')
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
  const [syncMessage, setSyncMessage] = useState('');
  const [weekIndex, setWeekIndex] = useState('0');
  const [sessionIndex, setSessionIndex] = useState('0');

  const cargar = async (forzar = false) => {
    if (forzar) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');
    setSyncMessage('');

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        throw new Error(
          'Iniciá sesión para cargar tus planificaciones.'
        );
      }

      // La sincronización automática es exclusiva de la cuenta administradora.
      if (
        user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
      ) {
        try {
          const { data, error: syncError } =
            await supabase.functions.invoke(
              'read-google-sheets',
              { body: {} }
            );

          if (syncError) throw syncError;

          if (!data?.success) {
            throw new Error(
              data?.error ||
              'No se pudo sincronizar Google Sheets.'
            );
          }

          const pesasResult = data.importResults?.find(
            item => item.routineType === 'pesas'
          );

          if (pesasResult?.saved) {
            setSyncMessage(
              'Planificaciones sincronizadas con Google Sheets.'
            );
          } else {
            setSyncMessage(
              'Se ejecutó la lectura. Se muestran los últimos datos importados.'
            );
          }
        } catch (syncError) {
          console.error(
            'No se pudo sincronizar Google Sheets:',
            syncError
          );

          setSyncMessage(
            'No se pudo actualizar ahora. Se muestran los últimos datos importados.'
          );
        }
      }

      // Se consulta después de sincronizar para traer la versión más reciente.
      const { data, error: queryError } = await supabase
        .from('imported_routine_sets')
        .select('routine_type, parsed_data, updated_at')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: true });

      if (queryError) throw queryError;

      setRutinas(leerSemanas(data));
    } catch (err) {
      console.error(
        'Error cargando planificaciones:',
        err
      );

      setError(
        err.message ||
        'No se pudieron cargar las planificaciones.'
      );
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

    let resultado = null;

    if (tipo === 'pesas') {
      resultado = prepararPesas(opcion.data);
    }

    if (tipo === 'resistencia') {
      resultado = prepararResistencia(opcion.data);
    }

    if (tipo === 'bolsa') {
      resultado = prepararBolsa(opcion.data);
    }

    if (tipo === 'circuitos') {
      resultado = prepararCircuitos(opcion.data);
    }

    if (!resultado) return;

    const weekNumber =
      semanaActual.displayWeek ??
      semanaActual.sourceWeek ??
      Number(weekIndex) + 1;

    onUseRoutine({
      ...resultado,
      type: tipo,
      week_label: `Semana ${weekNumber}`,
      session_label: opcion.label,

      routine_template: {
        type: tipo,
        source_title: 'Planificación de entrenamiento',
        week_index: Number(weekIndex),
        source_week:
          semanaActual.sourceWeek ??
          Number(weekIndex) + 1,
        display_week: weekNumber,
        session_label: opcion.label,
        session_date: opcion.date,
        planned_snapshot: opcion.data
      }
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
              Elegí una semana y una sesión de tu planilla.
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
          {refreshing || loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
        </button>
      </div>

      {syncMessage && (
        <p className="text-[10px] text-emerald-400">
          {syncMessage}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-3 text-xs text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          Actualizando y cargando planificaciones...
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
                <option
                  key={`${week.sourceWeek ?? index}`}
                  value={index}
                >
                  Semana {week.displayWeek ?? week.sourceWeek ?? index + 1}
                  {week.title ? ` · ${week.title}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {tipo === 'bolsa'
                ? 'Sesión'
                : 'Día de entrenamiento'}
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
                  {(opciones[Number(sessionIndex)].data.rounds || []).length} rondas planificadas.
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
