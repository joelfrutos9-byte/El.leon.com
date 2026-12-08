
import React, { useEffect, useState } from 'react';
import {
  Flag, CalendarDays, Target, Plus, Trash2, Save,
  Loader2, Shield, Trophy, History, Archive,
  RotateCcw, ChevronRight, ChevronDown, CheckCircle2
} from 'lucide-react';

import { supabase } from './supabaseClient';

const DIAS = [
  'Lunes', 'Martes', 'Miércoles', 'Jueves',
  'Viernes', 'Sábado', 'Domingo'
];

const HOY_INDEX = [6, 0, 1, 2, 3, 4, 5][new Date().getDay()];

const crearCampamentoVacio = () => ({
  nombre: 'Mi preparación',
  rival: '',
  fechaInicio: '',
  fechaPelea: '',
  categoria: 'Amateur',
  pesoObjetivo: '',
  gimnasio: '',
  entrenador: '',
  estado: 'Planificación',
  objetivoPrincipal: '',
  objetivosTecnicos: '',
  objetivosFisicos: '',
  observaciones: '',
  semana: DIAS.map(dia => ({ dia, sesiones: [] }))
});

const nuevaSesion = () => ({
  id: `${Date.now()}-${Math.random()}`,
  nombre: '',
  horario: '',
  duracion: '',
  tipo: 'Boxeo',
  realizada: false,
  notas: ''
});

const inputClass =
  'w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-3 text-white text-sm focus:outline-none focus:border-yellow-400';

const labelClass =
  'block text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-2';

function normalizarCampamento(datos) {
  const base = crearCampamentoVacio();
  const semanaGuardada = Array.isArray(datos?.semana)
    ? datos.semana
    : [];

  return {
    ...base,
    ...(datos || {}),
    semana: DIAS.map(dia => {
      const guardado = semanaGuardada.find(item => item.dia === dia);

      return {
        dia,
        sesiones: Array.isArray(guardado?.sesiones)
          ? guardado.sesiones
          : []
      };
    })
  };
}

