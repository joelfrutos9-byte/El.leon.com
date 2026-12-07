
import React, { useMemo } from 'react';
import {
  Activity,
  CalendarDays,
  Dumbbell,
  Scale,
  TrendingUp,
  Clock3,
  Moon,
  Droplets,
  HeartPulse,
  Zap
} from 'lucide-react';

const fechaLocal = valor => {
  if (!valor) return null;

  const fecha = new Date(`${valor}T12:00:00`);

  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

const promedio = valores => {
  const validos = valores
    .map(Number)
    .filter(Number.isFinite);

  if (!validos.length) return null;

  return validos.reduce((a, b) => a + b, 0) / validos.length;
};

const formato = (valor, decimales = 1) => {
  if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) {
    return '—';
  }

  return Number(valor).toFixed(decimales);
};

const fechaCorta = valor => {
  const fecha = fechaLocal(valor);

  if (!fecha) return '';

  return fecha.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit'
  });
};

const inicioSemana = fecha => {
  const resultado = new Date(fecha);
  const dia = resultado.getDay();

  resultado.setDate(resultado.getDate() - (dia === 0 ? 6 : dia - 1));
  resultado.setHours(0, 0, 0, 0);

  return resultado;
};

function TarjetaIndicador({
  icono: Icono,
  titulo,
  valor,
  unidad = '',
  detalle = ''
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
      <Icono className="mb-3 h-5 w-5 text-yellow-400" />

      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">
        {titulo}
      </p>

      <p className="mt-1 text-2xl font-black text-white">
        {valor}
        {unidad && (
          <span className="ml-1 text-xs font-bold text-zinc-500">
            {unidad}
          </span>
        )}
      </p>

      {detalle && (
        <p className="mt-1 text-[9px] text-zinc-600">
          {detalle}
        </p>
      )}
    </div>
  );
}

function EstadoVacio({ mensaje }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center">
      <Activity className="mx-auto mb-3 h-6 w-6 text-zinc-700" />

      <p className="text-xs text-zinc-500">
        {mensaje}
      </p>
    </div>
  );
}

function GraficoLineal({
  datos,
  etiqueta,
  unidad = '',
  color = '#EABF42'
}) {
  const puntosValidos = datos
    .filter(item => Number.isFinite(Number(item.valor)))
    .map(item => ({
      ...item,
      valor: Number(item.valor)
    }));

  if (!puntosValidos.length) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
        <h3 className="text-xs font-black uppercase text-white">
          {etiqueta}
        </h3>

        <p className="py-8 text-center text-xs text-zinc-600">
          Todavía no hay registros para mostrar.
        </p>
      </div>
    );
  }

  const valores = puntosValidos.map(item => item.valor);
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const rango = maximo - minimo || 1;

  const puntos = puntosValidos.map((item, indice) => {
    const x = puntosValidos.length === 1
      ? 50
      : 5 + (indice / (puntosValidos.length - 1)) * 90;

    const y = 82 - ((item.valor - minimo) / rango) * 65;

    return {
      x,
      y,
      valor: item.valor,
      fecha: item.fecha
    };
  });

  const linea = puntos
    .map(punto => `${punto.x},${punto.y}`)
    .join(' ');

  const ultimo = puntos[puntos.length - 1];

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-black uppercase text-white">
          {etiqueta}
        </h3>

        <span className="text-[10px] text-zinc-500">
          {puntosValidos.length} registros
        </span>
      </div>

      <div className="flex items-end gap-2">
        <p className="text-2xl font-black text-yellow-400">
          {formato(ultimo.valor)}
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
          points={linea}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {puntos.map((punto, indice) => (
          <circle
            key={indice}
            cx={punto.x}
            cy={punto.y}
            r="1.8"
            fill={color}
          />
        ))}
      </svg>

      <div className="flex justify-between text-[9px] text-zinc-600">
        <span>{puntosValidos[0]?.fecha || ''}</span>
        <span>{ultimo.fecha || ''}</span>
      </div>
    </div>
  );
}

