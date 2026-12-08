
import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const comidasVacias = {
  breakfast: '',
  lunch: '',
  snack: '',
  dinner: '',
  extras: ''
};

const input = 'w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-yellow-400 focus:outline-none';
const label = 'mb-2 block text-[10px] font-black uppercase tracking-wider text-zinc-400';

export default function AlimentacionAtleta() {
  const [user, setUser] = useState(null);
  const [fecha, setFecha] = useState(hoy());
  const [registros, setRegistros] = useState([]);
  const [comidas, setComidas] = useState(comidasVacias);
  const [peso, setPeso] = useState('');
  const [agua, setAgua] = useState('');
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

    setComidas({
      ...comidasVacias,
      ...(r?.meals || {})
    });

    setPeso(r?.body_weight_kg ?? '');
    setAgua(r?.water_liters ?? '');

    // Las observaciones se recuperan desde el objeto meals.
    setNotas(r?.meals?._nutrition_notes ?? '');

    setMensaje('');
  }, [fecha, registros]);

  const guardar = async (e) => {
    e.preventDefault();

    if (!user) return;

    setError('');
    setMensaje('');

    const nPeso = peso === '' ? null : Number(peso);
    const nAgua = agua === '' ? null : Number(agua);

    if (nPeso !== null && (!Number.isFinite(nPeso) || nPeso <= 0)) {
      setError('Revisá el peso ingresado.');
      return;
    }

    if (nAgua !== null && (!Number.isFinite(nAgua) || nAgua < 0)) {
      setError('El agua no puede ser negativa.');
      return;
    }

    setGuardando(true);

    try {
      // Recuperamos el registro para conservar los datos de recuperación.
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
        meals: {
          ...comidas,
          _nutrition_notes: notas
        },
        body_weight_kg: nPeso,
        water_liters: nAgua,
        updated_at: new Date().toISOString()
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

      setMensaje('Alimentación guardada correctamente.');
    } catch (e) {
      setError(e.message || 'No se pudo guardar la alimentación.');
    } finally {
      setGuardando(false);
    }
  };

  const campos = [
    ['breakfast', 'Desayuno'],
    ['lunch', 'Almuerzo'],
    ['snack', 'Merienda'],
    ['dinner', 'Cena'],
    ['extras', 'Colaciones / extras']
  ];

  if (cargando) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-sm text-zinc-400">
        Cargando alimentación...
      </div>
    );
  }

  return (
    <section className="space-y-5 rounded-3xl border border-yellow-400/20 bg-zinc-950 p-4 sm:p-6">
      <header>
        <p className="text-[10px] font-black uppercase tracking-widest text-yellow-400">
          Mi espacio · Alimentación
        </p>

        <h2 className="mt-1 text-xl font-black uppercase text-white">
          Registro de comidas
        </h2>

        <p className="mt-1 text-xs text-zinc-500">
          Anotá qué comiste, tu peso y el agua del día.
        </p>
      </header>

      <form onSubmit={guardar} className="space-y-4">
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {campos.map(([key, nombre]) => (
            <label className="block" key={key}>
              <span className={label}>{nombre}</span>

              <textarea
                className={`${input} min-h-20 resize-y`}
                rows={2}
                value={comidas[key] || ''}
                onChange={e =>
                  setComidas(v => ({
                    ...v,
                    [key]: e.target.value
                  }))
                }
                placeholder={`¿Qué comiste en ${nombre.toLowerCase()}?`}
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={label}>Peso corporal (kg)</span>

            <input
              className={input}
              type="number"
              min="0.1"
              step="0.1"
              value={peso}
              onChange={e => setPeso(e.target.value)}
              placeholder="Ej. 56.0"
            />
          </label>

          <label className="block">
            <span className={label}>Agua (litros)</span>

            <input
              className={input}
              type="number"
              min="0"
              step="0.1"
              value={agua}
              onChange={e => setAgua(e.target.value)}
              placeholder="Ej. 2.5"
            />
          </label>
        </div>

        <label className="block">
          <span className={label}>Observaciones de alimentación</span>

          <textarea
            className={`${input} min-h-20 resize-y`}
            rows={2}
            value={notas}
            onChange={e => setNotas(e.target.value)}
            placeholder="Hambre, horarios, sensaciones, cambios del día..."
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
          {guardando ? 'Guardando...' : 'Guardar alimentación'}
        </button>
      </form>

      <div className="border-t border-zinc-800 pt-4">
        <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-white">
          Registros recientes
        </h3>

        {registros
          .filter(r =>
            r.body_weight_kg != null ||
            r.water_liters != null ||
            r.meals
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
                {r.body_weight_kg ? `${r.body_weight_kg} kg` : 'Sin peso'}
                {' · '}
                {r.water_liters ?? '—'} L
              </span>
            </button>
          ))}
      </div>
    </section>
  );
}
