
import React, { useMemo } from 'react';
import {
  Activity,
  Dumbbell,
  TrendingUp,
  Clock3,
  Moon,
  Droplets,
  HeartPulse,
  Zap,
  Utensils,
  BarChart3,
  Battery,
  ShieldCheck,
  Scale
} from 'lucide-react';

/* --------------------------------
   UTILIDADES
--------------------------------- */

const fechaLocal = valor => {
  if (!valor) return null;

  const fecha = new Date(`${valor}T12:00:00`);

  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

const promedio = valores => {
  const validos = valores
    .filter(v => v !== null && v !== undefined && v !== '')
    .map(Number)
    .filter(Number.isFinite);

  if (!validos.length) return null;

  return validos.reduce((a, b) => a + b, 0) / validos.length;
};

const formato = (valor, decimales = 1) => {
  if (
    valor === null ||
    valor === undefined ||
    valor === '' ||
    !Number.isFinite(Number(valor))
  ) {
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

const ordenarPorFecha = registros =>
  [...registros].sort((a, b) =>
    String(a.log_date || '').localeCompare(
      String(b.log_date || '')
    )
  );

const ultimos30Dias = registros => {
  const hoy = new Date();
  hoy.setHours(23, 59, 59, 999);

  const limite = new Date();
  limite.setDate(limite.getDate() - 29);
  limite.setHours(0, 0, 0, 0);

  return registros.filter(registro => {
    const fecha = fechaLocal(registro.log_date);

    return fecha && fecha >= limite && fecha <= hoy;
  });
};

const registrosConDato = (registros, campo) =>
  registros.filter(registro =>
    registro[campo] !== null &&
    registro[campo] !== undefined &&
    registro[campo] !== '' &&
    Number.isFinite(Number(registro[campo]))
  );

const inicioSemana = fecha => {
  const resultado = new Date(fecha);
  const dia = resultado.getDay();

  resultado.setDate(
    resultado.getDate() - (dia === 0 ? 6 : dia - 1)
  );

  resultado.setHours(0, 0, 0, 0);

  return resultado;
};

/* --------------------------------
   TARJETAS
--------------------------------- */

function TarjetaIndicador({
  icono: Icono,
  titulo,
  valor,
  unidad = '',
  detalle = '',
  color = 'text-yellow-400'
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
      <Icono className={`mb-3 h-5 w-5 ${color}`} />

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

/* --------------------------------
   GRÁFICO LINEAL
--------------------------------- */

function GraficoLineal({
  datos,
  etiqueta,
  unidad = '',
  color = '#EABF42'
}) {
  const puntosValidos = datos
    .filter(item =>
      item.valor !== null &&
      item.valor !== undefined &&
      item.valor !== '' &&
      Number.isFinite(Number(item.valor))
    )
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

        <p className="py-7 text-center text-xs text-zinc-600">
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
        <p className="text-2xl font-black" style={{ color }}>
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

/* --------------------------------
   ENTRENAMIENTO: FRECUENCIA
--------------------------------- */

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

      const cantidad = sesiones.filter(sesion => {
        const fecha = fechaLocal(sesion.session_date);

        return fecha && fecha >= inicio && fecha < fin;
      }).length;

      resultado.push({
        etiqueta: fechaCorta(
          `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}-${String(inicio.getDate()).padStart(2, '0')}`
        ),
        cantidad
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
          Sesiones por semana · últimas 8 semanas.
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

/* --------------------------------
   ENTRENAMIENTO: MODALIDADES
--------------------------------- */

function Modalidades({ sesiones }) {
  const tipos = useMemo(() => {
    const conteo = {};

    sesiones.forEach(sesion => {
      const tipo = sesion.session_type || 'otro';

      conteo[tipo] = (conteo[tipo] || 0) + 1;
    });

    return Object.entries(conteo).sort(
      (a, b) => b[1] - a[1]
    );
  }, [sesiones]);

  const nombres = {
    pesas: 'Pesas',
    bolsa: 'Bolsa',
    resistencia: 'Resistencia',
    circuitos: 'Circuitos',
    sparring: 'Sparring'
  };

  const maximo = Math.max(
    ...tipos.map(item => item[1]),
    1
  );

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
                style={{
                  width: `${(cantidad / maximo) * 100}%`
                }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/* --------------------------------
   ALIMENTACIÓN: COMPOSICIÓN
--------------------------------- */

function GraficoComposicion({ registros }) {
  const composicion = useMemo(() => {
    const acumulados = {
      proteinas: [],
      carbohidratos: [],
      verduras: [],
      grasas: []
    };

    registros.forEach(registro => {
      const comidas = Array.isArray(registro.meals)
        ? registro.meals
        : [];

      comidas.forEach(comida => {
        const claves = [
          'proteinas',
          'carbohidratos',
          'verduras',
          'grasas'
        ];

        const valores = claves.map(clave => {
          const valor = comida[clave];

          if (
            valor === '' ||
            valor === null ||
            valor === undefined
          ) {
            return null;
          }

          return Number(valor);
        });

        if (
          valores.every(valor =>
            valor !== null && Number.isFinite(valor) && valor >= 0
          ) &&
          Math.abs(valores.reduce((a, b) => a + b, 0) - 100) < 0.01
        ) {
          claves.forEach((clave, indice) => {
            acumulados[clave].push(valores[indice]);
          });
        }
      });
    });

    return [
      {
        nombre: 'Proteínas',
        valor: promedio(acumulados.proteinas)
      },
      {
        nombre: 'Carbohidratos',
        valor: promedio(acumulados.carbohidratos)
      },
      {
        nombre: 'Verduras',
        valor: promedio(acumulados.verduras)
      },
      {
        nombre: 'Grasas',
        valor: promedio(acumulados.grasas)
      }
    ];
  }, [registros]);

  const hayDatos = composicion.some(
    item => item.valor !== null
  );

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-orange-400" />

        <h3 className="text-xs font-black uppercase text-white">
          Composición visual de los platos
        </h3>
      </div>

      <p className="text-[10px] text-zinc-500">
        Promedio de los porcentajes que completaste manualmente.
      </p>

      {!hayDatos ? (
        <p className="py-5 text-center text-xs text-zinc-600">
          Todavía no hay composiciones completas para comparar.
        </p>
      ) : (
        composicion.map(item => (
          <div key={item.nombre} className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-300">
                {item.nombre}
              </span>

              <span className="font-bold text-orange-300">
                {item.valor === null
                  ? '—'
                  : `${formato(item.valor)}%`}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-orange-400"
                style={{
                  width: `${item.valor || 0}%`
                }}
              />
            </div>
          </div>
        ))
      )}

      <p className="border-t border-zinc-800 pt-3 text-[9px] leading-relaxed text-zinc-600">
        Es una estimación visual ingresada manualmente. No representa
        un cálculo de macronutrientes.
      </p>
    </div>
  );
}

/* --------------------------------
   SECCIÓN ENTRENAMIENTO
--------------------------------- */

function SeccionEntrenamiento({ sesiones }) {
  const datos = useMemo(() => {
    const ultimos = ultimos30Dias(sesiones);

    const minutos = ultimos.reduce(
      (total, sesion) =>
        total + (Number(sesion.duration_minutes) || 0),
      0
    );

    const intensidades = ultimos
      .map(sesion => sesion.intensity);

    return {
      sesiones: ultimos,
      cantidad: ultimos.length,
      minutos,
      intensidad: promedio(intensidades)
    };
  }, [sesiones]);

  return (
    <section className="space-y-4">
      <div className="rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-yellow-400/10 to-zinc-950 p-5">
        <div className="flex items-center gap-2 text-yellow-400">
          <Dumbbell className="h-5 w-5" />

          <span className="text-[10px] font-black uppercase tracking-widest">
            Datos de entrenamiento
          </span>
        </div>

        <h3 className="mt-2 text-xl font-black uppercase text-white">
          Entrenamiento
        </h3>

        <p className="mt-1 text-xs text-zinc-400">
          Frecuencia, tiempo e intensidad de tus sesiones.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <TarjetaIndicador
          icono={Activity}
          titulo="Sesiones"
          valor={datos.cantidad}
          detalle="Últimos 30 días"
        />

        <TarjetaIndicador
          icono={Clock3}
          titulo="Tiempo entrenado"
          valor={formato(datos.minutos / 60, 0)}
          unidad="hs"
          detalle={`${datos.minutos} minutos`}
        />

        <TarjetaIndicador
          icono={Zap}
          titulo="Intensidad media"
          valor={formato(datos.intensidad)}
          unidad={datos.intensidad !== null ? '/ 10' : ''}
          detalle="Últimos 30 días"
        />
      </div>

      <GraficoSemanal sesiones={sesiones} />

      <Modalidades sesiones={datos.sesiones} />
    </section>
  );
}

/* --------------------------------
   SECCIÓN ALIMENTACIÓN
--------------------------------- */

function SeccionNutricion({ registros }) {
  const datos = useMemo(() => {
    const ordenados = ordenarPorFecha(registros);
    const ultimos = ultimos30Dias(ordenados);
    const ultimosSiete = ultimos.slice(-7);

    const pesos = registrosConDato(ultimos, 'body_weight_kg')
      .map(registro => ({
        fecha: fechaCorta(registro.log_date),
        valor: Number(registro.body_weight_kg)
      }));

    const agua = registrosConDato(ultimos, 'water_liters')
      .map(registro => ({
        fecha: fechaCorta(registro.log_date),
        valor: Number(registro.water_liters)
      }));

    const comidas = ultimos.reduce(
      (total, registro) =>
        total +
        (Array.isArray(registro.meals)
          ? registro.meals.length
          : 0),
      0
    );

    const ultimoPeso = pesos.length
      ? pesos[pesos.length - 1].valor
      : null;

    const promedioAgua = promedio(
      ultimosSiete.map(registro => registro.water_liters)
    );

    return {
      pesos,
      agua,
      comidas,
      ultimoPeso,
      promedioAgua
    };
  }, [registros]);

  return (
    <section className="space-y-4">
      <div className="rounded-3xl border border-orange-500/20 bg-gradient-to-br from-orange-500/10 to-zinc-950 p-5">
        <div className="flex items-center gap-2 text-orange-300">
          <Utensils className="h-5 w-5" />

          <span className="text-[10px] font-black uppercase tracking-widest">
            Datos de alimentación
          </span>
        </div>

        <h3 className="mt-2 text-xl font-black uppercase text-white">
          Alimentación
        </h3>

        <p className="mt-1 text-xs text-zinc-400">
          Peso, hidratación y registro de comidas.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <TarjetaIndicador
          icono={Scale}
          titulo="Último peso"
          valor={formato(datos.ultimoPeso)}
          unidad={datos.ultimoPeso !== null ? 'kg' : ''}
          detalle="Último registro"
          color="text-orange-400"
        />

        <TarjetaIndicador
          icono={Droplets}
          titulo="Agua promedio"
          valor={formato(datos.promedioAgua)}
          unidad={datos.promedioAgua !== null ? 'L' : ''}
          detalle="Últimos 7 registros"
          color="text-sky-400"
        />

        <TarjetaIndicador
          icono={Utensils}
          titulo="Comidas"
          valor={datos.comidas}
          detalle="Últimos 30 días"
          color="text-orange-400"
        />
      </div>

      <GraficoLineal
        datos={datos.pesos}
        etiqueta="Evolución del peso"
        unidad="kg"
        color="#F97316"
      />

      <GraficoLineal
        datos={datos.agua}
        etiqueta="Hidratación diaria"
        unidad="litros"
        color="#38BDF8"
      />

      <GraficoComposicion registros={registros} />
    </section>
  );
}

/* --------------------------------
   SECCIÓN RECUPERACIÓN
--------------------------------- */

function SeccionRecuperacion({ registros }) {
  const datos = useMemo(() => {
    const ordenados = ordenarPorFecha(registros);
    const ultimos = ultimos30Dias(ordenados);
    const ultimosSiete = ultimos.slice(-7);

    const sueno = registrosConDato(ultimos, 'sleep_hours')
      .map(registro => ({
        fecha: fechaCorta(registro.log_date),
        valor: Number(registro.sleep_hours)
      }));

    const energia = registrosConDato(ultimos, 'energy')
      .map(registro => ({
        fecha: fechaCorta(registro.log_date),
        valor: Number(registro.energy)
      }));

    const fatiga = registrosConDato(ultimos, 'fatigue')
      .map(registro => ({
        fecha: fechaCorta(registro.log_date),
        valor: Number(registro.fatigue)
      }));

    const molestias = registrosConDato(ultimos, 'soreness')
      .map(registro => ({
        fecha: fechaCorta(registro.log_date),
        valor: Number(registro.soreness)
      }));

    const diasConRecuperacion = ultimos.filter(registro =>
      ['sleep_hours', 'energy', 'fatigue', 'soreness'].some(campo =>
        registro[campo] !== null &&
        registro[campo] !== undefined &&
        registro[campo] !== ''
      )
    ).length;

    return {
      sueno,
      energia,
      fatiga,
      molestias,
      promedioSueno: promedio(
        ultimosSiete.map(registro => registro.sleep_hours)
      ),
      promedioEnergia: promedio(
        ultimosSiete.map(registro => registro.energy)
      ),
      promedioFatiga: promedio(
        ultimosSiete.map(registro => registro.fatigue)
      ),
      promedioMolestias: promedio(
        ultimosSiete.map(registro => registro.soreness)
      ),
      diasConRecuperacion
    };
  }, [registros]);

  return (
    <section className="space-y-4">
      <div className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 to-zinc-950 p-5">
        <div className="flex items-center gap-2 text-violet-300">
          <ShieldCheck className="h-5 w-5" />

          <span className="text-[10px] font-black uppercase tracking-widest">
            Datos de recuperación
          </span>
        </div>

        <h3 className="mt-2 text-xl font-black uppercase text-white">
          Recuperación
        </h3>

        <p className="mt-1 text-xs text-zinc-400">
          Descanso, energía, fatiga y molestias musculares.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <TarjetaIndicador
          icono={Moon}
          titulo="Sueño promedio"
          valor={formato(datos.promedioSueno)}
          unidad={datos.promedioSueno !== null ? 'hs' : ''}
          detalle="Últimos 7 registros"
          color="text-violet-400"
        />

        <TarjetaIndicador
          icono={Battery}
          titulo="Energía media"
          valor={formato(datos.promedioEnergia)}
          unidad={datos.promedioEnergia !== null ? '/ 10' : ''}
          detalle="Últimos 7 registros"
          color="text-yellow-400"
        />

        <TarjetaIndicador
          icono={Activity}
          titulo="Fatiga media"
          valor={formato(datos.promedioFatiga)}
          unidad={datos.promedioFatiga !== null ? '/ 10' : ''}
          detalle="Últimos 7 registros"
          color="text-orange-400"
        />

        <TarjetaIndicador
          icono={HeartPulse}
          titulo="Molestias medias"
          valor={formato(datos.promedioMolestias)}
          unidad={datos.promedioMolestias !== null ? '/ 10' : ''}
          detalle="Últimos 7 registros"
          color="text-red-400"
        />

        <TarjetaIndicador
          icono={CalendarDays}
          titulo="Días registrados"
          valor={datos.diasConRecuperacion}
          detalle="Últimos 30 días"
          color="text-violet-400"
        />
      </div>

      <GraficoLineal
        datos={datos.sueno}
        etiqueta="Horas de sueño"
        unidad="horas"
        color="#A78BFA"
      />

      <GraficoLineal
        datos={datos.energia}
        etiqueta="Energía diaria"
        unidad="/ 10"
        color="#EABF42"
      />

      <GraficoLineal
        datos={datos.fatiga}
        etiqueta="Fatiga diaria"
        unidad="/ 10"
        color="#F97316"
      />

      <GraficoLineal
        datos={datos.molestias}
        etiqueta="Molestias musculares"
        unidad="/ 10"
        color="#F87171"
      />

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
        <p className="text-[10px] leading-relaxed text-zinc-500">
          Estos indicadores muestran tendencias de tus registros.
          No son diagnósticos ni evaluaciones médicas.
        </p>
      </div>
    </section>
  );
}

/* --------------------------------
   MI PROGRESO
--------------------------------- */

export default function MiProgreso({
  registros = [],
  sesiones = [],
  registrosNutricion = [],
  mostrarNutricion = false
}) {
  return (
    <div className="space-y-6">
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
          Cada área tiene sus propios indicadores y registros.
          Los datos se muestran por separado.
        </p>
      </section>

      <SeccionEntrenamiento sesiones={sesiones} />

      {mostrarNutricion && (
        <SeccionNutricion registros={registrosNutricion} />
      )}

      <SeccionRecuperacion registros={registros} />
    </div>
  );
}
