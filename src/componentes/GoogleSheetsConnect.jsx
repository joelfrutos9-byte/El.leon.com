
import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  FileSpreadsheet,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  RefreshCw,
  Save
} from 'lucide-react';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

export default function GoogleSheetsConnect({ session }) {
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);

  const [accessToken, setAccessToken] = useState(false);
  const [refreshToken, setRefreshToken] = useState(false);
  const [saved, setSaved] = useState(false);

  const [message, setMessage] = useState('');
  const [diagnostic, setDiagnostic] = useState('');
  const [workbooks, setWorkbooks] = useState([]);

  const savedTokenRef = useRef('');
  const processingTokenRef = useRef('');

  const email = session?.user?.email?.toLowerCase() || '';
  const isAdmin = email === ADMIN_EMAIL.toLowerCase();

  const saveGoogleAuthorization = async (currentSession) => {
    if (!isAdmin) {
      setMessage('No tenés autorización para realizar esta operación.');
      return;
    }

    const token = currentSession?.provider_refresh_token;
    const supabaseAccessToken = currentSession?.access_token;

    setAccessToken(Boolean(currentSession?.provider_token));
    setRefreshToken(Boolean(token));

    setDiagnostic(
      `Sesión: ${currentSession ? 'Detectada' : 'No detectada'} | ` +
      `Token de acceso: ${supabaseAccessToken ? 'Disponible' : 'Ausente'} | ` +
      `Renovación Google: ${token ? 'Disponible' : 'Ausente'}`
    );

    if (!currentSession) {
      setMessage('No encontramos una sesión activa de Supabase.');
      return;
    }

    if (!supabaseAccessToken) {
      setMessage('Falta el token de sesión de Supabase. Volvé a iniciar sesión.');
      return;
    }

    if (!token) {
      setSaved(false);
      setMessage(
        'Google no entregó el permiso de renovación. Necesitamos volver a autorizar la conexión.'
      );
      return;
    }

    if (savedTokenRef.current === token) {
      setSaved(true);
      setMessage('Esta autorización ya fue enviada correctamente.');
      return;
    }

    if (processingTokenRef.current === token) {
      return;
    }

    processingTokenRef.current = token;
    setSaving(true);
    setSaved(false);
    setMessage('Enviando autorización a Supabase Vault...');

    try {
      const { data, error } = await supabase.functions.invoke(
        'store-google-token',
        {
          body: {
            refresh_token: token
          },
          headers: {
            Authorization: `Bearer ${supabaseAccessToken}`
          }
        }
      );

      if (error) {
        let detail = error.message || 'Error al comunicarse con Supabase.';

        try {
          const response = error.context;
          if (response && typeof response.json === 'function') {
            const responseData = await response.json();
            detail = responseData.error || detail;
          }
        } catch {
          // Conservamos el mensaje original.
        }

        throw new Error(detail);
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'Supabase no confirmó el guardado.'
        );
      }

      savedTokenRef.current = token;
      setSaved(true);
      setMessage(
        data.message ||
        'La autorización se guardó correctamente en Supabase Vault.'
      );

    } catch (error) {
      setSaved(false);
      setMessage(
        error.message || 'No se pudo guardar la autorización.'
      );

    } finally {
      processingTokenRef.current = '';
      setSaving(false);
    }
  };

  const retrySave = async () => {
    setMessage('');
    setDiagnostic('Comprobando sesión actual...');

    const { data, error } = await supabase.auth.getSession();

    if (error) {
      setMessage('No se pudo recuperar la sesión: ' + error.message);
      return;
    }

    await saveGoogleAuthorization(data.session);
  };

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setMessage('No se pudo comprobar la sesión: ' + error.message);
      } else if (data.session) {
        await saveGoogleAuthorization(data.session);
      } else {
        setMessage('No hay una sesión activa de Supabase.');
      }

      if (active) {
        setChecking(false);
      }
    };

    loadSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        setTimeout(() => {
          if (active && newSession) {
            saveGoogleAuthorization(newSession);
          }
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isAdmin]);

  const connectGoogle = async () => {
    setLoading(true);
    setSaved(false);
    setMessage('Redirigiendo a Google para autorizar...');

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
      setMessage(
        error.message || 'No se pudo solicitar la autorización.'
      );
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
        {
          body: {}
        }
      );

      if (error) {
        throw new Error(error.message || 'No se pudo ejecutar el lector.');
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

      <div className="space-y-3">

        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-300">Permiso de acceso</span>

          {accessToken ? (
            <span className="text-emerald-400 flex items-center gap-1">
              <CheckCircle2 size={15} /> Detectado
            </span>
          ) : (
            <span className="text-yellow-400 flex items-center gap-1">
              <AlertCircle size={15} /> No detectado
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

        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-300">Guardado en Supabase Vault</span>

          {saved ? (
            <span className="text-emerald-400 flex items-center gap-1">
              <CheckCircle2 size={15} /> Guardado
            </span>
          ) : (
            <span className="text-yellow-400 flex items-center gap-1">
              <AlertCircle size={15} /> Pendiente
            </span>
          )}
        </div>

      </div>

      <p className="text-xs text-zinc-400 leading-relaxed">
        La conexión permite consultar tus planillas de Google
        en modo de solo lectura.
      </p>

      <button
        type="button"
        onClick={connectGoogle}
        disabled={loading || saving || reading}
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
        onClick={retrySave}
        disabled={checking || saving || loading || reading}
        className="w-full rounded-xl border border-blue-500/40 bg-blue-500/10 hover:bg-blue-500/20 disabled:opacity-60 text-blue-300 font-black uppercase text-xs py-3.5 flex items-center justify-center gap-2"
      >
        {saving ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Save className="w-4 h-4" />
        )}

        {saving ? 'Guardando...' : 'Reintentar guardado en Vault'}
      </button>

      <button
        type="button"
        onClick={readGoogleSheets}
        disabled={reading || loading || saving}
        className="w-full rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-60 text-emerald-300 font-black uppercase text-xs py-3.5 flex items-center justify-center gap-2"
      >
        {reading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <RefreshCw className="w-4 h-4" />
        )}

        {reading ? 'Leyendo planillas...' : 'Probar lector automático'}
      </button>

      {checking && (
        <p className="text-xs text-zinc-400">
          Comprobando autorización...
        </p>
      )}

      {diagnostic && (
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
          <p className="text-[10px] font-bold uppercase text-blue-300 mb-1">
            Diagnóstico de conexión
          </p>
          <p className="text-xs text-zinc-300 break-words">
            {diagnostic}
          </p>
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-zinc-700 bg-black/50 p-3">
          <p className="text-xs text-zinc-300 break-words">
            {message}
          </p>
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
