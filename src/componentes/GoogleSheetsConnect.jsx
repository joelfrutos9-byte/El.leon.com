import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { FileSpreadsheet, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

export default function GoogleSheetsConnect({ session }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [hasGoogleToken, setHasGoogleToken] = useState(false);

  const email = session?.user?.email?.toLowerCase() || '';
  const isAdmin = email === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    let active = true;

    const checkGoogleSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active || error) return;

      const currentSession = data.session;
      const tokenAvailable = Boolean(currentSession?.provider_token);

      setHasGoogleToken(tokenAvailable);

      if (tokenAvailable) {
        setMessage(
          'Google entregó un permiso de acceso en esta sesión. Todavía falta completar el almacenamiento seguro para que el lector pueda actualizar las rutinas automáticamente.'
        );
      }
    };

    checkGoogleSession();

    return () => {
      active = false;
    };
  }, []);

  const connectGoogle = async () => {
    setMessage('');
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.linkIdentity({
        provider: 'google',
        options: {
          scopes: 'https://www.googleapis.com/auth/spreadsheets.readonly',
          queryParams: {
            access_type: 'offline',
            prompt: 'consent'
          },
          redirectTo: window.location.origin
        }
      });

      if (error) throw error;

      if (!data?.url) {
        throw new Error(
          'Google no devolvió una dirección de autorización. Revisá que la sesión esté activa.'
        );
      }

      window.location.assign(data.url);
    } catch (error) {
      setMessage(error.message || 'No se pudo iniciar la conexión con Google.');
      setLoading(false);
    }
  };

  if (!isAdmin) return null;

  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
        </div>

        <div>
          <h3 className="text-sm font-black text-white uppercase">
            Conexión con Google Sheets
          </h3>
          <p className="text-[10px] text-zinc-500">
            Acceso de lectura para tus rutinas
          </p>
        </div>
      </div>

      <p className="text-xs text-zinc-400 leading-relaxed">
        Autorizá a El León a leer tus planillas de entrenamiento. Esto no
        modifica tus documentos ni permite editarlos.
      </p>

      <button
        type="button"
        onClick={connectGoogle}
        disabled={loading}
        className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-black font-black uppercase text-xs py-3.5 flex items-center justify-center gap-2"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <ShieldCheck className="w-4 h-4" />
        )}
        {loading ? 'Conectando...' : 'Autorizar lectura de planillas'}
      </button>

      {message && (
        <div className="rounded-xl border border-zinc-700 bg-black/50 p-3 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-zinc-300 leading-relaxed">
            {message}
          </p>
        </div>
      )}

      {hasGoogleToken && (
        <p className="text-[10px] text-emerald-400 font-bold">
          Permiso de Google detectado en la sesión actual.
        </p>
      )}
    </section>
  );
              }
