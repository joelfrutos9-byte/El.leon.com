
import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Dumbbell,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Timer,
  Zap
} from 'lucide-react';

import { supabase } from './supabaseClient';

const SECTION_CONFIG = [
  {
    id: 'pesas',
    title: 'Pesas',
    subtitle: 'Fuerza y desarrollo físico',
    icon: Dumbbell
  },
  {
    id: 'resistencia',
    title: 'Resistencia',
    subtitle: 'Pasadas de velocidad y capacidad aeróbica',
    icon: Activity
  },
  {
    id: 'bolsa',
    title: 'Bolsa',
    subtitle: 'Trabajo técnico y específico',
    icon: Timer
  },
  {
    id: 'circuitos',
    title: 'Circuitos',
    subtitle: 'Trabajo físico complementario',
    icon: Zap
  }
];

const textValue = value => {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) {
    return value.length ? value.join(' / ') : '—';
  }
  return String(value);
};

function Info({ label, value }) {
  if (value === null || value === undefined || value === '') return null;

  return (
    <div className="rounded-lg bg-black/30 border border-zinc-800 p-2">
      <p className="text-[9px] uppercase font-bold tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="text-xs text-zinc-200 mt-1 whitespace-pre-line break-words">
        {textValue(value)}
      </p>
    </div>
  );
}

