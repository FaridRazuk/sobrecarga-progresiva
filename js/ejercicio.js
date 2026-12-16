// Este archivo arma la pantalla de un ejercicio: lo que hiciste la última vez,
// el formulario para cargar hoy y el historial.

// ---------- Configuración ----------

// Cuántos minutos tiene el EMOM. Si algún día hacés 12, cambiás solo este número.
const MINUTOS_EMOM = 10;

// Cuántas filas de serie aparecen vacías al abrir la pantalla (después podés sumar o quitar).
const SERIES_INICIALES = 3;

// Nombres legibles según el tipo de ejercicio
const NOMBRES_TIPO = {
  topset: "Top set + back off",
  emom: "EMOM",
  normal: "Normal"
};

// ---------- Datos que llegan por la URL ----------

// La URL es algo como ejercicio.html?dia=empuje&ejercicio=principal
const params = new URLSearchParams(window.location.search);
const diaId = params.get("dia");
const ejercicioId = params.get("ejercicio");

// Buscamos el ejercicio en los datos guardados
const ejercicio = Almacen.getEjercicio(diaId, ejercicioId);

// ---------- Elementos del HTML que vamos a usar ----------

const titulo = document.getElementById("titulo-ejercicio");
const subtitulo = document.getElementById("subtitulo-ejercicio");
const enlaceVolver = document.getElementById("volver");
const contenedorUltima = document.getElementById("ultima");
const contenedorHistorial = document.getElementById("historial");
const formulario = document.getElementById("form-registro");
const contenedorCampos = document.getElementById("campos");
const botonSerie = document.getElementById("boton-serie");
const inputNota = document.getElementById("nota");
const inputFecha = document.getElementById("fecha");

// ---------- Funciones auxiliares ----------

// Devuelve la fecha de hoy como texto "2026-12-16".
// No usamos toISOString() porque devuelve la hora de Londres (UTC): de noche en Argentina
// ya sería "mañana" y la fecha se guardaría mal.
function fechaDeHoy() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");  // los meses van de 0 a 11, por eso el +1
  const diaDelMes = String(ahora.getDate()).padStart(2, "0"); // padStart agrega el cero: 5 → "05"
  return `${anio}-${mes}-${diaDelMes}`;
}

// Pasa "2026-12-16" a "16/12/2026" para mostrarlo
function formatearFecha(fechaIso) {
  const [anio, mes, diaDelMes] = fechaIso.split("-");  // separa el texto en tres partes
  return `${diaDelMes}/${mes}/${anio}`;
}

// Convierte lo que escribiste en el campo de peso a un número.
// Acepta coma o punto: "82,5" y "82.5" dan el mismo resultado (82.5).
// JavaScript solo entiende el punto como separador decimal, por eso cambiamos la coma por un punto.
function leerNumero(texto) {
  return Number(texto.replace(",", "."));
}

// ---------- Formulario: series (top set y normal) ----------

// Escribe "Serie 1", "Serie 2"... y se asegura de que haya una top set marcada
function renumerarSeries() {
  const filas = contenedorCampos.querySelectorAll(".fila-serie");
  filas.forEach((fila, i) => {
    fila.querySelector(".serie-numero").textContent = `Serie ${i + 1}`;
  });

  // En top set siempre tiene que haber una marcada. Si borraste la que estaba marcada
  // (o es la primera fila que se crea), se marca la primera.
  if (ejercicio.tipo === "topset" && !contenedorCampos.querySelector('input[name="top"]:checked')) {
    const primera = contenedorCampos.querySelector('input[name="top"]');
    if (primera) primera.checked = true;
  }
}

