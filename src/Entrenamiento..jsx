
import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';
import {
  Activity, Dumbbell, Plus, ClipboardList, CalendarDays,
  Trash2, Save, RefreshCw, Clock3, Target, Trophy
} from 'lucide-react';

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-sm text-white outline-none focus:border-yellow-400';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wide transition disabled:cursor-not-allowed disabled:opacity-50';

const today = () => new Date().toISOString().slice(0, 10);

const emptyPlan = {
  title: '',
  kind: 'pesas',
  training_day: 'Lunes',
  content: ''
};

const emptyLog = {
  training_date: today(),
  kind: 'pesas',
  duration_minutes: '',
  effort: '7',
  body_weight: '',
  rounds: '',
  notes: ''
};

export default function Entrenamiento() {
  const [section, setSection] = useState('resumen');
  const [plans, setPlans] = useState([]);
  const [logs, setLogs] = useState([]);
  const [planForm, setPlanForm] = useState(emptyPlan);
  const [logForm, setLogForm] = useState(emptyLog);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('todos');

  const notify = (type, text) => setMessage({ type, text });

  const loadData = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const [plansResult, logsResult] = await Promise.all([
        supabase
          .from('training_plans')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('training_logs')
          .select('*')
          .order('training_date', { ascending: false })
      ]);

      if (plansResult.error) throw plansResult.error;
      if (logsResult.error) throw logsResult.error;

      setPlans(plansResult.data || []);
      setLogs(logsResult.data || []);
    } catch (error) {
      notify('error', `No se pudieron cargar los entrenamientos: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const savePlan = async (event) => {
    event.preventDefault();
    if (!planForm.title.trim() || !planForm.content.trim()) {
      notify('error', 'Completá el nombre y el contenido de la rutina.');
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error('Tenés que iniciar sesión.');

      const { error } = await supabase.from('training_plans').insert({
        user_id: userData.user.id,
        title: planForm.title.trim(),
        kind: planForm.kind,
        training_day: planForm.training_day,
        content: planForm.content.trim()
      });

      if (error) throw error;

      setPlanForm(emptyPlan);
      notify('success', 'Rutina guardada correctamente.');
      await loadData();
    } catch (error) {
      notify('error', `No se pudo guardar la rutina: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const saveLog = async (event) => {
    event.preventDefault();

    setSaving(true);
    setMessage(null);

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error('Tenés que iniciar sesión.');

      const { error } = await supabase.from('training_logs').insert({
        user_id: userData.user.id,
        training_date: logForm.training_date,
        kind: logForm.kind,
        duration_minutes: logForm.duration_minutes
          ? Number(logForm.duration_minutes)
          : null,
        effort: Number(logForm.effort),
        body_weight: logForm.body_weight
          ? Number(logForm.body_weight)
          : null,
        rounds: logForm.rounds ? Number(logForm.rounds) : null,
        notes: logForm.notes.trim()
      });

      if (error) throw error;

      setLogForm({ ...emptyLog, training_date: today() });
      notify('success', 'Sesión registrada. ¡Buen trabajo!');
      await loadData();
    } catch (error) {
      notify('error', `No se pudo registrar la sesión: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const deletePlan = async (id) => {
    if (!window.confirm('¿Querés eliminar esta rutina?')) return;

    const { error } = await supabase
      .from('training_plans')
      .delete()
      .eq('id', id);

    if (error) {
      notify('error', `No se pudo eliminar: ${error.message}`);
      return;
    }

    notify('success', 'Rutina eliminada.');
    await loadData();
  };

  const deleteLog = async (id) => {
    if (!window.confirm('¿Querés eliminar este registro?')) return;

    const { error } = await supabase
      .from('training_logs')
      .delete()
      .eq('id', id);

    if (error) {
      notify('error', `No se pudo eliminar: ${error.message}`);
      return;
    }

    notify('success', 'Registro eliminado.');
    await loadData();
  };

  const totalSessions = logs.length;
  const weightSessions = logs.filter((item) => item.kind === 'pesas').length;
  const bagSessions = logs.filter((item) => item.kind === 'bolsa').length;

  const totalMinutes = logs.reduce(
    (total, item) => total + (Number(item.duration_minutes) || 0),
    0
  );

  const filteredLogs = useMemo(() => {
    if (historyFilter === 'todos') return logs;
    return logs.filter((item) => item.kind === historyFilter);
  }, [logs, historyFilter]);

  const formatDate = (value) => {
    if (!value) return 'Sin fecha';
    return new Date(`${value}T12:00:00`).toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const kindLabel = (kind) => kind === 'pesas' ? 'Pesas' : 'Bolsa';

  const tabs = [
    { id: 'resumen', label: 'Resumen', icon: Activity },
    { id: 'planificar', label: 'Rutinas', icon: ClipboardList },
    { id: 'registrar', label: 'Registrar', icon: Plus },
    { id: 'historial', label: 'Historial', icon: CalendarDays }
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-white">
      <header className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1 text-[10px] font-black tracking-widest text-yellow-400">
              <Activity className="h-3 w-3" /> PANEL PERSONAL
            </span>
            <h2 className="mt-3 text-2xl font-black uppercase tracking-tight sm:text-3xl">
              Mi entrenamiento
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Planificá, registrá y seguí tu evolución.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            className={`${buttonClass} border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-yellow-400 hover:text-yellow-400`}
          >
            <RefreshCw className="h-4 w-4" /> Actualizar
          </button>
        </div>
      </header>

      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => { setSection(id); setMessage(null); }}
            className={`${buttonClass} border ${
              section === id
                ? 'border-yellow-400 bg-yellow-400 text-black'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </nav>

      {message && (
        <div className={`rounded-xl border p-4 text-sm ${
          message.type === 'success'
            ? 'border-emerald-500/30 bg-emerald-950/40 text-emerald-300'
            : 'border-red-500/30 bg-red-950/40 text-red-300'
        }`}>
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-10 text-center text-sm text-zinc-400">
          Cargando tus entrenamientos...
        </div>
      ) : (
        <>
          {section === 'resumen' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { label: 'Sesiones guardadas', value: totalSessions, icon: Trophy },
                  { label: 'Entrenos de pesas', value: weightSessions, icon: Dumbbell },
                  { label: 'Entrenos de bolsa', value: bagSessions, icon: Target },
                  { label: 'Minutos entrenados', value: totalMinutes, icon: Clock3 }
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                    <Icon className="mb-3 h-5 w-5 text-yellow-400" />
                    <p className="text-2xl font-black tabular-nums">{value}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500">
                      {label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-black uppercase">Últimas sesiones</h3>
                  <button
                    type="button"
                    onClick={() => setSection('historial')}
                    className="text-xs font-bold text-yellow-400"
                  >
                    Ver historial →
                  </button>
                </div>

                {logs.length === 0 ? (
                  <p className="py-6 text-center text-sm text-zinc-500">
                    Todavía no hay sesiones registradas. Cuando entrenes, guardá tu primera sesión.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {logs.slice(0, 5).map((log) => (
                      <div key={log.id} className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-3 last:border-0">
                        <div>
                          <p className="text-sm font-bold">{kindLabel(log.kind)}</p>
                          <p className="text-xs text-zinc-500">{formatDate(log.training_date)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-yellow-400">RPE {log.effort}/10</p>
                          <p className="text-xs text-zinc-500">
                            {log.duration_minutes ? `${log.duration_minutes} min` : 'Sin duración'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/5 p-5">
                <h3 className="font-black uppercase text-yellow-400">Tu espacio de trabajo</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  Acá vas a poder guardar tus rutinas y registrar lo que realmente hiciste.
                  La planificación y el entrenamiento realizado quedan separados para que puedas
                  comparar tu trabajo con el paso del tiempo.
                </p>
              </div>
            </div>
          )}

          {section === 'planificar' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <form onSubmit={savePlan} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
                <div>
                  <h3 className="font-black uppercase">Nueva rutina</h3>
                  <p className="mt-1 text-xs text-zinc-500">Guardá los ejercicios, series, repeticiones o bloques.</p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Nombre de la rutina</label>
                  <input
                    className={inputClass}
                    value={planForm.title}
                    onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
                    placeholder="Ej: Fuerza de piernas"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-400">Tipo</label>
                    <select
                      className={inputClass}
                      value={planForm.kind}
                      onChange={(e) => setPlanForm({ ...planForm, kind: e.target.value })}
                    >
                      <option value="pesas">Pesas</option>
                      <option value="bolsa">Bolsa</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-400">Día</label>
                    <select
                      className={inputClass}
                      value={planForm.training_day}
                      onChange={(e) => setPlanForm({ ...planForm, training_day: e.target.value })}
                    >
                      {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Ejercicios / bloques</label>
                  <textarea
                    className={`${inputClass} min-h-44 resize-y`}
                    value={planForm.content}
                    onChange={(e) => setPlanForm({ ...planForm, content: e.target.value })}
                    placeholder={'Ejemplo:\nSentadilla — 4x8\nPeso muerto rumano — 3x10\nEstocadas — 3x12\n\nDescanso: 90 segundos'}
                    required
                  />
                </div>

                <button disabled={saving} className={`${buttonClass} w-full bg-yellow-400 text-black hover:bg-yellow-300`}>
                  <Save className="h-4 w-4" /> {saving ? 'Guardando...' : 'Guardar rutina'}
                </button>
              </form>

              <div className="space-y-3">
                <h3 className="font-black uppercase">Rutinas guardadas ({plans.length})</h3>
                {plans.length === 0 ? (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-center text-sm text-zinc-500">
                    Todavía no guardaste ninguna rutina.
                  </div>
                ) : plans.map((plan) => (
                  <article key={plan.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-black uppercase text-yellow-400">
                          {kindLabel(plan.kind)} · {plan.training_day}
                        </span>
                        <h4 className="mt-1 font-black">{plan.title}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => deletePlan(plan.id)}
                        className="rounded-lg p-2 text-zinc-500 hover:bg-red-950 hover:text-red-400"
                        title="Eliminar rutina"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                      {plan.content}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {section === 'registrar' && (
            <form onSubmit={saveLog} className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 sm:p-7">
              <div>
                <h3 className="font-black uppercase">Registrar sesión realizada</h3>
                <p className="mt-1 text-xs text-zinc-500">
                  Anotá lo que hiciste hoy, aunque haya sido distinto de lo planificado.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Fecha</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={logForm.training_date}
                    onChange={(e) => setLogForm({ ...logForm, training_date: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Tipo de entrenamiento</label>
                  <select
                    className={inputClass}
                    value={logForm.kind}
                    onChange={(e) => setLogForm({ ...logForm, kind: e.target.value })}
                  >
                    <option value="pesas">Pesas</option>
                    <option value="bolsa">Bolsa</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Duración (minutos)</label>
                  <input
                    type="number"
                    min="1"
                    className={inputClass}
                    value={logForm.duration_minutes}
                    onChange={(e) => setLogForm({ ...logForm, duration_minutes: e.target.value })}
                    placeholder="Ej: 60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Esfuerzo percibido (RPE)</label>
                  <select
                    className={inputClass}
                    value={logForm.effort}
                    onChange={(e) => setLogForm({ ...logForm, effort: e.target.value })}
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
                      <option key={n} value={n}>{n} / 10</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Peso corporal (kg)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    className={inputClass}
                    value={logForm.body_weight}
                    onChange={(e) => setLogForm({ ...logForm, body_weight: e.target.value })}
                    placeholder="Ej: 57.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-400">Rounds (si corresponde)</label>
                  <input
                    type="number"
                    min="1"
                    className={inputClass}
                    value={logForm.rounds}
                    onChange={(e) => setLogForm({ ...logForm, rounds: e.target.value })}
                    placeholder="Ej: 6"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-400">Notas de la sesión</label>
                <textarea
                  className={`${inputClass} min-h-36 resize-y`}
                  value={logForm.notes}
                  onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                  placeholder="¿Qué ejercicios hiciste? ¿Cómo te sentiste? ¿Qué salió bien? ¿Qué hay que mejorar?"
                />
              </div>

              <button disabled={saving} className={`${buttonClass} w-full bg-yellow-400 text-black hover:bg-yellow-300`}>
                <Save className="h-4 w-4" /> {saving ? 'Guardando...' : 'Guardar sesión'}
              </button>
            </form>
          )}

          {section === 'historial' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-black uppercase">Historial de entrenamiento</h3>
                  <p className="text-xs text-zinc-500">{filteredLogs.length} sesiones encontradas</p>
                </div>
                <select
                  className={`${inputClass} sm:max-w-48`}
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                >
                  <option value="todos">Todos</option>
                  <option value="pesas">Pesas</option>
                  <option value="bolsa">Bolsa</option>
                </select>
              </div>

              {filteredLogs.length === 0 ? (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-10 text-center text-sm text-zinc-500">
                  No hay sesiones para mostrar con este filtro.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLogs.map((log) => (
                    <article key={log.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-black uppercase text-yellow-400">
                            {kindLabel(log.kind)}
                          </span>
                          <h4 className="mt-1 font-black">{formatDate(log.training_date)}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteLog(log.id)}
                          className="rounded-lg p-2 text-zinc-500 hover:bg-red-950 hover:text-red-400"
                          title="Eliminar registro"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl bg-zinc-900 p-3">
                          <p className="text-[10px] uppercase text-zinc-500">Duración</p>
                          <p className="mt-1 font-black">{log.duration_minutes ? `${log.duration_minutes} min` : '—'}</p>
                        </div>
                        <div className="rounded-xl bg-zinc-900 p-3">
                          <p className="text-[10px] uppercase text-zinc-500">Esfuerzo</p>
                          <p className="mt-1 font-black">{log.effort}/10</p>
                        </div>
                        <div className="rounded-xl bg-zinc-900 p-3">
                          <p className="text-[10px] uppercase text-zinc-500">Peso</p>
                          <p className="mt-1 font-black">{log.body_weight ? `${log.body_weight} kg` : '—'}</p>
                        </div>
                        <div className="rounded-xl bg-zinc-900 p-3">
                          <p className="text-[10px] uppercase text-zinc-500">Rounds</p>
                          <p className="mt-1 font-black">{log.rounds || '—'}</p>
                        </div>
                      </div>

                      {log.notes && (
                        <p className="mt-4 whitespace-pre-wrap border-t border-zinc-800 pt-3 text-sm leading-relaxed text-zinc-300">
                          {log.notes}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
