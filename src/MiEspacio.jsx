
import React from 'react';
import {
  UserRound,
  ShieldCheck,
  Trophy,
  Dumbbell,
  Activity,
  Flag,
  ClipboardList
} from 'lucide-react';

import EntrenamientoPersonal from './EntrenamientoPersonal';
import MiCampamento from './MiCampamento';
import SeguimientoAtleta from './SeguimientoAtleta';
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
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-yellow-400/5 blur-3xl" />

        <div className="relative space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-yellow-400">
              ESPACIO PERSONAL
            </span>

            {esJoel && (
              <span className="flex items-center gap-1.5 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-2.5 py-1.5 text-[9px] font-black uppercase text-yellow-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Perfil especial
              </span>
            )}
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Bienvenido a tu espacio
            </p>

            <h1 className="mt-1 text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
              {nombreUsuario}
            </h1>

            <p className="mt-2 text-xs text-zinc-400">
              Tu entrenamiento, tu preparación y tu evolución.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <span className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-[10px] text-zinc-300">
              <UserRound className="h-3.5 w-3.5 text-yellow-400" />
              Cuenta personal
            </span>

            <span className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-[10px] text-zinc-300">
              <Activity className="h-3.5 w-3.5 text-yellow-400" />
              Seguimiento individual
            </span>
          </div>
        </div>
      </section>

      {esJoel && (
        <>
          <GoogleSheetsConnect session={session} />

          <section className="space-y-3 rounded-3xl border border-yellow-400/30 bg-gradient-to-br from-yellow-400/10 to-zinc-950 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-yellow-400">
              <Trophy className="h-5 w-5" />
              <span className="text-[10px] font-black uppercase tracking-widest">
                El espacio del León
              </span>
            </div>

            <h2 className="text-xl font-black uppercase text-white sm:text-2xl">
              Tu camino como atleta
            </h2>

            <p className="max-w-2xl text-xs leading-relaxed text-zinc-400">
              Tu centro de preparación deportiva. Organizá tus objetivos,
              planificá tus semanas y registrá tu evolución.
            </p>

            <div className="flex items-center gap-2 pt-1 text-[10px] font-bold uppercase text-yellow-400">
              <Dumbbell className="h-4 w-4" />
              Perfil especial de atleta
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <ClipboardList className="h-5 w-5 text-yellow-400" />
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                Mi seguimiento diario
              </h2>
            </div>

            <SeguimientoAtleta />
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <Flag className="h-5 w-5 text-yellow-400" />
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                Mi Campamento
              </h2>
            </div>

            <MiCampamento />
          </section>
        </>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <Activity className="h-5 w-5 text-yellow-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-white">
            Mis rutinas y entrenamiento
          </h2>
        </div>

        <EntrenamientoPersonal />
      </section>

      <p className="pb-4 text-center text-[10px] text-zinc-600">
        EL LEÓN · Tu progreso pertenece a tu cuenta.
      </p>
    </div>
  );
}