// Agrega una fila de serie al formulario
function crearFilaSerie() {
  const fila = document.createElement("div");
  fila.className = "fila-serie";

  // El radio "Top" solo existe si el ejercicio es top set. Como todos los radios tienen el
  // mismo name="top", el navegador deja marcado uno solo a la vez.
  // "required" hace que el navegador no deje guardar si falta un peso o unas repeticiones.
  fila.innerHTML = `
    <span class="serie-numero"></span>
    <input type="text" class="in-peso" placeholder="kg" inputmode="decimal" pattern="[0-9]+([.,][0-9]+)?" required>
    <input type="number" class="in-reps" placeholder="reps" min="1" step="1" inputmode="numeric" required>
    ${ejercicio.tipo === "topset" ? '<label class="top-label"><input type="radio" name="top"> Top</label>' : ""}
    <button type="button" class="boton-quitar">✕</button>
  `;

  // Botón ✕: quita la fila, pero siempre queda al menos una
  fila.querySelector(".boton-quitar").addEventListener("click", () => {
    if (contenedorCampos.querySelectorAll(".fila-serie").length === 1) return;
    fila.remove();
    renumerarSeries();
  });

  contenedorCampos.appendChild(fila);
  renumerarSeries();
}

// ---------- Formulario: EMOM ----------

// Arma los casilleros de cada minuto (vacíos) y el total
function crearCamposEmom() {
  const grilla = document.createElement("div");
  grilla.className = "emom-grilla";

  // Un bucle for repite el bloque una vez por minuto: i vale 1, 2, 3... hasta MINUTOS_EMOM
  for (let i = 1; i <= MINUTOS_EMOM; i++) {
    const celda = document.createElement("label");
    celda.className = "emom-celda";
    celda.innerHTML = `
      <span>Min ${i}</span>
      <input type="number" class="in-minuto" min="0" step="1" inputmode="numeric">
    `;
    grilla.appendChild(celda);
  }

  const total = document.createElement("p");
  total.className = "emom-total";
  total.innerHTML = 'Total: <span id="emom-total">0</span> reps';

  contenedorCampos.appendChild(grilla);
  contenedorCampos.appendChild(total);

  // Cada vez que escribís en cualquier casillero, se recalcula el total.
  // Un casillero vacío cuenta como 0 (Number("") es 0, y el "|| 0" cubre otros casos raros).
  grilla.addEventListener("input", () => {
    let suma = 0;
    grilla.querySelectorAll(".in-minuto").forEach((input) => {
      suma += Number(input.value) || 0;
    });
    document.getElementById("emom-total").textContent = suma;
  });
}

// ---------- Mostrar entrenamientos guardados ----------

// Agrega una línea de texto dentro de una tarjeta
function agregarLinea(tarjeta, texto, destacada) {
  const linea = document.createElement("div");
  linea.className = destacada ? "registro-linea destacada" : "registro-linea";
  linea.textContent = texto;
  tarjeta.appendChild(linea);
}

// Arma la tarjeta de un entrenamiento guardado
function crearTarjetaRegistro(registro) {
  const tarjeta = document.createElement("div");
  tarjeta.className = "registro";

  // Cabecera: fecha y botón de borrar
  const cabecera = document.createElement("div");
  cabecera.className = "registro-cabecera";

  const fecha = document.createElement("span");
  fecha.className = "registro-fecha";
  fecha.textContent = formatearFecha(registro.fecha);

  const borrar = document.createElement("button");
  borrar.className = "boton-quitar";
  borrar.textContent = "✕";
  borrar.addEventListener("click", () => {
    if (confirm("¿Borrar este entrenamiento?")) {
      Almacen.borrarRegistro(registro.id);
      pintar();   // redibuja para que desaparezca
    }
  });

  cabecera.appendChild(fecha);
  cabecera.appendChild(borrar);
  tarjeta.appendChild(cabecera);

  if (registro.tipo === "emom") {
    // reduce recorre la lista acumulando: suma todas las repeticiones de los minutos
    const total = registro.minutos.reduce((suma, reps) => suma + reps, 0);
    agregarLinea(tarjeta, `Total: ${total} reps`, true);
    // join une los números con " · " en el medio: "3 · 3 · 3 · 2"
    agregarLinea(tarjeta, registro.minutos.join(" · "), false);
  } else {
    registro.series.forEach((serie, i) => {
      let texto = `Serie ${i + 1}: ${serie.peso} kg × ${serie.reps}`;
      if (serie.top) texto += " (top set)";
      agregarLinea(tarjeta, texto, serie.top);   // la top set sale destacada
    });
  }

  // La nota solo se muestra si escribiste algo
  if (registro.nota) {
    const nota = document.createElement("div");
    nota.className = "registro-nota";
    nota.textContent = registro.nota;
    tarjeta.appendChild(nota);
  }

  return tarjeta;
}

