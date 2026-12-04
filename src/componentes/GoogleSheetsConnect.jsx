
import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  FileSpreadsheet,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  XCircle
} from 'lucide-react';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

export default function GoogleSheetsConnect({ session }) {
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [accessToken, setAccessToken] = useState(false);
  const [refreshToken, setRefreshToken] = useState(false);
  const [message, setMessage] = useState('');

  const email = session?.user?.email?.toLowerCase() || '';
  const isAdmin = email === ADMIN_EMAIL.toLowerCase();

  const checkTokens = async () => {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      setMessage('No se pudieron comprobar los permisos.');
      return;
    }

    const currentSession = data.session;

    setAccessToken(Boolean(currentSession?.provider_token));
    setRefreshToken(Boolean(currentSession?.provider_refresh_token));
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setMessage('No se pudieron comprobar los permisos.');
      } else {
        setAccessToken(Boolean(data.session?.provider_token));
        setRefreshToken(Boolean(data.session?.provider_refresh_token));
      }

      setChecking(false);
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const connectGoogle = async () => {
    setLoading(true);
    setMessage('');

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          scopes: 'https://www.googleapis.com/auth/spreadsheets.readonly',
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
            login_hint: ADMIN_EMAIL
          },
          redirectTo: window.location.origin
        }
      });

      if (error) throw error;
    } catch (error) {
      setMessage(error.message || 'No se pudo solicitar la autorización.');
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
            Autorización exclusiva del administrador
          </p>
        </div>
      </div>

      {checking ? (
        <p className="text-xs text-zinc-400">Comprobando permisos...</p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Permiso de acceso</span>
            {accessToken ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={15} /> Detectado
              </span>
            ) : (
              <span className="text-red-400 flex items-center gap-1">
                <XCircle size={15} /> No detectado
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Permiso de renovación</span>
            {refreshToken ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={15} /> Detectado
              </span>
            ) : (
              <span className="text-yellow-400 flex items-center gap-1">
                <AlertCircle size={15} /> No detectado
              </span>
            )}
          </div>
        </div>
      )}

      <p className="text-xs text-zinc-400 leading-relaxed">
        Se solicitará acceso de solo lectura a tus planillas de Google.
        Usá siempre la cuenta administradora indicada.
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
        {loading ? 'Solicitando permiso...' : 'Autorizar Google Sheets'}
      </button>

      {message && (
        <div className="rounded-xl border border-zinc-700 bg-black/50 p-3">
          <p className="text-xs text-red-300">{message}</p>
        </div>
      )}
    </section>
  );
}
