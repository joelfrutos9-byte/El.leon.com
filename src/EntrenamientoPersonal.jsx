
import React, { useEffect, useRef, useState } from 'react';
import { Save, RefreshCw, Link2, Dumbbell, Timer } from 'lucide-react';
import { supabase } from './supabaseClient';
import Entrenamiento from './Entrenamiento';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

const LINKS_INICIALES = {
  pesas: 'https://docs.google.com/spreadsheets/d/1zU0ZdVQufqwAa-KolwznDg0KpSu9-TW2emGF8nvQGHg/edit?usp=drivesdk',
  bolsa: 'https://docs.google.com/spreadsheets/d/1fGP_SLwsMdSaj_1sMEqeyqQv8-9mUz4I/edit?usp=drivesdk&ouid=111845954219088078552&rtpof=true&sd=true'
};

function esLinkDeSheets(valor) {
  try {
    const url = new URL(valor);
    return (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      url.hostname === 'docs.google.com' &&
      url.pathname.includes('/spreadsheets/d/')
    );
  } catch {
    return false;
  }
}

export default function EntrenamientoPersonal() {
  const [usuario, setUsuario] = useState(null);
  const [links, setLinks] = useState(LINKS_INICIALES);
  const [linksEditados, setLinksEditados] = useState(LINKS_INICIALES);
  const [cargandoLinks, setCargandoLinks] = useState(true);
  const [guardandoLinks, setGuardandoLinks] = useState(false);
  const [mensajeLinks, setMensajeLinks] = useState('');
  const contenedorRutinas = useRef(null);

  useEffect(() => {
    let activo = true;

    async function cargarLinks() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;

        const user = data?.user || null;
        if (!activo) return;

        setUsuario(user);

        const guardados = user?.user_metadata?.personal_routine_links || {};
        const actuales = {
          pesas: guardados.pesas || LINKS_INICIALES.pesas,
          bolsa: guardados.bolsa || LINKS_INICIALES.bolsa
        };

        setLinks(actuales);
        setLinksEditados(actuales);
      } catch (error) {
        if (activo) {
          setMensajeLinks(error.message || 'No se pudieron cargar tus links.');
        }
      } finally {
        if (activo) setCargandoLinks(false);
      }
    }

    cargarLinks();

    return () => {
      activo = false;
    };
  }, []);

  // Actualiza los destinos de los botones de las rutinas existentes.
  useEffect(() => {
    const contenedor = contenedorRutinas.current;
    if (!contenedor) return;

    const actualizarDestinos = () => {
      const botones = contenedor.querySelectorAll('a');

      botones.forEach(boton => {
        if (!boton.textContent?.toUpperCase().includes('ABRIR MI RUTINA')) {
          return;
        }

        const tarjeta = boton.closest('article');
        const titulo = tarjeta
          ?.querySelector('h4')
          ?.textContent?.trim()
          ?.toLowerCase();

        if (titulo === 'pesas' && links.pesas) {
          boton.href = links.pesas;
        }

        if (titulo === 'bolsa' && links.bolsa) {
          boton.href = links.bolsa;
        }
      });
    };

    actualizarDestinos();

    const observador = new MutationObserver(actualizarDestinos);

    observador.observe(contenedor, {
      childList: true,
      subtree: true
    });

    return () => observador.disconnect();
  }, [links]);

  const cambiarLink = (tipo, valor) => {
    setLinksEditados(actuales => ({
      ...actuales,
      [tipo]: valor
    }));

    setMensajeLinks('');
  };

  const guardarLinks = async evento => {
    evento.preventDefault();
    setMensajeLinks('');

    if (!usuario || usuario.email?.toLowerCase() !== ADMIN_EMAIL) {
      setMensajeLinks('No tenés permisos para modificar estas rutinas.');
      return;
    }

    if (
      !esLinkDeSheets(linksEditados.pesas) ||
      !esLinkDeSheets(linksEditados.bolsa)
    ) {
      setMensajeLinks(
        'Revisá los dos enlaces: tienen que ser links de Google Sheets.'
      );
      return;
    }

    setGuardandoLinks(true);

    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          ...(usuario.user_metadata || {}),
          personal_routine_links: {
            pesas: linksEditados.pesas.trim(),
            bolsa: linksEditados.bolsa.trim()
          }
        }
      });

      if (error) throw error;

      const nuevosLinks = {
        pesas:
          data.user.user_metadata?.personal_routine_links?.pesas ||
          linksEditados.pesas.trim(),
        bolsa:
          data.user.user_metadata?.personal_routine_links?.bolsa ||
          linksEditados.bolsa.trim()
      };

      setUsuario(data.user);
      setLinks(nuevosLinks);
      setLinksEditados(nuevosLinks);

      setMensajeLinks('¡Listo! Los enlaces de tus rutinas se actualizaron.');
    } catch (error) {
      setMensajeLinks(
        error.message || 'No se pudieron guardar los enlaces.'
      );
    } finally {
      setGuardandoLinks(false);
    }
  };

  const esAdmin = usuario?.email?.toLowerCase() === ADMIN_EMAIL;

  return (
    <div className="space-y-5">
      {esAdmin && (
        <section className="bg-zinc-950 border border-yellow-400/25 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-yellow-400/10 text-yellow-400">
              <Link2 className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-sm font-black uppercase text-white">
                Administrar mis rutinas
              </h3>
              <p className="text-[11px] text-zinc-500 mt-1">
                Pegá los nuevos enlaces de tus planillas de Google Sheets.
              </p>
            </div>
          </div>

          {cargandoLinks ? (
            <div className="flex items-center gap-2 text-xs text-zinc-500 py-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Cargando tus enlaces...
            </div>
          ) : (
            <form onSubmit={guardarLinks} className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-[11px] text-zinc-300 font-bold uppercase mb-2">
                  <Dumbbell className="w-4 h-4 text-yellow-400" />
                  Rutina de pesas
                </label>

                <input
                  type="url"
                  value={linksEditados.pesas}
                  onChange={e => cambiarLink('pesas', e.target.value)}
                  placeholder="Pegá acá el link de Google Sheets"
                  required
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-3 text-white text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-[11px] text-zinc-300 font-bold uppercase mb-2">
                  <Timer className="w-4 h-4 text-yellow-400" />
                  Rutina de bolsa
                </label>

                <input
                  type="url"
                  value={linksEditados.bolsa}
                  onChange={e => cambiarLink('bolsa', e.target.value)}
                  placeholder="Pegá acá el link de Google Sheets"
                  required
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-3 text-white text-xs focus:outline-none focus:border-yellow-400"
                />
              </div>

              <button
                type="submit"
                disabled={guardandoLinks || cargandoLinks}
                className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-black font-black py-3.5 rounded-xl text-xs uppercase flex items-center justify-center gap-2"
              >
                {guardandoLinks ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}

                {guardandoLinks ? 'GUARDANDO...' : 'GUARDAR NUEVOS LINKS'}
              </button>
            </form>
          )}

          {mensajeLinks && (
            <p
              className={`text-xs rounded-xl p-3 border ${
                mensajeLinks.startsWith('¡Listo!')
                  ? 'text-green-400 bg-green-400/10 border-green-400/20'
                  : 'text-red-400 bg-red-400/10 border-red-400/20'
              }`}
            >
              {mensajeLinks}
            </p>
          )}

          <p className="text-[10px] text-zinc-600">
            Al guardar, los botones de Pesas y Bolsa usarán los nuevos enlaces.
            Tu historial y tus estadísticas no se modifican.
          </p>
        </section>
      )}

      <div ref={contenedorRutinas}>
        <Entrenamiento />
      </div>
    </div>
  );
}