function GraficoSemanal({ sesiones }) {
  const semanas = useMemo(() => {
    const hoy = new Date();
    const lunesActual = inicioSemana(hoy);
    const resultado = [];

    for (let i = 7; i >= 0; i--) {
      const inicio = new Date(lunesActual);
      inicio.setDate(inicio.getDate() - i * 7);

      const fin = new Date(inicio);
      fin.setDate(fin.getDate() + 7);

      const deLaSemana = sesiones.filter(sesion => {
        const fecha = fechaLocal(sesion.session_date);

        return fecha && fecha >= inicio && fecha < fin;
      });

      resultado.push({
        etiqueta: fechaCorta(
          `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}-${String(inicio.getDate()).padStart(2, '0')}`
        ),
        cantidad: deLaSemana.length,
        minutos: deLaSemana.reduce(
          (total, sesion) => total + (Number(sesion.duration_minutes) || 0),
          0
        )
      });
    }

    return resultado;
  }, [sesiones]);

  const maximo = Math.max(
    ...semanas.map(semana => semana.cantidad),
    1
  );

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-4">
      <div>
        <h3 className="text-xs font-black uppercase text-white">
          Frecuencia de entrenamiento
        </h3>

        <p className="mt-1 text-[10px] text-zinc-500">
          Sesiones registradas por semana · últimas 8 semanas.
        </p>
      </div>

      <div className="flex h-36 items-end gap-2">
        {semanas.map((semana, indice) => (
          <div
            key={`${semana.etiqueta}-${indice}`}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <span className="text-[9px] font-bold text-zinc-400">
              {semana.cantidad || ''}
            </span>

            <div className="flex h-24 w-full items-end">
              <div
                className="w-full rounded-t-md bg-yellow-400"
                style={{
                  height: semana.cantidad
                    ? `${Math.max((semana.cantidad / maximo) * 100, 5)}%`
                    : '0%'
                }}
              />
            </div>

            <span className="text-[8px] text-zinc-600">
              {semana.etiqueta}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Modalidades({ sesiones }) {
  const tipos = useMemo(() => {
    const conteo = {};

    sesiones.forEach(sesion => {
      const tipo = sesion.session_type || 'otro';
      conteo[tipo] = (conteo[tipo] || 0) + 1;
    });

    return Object.entries(conteo).sort((a, b) => b[1] - a[1]);
  }, [sesiones]);

  const nombres = {
    pesas: 'Pesas',
    bolsa: 'Bolsa',
    resistencia: 'Resistencia',
    circuitos: 'Circuitos',
    sparring: 'Sparring'
  };

  const maximo = Math.max(...tipos.map(item => item[1]), 1);

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Dumbbell className="h-4 w-4 text-yellow-400" />

        <h3 className="text-xs font-black uppercase text-white">
          Entrenamientos por modalidad
        </h3>
      </div>

      {!tipos.length ? (
        <p className="text-xs text-zinc-600">
          Todavía no hay entrenamientos registrados.
        </p>
      ) : (
        tipos.map(([tipo, cantidad]) => (
          <div key={tipo} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs capitalize text-zinc-300">
                {nombres[tipo] || tipo}
              </span>

              <span className="text-xs font-black text-yellow-400">
                {cantidad}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-yellow-400"
                style={{ width: `${(cantidad / maximo) * 100}%` }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default function MiProgreso({
  registros = [],
  sesiones = [],
  compacto = false
}) {
  const datos = useMemo(() => {
    const ordenados = [...registros].sort((a, b) =>
      a.log_date.localeCompare(b.log_date)
    );

    const ultimosRegistros = ordenados.slice(-12);

    const pesos = ultimosRegistros
      .filter(r => r.body_weight_kg !== null && r.body_weight_kg !== '')
      .map(r => ({
        fecha: fechaCorta(r.log_date),
        valor: Number(r.body_weight_kg)
      }));

    const sueno = ultimosRegistros
      .filter(r => r.sleep_hours !== null && r.sleep_hours !== '')
      .map(r => ({
        fecha: fechaCorta(r.log_date),
        valor: Number(r.sleep_hours)
      }));

    const energia = ultimosRegistros
      .filter(r => r.energy !== null && r.energy !== '')
      .map(r => ({
        fecha: fechaCorta(r.log_date),
        valor: Number(r.energy)
      }));

    const fatiga = ultimosRegistros
      .filter(r => r.fatigue !== null && r.fatigue !== '')
      .map(r => ({
        fecha: fechaCorta(r.log_date),
        valor: Number(r.fatigue)
      }));

    const hoy = new Date();
    const hace30Dias = new Date(hoy);
    hace30Dias.setDate(hoy.getDate() - 30);

    const sesiones30 = sesiones.filter(sesion => {
      const fecha = fechaLocal(sesion.session_date);
      return fecha && fecha >= hace30Dias && fecha <= hoy;
    });

    const minutosTotales = sesiones30.reduce(
      (total, sesion) => total + (Number(sesion.duration_minutes) || 0),
      0
    );

    const intensidades = sesiones30
      .map(s => Number(s.intensity))
      .filter(Number.isFinite);

    const ultimoRegistro = ordenados[ordenados.length - 1];

    const pesosNumericos = pesos.map(item => item.valor);
    const diferenciaPeso = pesosNumericos.length >= 2
      ? pesosNumericos[pesosNumericos.length - 1] - pesosNumericos[0]
      : null;

    const ultimosSiete = ordenados.slice(-7);

    return {
      pesos,
      sueno,
      energia,
      fatiga,
      sesiones30,
      minutosTotales,
      promedioIntensidad: promedio(intensidades),
      ultimoRegistro,
      pesoActual: pesosNumericos.length
        ? pesosNumericos[pesosNumericos.length - 1]
        : null,
      diferenciaPeso,
      promedioSueno: promedio(ultimosSiete.map(r => r.sleep_hours)),
      promedioAgua: promedio(ultimosSiete.map(r => r.water_liters)),
      promedioEnergia: promedio(ultimosSiete.map(r => r.energy)),
      promedioFatiga: promedio(ultimosSiete.map(r => r.fatigue))
    };
  }, [registros, sesiones]);

  const contenidoCompleto = (
    <div className="space-y-4">

      {/* CARGA DE ENTRENAMIENTO */}
      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-black uppercase text-white">
            Rendimiento y entrenamiento
          </h3>

          <p className="mt-1 text-[10px] text-zinc-500">
            Actividad registrada durante los últimos 30 días.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <TarjetaIndicador
            icono={Activity}
            titulo="Sesiones"
            valor={datos.sesiones30.length}
            detalle="Últimos 30 días"
          />

          <TarjetaIndicador
            icono={Clock3}
            titulo="Tiempo entrenado"
            valor={Math.round(datos.minutosTotales / 60)}
            unidad="hs"
            detalle={`${datos.minutosTotales} minutos`}
          />

          <TarjetaIndicador
            icono={Zap}
            titulo="Intensidad media"
            valor={formato(datos.promedioIntensidad)}
            unidad="/ 10"
            detalle="Sesiones del último mes"
          />
        </div>

        <GraficoSemanal sesiones={sesiones} />
        <Modalidades sesiones={sesiones} />
      </section>

      {/* EVOLUCIÓN FÍSICA */}
      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-black uppercase text-white">
            Evolución física
          </h3>

          <p className="mt-1 text-[10px] text-zinc-500">
            Cambios a partir de tus registros diarios.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TarjetaIndicador
            icono={Scale}
            titulo="Peso actual"
            valor={formato(datos.pesoActual)}
            unidad={datos.pesoActual !== null ? 'kg' : ''}
            detalle={
              datos.diferenciaPeso === null
                ? 'Necesitás más registros'
                : `${datos.diferenciaPeso > 0 ? '+' : ''}${formato(datos.diferenciaPeso)} kg en los registros visibles`
            }
          />

          <TarjetaIndicador
            icono={Moon}
            titulo="Sueño promedio"
            valor={formato(datos.promedioSueno)}
            unidad={datos.promedioSueno !== null ? 'hs' : ''}
            detalle="Últimos 7 registros"
          />

          <TarjetaIndicador
            icono={Droplets}
            titulo="Agua promedio"
            valor={formato(datos.promedioAgua)}
            unidad={datos.promedioAgua !== null ? 'L' : ''}
            detalle="Últimos 7 registros"
          />

          <TarjetaIndicador
            icono={HeartPulse}
            titulo="Energía media"
            valor={formato(datos.promedioEnergia)}
            detalle="Escala de tus registros"
          />
        </div>

        <GraficoLineal
          datos={datos.pesos}
          etiqueta="Evolución del peso"
          unidad="kg"
        />

        <GraficoLineal
          datos={datos.sueno}
          etiqueta="Horas de sueño"
          unidad="horas"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <GraficoLineal
            datos={datos.energia}
            etiqueta="Energía"
            unidad="/ 10"
            color="#EABF42"
          />

          <GraficoLineal
            datos={datos.fatiga}
            etiqueta="Fatiga"
            unidad="/ 10"
            color="#F97316"
          />
        </div>
      </section>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
        <p className="text-[10px] leading-relaxed text-zinc-500">
          Estos indicadores muestran tendencias de tus registros. No son
          diagnósticos ni evaluaciones médicas. La evolución del peso se
          interpreta junto con el entrenamiento, la recuperación y tus objetivos.
        </p>
      </div>
    </div>
  );

  if (compacto) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <TarjetaIndicador
            icono={Scale}
            titulo="Último peso"
            valor={formato(datos.pesoActual)}
            unidad={datos.pesoActual !== null ? 'kg' : ''}
          />

          <TarjetaIndicador
            icono={Activity}
            titulo="Sesiones"
            valor={datos.sesiones30.length}
            detalle="Últimos 30 días"
          />

          <TarjetaIndicador
            icono={Moon}
            titulo="Sueño promedio"
            valor={formato(datos.promedioSueno)}
            unidad={datos.promedioSueno !== null ? 'hs' : ''}
          />
        </div>

        <GraficoSemanal sesiones={sesiones} />

        <GraficoLineal
          datos={datos.pesos}
          etiqueta="Evolución del peso"
          unidad="kg"
        />
      </div>
    );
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
          Tu entrenamiento, tu evolución física y tu recuperación.
        </p>
      </section>

      {contenidoCompleto}
    </div>
  );
}
