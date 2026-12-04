
import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  FileSpreadsheet,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  XCircle,
  RefreshCw
} from 'lucide-react';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

export default function GoogleSheetsConnect({ session }) {
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState(false);
  const [accessToken, setAccessToken] = useState(false);
  const [refreshToken, setRefreshToken] = useState(false);
  const [message, setMessage] = useState('');
  const [workbooks, setWorkbooks] = useState([]);

  const email = session?.user?.email?.toLowerCase() || '';
  const isAdmin = email === ADMIN_EMAIL.toLowerCase();

  const checkTokens = async () => {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      setMessage('No se pudieron comprobar los permisos.');
      return;
    }

    setAccessToken(Boolean(data.session?.provider_token));
    setRefreshToken(Boolean(data.session?.provider_refresh_token));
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

  const readGoogleSheets = async () => {
    setReading(true);
    setMessage('');
    setWorkbooks([]);

    try {
      const { data, error } = await supabase.functions.invoke(
        'read-google-sheets',
        { body: {} }
      );

      if (error) {
        throw new Error(
          error.message || 'No se pudo ejecutar el lector.'
        );
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'El lector no pudo completar la lectura.'
        );
      }

      setWorkbooks(data.workbooks || []);
      setMessage(data.message || 'Lectura completada correctamente.');
    } catch (error) {
      setMessage(
        error.message || 'Ocurrió un error al leer las planillas.'
      );
    } finally {
      setReading(false);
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
        <p className="text-xs text-zinc-400">
          Comprobando permisos...
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Permiso de acceso</span>
            {accessToken ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={15} /> Detectado
              </span>
            ) : (
              <span className="text-yellow-400 flex items-center gap-1">
                <AlertCircle size={15} /> No detectado en sesión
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
                <AlertCircle size={15} /> No detectado en sesión
              </span>
            )}
          </div>
        </div>
      )}

      <p className="text-xs text-zinc-400 leading-relaxed">
        El lector utiliza el permiso guardado de Google para consultar
        tus planillas en modo de solo lectura.
      </p>

      <button
        type="button"
        onClick={connectGoogle}
        disabled={loading || reading}
        className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-black font-black uppercase text-xs py-3.5 flex items-center justify-center gap-2"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <ShieldCheck className="w-4 h-4" />
        )}
        {loading ? 'Solicitando permiso...' : 'Autorizar Google Sheets'}
      </button>

      <button
        type="button"
        onClick={readGoogleSheets}
        disabled={reading || loading}
        className="w-full rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-60 text-emerald-300 font-black uppercase text-xs py-3.5 flex items-center justify-center gap-2"
      >
        {reading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <RefreshCw className="w-4 h-4" />
        )}
        {reading ? 'Leyendo planillas...' : 'Probar lector automático'}
      </button>

      {message && (
        <div className="rounded-xl border border-zinc-700 bg-black/50 p-3">
          <p className="text-xs text-zinc-300">{message}</p>
        </div>
      )}

      {workbooks.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase text-white">
            Documentos encontrados
          </h4>

          {workbooks.map((book) => (
            <div
              key={book.id}
              className="rounded-xl border border-zinc-800 bg-black/40 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">
                  {book.name}
                </span>
                <CheckCircle2
                  size={16}
                  className="text-emerald-400 shrink-0"
                />
              </div>

              <p className="text-xs text-zinc-400">
                {book.title}
              </p>

              <div className="space-y-1">
                {(book.sheets || []).map((sheet) => (
                  <div
                    key={sheet.sheetId}
                    className="flex justify-between gap-3 text-xs"
                  >
                    <span className="text-zinc-300">
                      {sheet.title}
                    </span>
                    <span className="text-zinc-500 shrink-0">
                      {sheet.rowCount} filas
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
