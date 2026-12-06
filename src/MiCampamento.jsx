
import React, { useEffect, useState } from 'react';
import {
  Flag,
  CalendarDays,
  Target,
  Dumbbell,
  Plus,
  Trash2,
  Save,
  Loader2,
  Shield,
  Trophy,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';

import { supabase } from './supabaseClient';
import ImportedRoutines from './ImportedRoutines';

const DIAS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo'
];

const CAMPAMENTO_INICIAL = {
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
  semana: DIAS.map(dia => ({
    dia,
    sesiones: []
  }))
};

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

const HOY_INDEX = [6, 0, 1, 2, 3, 4, 5][new Date().getDay()];

function obtenerClaveRutina(tipo) {
  const tipoNormalizado = (tipo || '').toLowerCase();

  if (tipoNormalizado === 'pesas') return 'pesas';
  if (tipoNormalizado === 'bolsa') return 'bolsa';
  if (tipoNormalizado === 'circuito' || tipoNormalizado === 'circuitos') {
    return 'circuitos';
  }

  return null;
}

export default function MiCampamento() {
  const [usuario, setUsuario] = useState(null);
  const [campamento, setCampamento] = useState(CAMPAMENTO_INICIAL);

  const [linksRutinas, setLinksRutinas] = useState({
    pesas: '',
    bolsa: '',
    circuitos: ''
  });

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let activo = true;

    async function cargarCampamento() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;
        if (!activo) return;

        const user = data.user;
        setUsuario(user);

        const guardado = user?.user_metadata?.mi_campamento;
        const linksGuardados =
          user?.user_metadata?.personal_routine_links || {};

        setLinksRutinas({
          pesas: linksGuardados.pesas || '',
          bolsa: linksGuardados.bolsa || '',
          circuitos:
            linksGuardados.circuitos ||
            linksGuardados.circuito ||
            ''
        });

        if (guardado) {
          const semanaGuardada = Array.isArray(guardado.semana)
            ? guardado.semana
            : [];

          const semanaCompleta = DIAS.map(dia => {
            const diaGuardado = semanaGuardada.find(
              item => item.dia === dia
            );

            return {
              dia,
              sesiones: Array.isArray(diaGuardado?.sesiones)
                ? diaGuardado.sesiones
                : []
            };
          });

          setCampamento({
            ...CAMPAMENTO_INICIAL,
            ...guardado,
            semana: semanaCompleta
          });
        }
      } catch (error) {
        if (activo) {
          setMensaje(
            error.message || 'No se pudo cargar el campamento.'
          );
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarCampamento();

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

  const guardarCampamento = async () => {
    if (!usuario) {
      setMensaje('Necesitás iniciar sesión para guardar.');
      return;
    }

    setGuardando(true);
    setMensaje('');

    try {
      const metadataActual = usuario.user_metadata || {};

      const { data, error } = await supabase.auth.updateUser({
        data: {
          ...metadataActual,
          mi_campamento: campamento
        }
      });

      if (error) throw error;

      setUsuario(data.user);
      setMensaje('¡Campamento guardado correctamente!');
    } catch (error) {
      setMensaje(
        error.message || 'No se pudo guardar el campamento.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const totalSesiones = campamento.semana.reduce(
    (total, dia) => total + dia.sesiones.length,
    0
  );

  const sesionesRealizadas = campamento.semana.reduce(
    (total, dia) =>
      total + dia.sesiones.filter(sesion => sesion.realizada).length,
    0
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

          <p className="text-xs text-zinc-400 mt-2 max-w-xl">
            Organizá tu preparación, planificá tus semanas y seguí
            el camino hacia tu próximo objetivo.
          </p>

          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3">
              <p className="text-[9px] uppercase font-bold text-zinc-500">
                Sesiones planificadas
              </p>
              <p className="text-2xl font-black text-white mt-1">
                {totalSesiones}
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

      {/* DATOS DEL CAMPAMENTO */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h3 className="text-sm font-black uppercase text-white">
            Mi preparación
          </h3>
        </div>

        <div>
          <label className={labelClass}>Nombre del campamento</label>
          <input
            className={inputClass}
            value={campamento.nombre}
            onChange={e => actualizarCampo('nombre', e.target.value)}
            placeholder="Ej. Preparación para campeonato"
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
            />
          </div>

          <div>
            <label className={labelClass}>Fecha de pelea / competencia</label>
            <input
              type="date"
              className={inputClass}
              value={campamento.fechaPelea}
              onChange={e => actualizarCampo('fechaPelea', e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>Categoría</label>
            <select
              className={inputClass}
              value={campamento.categoria}
              onChange={e => actualizarCampo('categoria', e.target.value)}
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
              placeholder="Ej. 57"
            />
          </div>

          <div>
            <label className={labelClass}>Gimnasio principal</label>
            <input
              className={inputClass}
              value={campamento.gimnasio}
              onChange={e => actualizarCampo('gimnasio', e.target.value)}
              placeholder="Nombre del gimnasio"
            />
          </div>

          <div>
            <label className={labelClass}>Entrenador</label>
            <input
              className={inputClass}
              value={campamento.entrenador}
              onChange={e => actualizarCampo('entrenador', e.target.value)}
              placeholder="Nombre del entrenador"
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Estado de preparación</label>
          <select
            className={inputClass}
            value={campamento.estado}
            onChange={e => actualizarCampo('estado', e.target.value)}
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
          />
        </div>

        <div>
          <label className={labelClass}>Objetivos técnicos</label>
          <textarea
            rows={3}
            className={inputClass}
            value={campamento.objetivosTecnicos}
            onChange={e => actualizarCampo('objetivosTecnicos', e.target.value)}
            placeholder="Ej. Mejorar desplazamientos, ángulos, combinaciones..."
          />
        </div>

        <div>
          <label className={labelClass}>Objetivos físicos</label>
          <textarea
            rows={3}
            className={inputClass}
            value={campamento.objetivosFisicos}
            onChange={e => actualizarCampo('objetivosFisicos', e.target.value)}
            placeholder="Ej. Resistencia, velocidad, fuerza, recuperación..."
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
          />
        </div>
      </section>

      {/* PLANIFICACIÓN SEMANAL */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-yellow-400" />
          <div>
            <h3 className="text-sm font-black uppercase text-white">
              Planificación semanal
            </h3>
            <p className="text-[10px] text-zinc-500 mt-1">
              Organizá tus sesiones y accedé a cada rutina desde su día.
            </p>
          </div>
        </div>

        <div className="bg-yellow-400/5 border border-yellow-400/15 rounded-xl p-3">
          <p className="text-[10px] text-zinc-300 leading-relaxed">
            Elegí el tipo de sesión para vincularla automáticamente
            con su documento. Los circuitos del martes y jueves
            utilizan el mismo Google Sheets.
          </p>
        </div>

        {campamento.semana.map((dia, indice) => (
          <div
            key={dia.dia}
            className={`border rounded-2xl p-3 space-y-3 ${
              indice === HOY_INDEX
                ? 'border-yellow-400/40 bg-yellow-400/[0.03]'
                : 'border-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black uppercase text-yellow-400">
                  {dia.dia}
                </h4>

                {indice === HOY_INDEX && (
                  <span className="text-[8px] font-black uppercase text-black bg-yellow-400 px-2 py-1 rounded-full">
                    Hoy
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => agregarSesion(dia.dia)}
                className="flex items-center gap-1 text-[10px] font-bold text-white bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar sesión
              </button>
            </div>

            {dia.sesiones.length === 0 && (
              <p className="text-[10px] text-zinc-600 py-2">
                No hay sesiones planificadas.
              </p>
            )}

            {dia.sesiones.map(sesion => {
              const claveRutina = obtenerClaveRutina(sesion.tipo);
              const linkRutina = claveRutina
                ? linksRutinas[claveRutina]
                : '';

              return (
                <div
                  key={sesion.id}
                  className="bg-zinc-900 rounded-xl p-3 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[10px] font-bold text-zinc-300">
                      <input
                        type="checkbox"
                        checked={Boolean(sesion.realizada)}
                        onChange={e =>
                          actualizarSesion(
                            dia.dia,
                            sesion.id,
                            'realizada',
                            e.target.checked
                          )
                        }
                        className="accent-yellow-400 w-4 h-4"
                      />
                      Sesión realizada
                    </label>

                    <button
                      type="button"
                      onClick={() => eliminarSesion(dia.dia, sesion.id)}
                      className="text-zinc-600 hover:text-red-400 p-1"
                      title="Eliminar sesión"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <input
                    className={inputClass}
                    value={sesion.nombre}
                    onChange={e =>
                      actualizarSesion(
                        dia.dia,
                        sesion.id,
                        'nombre',
                        e.target.value
                      )
                    }
                    placeholder={
                      sesion.tipo === 'Circuito'
                        ? `Ej. Circuito - ${dia.dia.toLowerCase()}`
                        : 'Nombre de la sesión'
                    }
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      className={inputClass}
                      value={sesion.tipo}
                      onChange={e =>
                        actualizarSesion(
                          dia.dia,
                          sesion.id,
                          'tipo',
                          e.target.value
                        )
                      }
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
                      onChange={e =>
                        actualizarSesion(
                          dia.dia,
                          sesion.id,
                          'horario',
                          e.target.value
                        )
                      }
                      placeholder="Horario"
                    />

                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={sesion.duracion}
                      onChange={e =>
                        actualizarSesion(
                          dia.dia,
                          sesion.id,
                          'duracion',
                          e.target.value
                        )
                      }
                      placeholder="Duración (min)"
                    />
                  </div>

                  {claveRutina && (
                    <div className="rounded-xl border border-zinc-800 p-3">
                      {linkRutina ? (
                        <a
                          href={linkRutina}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 text-yellow-400 hover:text-yellow-300"
                        >
                          <span className="flex items-center gap-2 text-[10px] font-black uppercase">
                            <Dumbbell className="w-4 h-4" />
                            Abrir rutina de {sesion.tipo}
                          </span>

                          <ExternalLink className="w-4 h-4 shrink-0" />
                        </a>
                      ) : (
                        <p className="text-[10px] text-zinc-500">
                          Todavía no hay un documento asociado a esta
                          rutina. Cargá su enlace en Mis rutinas.
                        </p>
                      )}
                    </div>
                  )}

                  <textarea
                    rows={2}
                    className={inputClass}
                    value={sesion.notas}
                    onChange={e =>
                      actualizarSesion(
                        dia.dia,
                        sesion.id,
                        'notas',
                        e.target.value
                      )
                    }
                    placeholder="Contenido o indicaciones de la sesión..."
                  />

                  {sesion.realizada && (
                    <div className="flex items-center gap-1.5 text-green-400 text-[10px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Actividad completada
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </section>

      {/* RUTINAS IMPORTADAS DESDE GOOGLE SHEETS */}
      <ImportedRoutines />

      {/* GUARDADO */}
      <section className="bg-zinc-950 border border-yellow-400/20 rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-zinc-400">
          <Shield className="w-4 h-4 text-yellow-400" />
          <p className="text-[10px]">
            Esta planificación se guarda en tu cuenta personal.
          </p>
        </div>

        <button
          type="button"
          onClick={guardarCampamento}
          disabled={guardando}
          className="w-full flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-black font-black uppercase text-xs py-4 rounded-xl"
        >
          {guardando
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Save className="w-4 h-4" />
          }

          {guardando ? 'Guardando...' : 'Guardar mi campamento'}
        </button>

        {mensaje && (
          <p
            className={`text-xs text-center ${
              mensaje.startsWith('¡')
                ? 'text-green-400'
                : 'text-red-400'
            }`}
          >
            {mensaje}
          </p>
        )}
      </section>
    </div>
  );
}
