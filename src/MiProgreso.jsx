
import React, { useMemo } from 'react';
import {
  Activity,
  CalendarDays,
  Dumbbell,
  Scale,
  TrendingUp
} from 'lucide-react';

function GraficoLineal({ datos, etiqueta, unidad = '' }) {
  const valores = datos
    .map(item => Number(item.valor))
    .filter(Number.isFinite);

  if (!valores.length) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
        <h3 className="text-xs font-black uppercase text-white">
          {etiqueta}
        </h3>

        <p className="py-8 text-center text-xs text-zinc-600">
          Todavía no hay registros suficientes para mostrar este gráfico.
        </p>
      </div>
    );
  }

  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const rango = maximo - minimo || 1;

  const puntos = datos.map((item, indice) => {
    const x = datos.length === 1
      ? 50
      : 5 + (indice / (datos.length - 1)) * 90;

    const y = 82 - ((Number(item.valor) - minimo) / rango) * 65;

    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-black uppercase text-white">
          {etiqueta}
        </h3>

        <span className="text-[10px] text-zinc-500">
          {datos.length} registros
        </span>
      </div>

      <div className="flex items-end gap-2">
        <p className="text-2xl font-black text-yellow-400">
          {valores[valores.length - 1].toFixed(1)}
        </p>

        <span className="pb-1 text-xs text-zinc-500">
          {unidad}
        </span>
      </div>

      <svg
        viewBox="0 0 100 95"
        className="h-32 w-full overflow-visible"
        preserveAspectRatio="none"
      >
        {[20, 40, 60, 80].map(y => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="100"
            y2={y}
            stroke="#27272a"
            strokeWidth="0.6"
          />
        ))}

        <polyline
          points={puntos}
          fill="none"
          stroke="#EABF42"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="flex justify-between text-[9px] text-zinc-600">
        <span>{datos[0]?.fecha || ''}</span>
        <span>{datos[datos.length - 1]?.fecha || ''}</span>
      </div>
    </div>
  );
}

