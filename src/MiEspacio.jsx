import React from 'react';
import {
  UserRound,
  ShieldCheck,
  Trophy,
  Dumbbell,
  Activity,
  Flag
} from 'lucide-react';

import EntrenamientoPersonal from './EntrenamientoPersonal';
import MiCampamento from './MiCampamento';
import GoogleSheetsConnect from './componentes/GoogleSheetsConnect';

const ADMIN_EMAIL = 'joelfrutosdiaz10@gmail.com';

export default function MiEspacio({ session }) {
  const email = session?.user?.email?.toLowerCase() || '';
  const esJoel = email === ADMIN_EMAIL;

  const nombreUsuario = esJoel
    ? 'Joel Díaz'
    : session?.user?.user_metadata?.full_name ||
      session?.user?.user_metadata?.name ||
      email.split('@')[0] ||
      'Atleta';

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">

      <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-yellow-400/5 blur-3xl" />

        <div className="relative space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-black tracking-widest text-yellow-400 uppercase bg-yellow-400/10 border border-yellow-400/20 px-3 py-1.5 rounded-full">
              ESPACIO PERSONAL
            </span>

            {esJoel && (
              <span className="flex items-center gap-1.5 text-[9px] font-black uppercase text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 px-2.5 py-1.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                Perfil especial
              </span>
            )}
          </div>

          <div>
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider">
              Bienvenido a tu espacio
            </p>

            <h1 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-tight mt-1">
              {nombreUsuario}
            </h1>

            <p className="text-xs text-zinc-400 mt-2">
              Tu entrenamiento, tu preparación y tu evolución.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <span className="inline-flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-[10px] text-zinc-300">
              <UserRound className="w-3.5 h-3.5 text-yellow-400" />
              Cuenta personal
            </span>

            <span className="inline-flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-[10px] text-zinc-300">
              <Activity className="w-3.5 h-3.5 text-yellow-400" />
              Seguimiento individual
            </span>
          </div>
        </div>
      </section>

      {esJoel && (
        <>
          <GoogleSheetsConnect session={session} />

          <section className="rounded-3xl border border-yellow-400/30 bg-gradient-to-br from-yellow-400/10 to-zinc-950 p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-yellow-400">
              <Trophy className="w-5 h-5" />
              <span className="text-[10px] font-black tracking-widest uppercase">
                El espacio del León
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white uppercase">
              Tu camino como atleta
            </h2>

            <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
              Tu centro de preparación deportiva. Organizá tus objetivos,
              planificá tus semanas y registrá tu evolución.
            </p>

            <div className="flex items-center gap-2 text-[10px] font-bold text-yellow-400 uppercase pt-1">
              <Dumbbell className="w-4 h-4" />
              Perfil especial de atleta
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Flag className="w-5 h-5 text-yellow-400" />
              <h2 className="text-sm font-black text-white uppercase tracking-wider">
                Mi Campamento
              </h2>
            </div>

            <MiCampamento />
          </section>
        </>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <Activity className="w-5 h-5 text-yellow-400" />
          <h2 className="text-sm font-black text-white uppercase tracking-wider">
            Mis rutinas y entrenamiento
          </h2>
        </div>

        <EntrenamientoPersonal />
      </section>

      <p className="text-center text-[10px] text-zinc-600 pb-4">
        EL LEÓN · Tu progreso pertenece a tu cuenta.
      </p>
    </div>
  );
}
