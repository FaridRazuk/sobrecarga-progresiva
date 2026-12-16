// Este archivo arma la pantalla de un día: ejercicio principal y secundarios.

// Nombres legibles para mostrar según el tipo de ejercicio
const NOMBRES_TIPO = {
  topset: "Top set + back off",
  emom: "EMOM",
  normal: "Normal"
};

// Busca en el HTML los elementos que vamos a usar
const titulo = document.getElementById("titulo-dia");
const contenedorPrincipal = document.getElementById("principal");
const contenedorSecundarios = document.getElementById("lista-secundarios");
const formulario = document.getElementById("form-secundario");
const inputNombre = document.getElementById("nombre-secundario");

// La URL es algo como dia.html?dia=empuje. URLSearchParams permite leer lo que va después del ?
const params = new URLSearchParams(window.location.search);
const diaId = params.get("dia");   // acá queda "empuje", "traccion" o "piernas"

// Crea una fila de ejercicio (link + botón de quitar si es secundario)
function crearFila(ejercicio, idParaLink, esPrincipal) {
  const fila = document.createElement("div");
  fila.className = esPrincipal ? "fila principal" : "fila";

  // El link lleva a la pantalla del ejercicio, pasándole el día y el ejercicio por la URL
  const enlace = document.createElement("a");
  enlace.className = "fila-enlace";
  enlace.href = `ejercicio.html?dia=${diaId}&ejercicio=${idParaLink}`;

  // textContent pone el texto tal cual, sin interpretarlo como HTML.
  // Es más seguro que innerHTML cuando el texto lo escribe el usuario.
  enlace.textContent = ejercicio.nombre;

  // Debajo del nombre, el tipo de ejercicio en letra chica
  const tipo = document.createElement("span");
  tipo.className = "fila-tipo";
  tipo.textContent = NOMBRES_TIPO[ejercicio.tipo];
  enlace.appendChild(tipo);

  fila.appendChild(enlace);

  // Solo los secundarios se pueden quitar
  if (!esPrincipal) {
    const boton = document.createElement("button");
    boton.className = "boton-quitar";
    boton.textContent = "✕";

    // Al hacer clic: pide confirmación, quita el ejercicio y redibuja la pantalla
    boton.addEventListener("click", () => {
      if (confirm(`¿Quitar "${ejercicio.nombre}"?`)) {
        Almacen.quitarSecundario(diaId, ejercicio.id);
        pintar();
      }
    });

    fila.appendChild(boton);
  }

  return fila;
}

// Dibuja toda la pantalla. Se vuelve a llamar cada vez que agregás o quitás algo.
function pintar() {
  // Pedimos el día de nuevo para tener siempre los datos más recientes
  const dia = Almacen.getDia(diaId);

  // Si el id de la URL no existe, avisamos y cortamos
  if (!dia) {
    titulo.textContent = "Día no encontrado";
    return;
  }

  titulo.textContent = dia.nombre;

  // Vaciamos los contenedores antes de dibujar, si no se duplicarían las filas
  contenedorPrincipal.innerHTML = "";
  contenedorSecundarios.innerHTML = "";

  // El principal siempre se llama "principal" en la URL del ejercicio
  contenedorPrincipal.appendChild(crearFila(dia.principal, "principal", true));

  // Si no hay secundarios, mostramos un mensaje
  if (dia.secundarios.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "vacio";
    vacio.textContent = "Todavía no agregaste ejercicios secundarios.";
    contenedorSecundarios.appendChild(vacio);
  }

  // Una fila por cada secundario
  dia.secundarios.forEach((ejercicio) => {
    contenedorSecundarios.appendChild(crearFila(ejercicio, ejercicio.id, false));
  });
}

// Cuando se envía el formulario (botón Agregar o Enter)
formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();   // evita que la página se recargue, que es lo que hace un formulario por defecto

  const nombre = inputNombre.value.trim();   // trim saca espacios al principio y al final
  if (nombre === "") return;                 // si quedó vacío, no hace nada

  Almacen.agregarSecundario(diaId, nombre);
  inputNombre.value = "";                    // limpia el campo
  pintar();                                  // redibuja para que aparezca el nuevo
});

// Primer dibujo al abrir la pantalla
pintar();