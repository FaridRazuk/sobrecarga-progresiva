// Este archivo es el ÚNICO que lee y guarda datos.
// Hoy usa localStorage (memoria del navegador). Si más adelante pasás a mockapi,
// cambiás solo este archivo y el resto de la página no se entera.

// Nombre con el que se guardan los datos dentro del navegador.
// Es como la etiqueta de un cajón: siempre buscamos en el mismo.
const CLAVE = "gym_app_datos";

// Los tres días que vienen cargados la primera vez que abrís la página.
// Es un array (lista) de objetos. Cada objeto es un día.
const DIAS_POR_DEFECTO = [
  {
    id: "empuje",                 // identificador interno, sin espacios ni tildes
    nombre: "Empuje",             // lo que se ve en pantalla
    icono: "💪",
    // El ejercicio principal es fijo. "tipo" define qué formulario se usa
    // y cómo se grafica: "topset" (peso + reps) o "emom" (reps por minuto)
    principal: { nombre: "Press en banco plano", tipo: "topset" },
    secundarios: []               // lista vacía: los agregás vos desde la página
  },
  {
    id: "traccion",
    nombre: "Tracción",
    icono: "🧗",
    principal: { nombre: "Dominadas", tipo: "emom" },
    secundarios: []
  },
  {
    id: "piernas",
    nombre: "Piernas",
    icono: "🦵",
    principal: { nombre: "Sentadilla", tipo: "topset" },
    secundarios: []
  }
];

// Almacen es un objeto que agrupa las funciones para manejar los datos.
// Desde afuera se usa así: Almacen.getDias()
const Almacen = {

  // Lee todos los datos guardados.
  leerDatos() {
    // getItem busca en localStorage lo guardado bajo esa clave.
    // Si nunca se guardó nada, devuelve null.
    const guardado = localStorage.getItem(CLAVE);

    if (guardado) {
      // localStorage solo guarda texto, así que lo convertimos de texto a objeto
      return JSON.parse(guardado);
    }

    // Si llegamos acá, es la primera vez que se abre la página:
    // armamos los datos iniciales y los guardamos para la próxima.
    // "registros" va a contener cada entrenamiento que cargues.
    const inicial = { dias: DIAS_POR_DEFECTO, registros: [] };
    this.guardarDatos(inicial);
    return inicial;
  },

  // Guarda los datos. Hace lo inverso de JSON.parse:
  // convierte el objeto a texto (JSON.stringify) para poder guardarlo.
  guardarDatos(datos) {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  },

  // Devuelve solo la lista de días (empuje, tracción, piernas).
  getDias() {
    return this.leerDatos().dias;
  },

  // NUEVO: devuelve un solo día a partir de su id (por ejemplo "empuje").
  // find recorre la lista y devuelve el primero que cumple la condición.
  getDia(id) {
    return this.getDias().find((dia) => dia.id === id);
  },

  // NUEVO: agrega un ejercicio secundario a un día.
  agregarSecundario(diaId, nombre) {
    const datos = this.leerDatos();                          // 1. leo todo
    const dia = datos.dias.find((d) => d.id === diaId);      // 2. busco el día
    dia.secundarios.push({
      id: "s" + Date.now(),   // id único: la letra s + la hora actual en milisegundos
      nombre: nombre,
      tipo: "normal"          // los secundarios siempre son de tipo normal
    });
    this.guardarDatos(datos);                                // 3. guardo todo de nuevo
  },

  // NUEVO: quita un ejercicio secundario de un día.
  quitarSecundario(diaId, ejercicioId) {
    const datos = this.leerDatos();
    const dia = datos.dias.find((d) => d.id === diaId);
    // filter deja solo los que cumplen la condición: todos menos el que queremos quitar
    dia.secundarios = dia.secundarios.filter((e) => e.id !== ejercicioId);
    this.guardarDatos(datos);
  },

  // Devuelve un ejercicio de un día. El principal se identifica con el texto "principal";
  // los secundarios se buscan por su id.
  getEjercicio(diaId, ejercicioId) {
    const dia = this.getDia(diaId);
    if (!dia) return undefined;                 // si el día no existe, no hay ejercicio
    if (ejercicioId === "principal") return dia.principal;
    return dia.secundarios.find((e) => e.id === ejercicioId);
  },

  // Devuelve todos los entrenamientos guardados de un ejercicio, del más nuevo al más viejo.
  getRegistros(diaId, ejercicioId) {
    return this.leerDatos().registros
      .filter((r) => r.diaId === diaId && r.ejercicioId === ejercicioId)  // solo los de este ejercicio
      .sort((a, b) => {
        // Primero ordena por la fecha del entrenamiento, del más nuevo al más viejo.
        // Las fechas "2026-12-16" se pueden comparar como texto porque van de año a día.
        if (a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
        
        // Si dos entrenamientos tienen la misma fecha, desempata por el momento en que se guardaron
        return b.creado - a.creado;
      });
  },

  // Guarda un entrenamiento nuevo.
  agregarRegistro(registro) {
    const datos = this.leerDatos();
    datos.registros.push(registro);
    this.guardarDatos(datos);
  },

  // Borra un entrenamiento por su id (por si te equivocaste al cargar).
  borrarRegistro(registroId) {
    const datos = this.leerDatos();
    datos.registros = datos.registros.filter((r) => r.id !== registroId);
    this.guardarDatos(datos);
  }
};