function BarrasSemanales({ sesiones }) {
  const semanas = useMemo(() => {
    const resultado = [];

    for (let i = 7; i >= 0; i--) {
      const inicio = new Date();
      inicio.setDate(inicio.getDate() - i * 7 - 6);
      inicio.setHours(0, 0, 0, 0);

      const fin = new Date(inicio);
      fin.setDate(fin.getDate() + 7);

      const cantidad = sesiones.filter(s => {
        const fecha = new Date(`${s.session_date}T12:00:00`);
        return fecha >= inicio && fecha < fin;
      }).length;

      resultado.push({
        etiqueta: `S${8 - i}`,
        cantidad
      });
    }

    return resultado;
  }, [sesiones]);

  const maximo = Math.max(...semanas.map(s => s.cantidad), 1);

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-4">
      <div>
        <h3 className="text-xs font-black uppercase text-white">
          Actividad de entrenamiento
        </h3>

        <p className="mt-1 text-[10px] text-zinc-500">
          Cantidad de sesiones registradas por semana.
        </p>
      </div>

      <div className="flex h-36 items-end gap-2">
        {semanas.map(semana => (
          <div
            key={semana.etiqueta}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <span className="text-[9px] font-bold text-zinc-400">
              {semana.cantidad || ''}
            </span>

            <div className="flex h-24 w-full items-end">
              <div
                className="w-full rounded-t-md bg-yellow-400"
                style={{
                  height: `${
                    semana.cantidad
                      ? Math.max((semana.cantidad / maximo) * 100, 5)
                      : 0
                  }%`
                }}
              />
            </div>

            <span className="text-[9px] text-zinc-600">
              {semana.etiqueta}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Resumen({ icono: Icono, titulo, valor, detalle }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
      <Icono className="mb-3 h-5 w-5 text-yellow-400" />

      <p className="text-[9px] font-bold uppercase text-zinc-500">
        {titulo}
      </p>

      <p className="mt-1 text-2xl font-black text-white">
        {valor}
      </p>

      <p className="mt-1 text-[9px] text-zinc-600">
        {detalle}
      </p>
    </div>
  );
}

export default function MiProgreso({
  registros = [],
  sesiones = [],
  compacto = false
}) {
  const pesos = useMemo(() => {
    return [...registros]
      .filter(r => r.body_weight_kg !== null && r.body_weight_kg !== '')
      .sort((a, b) => a.log_date.localeCompare(b.log_date))
      .slice(-12)
      .map(r => ({
        fecha: new Date(`${r.log_date}T12:00:00`).toLocaleDateString(
          'es-AR',
          { day: '2-digit', month: '2-digit' }
        ),
        valor: Number(r.body_weight_kg)
      }));
  }, [registros]);

  const sueno = useMemo(() => {
    return [...registros]
      .filter(r => r.sleep_hours !== null && r.sleep_hours !== '')
      .sort((a, b) => a.log_date.localeCompare(b.log_date))
      .slice(-12)
      .map(r => ({
        fecha: new Date(`${r.log_date}T12:00:00`).toLocaleDateString(
          'es-AR',
          { day: '2-digit', month: '2-digit' }
        ),
        valor: Number(r.sleep_hours)
      }));
  }, [registros]);

  const promedioIntensidad = useMemo(() => {
    const valores = sesiones
      .map(s => Number(s.intensity))
      .filter(Number.isFinite);

    if (!valores.length) return '—';

    return (
      valores.reduce((total, valor) => total + valor, 0) /
      valores.length
    ).toFixed(1);
  }, [sesiones]);

  const tipos = useMemo(() => {
    const conteo = {};

    sesiones.forEach(s => {
      conteo[s.session_type] = (conteo[s.session_type] || 0) + 1;
    });

    return conteo;
  }, [sesiones]);

  const pesoActual = pesos.length
    ? pesos[pesos.length - 1].valor.toFixed(1)
    : '—';

  const contenido = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Resumen
          icono={Activity}
          titulo="Sesiones registradas"
          valor={sesiones.length}
          detalle="Historial disponible"
        />

        <Resumen
          icono={Scale}
          titulo="Último peso"
          valor={pesoActual === '—' ? '—' : `${pesoActual} kg`}
          detalle="Último dato registrado"
        />

        <Resumen
          icono={TrendingUp}
          titulo="Intensidad media"
          valor={promedioIntensidad}
          detalle="Escala de 1 a 10"
        />
      </div>

      <GraficoLineal
        datos={pesos}
        etiqueta="Evolución del peso"
        unidad="kg"
      />

      <GraficoLineal
        datos={sueno}
        etiqueta="Horas de sueño"
        unidad="horas"
      />

      <BarrasSemanales sesiones={sesiones} />

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-4 w-4 text-yellow-400" />

          <h3 className="text-xs font-black uppercase text-white">
            Entrenamientos por modalidad
          </h3>
        </div>

        {Object.keys(tipos).length ? (
          Object.entries(tipos).map(([tipo, cantidad]) => (
            <div
              key={tipo}
              className="flex items-center justify-between border-b border-zinc-900 py-2 last:border-0"
            >
              <span className="text-xs capitalize text-zinc-300">
                {tipo}
              </span>

              <span className="text-sm font-black text-yellow-400">
                {cantidad}
              </span>
            </div>
          ))
        ) : (
          <p className="text-xs text-zinc-600">
            Todavía no hay entrenamientos registrados.
          </p>
        )}
      </div>
    </div>
  );

  if (compacto) {
    return contenido;
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
        <div className="mb-2 flex items-center gap-2 text-yellow-400">
          <TrendingUp className="h-5 w-5" />

          <span className="text-[10px] font-black uppercase tracking-widest">
            Evolución del atleta
          </span>
        </div>

        <h2 className="text-xl font-black uppercase text-white">
          Mi Progreso
        </h2>

        <p className="mt-1 text-xs text-zinc-500">
          Estadísticas calculadas a partir de tus registros.
        </p>
      </section>

      {contenido}
    </div>
  );
}
