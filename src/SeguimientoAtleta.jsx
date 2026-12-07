
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Droplets,
  Loader2,
  Moon,
  Save,
  Scale,
  TrendingUp,
  Utensils
} from 'lucide-react';

import { supabase } from './supabaseClient';

const fechaHoy = () => {
  const ahora = new Date();
  const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const FORM_VACIO = {
  body_weight_kg: '',
  water_liters: '',
  sleep_hours: '',
  energy: '',
  fatigue: '',
  soreness: '',
  meals: {
    breakfast: '',
    lunch: '',
    snack: '',
    dinner: '',
    extras: ''
  },
  notes: ''
};

const convertirRegistro = registro => {
  if (!registro) return { ...FORM_VACIO, meals: { ...FORM_VACIO.meals } };

  return {
    body_weight_kg: registro.body_weight_kg ?? '',
    water_liters: registro.water_liters ?? '',
    sleep_hours: registro.sleep_hours ?? '',
    energy: registro.energy ?? '',
    fatigue: registro.fatigue ?? '',
    soreness: registro.soreness ?? '',
    meals: {
      ...FORM_VACIO.meals,
      ...(registro.meals || {})
    },
    notes: registro.notes || ''
  };
};

const fechaBonita = fecha => {
  if (!fecha) return '';
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long'
  });
};

const numero = valor => {
  if (valor === '' || valor === null || valor === undefined) return null;
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : null;
};

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-yellow-400 focus:outline-none';

const labelClass =
  'mb-2 block text-[10px] font-black uppercase tracking-wider text-zinc-400';

function Campo({ label, value, onChange, type = 'text', placeholder = '', min, max, step }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        className={inputClass}
        type={type}
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
      />
    </label>
  );
}

function Escala({ label, value, onChange, bajo, alto }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className={labelClass}>{label}</label>
        <span className="text-sm font-black text-yellow-400">
          {value || '—'}/10
        </span>
      </div>

      <input
        className="w-full accent-yellow-400"
        type="range"
        min="1"
        max="10"
        step="1"
        value={value || 5}
        onChange={event => onChange(event.target.value)}
      />

      <div className="flex justify-between text-[9px] text-zinc-600">
        <span>{bajo}</span>
        <span>{alto}</span>
      </div>
    </div>
  );
}

function Resumen({ icon: Icon, label, value, suffix = '' }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
      <Icon className="mb-2 h-4 w-4 text-yellow-400" />
      <p className="text-[9px] font-bold uppercase text-zinc-500">{label}</p>
      <p className="mt-1 text-lg font-black text-white">
        {value}{suffix}
      </p>
    </div>
  );
}