function fechaLegible(fecha) {
  if (!fecha) return 'Sin fecha';

  const valor = new Date(fecha.length === 10 ? `${fecha}T12:00:00` : fecha);

  if (Number.isNaN(valor.getTime())) return 'Sin fecha';

  return valor.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export default function MiCampamento() {
  const [usuario, setUsuario] = useState(null);
  const [campamentos, setCampamentos] = useState([]);
  const [campamento, setCampamento] = useState(crearCampamentoVacio);
  const [campamentoId, setCampamentoId] = useState(null);
  const [esActivo, setEsActivo] = useState(true);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [diaAbierto, setDiaAbierto] = useState(DIAS[HOY_INDEX]);

  const totalSesiones = campamento.semana.reduce(
    (total, dia) => total + dia.sesiones.length,
    0
  );

  const sesionesRealizadas = campamento.semana.reduce(
    (total, dia) =>
      total + dia.sesiones.filter(sesion => sesion.realizada).length,
    0
  );

  const campamentosAnteriores = campamentos.filter(
    item => !item.is_active
  );

  useEffect(() => {
    let activo = true;

    async function cargarCampamentos() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        const user = authData?.user;

        if (!user) {
          throw new Error('Iniciá sesión para continuar.');
        }

        if (!activo) return;

        setUsuario(user);

        const { data, error } = await supabase
          .from('athlete_training_camps')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        let filas = data || [];

        // Recupera la preparación anterior si todavía no fue migrada.
        const legado = user.user_metadata?.mi_campamento;

        if (filas.length === 0 && legado) {
          const campamentoAnterior = normalizarCampamento(legado);

          const { data: migrado, error: errorMigracion } =
            await supabase
              .from('athlete_training_camps')
              .insert({
                user_id: user.id,
                name: campamentoAnterior.nombre || 'Mi preparación',
                status: campamentoAnterior.estado || 'Planificación',
                is_active: true,
                camp_data: campamentoAnterior
              })
              .select()
              .single();

          if (errorMigracion) throw errorMigracion;

          filas = [migrado];
        }

        if (!activo) return;

        setCampamentos(filas);

        const seleccionado =
          filas.find(item => item.is_active) || filas[0];

        if (seleccionado) {
          setCampamentoId(seleccionado.id);
          setCampamento(normalizarCampamento(seleccionado.camp_data));
          setEsActivo(Boolean(seleccionado.is_active));
        } else {
          setCampamento(crearCampamentoVacio());
          setCampamentoId(null);
          setEsActivo(true);
        }
      } catch (error) {
        if (activo) {
          setMensaje(
            error.message || 'No se pudieron cargar los campamentos.'
          );
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarCampamentos();

    return () => {
      activo = false;
    };
  }, []);

  const actualizarCampo = (campo, valor) => {
    setCampamento(actual => ({
      ...actual,
      [campo]: valor
    }));
  };

  const actualizarSesion = (dia, id, campo, valor) => {
    setCampamento(actual => ({
      ...actual,
      semana: actual.semana.map(item =>
        item.dia !== dia
          ? item
          : {
              ...item,
              sesiones: item.sesiones.map(sesion =>
                sesion.id !== id
                  ? sesion
                  : { ...sesion, [campo]: valor }
              )
            }
      )
    }));
  };

  const agregarSesion = dia => {
    setDiaAbierto(dia);

    setCampamento(actual => ({
      ...actual,
      semana: actual.semana.map(item =>
        item.dia === dia
          ? {
              ...item,
              sesiones: [...item.sesiones, nuevaSesion()]
            }
          : item
      )
    }));
  };

  const eliminarSesion = (dia, id) => {
    setCampamento(actual => ({
      ...actual,
      semana: actual.semana.map(item =>
        item.dia === dia
          ? {
              ...item,
              sesiones: item.sesiones.filter(
                sesion => sesion.id !== id
              )
            }
          : item
      )
    }));
  };

  const seleccionarCampamento = item => {
    setCampamentoId(item.id);
    setCampamento(normalizarCampamento(item.camp_data));
    setEsActivo(Boolean(item.is_active));
    setDiaAbierto(DIAS[HOY_INDEX]);
    setMensaje('');
  };

  const crearNuevoCampamento = () => {
    setCampamentoId(null);
    setCampamento(crearCampamentoVacio());
    setEsActivo(true);
    setDiaAbierto(DIAS[HOY_INDEX]);
    setMensaje('Nueva preparación. Completá los datos y guardala.');
  };

  const sincronizarResumen = async datos => {
    if (!usuario) return;

    const { data, error } = await supabase.auth.updateUser({
      data: {
        ...(usuario.user_metadata || {}),
        mi_campamento: datos
      }
    });

    if (error) throw error;

    if (data?.user) setUsuario(data.user);
  };

  const guardarCampamento = async () => {
    if (!usuario) {
      setMensaje('Necesitás iniciar sesión para guardar.');
      return;
    }

    if (!esActivo && campamentoId) {
      setMensaje('Reactivá este campamento antes de modificarlo.');
      return;
    }

    setGuardando(true);
    setMensaje('');

    try {
      const datos = normalizarCampamento(campamento);

      const payload = {
        name: datos.nombre?.trim() || 'Mi preparación',
        status: datos.estado || 'Planificación',
        camp_data: datos,
        updated_at: new Date().toISOString()
      };

      let guardado;

      if (campamentoId) {
        const { data, error } = await supabase
          .from('athlete_training_camps')
          .update(payload)
          .eq('id', campamentoId)
          .eq('user_id', usuario.id)
          .select()
          .single();

        if (error) throw error;

        guardado = data;
      } else {
        // Se archiva la preparación activa antes de crear otra.
        const { error: errorArchivo } = await supabase
          .from('athlete_training_camps')
          .update({ is_active: false })
          .eq('user_id', usuario.id)
          .eq('is_active', true);

        if (errorArchivo) throw errorArchivo;

        const { data, error } = await supabase
          .from('athlete_training_camps')
          .insert({
            user_id: usuario.id,
            ...payload,
            is_active: true
          })
          .select()
          .single();

        if (error) throw error;

        guardado = data;
      }

      setCampamentoId(guardado.id);
      setEsActivo(Boolean(guardado.is_active));
      setCampamento(datos);

      setCampamentos(actual => {
        const sinActual = actual.filter(
          item => item.id !== guardado.id
        );

        const actualizados = sinActual.map(item => ({
          ...item,
          is_active: guardado.is_active
            ? false
            : item.is_active
        }));

        return [guardado, ...actualizados];
      });

      if (guardado.is_active) {
        await sincronizarResumen(datos);
      }

      setMensaje('¡Campamento guardado correctamente!');
    } catch (error) {
      setMensaje(
        error.message || 'No se pudo guardar el campamento.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const archivarCampamento = async () => {
    if (!campamentoId || !usuario || !esActivo) return;

    const confirmar = window.confirm(
      '¿Querés finalizar y archivar este campamento? Podrás consultarlo después.'
    );

    if (!confirmar) return;

    setGuardando(true);
    setMensaje('');

    try {
      const { error } = await supabase
        .from('athlete_training_camps')
        .update({
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', campamentoId)
        .eq('user_id', usuario.id);

      if (error) throw error;

      setCampamentos(actual =>
        actual.map(item =>
          item.id === campamentoId
            ? { ...item, is_active: false }
            : item
        )
      );

      setEsActivo(false);

      const { data, error: errorMetadata } =
        await supabase.auth.updateUser({
          data: {
            ...(usuario.user_metadata || {}),
            mi_campamento: null
          }
        });

      if (!errorMetadata && data?.user) {
        setUsuario(data.user);
      }

      setMensaje('Campamento archivado. Ya está en tu historial.');
    } catch (error) {
      setMensaje(
        error.message || 'No se pudo archivar el campamento.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const reactivarCampamento = async () => {
    if (!campamentoId || !usuario || esActivo) return;

    setGuardando(true);
    setMensaje('');

    try {
      const { error: errorAnterior } = await supabase
        .from('athlete_training_camps')
        .update({ is_active: false })
        .eq('user_id', usuario.id)
        .eq('is_active', true);

      if (errorAnterior) throw errorAnterior;

      const { data, error } = await supabase
        .from('athlete_training_camps')
        .update({
          is_active: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', campamentoId)
        .eq('user_id', usuario.id)
        .select()
        .single();

      if (error) throw error;

      setCampamentos(actual =>
        actual.map(item => ({
          ...item,
          is_active: item.id === campamentoId
        }))
      );

      setEsActivo(true);

      await sincronizarResumen(campamento);

      setMensaje('¡Campamento reactivado!');
    } catch (error) {
      setMensaje(
        error.message || 'No se pudo reactivar el campamento.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const guardarVisible = (
    <button
      type="button"
      onClick={guardarCampamento}
      disabled={guardando || (!esActivo && Boolean(campamentoId))}
      className="w-full flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-black font-black uppercase text-xs py-4 rounded-xl transition"
    >
      {guardando
        ? <Loader2 className="w-4 h-4 animate-spin" />
        : <Save className="w-4 h-4" />
      }
      {guardando ? 'Guardando...' : 'Guardar campamento'}
    </button>
  );

  if (cargando) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 flex items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin" />
        Cargando Mi Campamento...
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* CABECERA */}
      <section className="relative overflow-hidden bg-zinc-950 border border-yellow-400/20 rounded-3xl p-5 sm:p-7">
        <div className="absolute -right-12 -top-12 w-48 h-48 bg-yellow-400/5 blur-3xl rounded-full" />

        <div className="relative">
          <div className="flex items-center gap-2 text-yellow-400 mb-3">
            <Flag className="w-5 h-5" />
            <span className="text-[10px] font-black tracking-widest uppercase">
              Centro de preparación
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white uppercase">
            Mi Campamento
          </h2>

          <p className="text-xs text-zinc-400 mt-2">
            El seguimiento general de tu preparación, separado de tus rutinas y registros diarios.
          </p>

          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3">
              <p className="text-[9px] uppercase font-bold text-zinc-500">
                Campamentos guardados
              </p>
              <p className="text-2xl font-black text-white mt-1">
                {campamentos.length}
              </p>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3">
              <p className="text-[9px] uppercase font-bold text-zinc-500">
                Sesiones realizadas
              </p>
              <p className="text-2xl font-black text-yellow-400 mt-1">
                {sesionesRealizadas}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* GUARDADO ACCESIBLE */}
      <section className="bg-zinc-950 border border-yellow-400/20 rounded-2xl p-4 space-y-2">
        {guardarVisible}
        {mensaje && (
          <p className={`text-xs text-center ${
            mensaje.startsWith('¡') ||
            mensaje.includes('archivado') ||
            mensaje.includes('reactivado') ||
            mensaje.includes('Nueva preparación')
              ? 'text-green-400'
              : 'text-red-400'
          }`}>
            {mensaje}
          </p>
        )}
      </section>

      {/* HISTORIAL */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-yellow-400" />
            <h3 className="text-sm font-black uppercase text-white">
              Mis preparaciones
            </h3>
          </div>

          <button
            type="button"
            onClick={crearNuevoCampamento}
            className="flex items-center gap-1 rounded-xl bg-yellow-400 px-3 py-2 text-[10px] font-black uppercase text-black"
          >
            <Plus className="w-4 h-4" />
            Nuevo
          </button>
        </div>

        {campamentos.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Todavía no tenés campamentos guardados. Podés crear tu primera preparación.
          </p>
        ) : (
          <div className="space-y-2">
            {campamentos.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => seleccionarCampamento(item)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  campamentoId === item.id
                    ? 'border-yellow-400/50 bg-yellow-400/5'
                    : 'border-zinc-800 bg-zinc-900'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black uppercase text-white">
                      {item.name || 'Mi preparación'}
                    </p>
                    <p className="mt-1 text-[10px] text-zinc-500">
                      {fechaLegible(
                        item.camp_data?.fechaInicio || item.created_at
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`rounded-full px-2 py-1 text-[8px] font-black uppercase ${
                      item.is_active
                        ? 'bg-yellow-400/15 text-yellow-400'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}>
                      {item.is_active ? 'Activo' : 'Historial'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {campamentosAnteriores.length > 0 && (
          <p className="text-[10px] text-zinc-500">
            Tenés {campamentosAnteriores.length} preparación(es) archivada(s).
            Seleccioná cualquiera para consultarla.
          </p>
        )}
      </section>

      {/* ESTADO DEL CAMPAMENTO */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
        <div>
          <p className="text-[9px] font-black uppercase tracking-wider text-zinc-500">
            Preparación seleccionada
          </p>
          <p className="mt-1 text-sm font-black uppercase text-white">
            {campamentoId
              ? (esActivo ? 'Campamento activo' : 'Campamento archivado')
              : 'Nueva preparación sin guardar'}
          </p>
        </div>

        {campamentoId && esActivo && (
          <button
            type="button"
            onClick={archivarCampamento}
            disabled={guardando}
            className="flex items-center gap-2 rounded-xl border border-zinc-700 px-3 py-2 text-[9px] font-black uppercase text-zinc-300"
          >
            <Archive className="h-4 w-4" />
            Archivar
          </button>
        )}

        {campamentoId && !esActivo && (
          <button
            type="button"
            onClick={reactivarCampamento}
            disabled={guardando}
            className="flex items-center gap-2 rounded-xl border border-yellow-400/30 px-3 py-2 text-[9px] font-black uppercase text-yellow-400"
          >
            <RotateCcw className="h-4 w-4" />
            Reactivar
          </button>
        )}
      </section>

      {/* RESUMEN */}
      <section className="bg-zinc-950 border border-yellow-400/20 rounded-3xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h3 className="text-sm font-black uppercase text-white">
            Resumen de preparación
          </h3>
        </div>

        <p className="text-xs text-zinc-400">
          {totalSesiones} sesiones planificadas · {sesionesRealizadas} realizadas
        </p>

        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full bg-yellow-400 rounded-full transition-all"
            style={{
              width: `${totalSesiones > 0
                ? (sesionesRealizadas / totalSesiones) * 100
                : 0}%`
            }}
          />
        </div>
      </section>

      {/* DATOS GENERALES */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
        <h3 className="text-sm font-black uppercase text-white">
          Datos del campamento
        </h3>

        <div>
          <label className={labelClass}>Nombre del campamento</label>
          <input
            className={inputClass}
            value={campamento.nombre}
            onChange={e => actualizarCampo('nombre', e.target.value)}
            placeholder="Ej. Preparación para campeonato"
            disabled={!esActivo && Boolean(campamentoId)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Fecha de inicio</label>
            <input
              type="date"
              className={inputClass}
              value={campamento.fechaInicio}
              onChange={e => actualizarCampo('fechaInicio', e.target.value)}
              disabled={!esActivo && Boolean(campamentoId)}
            />
          </div>

          <div>
            <label className={labelClass}>Fecha de pelea / competencia</label>
            <input
              type="date"
              className={inputClass}
              value={campamento.fechaPelea}
              onChange={e => actualizarCampo('fechaPelea', e.target.value)}
              disabled={!esActivo && Boolean(campamentoId)}
            />
          </div>

          <div>
            <label className={labelClass}>Categoría</label>
            <select
              className={inputClass}
              value={campamento.categoria}
              onChange={e => actualizarCampo('categoria', e.target.value)}
              disabled={!esActivo && Boolean(campamentoId)}
            >
              <option>Amateur</option>
              <option>Profesional</option>
              <option>Exhibición</option>
              <option>Preparación general</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Peso objetivo (kg)</label>
            <input
              type="number"
              step="0.1"
              className={inputClass}
              value={campamento.pesoObjetivo}
              onChange={e => actualizarCampo('pesoObjetivo', e.target.value)}
              placeholder="Ej. 56"
              disabled={!esActivo && Boolean(campamentoId)}
            />
          </div>

          <div>
            <label className={labelClass}>Gimnasio principal</label>
            <input
              className={inputClass}
              value={campamento.gimnasio}
              onChange={e => actualizarCampo('gimnasio', e.target.value)}
              placeholder="Nombre del gimnasio"
              disabled={!esActivo && Boolean(campamentoId)}
            />
          </div>

          <div>
            <label className={labelClass}>Entrenador</label>
            <input
              className={inputClass}
              value={campamento.entrenador}
              onChange={e => actualizarCampo('entrenador', e.target.value)}
              placeholder="Nombre del entrenador"
              disabled={!esActivo && Boolean(campamentoId)}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Estado de preparación</label>
          <select
            className={inputClass}
            value={campamento.estado}
            onChange={e => actualizarCampo('estado', e.target.value)}
            disabled={!esActivo && Boolean(campamentoId)}
          >
            <option>Planificación</option>
            <option>Preparación general</option>
            <option>Preparación específica</option>
            <option>Puesta a punto</option>
            <option>Competencia realizada</option>
            <option>Descanso / recuperación</option>
          </select>
        </div>
      </section>

      {/* OBJETIVOS */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-yellow-400" />
          <h3 className="text-sm font-black uppercase text-white">
            Objetivos
          </h3>
        </div>

        <div>
          <label className={labelClass}>Objetivo principal</label>
          <textarea
            rows={3}
            className={inputClass}
            value={campamento.objetivoPrincipal}
            onChange={e => actualizarCampo('objetivoPrincipal', e.target.value)}
            placeholder="¿Qué querés conseguir en este campamento?"
            disabled={!esActivo && Boolean(campamentoId)}
          />
        </div>

        <div>
          <label className={labelClass}>Objetivos técnicos</label>
          <textarea
            rows={3}
            className={inputClass}
            value={campamento.objetivosTecnicos}
            onChange={e => actualizarCampo('objetivosTecnicos', e.target.value)}
            placeholder="Desplazamientos, ángulos, combinaciones..."
            disabled={!esActivo && Boolean(campamentoId)}
          />
        </div>

        <div>
          <label className={labelClass}>Objetivos físicos</label>
          <textarea
            rows={3}
            className={inputClass}
            value={campamento.objetivosFisicos}
            onChange={e => actualizarCampo('objetivosFisicos', e.target.value)}
            placeholder="Resistencia, velocidad, fuerza, recuperación..."
            disabled={!esActivo && Boolean(campamentoId)}
          />
        </div>

        <div>
          <label className={labelClass}>Observaciones</label>
          <textarea
            rows={3}
            className={inputClass}
            value={campamento.observaciones}
            onChange={e => actualizarCampo('observaciones', e.target.value)}
            placeholder="Notas importantes de la preparación..."
            disabled={!esActivo && Boolean(campamentoId)}
          />
        </div>
      </section>

      {/* PLANIFICACIÓN SEMANAL PLEGABLE */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-yellow-400" />
          <div>
            <h3 className="text-sm font-black uppercase text-white">
              Planificación semanal
            </h3>
            <p className="text-[10px] text-zinc-500 mt-1">
              Abrí cada día para consultar o modificar sus sesiones.
            </p>
          </div>
        </div>

        {campamento.semana.map((dia, indice) => {
          const abierto = diaAbierto === dia.dia;
          const realizadas = dia.sesiones.filter(
            sesion => sesion.realizada
          ).length;

          return (
            <div
              key={dia.dia}
              className={`border rounded-2xl overflow-hidden ${
                indice === HOY_INDEX
                  ? 'border-yellow-400/40'
                  : 'border-zinc-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setDiaAbierto(abierto ? '' : dia.dia)}
                className="w-full flex items-center justify-between gap-3 p-4 text-left bg-zinc-900"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-black uppercase text-white">
                        {dia.dia}
                      </h4>

                      {indice === HOY_INDEX && (
                        <span className="text-[8px] font-black uppercase text-black bg-yellow-400 px-2 py-1 rounded-full">
                          Hoy
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-zinc-500 mt-1">
                      {dia.sesiones.length === 0
                        ? 'Sin sesiones'
                        : `${dia.sesiones.length} sesión(es) · ${realizadas} realizada(s)`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {realizadas > 0 && (
                    <CheckCircle2 className="w-4 h-4 text-green-400" />
                  )}
                  {abierto
                    ? <ChevronDown className="w-4 h-4 text-yellow-400" />
                    : <ChevronRight className="w-4 h-4 text-zinc-500" />
                  }
                </div>
              </button>

              {abierto && (
                <div className="p-3 space-y-3">
                  {dia.sesiones.length === 0 && (
                    <p className="text-[10px] text-zinc-500 py-2">
                      No hay sesiones planificadas para este día.
                    </p>
                  )}

                  {dia.sesiones.map(sesion => (
                    <div
                      key={sesion.id}
                      className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-[10px] font-bold text-zinc-300">
                          <input
                            type="checkbox"
                            checked={Boolean(sesion.realizada)}
                            onChange={e => actualizarSesion(
                              dia.dia,
                              sesion.id,
                              'realizada',
                              e.target.checked
                            )}
                            disabled={!esActivo && Boolean(campamentoId)}
                            className="accent-yellow-400 w-4 h-4"
                          />
                          Sesión realizada
                        </label>

                        <button
                          type="button"
                          onClick={() => eliminarSesion(dia.dia, sesion.id)}
                          disabled={!esActivo && Boolean(campamentoId)}
                          className="text-zinc-600 hover:text-red-400 p-1 disabled:opacity-30"
                          title="Eliminar sesión"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <input
                        className={inputClass}
                        value={sesion.nombre}
                        onChange={e => actualizarSesion(
                          dia.dia,
                          sesion.id,
                          'nombre',
                          e.target.value
                        )}
                        placeholder="Nombre de la sesión"
                        disabled={!esActivo && Boolean(campamentoId)}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          className={inputClass}
                          value={sesion.tipo}
                          onChange={e => actualizarSesion(
                            dia.dia,
                            sesion.id,
                            'tipo',
                            e.target.value
                          )}
                          disabled={!esActivo && Boolean(campamentoId)}
                        >
                          <option>Boxeo</option>
                          <option>Pesas</option>
                          <option>Bolsa</option>
                          <option>Circuito</option>
                          <option>Resistencia</option>
                          <option>Sparring</option>
                          <option>Movilidad</option>
                          <option>Descanso</option>
                          <option>Otro</option>
                        </select>

                        <input
                          className={inputClass}
                          value={sesion.horario}
                          onChange={e => actualizarSesion(
                            dia.dia,
                            sesion.id,
                            'horario',
                            e.target.value
                          )}
                          placeholder="Horario"
                          disabled={!esActivo && Boolean(campamentoId)}
                        />

                        <input
                          type="number"
                          min="0"
                          className={inputClass}
                          value={sesion.duracion}
                          onChange={e => actualizarSesion(
                            dia.dia,
                            sesion.id,
                            'duracion',
                            e.target.value
                          )}
                          placeholder="Duración (min)"
                          disabled={!esActivo && Boolean(campamentoId)}
                        />
                      </div>

                      <textarea
                        rows={2}
                        className={inputClass}
                        value={sesion.notas}
                        onChange={e => actualizarSesion(
                          dia.dia,
                          sesion.id,
                          'notas',
                          e.target.value
                        )}
                        placeholder="Contenido o indicaciones de la sesión..."
                        disabled={!esActivo && Boolean(campamentoId)}
                      />

                      {sesion.realizada && (
                        <div className="flex items-center gap-1.5 text-green-400 text-[10px] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Actividad completada
                        </div>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => agregarSesion(dia.dia)}
                    disabled={!esActivo && Boolean(campamentoId)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-900/50 px-3 py-3 text-[10px] font-black uppercase text-yellow-400 disabled:opacity-30"
                  >
                    <Plus className="w-4 h-4" />
                    Agregar sesión a {dia.dia}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* GUARDADO FINAL */}
      <section className="bg-zinc-950 border border-yellow-400/20 rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-zinc-400">
          <Shield className="w-4 h-4 text-yellow-400" />
          <p className="text-[10px]">
            Tus preparaciones se guardan en tu cuenta y el historial se conserva al archivarlas.
          </p>
        </div>

        {guardarVisible}

        {mensaje && (
          <p className={`text-xs text-center ${
            mensaje.startsWith('¡') ||
            mensaje.includes('archivado') ||
            mensaje.includes('reactivado') ||
            mensaje.includes('Nueva preparación')
              ? 'text-green-400'
              : 'text-red-400'
          }`}>
            {mensaje}
          </p>
        )}
      </section>
    </div>
  );
}