// Dibuja "Última vez" y el historial. Se vuelve a llamar cuando borrás algo.
function pintar() {
  const registros = Almacen.getRegistros(diaId, ejercicioId);  // del más nuevo al más viejo

  contenedorUltima.innerHTML = "";
  contenedorHistorial.innerHTML = "";

  // Última vez: el primero de la lista
  if (registros.length === 0) {
    contenedorUltima.innerHTML = '<p class="vacio">Todavía no cargaste este ejercicio.</p>';
  } else {
    contenedorUltima.appendChild(crearTarjetaRegistro(registros[0]));
  }

  // Historial: todos menos el primero, que ya se muestra arriba
  const anteriores = registros.slice(1);
  if (anteriores.length === 0) {
    contenedorHistorial.innerHTML = '<p class="vacio">Acá va a aparecer tu historial.</p>';
  } else {
    anteriores.forEach((registro) => {
      contenedorHistorial.appendChild(crearTarjetaRegistro(registro));
    });
  }
}

// ---------- Guardar ----------

// Cuando se envía el formulario (el navegador ya revisó los campos "required")
formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();   // evita que la página se recargue

  const ahora = Date.now();  // momento actual en milisegundos, sirve para ordenar y como id

  // Datos comunes a todos los tipos. "diaId," solo es lo mismo que "diaId: diaId,".
  const registro = {
    id: "r" + ahora,
    creado: ahora,
    diaId,
    ejercicioId,
    tipo: ejercicio.tipo,
    fecha: inputFecha.value,
    nota: inputNota.value.trim()
  };

  if (ejercicio.tipo === "emom") {
    // Array.from convierte la lista de casilleros en un array, y map saca el número de cada uno
    registro.minutos = Array.from(contenedorCampos.querySelectorAll(".in-minuto"))
      .map((input) => Number(input.value) || 0);

    // every comprueba que TODOS cumplan la condición: si todos son 0, no cargaste nada
    if (registro.minutos.every((reps) => reps === 0)) {
      alert("Cargá las repeticiones de al menos un minuto.");
      return;
    }
  } else {
    // Una serie por cada fila del formulario
    registro.series = Array.from(contenedorCampos.querySelectorAll(".fila-serie"))
      .map((fila) => ({
        peso: leerNumero(fila.querySelector(".in-peso").value),
        reps: Number(fila.querySelector(".in-reps").value),
        // top es true solo si el ejercicio es top set y el radio de esa fila está marcado
        top: ejercicio.tipo === "topset" && fila.querySelector('input[name="top"]').checked
      }));
  }

  Almacen.agregarRegistro(registro);

  // Volvemos a la lista del día, que es lo que querés ver en el gimnasio después de cargar
  window.location.href = `dia.html?dia=${diaId}`;
});

// ---------- Inicio ----------

function iniciar() {
  // Si el ejercicio no existe (URL mal escrita), avisamos y ocultamos todo lo demás
  if (!ejercicio) {
    titulo.textContent = "Ejercicio no encontrado";
    document.querySelector("main").hidden = true;
    return;
  }

  titulo.textContent = ejercicio.nombre;
  subtitulo.textContent = NOMBRES_TIPO[ejercicio.tipo];
  enlaceVolver.href = `dia.html?dia=${diaId}`;

  // El campo de fecha arranca en hoy. El navegador muestra el calendario para cambiarla.
  inputFecha.value = fechaDeHoy();

  // "max" impide elegir una fecha futura (no tiene sentido cargar un entrenamiento que no hiciste)
  inputFecha.max = fechaDeHoy();

  if (ejercicio.tipo === "emom") {
    crearCamposEmom();
    botonSerie.hidden = true;   // en EMOM no se agregan series
  } else {
    for (let i = 0; i < SERIES_INICIALES; i++) {
      crearFilaSerie();
    }
    botonSerie.addEventListener("click", crearFilaSerie);
  }

  pintar();
}

iniciar();