export default function SeguimientoAtleta() {
  const [user, setUser] = useState(null);
  const [fecha, setFecha] = useState(fechaHoy());
  const [form, setForm] = useState({
    ...FORM_VACIO,
    meals: { ...FORM_VACIO.meals }
  });
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const cargarRegistros = useCallback(async () => {
    setCargando(true);
    setError('');

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const usuario = authData?.user;

      if (!usuario) {
        setUser(null);
        setRegistros([]);
        throw new Error('Iniciá sesión para usar tu seguimiento.');
      }

      setUser(usuario);

      const { data, error: queryError } = await supabase
        .from('athlete_daily_logs')
        .select('*')
        .eq('user_id', usuario.id)
        .order('log_date', { ascending: false })
        .limit(90);

      if (queryError) throw queryError;

      setRegistros(data || []);
    } catch (err) {
      setError(err.message || 'No se pudo cargar tu seguimiento.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarRegistros();
  }, [cargarRegistros]);

  useEffect(() => {
    const registroDelDia = registros.find(item => item.log_date === fecha);
    setForm(convertirRegistro(registroDelDia));
    setMensaje('');
  }, [fecha, registros]);

  const registroActual = useMemo(
    () => registros.find(item => item.log_date === fecha),
    [registros, fecha]
  );

  const actualizarCampo = (campo, valor) => {
    setForm(actual => ({ ...actual, [campo]: valor }));
    setMensaje('');
  };

  const actualizarComida = (campo, valor) => {
    setForm(actual => ({
      ...actual,
      meals: {
        ...actual.meals,
        [campo]: valor
      }
    }));
    setMensaje('');
  };

  const guardar = async event => {
    event.preventDefault();
    setMensaje('');
    setError('');

    if (!user) {
      setError('No se encontró una sesión activa. Volvé a iniciar sesión.');
      return;
    }

    const peso = numero(form.body_weight_kg);
    const agua = numero(form.water_liters);
    const sueno = numero(form.sleep_hours);
    const energia = numero(form.energy);
    const fatiga = numero(form.fatigue);
    const molestias = numero(form.soreness);

    if (agua !== null && agua < 0) {
      setError('El agua no puede ser un valor negativo.');
      return;
    }

    if (sueno !== null && (sueno < 0 || sueno > 24)) {
      setError('Revisá las horas de sueño.');
      return;
    }

    if (peso !== null && peso <= 0) {
      setError('Revisá el peso ingresado.');
      return;
    }

    const payload = {
      user_id: user.id,
      log_date: fecha,
      body_weight_kg: peso,
      water_liters: agua,
      sleep_hours: sueno,
      energy: energia,
      fatigue,
      soreness: molestias,
      meals: form.meals,
      notes: form.notes.trim(),
      updated_at: new Date().toISOString()
    };

    setGuardando(true);

    try {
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
        ...actuales.filter(item => item.log_date !== fecha)
      ].sort((a, b) => b.log_date.localeCompare(a.log_date)));

      setMensaje('Seguimiento guardado correctamente.');
    } catch (err) {
      setError(
        err.message ||
        'No se pudo guardar. Revisá que hayas ejecutado el SQL de configuración.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const ultimosRegistros = useMemo(
    () => [...registros]
      .sort((a, b) => b.log_date.localeCompare(a.log_date))
      .slice(0, 7),
    [registros]
  );

  const promedioSueno = useMemo(() => {
    const valores = ultimosRegistros
      .map(item => Number(item.sleep_hours))
      .filter(Number.isFinite);

    if (!valores.length) return '—';

    return (
      valores.reduce((total, valor) => total + valor, 0) / valores.length
    ).toFixed(1);
  }, [ultimosRegistros]);

  const ultimoPeso = registros.find(
    item => item.body_weight_kg !== null && item.body_weight_kg !== ''
  );

  const comidas = [
    ['breakfast', 'Desayuno'],
    ['lunch', 'Almuerzo'],
    ['snack', 'Merienda'],
    ['dinner', 'Cena'],
    ['extras', 'Colaciones / extras']
  ];

  if (cargando) {
    return (
      <section className="flex items-center justify-center gap-3 rounded-3xl border border-zinc-800 bg-zinc-950 p-8 text-sm text-zinc-400">
        <Loader2 className="h-5 w-5 animate-spin text-yellow-400" />
        Cargando tu seguimiento...
      </section>
    );
  }

  return (
    <section className="space-y-5 rounded-3xl border border-yellow-400/20 bg-zinc-950 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-yellow-400">
            <Activity className="h-5 w-5" />
            <span className="text-[10px] font-black uppercase tracking-widest">
              Control diario del atleta
            </span>
          </div>
          <h2 className="text-xl font-black uppercase text-white">
            Seguimiento diario
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Registrá cómo estás y cómo viene tu preparación.
          </p>
        </div>

        <label className="block sm:min-w-44">
          <span className={labelClass}>Día a consultar</span>
          <input
            className={inputClass}
            type="date"
            value={fecha}
            max={fechaHoy()}
            onChange={event => setFecha(event.target.value)}
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Resumen
          icon={Scale}
          label="Último peso"
          value={ultimoPeso?.body_weight_kg ?? '—'}
          suffix={ultimoPeso ? ' kg' : ''}
        />
        <Resumen
          icon={Moon}
          label="Promedio de sueño"
          value={promedioSueno}
          suffix={promedioSueno === '—' ? '' : ' h'}
        />
        <Resumen
          icon={CalendarDays}
          label="Días registrados"
          value={registros.length}
        />
      </div>

      <form onSubmit={guardar} className="space-y-5">
        <div className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-yellow-400">
            Estado físico
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Campo
              label="Peso corporal (kg)"
              type="number"
              step="0.1"
              min="0.1"
              value={form.body_weight_kg}
              onChange={value => actualizarCampo('body_weight_kg', value)}
              placeholder="Ej. 56.0"
            />
            <Campo
              label="Agua (litros)"
              type="number"
              step="0.1"
              min="0"
              value={form.water_liters}
              onChange={value => actualizarCampo('water_liters', value)}
              placeholder="Ej. 2.5"
            />
            <Campo
              label="Sueño (horas)"
              type="number"
              step="0.5"
              min="0"
              max="24"
              value={form.sleep_hours}
              onChange={value => actualizarCampo('sleep_hours', value)}
              placeholder="Ej. 8"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 rounded-2xl border border-zinc-800 bg-black/30 p-4 sm:grid-cols-3">
            <Escala
              label="Energía"
              value={form.energy}
              onChange={value => actualizarCampo('energy', value)}
              bajo="Muy baja"
              alto="Muy alta"
            />
            <Escala
              label="Fatiga"
              value={form.fatigue}
              onChange={value => actualizarCampo('fatigue', value)}
              bajo="Nada"
              alto="Muy alta"
            />
            <Escala
              label="Molestias musculares"
              value={form.soreness}
              onChange={value => actualizarCampo('soreness', value)}
              bajo="Ninguna"
              alto="Muy fuertes"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Utensils className="h-4 w-4 text-yellow-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-yellow-400">
              Alimentación del día
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {comidas.map(([key, label]) => (
              <label key={key} className="block">
                <span className={labelClass}>{label}</span>
                <textarea
                  className={`${inputClass} min-h-20 resize-y`}
                  value={form.meals[key] || ''}
                  onChange={event => actualizarComida(key, event.target.value)}
                  placeholder={`¿Qué comiste en ${label.toLowerCase()}?`}
                  rows={2}
                />
              </label>
            ))}
          </div>
        </div>

        <label className="block">
          <span className={labelClass}>Observaciones del día</span>
          <textarea
            className={`${inputClass} min-h-24 resize-y`}
            value={form.notes}
            onChange={event => actualizarCampo('notes', event.target.value)}
            placeholder="Sensaciones, recuperación, molestias, cómo te sentiste entrenando..."
            rows={3}
          />
        </label>

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {mensaje && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {mensaje}
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-zinc-500">
            {registroActual
              ? `Ya tenés un registro para ${fechaBonita(fecha)}. Podés actualizarlo.`
              : `Todavía no registraste ${fechaBonita(fecha)}.`}
          </p>

          <button
            type="submit"
            disabled={guardando || !user}
            className="flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-xs font-black uppercase text-black transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {registroActual ? 'Actualizar día' : 'Guardar día'}
          </button>
        </div>
      </form>

      <div className="space-y-3 border-t border-zinc-800 pt-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-yellow-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-white">
            Últimos registros
          </h3>
        </div>

        {ultimosRegistros.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-black/30 p-5 text-center">
            <Droplets className="mx-auto mb-2 h-5 w-5 text-zinc-600" />
            <p className="text-xs text-zinc-500">
              Todavía no hay días registrados. El primero empieza hoy.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {ultimosRegistros.map(item => (
              <button
                type="button"
                key={item.id}
                onClick={() => setFecha(item.log_date)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                  item.log_date === fecha
                    ? 'border-yellow-400/40 bg-yellow-400/5'
                    : 'border-zinc-800 bg-black/30 hover:border-zinc-700'
                }`}
              >
                <div>
                  <p className="text-xs font-bold capitalize text-white">
                    {fechaBonita(item.log_date)}
                  </p>
                  <p className="mt-1 text-[10px] text-zinc-500">
                    {item.notes || 'Sin observaciones'}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-xs font-black text-yellow-400">
                    {item.body_weight_kg
                      ? `${item.body_weight_kg} kg`
                      : 'Sin peso'}
                  </p>
                  <p className="mt-1 text-[9px] text-zinc-500">
                    {item.sleep_hours !== null
                      ? `${item.sleep_hours} h de sueño`
                      : 'Sin sueño'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
