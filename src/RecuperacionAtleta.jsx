
import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const input = 'w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-yellow-400 focus:outline-none';
const label = 'mb-2 block text-[10px] font-black uppercase tracking-wider text-zinc-400';

function Escala({ titulo, valor, onChange, minimo, maximo }) {
  return (
    <div className="space-y-2 rounded-2xl border border-zinc-800 bg-black/30 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className={label}>{titulo}</span>

        <strong className="text-sm text-yellow-400">
          {valor || '—'}/10
        </strong>
      </div>

      <input
        className="w-full accent-yellow-400"
        type="range"
        min="1"
        max="10"
        step="1"
        value={valor || 5}
        onChange={e => onChange(e.target.value)}
      />

      <div className="flex justify-between text-[9px] text-zinc-600">
        <span>{minimo}</span>
        <span>{maximo}</span>
      </div>
    </div>
  );
}

export default function RecuperacionAtleta() {
  const [user, setUser] = useState(null);
  const [fecha, setFecha] = useState(hoy());
  const [registros, setRegistros] = useState([]);
  const [sueno, setSueno] = useState('');
  const [energia, setEnergia] = useState('');
  const [fatiga, setFatiga] = useState('');
  const [molestias, setMolestias] = useState('');
  const [notas, setNotas] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');

    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!auth?.user) throw new Error('Iniciá sesión para continuar.');

      setUser(auth.user);

      const { data, error: queryError } = await supabase
        .from('athlete_daily_logs')
        .select('*')
        .eq('user_id', auth.user.id)
        .order('log_date', { ascending: false })
        .limit(90);

      if (queryError) throw queryError;

      setRegistros(data || []);
    } catch (e) {
      setError(e.message || 'No se pudieron cargar los registros.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    const r = registros.find(x => x.log_date === fecha);

    setSueno(r?.sleep_hours ?? '');
    setEnergia(r?.energy ?? '');
    setFatiga(r?.fatigue ?? '');
    setMolestias(r?.soreness ?? '');

    // Recupera las observaciones nuevas y también las antiguas.
    setNotas(r?.meals?._recovery_notes ?? r?.notes ?? '');

    setMensaje('');
  }, [fecha, registros]);

  const guardar = async (e) => {
    e.preventDefault();

    if (!user) return;

    setError('');
    setMensaje('');

    const nSueno = sueno === '' ? null : Number(sueno);
    const nEnergia = energia === '' ? null : Number(energia);
    const nFatiga = fatiga === '' ? null : Number(fatiga);
    const nMolestias = molestias === '' ? null : Number(molestias);

    if (
      nSueno !== null &&
      (!Number.isFinite(nSueno) || nSueno < 0 || nSueno > 24)
    ) {
      setError('Las horas de sueño deben estar entre 0 y 24.');
      return;
    }

    setGuardando(true);

    try {
      // Recuperamos la fila actual para no sobrescribir alimentación, peso o agua.
      const { data: existente, error: readError } = await supabase
        .from('athlete_daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('log_date', fecha)
        .maybeSingle();

      if (readError) throw readError;

      const payload = {
        ...(existente || {}),
        user_id: user.id,
        log_date: fecha,
        sleep_hours: nSueno,
        energy: nEnergia,
        fatigue: nFatiga,
        soreness: nMolestias,
        updated_at: new Date().toISOString(),

        // Conservamos los datos de alimentación y agregamos las observaciones.
        meals: {
          ...(existente?.meals || {}),
          _recovery_notes: notas
        }
      };

      const { data, error: saveError } = await supabase
        .from('athlete_daily_logs')
        .upsert(payload, {
          onConflict: 'user_id,log_date'
        })
        .select()
        .single();

      if (saveError) throw saveError;

      setRegistros(actuales => [
        data,
        ...actuales.filter(x => x.log_date !== fecha)
      ].sort((a, b) => b.log_date.localeCompare(a.log_date)));

      setMensaje('Recuperación guardada correctamente.');
    } catch (e) {
      setError(e.message || 'No se pudo guardar la recuperación.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-sm text-zinc-400">
        Cargando recuperación...
      </div>
    );
  }

  return (
    <section className="space-y-5 rounded-3xl border border-yellow-400/20 bg-zinc-950 p-4 sm:p-6">
      <header>
        <p className="text-[10px] font-black uppercase tracking-widest text-yellow-400">
          Mi espacio · Recuperación
        </p>

        <h2 className="mt-1 text-xl font-black uppercase text-white">
          Estado físico y descanso
        </h2>

        <p className="mt-1 text-xs text-zinc-500">
          Registrá cómo responde tu cuerpo a la carga de entrenamiento.
        </p>
      </header>

      <form onSubmit={guardar} className="space-y-5">
        <label className="block">
          <span className={label}>Día del registro</span>

          <input
            className={input}
            type="date"
            max={hoy()}
            value={fecha}
            onChange={e => setFecha(e.target.value)}
          />
        </label>

        <label className="block">
          <span className={label}>Horas de sueño</span>

          <input
            className={input}
            type="number"
            min="0"
            max="24"
            step="0.5"
            value={sueno}
            onChange={e => setSueno(e.target.value)}
            placeholder="Ej. 8"
          />
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Escala
            titulo="Energía"
            valor={energia}
            onChange={setEnergia}
            minimo="Muy baja"
            maximo="Muy alta"
          />

          <Escala
            titulo="Fatiga"
            valor={fatiga}
            onChange={setFatiga}
            minimo="Nada"
            maximo="Muy alta"
          />

          <Escala
            titulo="Molestias musculares"
            valor={molestias}
            onChange={setMolestias}
            minimo="Ninguna"
            maximo="Muy fuertes"
          />
        </div>

        <label className="block">
          <span className={label}>Observaciones de recuperación</span>

          <textarea
            className={`${input} min-h-24 resize-y`}
            rows={3}
            value={notas}
            onChange={e => setNotas(e.target.value)}
            placeholder="Dolores, cansancio, calidad del descanso, sensaciones después de entrenar..."
          />
        </label>

        {error && (
          <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </p>
        )}

        {mensaje && (
          <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            {mensaje}
          </p>
        )}

        <button
          disabled={guardando || !user}
          className="w-full rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase text-black disabled:opacity-50"
        >
          {guardando ? 'Guardando...' : 'Guardar recuperación'}
        </button>
      </form>

      <div className="border-t border-zinc-800 pt-4">
        <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-white">
          Últimos registros
        </h3>

        {registros
          .filter(r =>
            r.sleep_hours != null ||
            r.energy != null ||
            r.fatigue != null ||
            r.soreness != null
          )
          .slice(0, 5)
          .map(r => (
            <button
              key={r.id}
              type="button"
              onClick={() => setFecha(r.log_date)}
              className="mb-2 flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-black/30 p-3 text-left"
            >
              <span className="text-xs font-bold text-white">
                {new Date(`${r.log_date}T12:00:00`).toLocaleDateString('es-AR')}
              </span>

              <span className="text-[10px] text-zinc-400">
                {r.sleep_hours ?? '—'} h · Energía {r.energy ?? '—'}/10
              </span>
            </button>
          ))}
      </div>
    </section>
  );
}
