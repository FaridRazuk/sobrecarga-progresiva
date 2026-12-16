// Este archivo arma las tarjetas de la pantalla de inicio.

// Busca en el HTML el elemento con id="tarjetas" (el contenedor vacío)
const contenedor = document.getElementById("tarjetas");

// Pide la lista de días a almacen.js
const dias = Almacen.getDias();

// forEach recorre la lista: por cada día ejecuta el código de adentro.
// "dia" representa el día actual de la vuelta (empuje, después tracción, etc.)
dias.forEach((dia) => {

  // Crea un elemento <a> (link) nuevo. Todavía no está en la página.
  const tarjeta = document.createElement("a");

  // Le pone la clase "tarjeta" para que tome los estilos del CSS
  tarjeta.className = "tarjeta";

  // A dónde lleva el link. Queda por ejemplo: dia.html?dia=empuje
  // Lo que va después del ? es un dato que la pantalla siguiente va a leer
  // para saber qué día mostrar.
  tarjeta.href = `dia.html?dia=${dia.id}`;

  // Escribe el contenido interno de la tarjeta.
  // Las comillas invertidas ` ` permiten meter variables con ${...}
  tarjeta.innerHTML = `
    <span class="tarjeta-icono">${dia.icono}</span>
    <div>
      <div class="tarjeta-nombre">${dia.nombre}</div>
      <div class="tarjeta-principal">${dia.principal.nombre}</div>
    </div>
  `;

  // Recién acá la tarjeta se agrega a la página, dentro del contenedor
  contenedor.appendChild(tarjeta);
});