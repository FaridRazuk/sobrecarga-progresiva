// Este archivo arma la pantalla de progreso: un gráfico por cada ejercicio principal
// y un indicador que dice si estás progresando, estancado o bajando.

// ---------- Configuración ----------

// Cuántas sesiones se comparan: el promedio de las últimas 3 contra el de las 3 anteriores
const SESIONES_COMPARAR = 3;

// Cambio mínimo (en porcentaje) para considerar que hubo mejora o baja.
// Si el cambio es menor a esto, se considera "estancado". Podés ajustarlo a gusto.
const UMBRAL = 1;

// Colores de los gráficos (el naranja es el mismo acento de la página)
const COLOR_ACENTO = "#ff7a1a";
const COLOR_SUAVE = "#a0a0a0";

// Valores generales de Chart.js: color del texto de los ejes y la leyenda
Chart.defaults.color = COLOR_SUAVE;

// ---------- Funciones de cálculo ----------

// Estima el 1RM (cuánto levantarías en una sola repetición) con la fórmula de Epley:
// peso × (1 + repeticiones / 30). Con una sola repetición, el 1RM es directamente el peso.
function calcular1RM(peso, reps) {
  if (reps === 1) return peso;
  return peso * (1 + reps / 30);
}

// Redondea a un decimal: 92.8333 → 92.8
function redondear(numero) {
  return Math.round(numero * 10) / 10;
}

// Muestra un número con coma decimal, como se escribe en Argentina: 92.8 → "92,8"
function conComa(numero) {
  return String(numero).replace(".", ",");
}

// Pasa "2026-12-16" a "16/12" para las etiquetas del eje horizontal
function fechaCorta(fechaIso) {
  const [anio, mes, diaDelMes] = fechaIso.split("-");
  return `${diaDelMes}/${mes}`;
}

// Promedio de una lista de números: suma todo y divide por la cantidad
function promedio(lista) {
  return lista.reduce((suma, n) => suma + n, 0) / lista.length;
}

// Convierte los entrenamientos de un ejercicio top set en puntos para el gráfico.
// Solo cuenta la serie marcada como top set; las back off se ignoran.
function puntosTopset(registros) {
  const puntos = [];
  registros.forEach((registro) => {
    const top = registro.series.find((serie) => serie.top);  // busca la serie marcada como top
    if (!top) return;                                        // si no hay ninguna, salta este entrenamiento
    puntos.push({
      fecha: registro.fecha,
      peso: top.peso,
      reps: top.reps,
      rm: redondear(calcular1RM(top.peso, top.reps))
    });
  });
  return puntos;
}

// Convierte los entrenamientos de un EMOM en puntos: el total de repeticiones de la sesión
function puntosEmom(registros) {
  return registros.map((registro) => ({
    fecha: registro.fecha,
    total: registro.minutos.reduce((suma, reps) => suma + reps, 0)
  }));
}

// Compara el promedio de las últimas sesiones contra las anteriores.
// "valores" es la lista de la métrica en orden cronológico (1RM estimado o total del EMOM).
// Devuelve null si todavía no hay datos suficientes.
function evaluarTendencia(valores) {
  // Hacen falta 6 sesiones: 3 recientes y 3 anteriores
  if (valores.length < SESIONES_COMPARAR * 2) return null;

  // slice(-3) toma las últimas 3; slice(-6, -3) toma las 3 anteriores a esas
  const recientes = promedio(valores.slice(-SESIONES_COMPARAR));
  const anteriores = promedio(valores.slice(-SESIONES_COMPARAR * 2, -SESIONES_COMPARAR));

  if (anteriores === 0) return null;   // evita dividir por cero

  // Cambio porcentual entre los dos promedios
  const cambio = ((recientes - anteriores) / anteriores) * 100;

  if (cambio > UMBRAL) return { clase: "sube", texto: `📈 Progresando (+${conComa(redondear(cambio))}%)` };
  if (cambio < -UMBRAL) return { clase: "baja", texto: `📉 Bajando (${conComa(redondear(cambio))}%)` };
  return { clase: "igual", texto: `➖ Estancado (${cambio >= 0 ? "+" : ""}${conComa(redondear(cambio))}%)` };
}

// ---------- Dibujo ----------