function ExerciseCard({ exercise, index }) {
  return (
    <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 space-y-3">
      <div className="flex items-start gap-3">
        <span className="w-7 h-7 shrink-0 rounded-lg bg-yellow-400/10 text-yellow-400 flex items-center justify-center text-xs font-black">
          {index + 1}
        </span>

        <div className="min-w-0 flex-1">
          <h5 className="text-xs font-black uppercase text-white break-words">
            {exercise.name || exercise.exercise || 'Ejercicio'}
          </h5>

          {exercise.group && (
            <p className="text-[9px] text-yellow-400 mt-1">
              Grupo {exercise.group}
            </p>
          )}

          {exercise.family && (
            <p className="text-[10px] text-zinc-400 mt-1">
              {exercise.family}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {exercise.sets !== undefined && (
          <Info label="Series" value={exercise.sets} />
        )}

        {exercise.repetitions !== undefined && (
          <Info label="Repeticiones" value={exercise.repetitions} />
        )}

        {exercise.kilograms !== undefined && (
          <Info label="Carga (kg)" value={exercise.kilograms} />
        )}

        {exercise.rir !== undefined && exercise.rir !== null && (
          <Info label="RIR" value={exercise.rir} />
        )}
      </div>

      {exercise.time && (
        <Info label="Tiempo" value={exercise.time} />
      )}

      {exercise.objective && (
        <Info label="Objetivo" value={exercise.objective} />
      )}

      {exercise.instruction && (
        <div className="rounded-lg bg-yellow-400/5 border border-yellow-400/10 p-3">
          <p className="text-[9px] uppercase font-black text-yellow-400 mb-1">
            Indicaciones
          </p>
          <p className="text-xs text-zinc-300 whitespace-pre-line">
            {exercise.instruction}
          </p>
        </div>
      )}

      {exercise.technicalCue && (
        <div className="rounded-lg bg-yellow-400/5 border border-yellow-400/10 p-3">
          <p className="text-[9px] uppercase font-black text-yellow-400 mb-1">
            Clave técnica
          </p>
          <p className="text-xs text-zinc-300 whitespace-pre-line">
            {exercise.technicalCue}
          </p>
        </div>
      )}

      {exercise.intensityDose && (
        <Info label="Intensidad" value={exercise.intensityDose} />
      )}

      {exercise.observations && (
        <Info label="Observaciones" value={exercise.observations} />
      )}
    </div>
  );
}

function WeekHeader({ week, fallback }) {
  const number = week.displayWeek ?? week.sourceWeek ?? fallback;

  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-[9px] uppercase font-black tracking-widest text-yellow-400">
          Plan de entrenamiento
        </p>
        <h4 className="text-lg font-black uppercase text-white">
          Semana {number}
        </h4>
      </div>

      <span className="text-[9px] text-zinc-500 bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1">
        {week.title || `Semana ${number}`}
      </span>
    </div>
  );
}

function PesasSection({ weeks }) {
  if (!weeks.length) {
    return <EmptyState text="No hay semanas de pesas importadas." />;
  }

  return (
    <div className="space-y-4">
      {weeks.map((week, weekIndex) => (
        <details
          key={`pesas-${week.sourceWeek ?? weekIndex}`}
          className="group rounded-2xl border border-zinc-800 bg-black/30 overflow-hidden"
          open={weekIndex === 0}
        >
          <summary className="cursor-pointer list-none p-4 flex items-center justify-between gap-3">
            <WeekHeader week={week} fallback={weekIndex + 1} />
            <ChevronDown className="w-5 h-5 text-zinc-500 shrink-0 transition-transform group-open:rotate-180" />
          </summary>

          <div className="p-3 pt-0 space-y-3">
            {(week.sessions || []).map((session, sessionIndex) => (
              <div
                key={`pesas-session-${session.sourceRow ?? sessionIndex}`}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h5 className="text-sm font-black uppercase text-yellow-400">
                      {session.day || `Día ${sessionIndex + 1}`}
                    </h5>
                    {session.date && (
                      <p className="text-[10px] text-zinc-500 mt-1">
                        {session.date}
                      </p>
                    )}
                  </div>

                  {session.sessionType && (
                    <span className="text-[9px] rounded-full bg-zinc-900 px-2 py-1 text-zinc-400">
                      {session.sessionType}
                    </span>
                  )}
                </div>

                {(session.exercises || []).length > 0 ? (
                  <div className="space-y-2">
                    {session.exercises.map((exercise, index) => (
                      <ExerciseCard
                        key={`pesas-ex-${exercise.sourceRow ?? index}`}
                        exercise={exercise}
                        index={index}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">
                    No hay ejercicios registrados en este día.
                  </p>
                )}
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function ResistenciaSection({ weeks }) {
  if (!weeks.length) {
    return <EmptyState text="No hay semanas de resistencia importadas." />;
  }

  return (
    <div className="space-y-3">
      {weeks.map((week, weekIndex) => (
        <details
          key={`resistencia-${week.sourceWeek ?? weekIndex}`}
          className="group rounded-2xl border border-zinc-800 bg-black/30 overflow-hidden"
          open={weekIndex === 0}
        >
          <summary className="cursor-pointer list-none p-4 flex items-center justify-between gap-3">
            <WeekHeader week={week} fallback={weekIndex + 1} />
            <ChevronDown className="w-5 h-5 text-zinc-500 shrink-0 transition-transform group-open:rotate-180" />
          </summary>

          <div className="p-3 pt-0 grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(week.days || []).map((day, index) => (
              <div
                key={`resistencia-day-${day.day ?? index}`}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-yellow-400" />
                  <h5 className="text-xs font-black uppercase text-white">
                    {day.label || `Día ${index + 1}`}
                  </h5>
                </div>

                <div className="rounded-lg bg-zinc-900 p-3">
                  <p className="text-[9px] font-black uppercase text-zinc-500 mb-2">
                    Prescripción
                  </p>
                  <p className="text-sm font-bold text-zinc-200 whitespace-pre-line leading-relaxed">
                    {day.prescription || 'Sin prescripción registrada.'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function BolsaSection({ weeks }) {
  if (!weeks.length) {
    return <EmptyState text="No hay semanas de bolsa importadas." />;
  }

  return (
    <div className="space-y-3">
      {weeks.map((week, weekIndex) => (
        <details
          key={`bolsa-${week.sourceWeek ?? weekIndex}`}
          className="group rounded-2xl border border-zinc-800 bg-black/30 overflow-hidden"
          open={weekIndex === 0}
        >
          <summary className="cursor-pointer list-none p-4 flex items-center justify-between gap-3">
            <WeekHeader week={week} fallback={weekIndex + 1} />
            <ChevronDown className="w-5 h-5 text-zinc-500 shrink-0 transition-transform group-open:rotate-180" />
          </summary>

          <div className="p-3 pt-0 space-y-2">
            {(week.sessions || []).map((session, index) => (
              <div
                key={`bolsa-session-${session.sourceRow ?? index}`}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h5 className="text-xs font-black uppercase text-yellow-400">
                      {session.day || `Sesión ${index + 1}`}
                    </h5>
                    <p className="text-[10px] text-zinc-500 mt-1">
                      {session.date || 'Fecha no indicada'}
                    </p>
                  </div>

                  {session.completion && (
                    <span className="text-[9px] rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1">
                      {session.completion}
                    </span>
                  )}
                </div>

                <h6 className="text-sm font-bold text-white">
                  {session.type || 'Trabajo de bolsa'}
                </h6>

                <div className="grid grid-cols-2 gap-2">
                  <Info label="Duración" value={session.duration} />
                  <Info label="Intensidad" value={session.intensity} />
                </div>

                {session.description && (
                  <div className="rounded-lg bg-zinc-900 p-3">
                    <p className="text-[9px] uppercase font-black text-zinc-500 mb-2">
                      Desarrollo de la sesión
                    </p>
                    <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed">
                      {session.description}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function CircuitosSection({ weeks }) {
  if (!weeks.length) {
    return <EmptyState text="No hay semanas de circuitos importadas." />;
  }

  return (
    <div className="space-y-3">
      {weeks.map((week, weekIndex) => (
        <details
          key={`circuitos-${week.sourceWeek ?? weekIndex}`}
          className="group rounded-2xl border border-zinc-800 bg-black/30 overflow-hidden"
          open={weekIndex === 0}
        >
          <summary className="cursor-pointer list-none p-4 flex items-center justify-between gap-3">
            <WeekHeader week={week} fallback={weekIndex + 1} />
            <ChevronDown className="w-5 h-5 text-zinc-500 shrink-0 transition-transform group-open:rotate-180" />
          </summary>

          <div className="p-3 pt-0 space-y-3">
            {(week.days || []).map((day, dayIndex) => (
              <div
                key={`circuit-day-${day.sourceRow ?? dayIndex}`}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h5 className="text-sm font-black uppercase text-yellow-400">
                      {day.day || `Día ${dayIndex + 1}`}
                    </h5>
                    {day.date && (
                      <p className="text-[10px] text-zinc-500 mt-1">
                        {day.date}
                      </p>
                    )}
                  </div>

                  <span className="text-[9px] text-zinc-400 bg-zinc-900 border border-zinc-800 rounded-full px-2 py-1">
                    {textValue(day.focus)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Info label="Descanso" value={day.rest} />
                  <Info label="Rondas" value={(day.rounds || []).length} />
                </div>

                {(day.rounds || []).map((round, roundIndex) => (
                  <details
                    key={`circuit-round-${round.number ?? roundIndex}`}
                    className="group/round rounded-xl border border-yellow-400/15 bg-black/40 overflow-hidden"
                    open={roundIndex === 0}
                  >
                    <summary className="cursor-pointer list-none p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[9px] uppercase font-black text-yellow-400">
                          Ronda {round.number ?? roundIndex + 1}
                        </p>
                        <p className="text-xs font-bold text-white mt-1">
                          {round.title || `Round ${roundIndex + 1}`}
                        </p>
                      </div>
                      <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0 transition-transform group-open/round:rotate-180" />
                    </summary>

                    <div className="p-2 pt-0 space-y-2">
                      {(round.exercises || []).map((exercise, exerciseIndex) => (
                        <div
                          key={`circuit-ex-${exercise.sourceRow ?? exerciseIndex}`}
                          className="rounded-lg border border-zinc-800 bg-zinc-900 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-black text-white">
                                {exercise.exercise || 'Ejercicio'}
                              </p>
                              <p className="text-[10px] text-yellow-400 mt-1">
                                {exercise.family || 'Ejercicio'}
                              </p>
                            </div>

                            {exercise.time && (
                              <span className="text-[9px] shrink-0 rounded-md bg-black px-2 py-1 text-zinc-300">
                                {exercise.time}
                              </span>
                            )}
                          </div>

                          {exercise.objective && (
                            <Info label="Objetivo" value={exercise.objective} />
                          )}

                          {exercise.technicalCue && (
                            <Info label="Clave técnica" value={exercise.technicalCue} />
                          )}

                          {exercise.intensityDose && (
                            <Info label="Intensidad" value={exercise.intensityDose} />
                          )}

                          {exercise.observations && (
                            <Info label="Observaciones" value={exercise.observations} />
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-black/30 p-5 text-center">
      <p className="text-xs text-zinc-500">{text}</p>
    </div>
  );
}

export default function ImportedRoutines() {
  const [routines, setRoutines] = useState({
    pesas: [],
    resistencia: [],
    bolsa: [],
    circuitos: []
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');

  const loadRoutines = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        throw new Error('Necesitás iniciar sesión para ver tus rutinas.');
      }

      const { data, error: queryError } = await supabase
        .from('imported_routine_sets')
        .select('routine_type, parsed_data, needs_review, updated_at')
        .eq('user_id', user.id);

      if (queryError) throw queryError;

      const next = {
        pesas: [],
        resistencia: [],
        bolsa: [],
        circuitos: []
      };

      (data || []).forEach(record => {
        const parsed = record.parsed_data || {};
        const source = parsed.routines || {};

        if (record.routine_type === 'pesas') {
          next.pesas = Array.isArray(source.pesas?.weeks)
            ? source.pesas.weeks
            : [];

          next.resistencia = Array.isArray(source.resistencia?.weeks)
            ? source.resistencia.weeks
            : [];
        }

        if (record.routine_type === 'bolsa') {
          next.bolsa = Array.isArray(source.bolsa?.weeks)
            ? source.bolsa.weeks
            : [];
        }

        if (record.routine_type === 'circuitos') {
          next.circuitos = Array.isArray(source.circuitos?.weeks)
            ? source.circuitos.weeks
            : [];
        }

        if (record.updated_at) {
          if (!updatedAt || record.updated_at > updatedAt) {
            setUpdatedAt(record.updated_at);
          }
        }
      });

      setRoutines(next);
    } catch (err) {
      console.error('Error cargando rutinas importadas:', err);
      setError(err.message || 'No se pudieron cargar las rutinas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [updatedAt]);

  useEffect(() => {
    loadRoutines();
  }, [loadRoutines]);

  const totalWeeks =
    routines.pesas.length +
    routines.resistencia.length +
    routines.bolsa.length +
    routines.circuitos.length;

  if (loading) {
    return (
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 flex items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin" />
        Cargando rutinas importadas...
      </section>
    );
  }

  return (
    <section className="bg-zinc-950 border border-yellow-400/20 rounded-3xl p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5 text-yellow-400" />
          </div>

          <div>
            <h3 className="text-sm font-black uppercase text-white">
              Rutinas de entrenamiento
            </h3>
            <p className="text-[10px] text-zinc-500 mt-1">
              Planificaciones importadas desde Google Sheets
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadRoutines(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 px-4 py-2.5 text-[10px] font-black uppercase text-white"
        >
          {refreshing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Actualizar vista
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {SECTION_CONFIG.map(section => {
          const Icon = section.icon;
          const count = routines[section.id].length;

          return (
            <div
              key={section.id}
              className="rounded-xl border border-zinc-800 bg-black/30 p-3"
            >
              <Icon className="w-4 h-4 text-yellow-400 mb-2" />
              <p className="text-[10px] font-black uppercase text-white">
                {section.title}
              </p>
              <p className="text-lg font-black text-yellow-400 mt-1">
                {count}
              </p>
              <p className="text-[9px] text-zinc-500">
                semanas
              </p>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3">
          <p className="text-xs text-red-300">{error}</p>
        </div>
      )}

      {totalWeeks === 0 && !error && (
        <EmptyState text="Todavía no hay rutinas importadas para esta cuenta. Revisá la conexión con Google Sheets desde el panel creador." />
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-yellow-400">
            Pesas
          </h4>
          <PesasSection weeks={routines.pesas} />
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-yellow-400">
            Resistencia
          </h4>
          <ResistenciaSection weeks={routines.resistencia} />
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-yellow-400">
            Bolsa
          </h4>
          <BolsaSection weeks={routines.bolsa} />
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-yellow-400">
            Circuitos
          </h4>
          <CircuitosSection weeks={routines.circuitos} />
        </div>
      </div>

      {updatedAt && (
        <div className="flex items-center justify-center gap-2 border-t border-zinc-800 pt-3 text-[10px] text-zinc-500">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          Última actualización: {new Date(updatedAt).toLocaleString('es-AR')}
        </div>
      )}
    </section>
  );
}