// Arma la tarjeta de un ejercicio principal con su tendencia y su gráfico
function crearSeccion(dia) {
  const ejercicio = dia.principal;

  // getRegistros devuelve del más nuevo al más viejo; reverse() lo da vuelta
  // para que el gráfico vaya de izquierda (viejo) a derecha (nuevo)
  const registros = Almacen.getRegistros(dia.id, "principal").reverse();

  const seccion = document.createElement("section");
  seccion.className = "grafico-seccion";

  // Título y descripción de lo que se mide
  const detalle = ejercicio.tipo === "emom"
    ? "Total de repeticiones por sesión"
    : "Peso de la top set y 1RM estimado";
  seccion.innerHTML = `
    <h2>${ejercicio.nombre}</h2>
    <p class="grafico-detalle">${detalle}</p>
  `;

  // Si todavía no hay entrenamientos cargados, no hay nada para graficar
  if (registros.length === 0) {
    seccion.innerHTML += '<p class="vacio">Todavía no hay entrenamientos cargados.</p>';
    return seccion;
  }

  // Preparamos los datos según el tipo de ejercicio
  let puntos, valores, datasets;

  if (ejercicio.tipo === "emom") {
    puntos = puntosEmom(registros);
    valores = puntos.map((p) => p.total);   // la métrica de tendencia es el total de reps
    datasets = [{
      label: "Reps totales",
      data: valores,
      borderColor: COLOR_ACENTO,
      backgroundColor: COLOR_ACENTO,
      tension: 0.25                          // suaviza un poco las curvas
    }];
  } else {
    puntos = puntosTopset(registros);
    valores = puntos.map((p) => p.rm);      // la métrica de tendencia es el 1RM estimado
    datasets = [
      {
        label: "1RM estimado (kg)",
        data: puntos.map((p) => p.rm),
        borderColor: COLOR_ACENTO,
        backgroundColor: COLOR_ACENTO,
        tension: 0.25
      },
      {
        label: "Peso top set (kg)",
        data: puntos.map((p) => p.peso),
        borderColor: COLOR_SUAVE,
        backgroundColor: COLOR_SUAVE,
        tension: 0.25
      }
    ];
  }

  // Etiqueta de tendencia: o el resultado, o un aviso si faltan sesiones
  const tendencia = evaluarTendencia(valores);
  const etiqueta = document.createElement("div");
  if (tendencia) {
    etiqueta.className = `tendencia ${tendencia.clase}`;
    etiqueta.textContent = tendencia.texto;
  } else {
    etiqueta.className = "tendencia igual";
    etiqueta.textContent = `Faltan datos: se necesitan ${SESIONES_COMPARAR * 2} entrenamientos`;
  }
  seccion.appendChild(etiqueta);

  // El <canvas> es el "lienzo" donde Chart.js dibuja. Va dentro de una caja con alto fijo.
  const caja = document.createElement("div");
  caja.className = "grafico-caja";
  const canvas = document.createElement("canvas");
  caja.appendChild(canvas);
  seccion.appendChild(caja);

  // Creamos el gráfico. Recibe el lienzo y un objeto de configuración.
  new Chart(canvas, {
    type: "line",
    data: {
      labels: puntos.map((p) => fechaCorta(p.fecha)),   // fechas del eje horizontal
      datasets: datasets
    },
    options: {
      responsive: true,              // se adapta al ancho de la pantalla
      maintainAspectRatio: false,    // usa el alto de la caja, no una proporción fija
      scales: {
        x: { grid: { display: false } },        // sin líneas verticales
        y: { grid: { color: "#2a2a2a" } }       // líneas horizontales suaves
      },
      plugins: {
        // Comportamiento propio al tocar un elemento de la leyenda
        legend: {
          // Chart.js llama a esta función cada vez que tocás un elemento de la leyenda.
          // "item" es el elemento tocado y "legend" da acceso al gráfico.
          onClick: (evento, item, legend) => {
            const grafico = legend.chart;
            const indice = item.datasetIndex;   // posición del dataset tocado (0 = 1RM, 1 = peso)

            // every comprueba si YA está mostrándose solo el que tocaste:
            // el tocado tiene que estar visible y todos los demás ocultos
            const soloEste = grafico.data.datasets.every(
              (_, i) => grafico.isDatasetVisible(i) === (i === indice)
            );

            grafico.data.datasets.forEach((_, i) => {
              // Si ya estaba solo, un segundo toque muestra todos de nuevo.
              // Si no, se muestra únicamente el tocado.
              grafico.setDatasetVisibility(i, soloEste ? true : i === indice);
            });

            grafico.update();   // redibuja el gráfico con los cambios
          }
        },
        tooltip: {
          callbacks: {
            // Al tocar un punto de un ejercicio top set, muestra también el peso y las reps
            afterBody: (items) => {
              const p = puntos[items[0].dataIndex];
              return ejercicio.tipo === "emom" ? "" : `Top set: ${p.peso} kg × ${p.reps}`;
            }
          }
        }
      }
    }
  });

  return seccion;
}

// ---------- Inicio ----------

const contenedor = document.getElementById("graficos");

// Una sección por cada día (empuje, tracción, piernas)
Almacen.getDias().forEach((dia) => {
  contenedor.appendChild(crearSeccion(dia));
});