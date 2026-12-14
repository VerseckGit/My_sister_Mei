// Nibel: Motor de dialogos sencillo para Phaser. Se carga DESPUES de phaser_min.js.
// Nibel: Uso rapido dentro de una escena:
//   this.dialogos = new MotorDialogos(this);
//   this.dialogos.mostrar([
//       { nombre: 'Riko', texto: 'Hola, que bonito dia.' },
//       { nombre: 'Dia', texto: 'Tengo hambre.' }
//   ], () => { console.log('Termino la conversacion'); });
// Nibel: Se avanza con toque/clic, ESPACIO o ENTER. Si el texto aun se esta escribiendo, el primer toque
// lo completa y el siguiente pasa a la otra linea. Al acabar la ultima linea se cierra solo.
// Nibel: Sonido de tecleo opcional: carga el audio en tu preload y pasa su nombre al crear el motor:
//   this.load.audio('tecleo', 'tecleo.wav');
//   this.dialogos = new MotorDialogos(this, { sonidoTecleo: 'tecleo' });
// Nibel: Etiquetas dentro del texto (se pueden combinar y anidar):
//   [color=#ff0000]texto[/color]   cambia el color (acepta hex o nombres como red)
//   [pausa=800]                    espera 800 ms en ese punto antes de seguir escribiendo
//   [vel=120]texto[/vel]           escribe a 120 ms por letra (mas alto = mas lento) hasta cerrar la etiqueta
//   Ejemplo: 'Cuidado con el [color=#e63946]dragon[/color].[pausa=600] Esta [vel=150]muy cerca[/vel].'
//   [temblor]texto[/temblor]       las letras vibran (acepta fuerza en pixeles: [temblor=4], por defecto 2)
//   [onda]texto[/onda]             las letras suben y bajan en ola (acepta altura en pixeles: [onda=10], por defecto 5)
//   Ejemplo: 'Esto es [temblor=3]terrible[/temblor] y esto [onda]flota[/onda].'  (temblor y onda tambien se pueden combinar)
// Nibel: Una etiqueta mal escrita o desconocida, como [susurro], se muestra tal cual como texto normal.
// Nibel: Respuestas para que el jugador elija (aparecen cuando termina de escribirse la linea):
//   { nombre: 'Dia', texto: 'Me das de comer?', respuestas: [
//       { texto: 'Si', alElegir: () => console.log('dijo si'), dialogos: [ { nombre: 'Dia', texto: 'Gracias.' } ] },
//       { texto: 'No' }   // Nibel: sin "dialogos" simplemente sigue con la siguiente linea de la lista
//   ] }
// Nibel: Se elige con toque/clic, o con las flechas ARRIBA/ABAJO y ENTER o ESPACIO.
// Nibel: Eventos por linea: "alMostrar" se ejecuta cuando la linea aparece en pantalla (justo al empezar a escribirse).
//   Sirve para sincronizar camara, sonidos o cambios de escena con el dialogo:
//   { nombre: 'Riko', texto: 'Cuidado!', alMostrar: () => this.cameras.main.shake(300, 0.01) }
//   Recibe (linea, motor), por si quieres leer datos de la linea o controlar el dialogo. Tambien funciona en las
//   lineas de las ramas de las respuestas. Si la funcion lanza un error, se avisa en consola y el dialogo sigue.
// Nibel: Variables en el texto: escribe {nombre} y se reemplaza por su valor cada vez que se muestra la linea.
//   new MotorDialogos(this, { variables: { jugador: 'Ana', monedas: 12 } });
//   { nombre: 'Riko', texto: 'Hola, {jugador}. Tienes {monedas} monedas.' }
//   - Pasa TU objeto de datos y el motor lo lee en vivo (variables: this.estado): lo que cambies en tu juego se ve al
//     mostrar la siguiente linea. Tambien puedes usar dialogos.establecerVariable('monedas', 20) o establecerVariables({ ... }).
//   - Una variable puede ser una funcion y se llama al mostrar: { monedas: () => this.jugador.monedas }.
//   - Con objetos anidados se separa con punto: {jugador.nombre}, establecerVariable('jugador.nombre', 'Ana').
//   - Funciona en el texto, en el nombre que se ve en la etiqueta, en el texto de los botones de respuesta y dentro de
//     etiquetas ([color={colorAlerta}]). Un valor nunca se interpreta como etiqueta: si alguien se llama "[pausa=9000]"
//     se ve tal cual. Las llaves se escriben dobles para que salgan literales: {{asi}} se ve como {asi}.
//   - Si la variable no existe se deja el {nombre} tal cual y se avisa una vez en consola.
//   - Se leen al EMPEZAR la linea, antes de su alMostrar: si un evento cambia una variable, se nota desde la linea
//     siguiente (el alElegir de una respuesta si alcanza a la linea que viene despues).
//   - Los retratos y voces se buscan con el nombre tal como esta escrito en la linea (no con el valor reemplazado).
//   - Con tieneVariables: false el motor no reemplaza nada.
// Nibel: Dialogos en JSON: guarda las conversaciones en un archivo aparte y llamalas por id (separa texto y codigo, y
//   para traducir solo cambias de archivo). Las lineas son las mismas de siempre, pero sin funciones:
//     dialogos.json:
//       { "intro_aldea": [ { "nombre": "Riko", "texto": "Hola", "expresion": "feliz" } ],
//         "con_final": { "lineas": [ ... ], "alTerminar": "avisarFin" } }
//   En tu escena:
//       preload: this.load.json('dialogos', 'dialogos.json');
//       create:  this.dialogos = new MotorDialogos(this, { dialogosJson: 'dialogos' });   // tambien acepta una lista de claves
//                this.dialogos.iniciar('intro_aldea', () => console.log('listo'));        // devuelve false si el id no existe
//   Tambien puedes sumar conversaciones despues con registrar({ id: [...] }) o cargarDesdeCache('clave'); si un id
//   ya existe, se reemplaza (util para cambiar de idioma). Y las respuestas pueden saltar a otra conversacion por id:
//       { "texto": "Si", "dialogos": "dia_agradece" }
//   Eventos por nombre (un JSON no puede llevar funciones): registralos en el codigo y llamalos por nombre desde el JSON:
//       new MotorDialogos(this, { eventos: { temblor: (linea, motor, ms, fuerza) => this.cameras.main.shake(ms, fuerza) } });
//       this.dialogos.registrarEventos({ guardar: (indice, respuesta, clave, valor) => { estado[clave] = valor; } });
//       { "texto": "Ay!", "alMostrar": ["temblor", 400, 0.012] }      // con argumentos
//       { "texto": "Ay!", "alMostrar": "destello" }                   // sin argumentos
//   Sirve en alMostrar, en alElegir de las respuestas y en alTerminar de la conversacion. Los argumentos que pongas en
//   el JSON llegan DESPUES de los normales: alMostrar recibe (linea, motor, ...), alElegir (indice, respuesta, ...) y
//   alTerminar (motor, ...). En codigo normal tambien puedes poner una funcion directa, como antes.
//   Los colores en JSON se escriben como texto: "tinte": "#fff0a0" (el 0xfff0a0 de JS no existe en JSON).
// Nibel: Retratos mas vivos (todo es opcional y se puede ajustar al crear el motor o en una sola linea con retrato: { ... }):
//   Entrada:   retrato: { entrada: 'fade' | 'deslizar' | 'ninguna', duracionEntrada: 220, distanciaDeslizar: 80, duracionSalida: 150 }
//              Solo anima cuando el personaje aparece: si habla dos lineas seguidas no vuelve a entrar.
//   Rebote:    el retrato de quien habla sube y baja suave mientras se escribe su texto.
//              retrato: { rebote: true, alturaRebote: 6, duracionRebote: 140 }   (rebote: false lo apaga)
//   Expresion: define las expresiones de cada personaje y elige una por linea (sin "expresion" vuelve a la normal):
//                new MotorDialogos(this, { retratos: { Riko: { clave: 'riko', expresiones: {
//                    feliz: 'rikoFeliz',                        // otra imagen
//                    enojado: { clave: 'rikoSheet', frame: 2 },  // un cuadro de un spritesheet
//                    asustado: { tinte: 0x9ad1ff }               // la misma imagen con tinte (sirve de relleno sin arte nuevo)
//                } } } });
//                { nombre: 'Riko', texto: 'Grrr!', expresion: 'enojado' }
//   Dos retratos a la vez: con retratosSimultaneos: true quien no habla se queda en pantalla, atenuado (alfaRetratoInactivo: 0.5).
//              Cada personaje necesita su lado fijo en retratos:
//                retratos: { Riko: { clave: 'riko', lado: 'derecha' }, Dia: { clave: 'dia', lado: 'izquierda' } }
//              Una linea sin retrato (narracion) atenua a todos. Con limpiarRetratos: true en una linea salen todos antes de mostrarla.
//              Los botones de respuesta se dibujan encima de los retratos: si estorban usa estiloRespuestas: { lado: 'centro' }.
// Nibel: Voz por personaje: cada nombre puede sonar distinto usando el MISMO audio de tecleo, cambiando su tono (detune):
//   new MotorDialogos(this, { sonidoTecleo: 'tecleo', voces: {
//       Riko: { detune: 200 },                               // Nibel: mas agudo
//       Dia:  { detune: -400, volumen: 0.6, variacion: 80 }  // Nibel: mas grave, con variacion al azar en cada letra
//   } });
//   Opciones de cada voz (todas opcionales; lo que no pongas usa los valores generales del motor):
//     sonido (otro audio cargado), detune (en cents: 100 = un semitono, 1200 = una octava; negativo = mas grave),
//     volumen, variacion (cuantos cents se mueve al azar hacia arriba o abajo en cada letra), cadaCuantasLetrasSuena.
//   Tambien se puede cambiar en una sola linea: { nombre: 'Riko', texto: 'AAAH!', voz: { detune: 700 } }
//   o dejarla muda con voz: false. El detune solo funciona con el audio web de Phaser (el normal en navegadores).
// Nibel: ----- EXTRAS (todo se puede apagar o ajustar al crear el motor) -----
// Nibel: Animacion de la caja: al abrir y cerrar el dialogo la caja entra y sale suave.
//   animacionCaja: 'deslizar' (sube desde abajo, por defecto) | 'fade' (solo se desvanece) | 'ninguna'
//   duracionEntradaCaja: 250, duracionSalidaCaja: 200, distanciaDeslizarCaja: 80
//   Con animacion, el alTerminar se ejecuta apenas termina la ultima linea (sin esperar a que la caja salga del todo).
// Nibel: Auto-avance: el dialogo pasa solo cuando la linea termina de escribirse.
//   new MotorDialogos(this, { autoAvance: true });   // empieza activado (el jugador lo cambia con el boton AUTO o la tecla A)
//   Espera = esperaAutoMs (900) + esperaAutoPorLetraMs (25) por cada letra del texto, asi las lineas largas dan mas tiempo.
//   Por linea: { texto: '...', esperaAuto: 3000 } fija su espera en ms; { texto: '...', autoAvanzar: false } nunca pasa sola.
//   Nunca avanza solo mientras hay respuestas por elegir o el historial esta abierto.
//   En codigo: dialogos.establecerAutoAvance(true / false) y dialogos.alternarAutoAvance().
// Nibel: Saltar: el boton SALTAR (o teclaSaltar, por ejemplo teclaSaltar: 'S') se salta lo que queda de la conversacion.
//   - Se detiene en la proxima linea que tenga respuestas (para que el jugador elija) o puedeSaltar: false; si no hay, cierra el dialogo.
//   - Por defecto las lineas saltadas NO ejecutan su alMostrar. Con saltarEjecutaEventos: true si se ejecutan, en orden.
//   - Una linea con puedeSaltar: false es de ver si o si: el boton se apaga en ella. Con puedeSaltar: false al crear el motor, nunca se salta.
//   - En codigo: dialogos.saltar().
// Nibel: Historial: el boton HISTORIAL (o la tecla H) abre un panel con lo que ya se dijo, y las respuestas elegidas.
//   Se desplaza con los botones de las flechas, la rueda del raton o las flechas ARRIBA/ABAJO. ESC, H, ENTER o ESPACIO lo cierran.
//   historialMaximo: 100 (cuantas entradas guarda). Se borra al empezar una conversacion nueva, salvo con mantenerHistorial: true.
//   En codigo: dialogos.abrirHistorial(), cerrarHistorial(), obtenerHistorial(), limpiarHistorial().
// Nibel: Los botones HISTORIAL / AUTO / SALTAR salen abajo a la izquierda dentro de la caja. Se pueden quitar uno por uno:
//   botonHistorial: false, botonAuto: false, botonSaltar: false (las teclas siguen funcionando).
//   estiloBotones: { ubicacion: 'dentro' | 'arriba', lado: 'izquierda' | 'derecha', desplazamientoX, desplazamientoY, colores... }
//   estiloHistorial: { colorNombre, colorTexto, tamanoTexto, ... }  (mira DIALOGOS_BOTONES_POR_DEFECTO y DIALOGOS_HISTORIAL_POR_DEFECTO)
// Nibel: Retratos opcionales: carga la imagen en tu preload y ponle "retrato" a la linea:
//   this.load.image('retratoRiko', 'retrato_generico.png');
//   { nombre: 'Riko', texto: 'Hola', retrato: 'retratoRiko' }
// Nibel: Tambien puedes cambiar la posicion solo en esa linea:
//   { nombre: 'Riko', texto: 'Hola', retrato: { clave: 'retratoRiko', lado: 'izquierda', desplazamientoY: -10 } }
// Nibel: O asignar un retrato fijo por nombre al crear el motor y ya no repetirlo en cada linea:
//   new MotorDialogos(this, { retratos: { Riko: 'retratoRiko' } });

const DIALOGOS_PROFUNDIDAD = 10000;
const DIALOGOS_TIEMPO_BLOQUEO_MS = 150;
const DIALOGOS_ESPACIO_ENTRE_LINEAS = 6;

// Nibel: Signos que provocan una pausa corta (coma) o larga (punto). Los "cierres" son comillas y
// parentesis que pueden ir pegados despues del signo, como en: "Hola."
const DIALOGOS_SIGNOS_PAUSA_CORTA = ',;:';
const DIALOGOS_SIGNOS_PAUSA_LARGA = '.!?…';
const DIALOGOS_SIGNOS_CIERRE = '"\')]»”’';

// Nibel: Aspecto y posicion de los botones de respuesta. Aparecen apilados arriba de la caja.
const DIALOGOS_RESPUESTAS_POR_DEFECTO = {
    // Nibel: 'izquierda', 'centro' o 'derecha'. Por defecto izquierda para no chocar con el retrato.
    lado: 'izquierda',
    separacionLado: 24,
    anchoBoton: 320,
    altoBoton: 64,
    separacionBotones: 12,
    // Nibel: Distancia entre el boton de abajo y el borde superior de la caja.
    distanciaCaja: 64,
    // Nibel: Ajuste fino. X positivo va a la derecha, Y negativo sube.
    desplazamientoX: 0,
    desplazamientoY: 0,
    colorFondo: 0x101820,
    colorFondoResaltado: 0xffd166,
    colorBorde: 0xffffff,
    colorTexto: '#ffffff',
    colorTextoResaltado: '#101820',
    tamanoTexto: 26
};

// Nibel: Botones pequenos de la caja (HISTORIAL, AUTO y SALTAR).
const DIALOGOS_BOTONES_POR_DEFECTO = {
    textoHistorial: 'Historial',
    textoAuto: 'Auto',
    textoSaltar: 'Saltar',
    // Nibel: 'dentro' los pone abajo dentro de la caja; 'arriba' los pone justo encima del borde de la caja.
    ubicacion: 'dentro',
    // Nibel: 'izquierda' o 'derecha'.
    lado: 'izquierda',
    separacionLado: 20,
    separacionBotones: 8,
    // Nibel: Ajuste fino. X positivo va a la derecha, Y negativo sube.
    desplazamientoX: 0,
    desplazamientoY: 0,
    altoBoton: 34,
    anchoMinimo: 72,
    tamanoTexto: 18,
    colorFondo: 0x1d2b3a,
    colorFondoActivo: 0xffd166,
    colorBorde: 0xffffff,
    colorTexto: '#ffffff',
    colorTextoActivo: '#101820',
    // Nibel: Opacidad de un boton apagado (por ejemplo SALTAR mientras hay respuestas).
    alfaApagado: 0.35
};

// Nibel: Panel del historial.
const DIALOGOS_HISTORIAL_POR_DEFECTO = {
    titulo: 'Historial',
    textoVacio: 'Todavia no hay nada.',
    textoCerrar: 'Cerrar',
    margen: 24,
    margenVertical: 60,
    relleno: 24,
    colorAtenuado: 0x000000,
    opacidadAtenuado: 0.65,
    colorPanel: 0x101820,
    opacidadPanel: 0.97,
    colorBorde: 0xffffff,
    colorTitulo: '#ffd166',
    colorNombre: '#ffd166',
    colorTexto: '#ffffff',
    colorNarracion: '#c9d1d9',
    colorRespuesta: '#9ad1ff',
    tamanoTitulo: 30,
    tamanoNombre: 22,
    tamanoTexto: 24,
    separacionEntradas: 16
};

// Nibel: Posicion y tamano por defecto del retrato. La imagen se ancla por el centro de su borde de abajo,
// asi que "desplazamientoY: 0" la deja pegada justo encima de la caja.
const DIALOGOS_RETRATO_POR_DEFECTO = {
    // Nibel: 'izquierda', 'centro' o 'derecha'.
    lado: 'derecha',
    // Nibel: Distancia en pixeles entre el borde de la caja y la imagen (solo izquierda y derecha).
    separacionLado: 40,
    // Nibel: Ajuste fino. X positivo mueve a la derecha, Y positivo mueve hacia abajo (negativo sube).
    desplazamientoX: 0,
    desplazamientoY: 0,
    // Nibel: Multiplica el tamano final de la imagen.
    escala: 1,
    // Nibel: Si la imagen es mas alta que esto se achica sola. Ponlo en null para usar su tamano real.
    alturaMaxima: 360,
    // Nibel: true para voltear la imagen de izquierda a derecha.
    estaVolteado: false,
    // Nibel: Como aparece el retrato: 'fade' (se desvanece), 'deslizar' (entra desde su lado) o 'ninguna'.
    entrada: 'fade',
    duracionEntrada: 220,
    // Nibel: Cuantos pixeles recorre al deslizar (solo con entrada: 'deslizar').
    distanciaDeslizar: 80,
    // Nibel: Milisegundos que tarda en desvanecerse cuando sale. Con 0 desaparece de golpe.
    duracionSalida: 150,
    // Nibel: Rebote suave del retrato de quien habla, mientras se escribe el texto.
    rebote: true,
    alturaRebote: 6,
    // Nibel: Milisegundos que tarda en subir (y otros tantos en bajar). Mas alto = mas lento.
    duracionRebote: 140,
    // Nibel: Expresion de la linea y el catalogo de expresiones del personaje (ver la explicacion de arriba).
    expresion: null,
    expresiones: {}
};

class MotorDialogos {
    constructor(escena, opciones = {}) {
        this.escena = escena;

        // Nibel: Aqui van los colores, tamanos y fuentes. Todo se puede cambiar al crear el motor.
        this.opciones = Object.assign({
            colorCaja: 0x101820,
            opacidadCaja: 0.92,
            colorBorde: 0xffffff,
            colorNombreFondo: 0xffffff,
            colorNombreTexto: '#101820',
            colorTexto: '#ffffff',
            fuente: 'Arial, sans-serif',
            tamanoTexto: 28,
            tamanoNombre: 26,
            margen: 24,
            altoCaja: 220,
            relleno: 24,
            // Nibel: Milisegundos entre letra y letra. Con 0 el texto sale de golpe.
            velocidadEscritura: 35,
            // Nibel: Nombre del audio cargado en la escena. Si es null no suena nada.
            sonidoTecleo: null,
            volumenTecleo: 0.5,
            // Nibel: Suena cada tantas letras (1 = en todas). Con 2 o 3 se oye menos pesado.
            cadaCuantasLetrasSuena: 2,
            // Nibel: Interpretar las etiquetas [color], [pausa] y [vel]. Con false el texto sale tal cual lo escribes.
            tieneEtiquetas: true,
            // Nibel: Reemplazar {nombre} por el valor de la variable. Con false el texto sale tal cual lo escribes.
            tieneVariables: true,
            // Nibel: Variables disponibles en el texto. Pasa tu propio objeto para que el motor lo lea en vivo.
            variables: {},
            // Nibel: Pausas naturales al hablar. Pon false para que el texto salga parejo.
            tienePausasNaturales: true,
            // Nibel: Milisegundos extra de espera despues de una coma (tambien ; y :).
            pausaComaMs: 160,
            // Nibel: Milisegundos extra de espera despues de un punto (tambien ! ? y ...).
            pausaPuntoMs: 340,
            // Nibel: Retrato por nombre de personaje, por ejemplo { Riko: 'retratoRiko' }.
            retratos: {},
            // Nibel: Voz por nombre de personaje, por ejemplo { Riko: { detune: 200 }, Dia: { detune: -400 } }.
            voces: {},
            // Nibel: true para mantener en pantalla a quien no habla (atenuado). Cada personaje necesita su propio "lado".
            retratosSimultaneos: false,
            // Nibel: Opacidad (0 a 1) del retrato de quien no esta hablando.
            alfaRetratoInactivo: 0.5,
            // Nibel: Animacion de la caja al abrir y cerrar: 'deslizar', 'fade' o 'ninguna'.
            animacionCaja: 'deslizar',
            duracionEntradaCaja: 250,
            duracionSalidaCaja: 200,
            distanciaDeslizarCaja: 80,
            // Nibel: true para que el dialogo pase solo. Espera = esperaAutoMs + esperaAutoPorLetraMs por cada letra.
            autoAvance: false,
            esperaAutoMs: 900,
            esperaAutoPorLetraMs: 25,
            // Nibel: Botones de la caja. Con false se quita el boton (la tecla, si hay, sigue funcionando).
            botonHistorial: true,
            botonAuto: true,
            botonSaltar: true,
            // Nibel: Teclas (nombre de tecla de Phaser) o null para no usar tecla. No bloquean la tecla para el resto del juego.
            teclaAuto: 'A',
            teclaHistorial: 'H',
            teclaSaltar: null,
            // Nibel: Con false no se puede saltar nunca (una linea tambien puede traer puedeSaltar: false).
            puedeSaltar: true,
            // Nibel: Con true, al saltar se ejecuta el alMostrar de las lineas que se saltan.
            saltarEjecutaEventos: false,
            // Nibel: Cuantas entradas guarda el historial, y si se conserva al empezar una conversacion nueva.
            historialMaximo: 100,
            mantenerHistorial: false,
            // Nibel: Clave (o lista de claves) de JSON ya cargados con this.load.json que traen conversaciones por id.
            dialogosJson: null,
            // Nibel: Funciones a las que el JSON puede llamar por nombre, por ejemplo { temblor: () => ... }.
            eventos: {}
        }, opciones);

        // Nibel: Mezclo lo que cambies del retrato con los valores por defecto para no perder los demas.
        this.opciones.retrato = Object.assign({}, DIALOGOS_RETRATO_POR_DEFECTO, opciones.retrato);
        this.opciones.estiloRespuestas = Object.assign({}, DIALOGOS_RESPUESTAS_POR_DEFECTO, opciones.estiloRespuestas);
        this.opciones.estiloBotones = Object.assign({}, DIALOGOS_BOTONES_POR_DEFECTO, opciones.estiloBotones);
        this.opciones.estiloHistorial = Object.assign({}, DIALOGOS_HISTORIAL_POR_DEFECTO, opciones.estiloHistorial);

        // Nibel: Es el mismo objeto que pasaste (no una copia), asi ves tus cambios al mostrar cada linea.
        this.variables = this.opciones.variables || {};
        this.variablesAvisadas = new Set();

        // Nibel: Conversaciones por id (vienen de JSON o de registrar) y eventos que se llaman por nombre.
        this.conversaciones = {};
        this.eventos = Object.assign({}, this.opciones.eventos);

        // Nibel: Retratos en pantalla, uno por lado. "retratoHablante" es el de la linea actual (o null).
        this.retratosActivos = { izquierda: null, centro: null, derecha: null };
        this.retratosSaliendo = new Set();
        this.retratoHablante = null;

        this.listaDialogos = [];
        this.indiceActual = 0;
        this.alTerminar = null;
        this.estaActivo = false;
        this.momentoApertura = 0;

        // Nibel: Datos del efecto de maquina de escribir.
        this.estaEscribiendo = false;
        this.textoPlano = '';
        this.caracteres = [];
        this.tramosTexto = [];
        this.comandos = [];
        this.siguienteComando = 0;
        this.velocidadActual = 0;
        this.letrasMostradas = 0;
        this.contadorSonido = 0;
        this.vozActual = this.resolverVoz({});
        this.eventoEscritura = null;

        // Nibel: Datos de los botones de respuesta.
        this.estaMostrandoRespuestas = false;
        this.respuestasActuales = [];
        this.botonesRespuestas = [];
        this.respuestaResaltada = 0;

        // Nibel: Auto-avance, historial y letras con efecto (temblor / onda).
        this.autoAvanceActivo = !!this.opciones.autoAvance;
        this.eventoAuto = null;
        this.historial = [];
        this.estaHistorialAbierto = false;
        this.panelHistorial = null;
        this.finHistorial = 0;
        this.inicioHistorial = 0;
        this.botones = {};
        this.teclasExtra = [];
        this.letrasEfecto = [];
        this.ultimoTemblor = 0;

        this.construirElementos();
        this.configurarEntradas();
        this.contenedor.setVisible(false);

        // Nibel: Cada cuadro muevo el rebote y la atenuacion de los retratos.
        this.escena.events.on('update', this.alActualizar, this);

        if (this.opciones.dialogosJson) {
            [].concat(this.opciones.dialogosJson).forEach(clave => this.cargarDesdeCache(clave));
        }
    }

    // Nibel: Arma la caja, la etiqueta del nombre y los textos una sola vez.
    construirElementos() {
        const ancho = this.escena.scale.width;
        const alto = this.escena.scale.height;
        const o = this.opciones;

        this.anchoCaja = ancho - o.margen * 2;
        this.posicionX = o.margen;
        this.posicionY = alto - o.altoCaja - o.margen;

        this.fondoCaja = this.escena.add.graphics();
        this.fondoNombre = this.escena.add.graphics();

        this.textoNombre = this.escena.add.text(0, 0, '', {
            fontFamily: o.fuente,
            fontSize: o.tamanoNombre + 'px',
            fontStyle: 'bold',
            color: o.colorNombreTexto
        });

        this.textoDialogo = this.escena.add.text(
            this.posicionX + o.relleno,
            this.posicionY + o.relleno + 8,
            '',
            {
                fontFamily: o.fuente,
                fontSize: o.tamanoTexto + 'px',
                color: o.colorTexto,
                wordWrap: { width: this.anchoCaja - o.relleno * 2 },
                lineSpacing: DIALOGOS_ESPACIO_ENTRE_LINEAS
            }
        );
        // Nibel: Este texto ya no se ve: solo lo uso para medir y para partir el texto en renglones.
        this.textoDialogo.setVisible(false);

        // Nibel: Aqui se dibujan los tramos de texto (uno por cada color seguido en cada renglon).
        this.contenedorTexto = this.escena.add.container(0, 0);

        this.textoAvance = this.escena.add.text(
            this.posicionX + this.anchoCaja - o.relleno,
            this.posicionY + o.altoCaja - o.relleno / 2,
            'v',
            { fontFamily: o.fuente, fontSize: '24px', color: o.colorTexto }
        ).setOrigin(1, 1);

        // Nibel: Un parpadeo suave para que se note que se puede seguir tocando.
        this.escena.tweens.add({
            targets: this.textoAvance,
            alpha: 0.2,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        // Nibel: Los retratos se crean aparte (uno por personaje) con profundidad justo debajo de la caja.
        this.bordeRetratoIzquierdo = 0;

        this.contenedor = this.escena.add.container(0, 0, [
            this.fondoCaja,
            this.fondoNombre,
            this.textoNombre,
            this.contenedorTexto,
            this.textoAvance
        ]);
        this.contenedor.setScrollFactor(0);
        this.contenedor.setDepth(DIALOGOS_PROFUNDIDAD);

        this.dibujarCaja();
        this.construirBotones();
    }

    // Nibel: Crea un boton chico (fondo + texto) dentro de "padre". Devuelve { fondo, texto, ancho }.
    crearBotonMotor(padre, etiqueta, x, y, estilo, alPulsar) {
        const texto = this.escena.add.text(0, 0, etiqueta, {
            fontFamily: this.opciones.fuente,
            fontSize: estilo.tamanoTexto + 'px',
            fontStyle: 'bold',
            color: estilo.colorTexto
        }).setOrigin(0.5);

        const ancho = Math.max(estilo.anchoMinimo, Math.ceil(texto.width) + 28);
        const fondo = this.escena.add.rectangle(x, y, ancho, estilo.altoBoton, estilo.colorFondo)
            .setOrigin(0, 0)
            .setStrokeStyle(2, estilo.colorBorde)
            .setInteractive({ useHandCursor: true });
        texto.setPosition(x + ancho / 2, y + estilo.altoBoton / 2);

        // Nibel: Esta marca sirve para que el toque en un boton no avance tambien la linea.
        fondo.esBotonMotor = true;
        fondo.on('pointerdown', () => {
            this.momentoApertura = this.escena.time.now;
            alPulsar();
        });

        padre.add([fondo, texto]);
        return { fondo, texto, ancho };
    }

    // Nibel: Arma la fila de botones (HISTORIAL, AUTO, SALTAR) segun las opciones y estiloBotones.
    construirBotones() {
        const o = this.opciones;
        const e = o.estiloBotones;
        const definiciones = [];
        if (o.botonHistorial) definiciones.push(['historial', e.textoHistorial, () => this.abrirHistorial()]);
        if (o.botonAuto) definiciones.push(['auto', e.textoAuto, () => this.alternarAutoAvance()]);
        if (o.botonSaltar) definiciones.push(['saltar', e.textoSaltar, () => this.saltar()]);
        if (definiciones.length === 0) return;

        const y = (e.ubicacion === 'arriba'
            ? this.posicionY - e.altoBoton - 10
            : this.posicionY + o.altoCaja - e.altoBoton - 12) + e.desplazamientoY;

        // Nibel: Primero los creo para saber cuanto mide cada uno, y despues los acomodo en fila.
        const creados = definiciones.map(([nombre, etiqueta, accion]) => {
            const boton = this.crearBotonMotor(this.contenedor, etiqueta, 0, y, e, accion);
            this.botones[nombre] = boton;
            return boton;
        });

        const total = creados.reduce((suma, b) => suma + b.ancho, 0) + e.separacionBotones * (creados.length - 1);
        // Nibel: Dentro de la caja y a la derecha dejo sitio para la flechita de avanzar.
        const reserva = e.ubicacion === 'arriba' ? 0 : 40;
        let x = (e.lado === 'derecha'
            ? this.posicionX + this.anchoCaja - e.separacionLado - reserva - total
            : this.posicionX + e.separacionLado) + e.desplazamientoX;

        creados.forEach(boton => {
            boton.fondo.setPosition(x, y);
            boton.texto.setPosition(x + boton.ancho / 2, y + e.altoBoton / 2);
            x += boton.ancho + e.separacionBotones;
        });

        this.actualizarBotones();
    }

    // Nibel: Pone cada boton en su estado: AUTO resaltado si esta activo, SALTAR apagado si ahora no se puede saltar.
    actualizarBotones() {
        const e = this.opciones.estiloBotones;

        if (this.botones.auto) {
            const activo = this.autoAvanceActivo;
            this.botones.auto.fondo.setFillStyle(activo ? e.colorFondoActivo : e.colorFondo);
            this.botones.auto.texto.setColor(activo ? e.colorTextoActivo : e.colorTexto);
        }

        if (this.botones.saltar) {
            const puede = this.puedeSaltarAhora();
            const alfa = puede ? 1 : e.alfaApagado;
            this.botones.saltar.fondo.setAlpha(alfa);
            this.botones.saltar.texto.setAlpha(alfa);
            if (this.botones.saltar.fondo.input) this.botones.saltar.fondo.input.enabled = puede;
        }
    }

    dibujarCaja() {
        const o = this.opciones;
        this.fondoCaja.clear();
        this.fondoCaja.fillStyle(o.colorCaja, o.opacidadCaja);
        this.fondoCaja.fillRoundedRect(this.posicionX, this.posicionY, this.anchoCaja, o.altoCaja, 16);
        this.fondoCaja.lineStyle(4, o.colorBorde, 1);
        this.fondoCaja.strokeRoundedRect(this.posicionX, this.posicionY, this.anchoCaja, o.altoCaja, 16);
    }

    // Nibel: La etiqueta del nombre se ajusta al largo del nombre y se pega arriba a la izquierda de la caja.
    dibujarEtiquetaNombre(nombre) {
        const o = this.opciones;
        this.fondoNombre.clear();

        if (!nombre) {
            this.textoNombre.setVisible(false);
            return;
        }

        this.textoNombre.setText(this.sustituirVariables(nombre));
        this.textoNombre.setVisible(true);

        const anchoEtiqueta = this.textoNombre.width + 32;
        const altoEtiqueta = this.textoNombre.height + 16;
        // Nibel: Si el retrato esta a la izquierda, la etiqueta se corre para no taparlo.
        const x = Math.max(this.posicionX + 20, this.bordeRetratoIzquierdo);
        const y = this.posicionY - altoEtiqueta + 6;

        this.fondoNombre.fillStyle(o.colorNombreFondo, 1);
        this.fondoNombre.fillRoundedRect(x, y, anchoEtiqueta, altoEtiqueta, 10);
        this.textoNombre.setPosition(x + 16, y + 8);
    }

    configurarEntradas() {
        this.escena.input.on('pointerdown', this.alPresionar, this);
        this.escena.input.on('wheel', this.alRodarRueda, this);

        if (this.escena.input.keyboard) {
            // Nibel: Teclas extra (auto, historial, saltar y ESC). El "false" evita que Phaser bloquee la tecla para el resto del juego.
            const o = this.opciones;
            const agregarTecla = (nombre, funcion) => {
                if (!nombre) return;
                const tecla = this.escena.input.keyboard.addKey(nombre, false);
                tecla.on('down', funcion, this);
                this.teclasExtra.push({ tecla, funcion });
            };
            agregarTecla(o.teclaAuto, this.alTeclaAuto);
            agregarTecla(o.teclaHistorial, this.alTeclaHistorial);
            agregarTecla(o.teclaSaltar, this.alTeclaSaltar);
            agregarTecla('ESC', this.alTeclaEscape);

            this.teclaEspacio = this.escena.input.keyboard.addKey('SPACE');
            this.teclaEnter = this.escena.input.keyboard.addKey('ENTER');
            this.teclaArriba = this.escena.input.keyboard.addKey('UP');
            this.teclaAbajo = this.escena.input.keyboard.addKey('DOWN');
            this.teclaEspacio.on('down', this.alPresionarTecla, this);
            this.teclaEnter.on('down', this.alPresionarTecla, this);
            this.teclaArriba.on('down', this.alMoverResaltadoArriba, this);
            this.teclaAbajo.on('down', this.alMoverResaltadoAbajo, this);
        }
    }

    // Nibel: Con respuestas en pantalla, ENTER o ESPACIO confirman la resaltada; si no, avanzan el texto.
    alPresionarTecla() {
        // Nibel: Con el historial abierto, ENTER y ESPACIO solo lo cierran.
        if (this.estaHistorialAbierto) {
            if (this.estaActivo) this.cerrarHistorial();
            return;
        }
        if (this.estaMostrandoRespuestas) {
            this.elegirRespuesta(this.respuestaResaltada);
            return;
        }
        this.alPresionar();
    }

    alMoverResaltadoArriba() {
        if (this.estaHistorialAbierto) { this.desplazarHistorial(-1); return; }
        this.moverResaltado(-1);
    }

    alMoverResaltadoAbajo() {
        if (this.estaHistorialAbierto) { this.desplazarHistorial(1); return; }
        this.moverResaltado(1);
    }

    alTeclaAuto() { if (this.estaActivo) this.alternarAutoAvance(); }

    alTeclaHistorial() {
        if (!this.estaActivo) return;
        if (this.estaHistorialAbierto) this.cerrarHistorial(); else this.abrirHistorial();
    }

    alTeclaSaltar() { this.saltar(); }

    alTeclaEscape() { if (this.estaHistorialAbierto) this.cerrarHistorial(); }

    alRodarRueda(puntero, sobre, dx, dy) {
        if (this.estaHistorialAbierto && dy) this.desplazarHistorial(dy > 0 ? 1 : -1);
    }

    // Nibel: "sobre" son los objetos bajo el dedo. Si uno es un boton del motor (HISTORIAL, AUTO, SALTAR...), ese
    // toque era para el boton y no debe avanzar la linea.
    alPresionar(puntero, sobre) {
        if (!this.estaActivo) return;
        if (sobre && sobre.some(objeto => objeto && objeto.esBotonMotor)) return;

        // Nibel: Con el historial abierto el toque no avanza el dialogo.
        if (this.estaHistorialAbierto) return;

        // Nibel: Mientras hay respuestas, tocar el fondo no avanza: hay que elegir una.
        if (this.estaMostrandoRespuestas) return;

        // Nibel: Ignoro el toque que abrio el dialogo para que no salte la primera linea.
        if (this.escena.time.now - this.momentoApertura < DIALOGOS_TIEMPO_BLOQUEO_MS) return;

        // Nibel: Si todavia esta tecleando, el toque solo completa el texto.
        if (this.estaEscribiendo) {
            this.completarEscritura();
            return;
        }

        this.siguiente();
    }

    // Nibel: Pone o cambia una variable. La ruta admite puntos para objetos anidados: 'jugador.monedas'.
    establecerVariable(ruta, valor) {
        const partes = String(ruta).split('.');
        let actual = this.variables;
        for (let i = 0; i < partes.length - 1; i++) {
            if (actual[partes[i]] === null || typeof actual[partes[i]] !== 'object') actual[partes[i]] = {};
            actual = actual[partes[i]];
        }
        actual[partes[partes.length - 1]] = valor;
    }

    // Nibel: Pone varias variables de una vez: { jugador: 'Ana', monedas: 12 }.
    establecerVariables(datos) {
        Object.keys(datos || {}).forEach(nombre => this.establecerVariable(nombre, datos[nombre]));
    }

    // Nibel: Devuelve el valor de una variable (si es una funcion, la llama) o undefined si no existe.
    obtenerVariable(ruta) {
        let actual = this.variables;
        const partes = String(ruta).split('.');

        for (const parte of partes) {
            if (actual === null || typeof actual !== 'object' || !(parte in actual)) return undefined;
            // Nibel: Evito que {toString} o {constructor} lleguen a funciones internas de JavaScript.
            if (!Object.prototype.hasOwnProperty.call(actual, parte) && parte in Object.prototype) return undefined;
            actual = actual[parte];
        }

        if (typeof actual === 'function') {
            try {
                actual = actual();
            } catch (error) {
                console.error('MotorDialogos: error al leer la variable "' + ruta + '"', error);
                return undefined;
            }
        }
        return actual;
    }

    // Nibel: Reemplaza cada {variable} del texto por su valor. {{ y }} salen como { y } literales.
    sustituirVariables(texto) {
        if (!this.opciones.tieneVariables || typeof texto !== 'string') return texto;
        if (texto.indexOf('{') === -1 && texto.indexOf('}') === -1) return texto;

        return texto.replace(/\{\{|\}\}|\{([^{}\s]+)\}/g, (coincidencia, ruta) => {
            if (coincidencia === '{{') return '{';
            if (coincidencia === '}}') return '}';

            const valor = this.obtenerVariable(ruta);
            if (valor === undefined || valor === null) {
                if (!this.variablesAvisadas.has(ruta)) {
                    this.variablesAvisadas.add(ruta);
                    console.warn('MotorDialogos: la variable "' + ruta + '" no existe, se deja el texto tal cual');
                }
                return coincidencia;
            }
            return String(valor);
        });
    }

    // Nibel: Suma conversaciones al motor. "datos" es un objeto { id: conversacion }, donde cada conversacion es una
    // lista de lineas, o un objeto { lineas: [...], alTerminar: 'nombreDeEvento' }. Si el id ya existe se reemplaza.
    registrar(datos) {
        if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
            console.warn('MotorDialogos: registrar espera un objeto del tipo { id: [lineas] }');
            return;
        }
        Object.assign(this.conversaciones, datos);
    }

    // Nibel: Lee un JSON que ya cargaste con this.load.json('clave', 'archivo.json') y registra sus conversaciones.
    cargarDesdeCache(clave) {
        if (!this.escena.cache.json.exists(clave)) {
            console.warn('MotorDialogos: el JSON "' + clave + '" no esta cargado (revisa this.load.json en preload)');
            return;
        }
        this.registrar(this.escena.cache.json.get(clave));
    }

    // Nibel: Registra funciones a las que el JSON puede llamar por nombre: { temblor: (linea, motor, ...) => ... }.
    registrarEventos(eventos) {
        Object.assign(this.eventos, eventos);
    }

    existeConversacion(id) {
        return Object.prototype.hasOwnProperty.call(this.conversaciones, id);
    }

    // Nibel: Arranca una conversacion registrada. Devuelve false (y avisa en consola) si el id no existe.
    iniciar(id, alTerminar = null) {
        const conversacion = this.obtenerConversacion(id);
        if (!conversacion || conversacion.lineas.length === 0) return false;

        // Nibel: Primero corre el alTerminar que trae el JSON (por nombre) y despues el que pasas en codigo.
        const alFinal = () => {
            this.ejecutarEvento(conversacion.alTerminar, [this], 'alTerminar de "' + id + '"');
            if (alTerminar) alTerminar();
        };

        this.mostrar(conversacion.lineas, alFinal);
        return true;
    }

    // Nibel: Busca un id y lo normaliza a { lineas, alTerminar }. Acepta lista, objeto con "lineas" o una sola linea.
    obtenerConversacion(id) {
        if (!this.existeConversacion(id)) {
            console.warn('MotorDialogos: no existe la conversacion "' + id + '"');
            return null;
        }

        const dato = this.conversaciones[id];
        if (Array.isArray(dato)) return { lineas: dato, alTerminar: null };
        if (dato && typeof dato === 'object') {
            if (Array.isArray(dato.lineas)) return { lineas: dato.lineas, alTerminar: dato.alTerminar || null };
            return { lineas: [dato], alTerminar: null };
        }

        console.warn('MotorDialogos: la conversacion "' + id + '" no tiene un formato valido');
        return null;
    }

    // Nibel: Convierte lo que pongas en "dialogos" de una respuesta (id, lista u objeto) en una lista de lineas.
    obtenerLineas(dato) {
        if (typeof dato === 'string') {
            const conversacion = this.obtenerConversacion(dato);
            return conversacion ? conversacion.lineas : null;
        }
        if (Array.isArray(dato)) return dato;
        if (dato && typeof dato === 'object') return Array.isArray(dato.lineas) ? dato.lineas : [dato];
        return null;
    }

    // Nibel: Ejecuta un evento que puede ser una funcion, un nombre registrado ('temblor') o un nombre con argumentos
    // (['temblor', 400, 0.012]). Los argumentos del JSON van despues de los normales. Un error aqui no traba el dialogo.
    ejecutarEvento(dato, argumentos, descripcion) {
        if (!dato) return;

        let funcion = dato;
        let extra = [];
        if (Array.isArray(dato)) {
            funcion = dato[0];
            extra = dato.slice(1);
        }

        if (typeof funcion === 'string') {
            const nombre = funcion;
            funcion = this.eventos[nombre];
            if (typeof funcion !== 'function') {
                console.warn('MotorDialogos: el evento "' + nombre + '" no esta registrado (usa eventos o registrarEventos)');
                return;
            }
        }
        if (typeof funcion !== 'function') return;

        try {
            funcion(...argumentos, ...extra);
        } catch (error) {
            console.error('MotorDialogos: error en ' + descripcion, error);
        }
    }

    // Nibel: Recibe una lista de { nombre, texto }. Tambien acepta un solo objeto.
    mostrar(dialogos, alTerminar = null) {
        this.listaDialogos = Array.isArray(dialogos) ? dialogos : [dialogos];
        if (this.listaDialogos.length === 0) return;

        this.indiceActual = 0;
        this.alTerminar = alTerminar;
        this.estaActivo = true;
        this.momentoApertura = this.escena.time.now;

        if (!this.opciones.mantenerHistorial) this.limpiarHistorial();
        this.cancelarAuto();
        this.animarEntradaCaja();
        this.mostrarLineaActual();
    }

    mostrarLineaActual() {
        const linea = this.listaDialogos[this.indiceActual];
        this.cancelarAuto();
        this.limpiarRespuestas();
        this.mostrarRetrato(linea);
        this.dibujarEtiquetaNombre(linea.nombre || '');
        this.vozActual = this.resolverVoz(linea);
        this.iniciarEscritura(linea.texto || '');
        // Nibel: Ya con el texto armado (sin etiquetas y con las variables puestas) lo guardo en el historial.
        this.registrarEnHistorial(linea.nombre || '', this.textoPlano, 'linea');
        this.actualizarBotones();
        // Nibel: Lo ultimo: asi, si el evento cierra el dialogo o abre otro, no se pisa con lo de esta linea.
        this.dispararEventoLinea(linea);
    }

    // Nibel: Junta los ajustes de voz de una linea. Prioridad: lo de la linea, luego la voz del personaje,
    // luego los valores generales del motor. Con "voz: false" en la linea no suena nada.
    resolverVoz(linea) {
        const o = this.opciones;
        const voz = {
            sonido: o.sonidoTecleo,
            volumen: o.volumenTecleo,
            detune: 0,
            variacion: 0,
            cadaCuantasLetrasSuena: o.cadaCuantasLetrasSuena
        };

        Object.assign(voz, linea.nombre ? o.voces[linea.nombre] : null);

        if (linea.voz === false) {
            voz.sonido = null;
        } else if (linea.voz && typeof linea.voz === 'object') {
            Object.assign(voz, linea.voz);
        }
        return voz;
    }

    // Nibel: Ejecuta el "alMostrar" de la linea (si existe): funcion directa o nombre registrado.
    dispararEventoLinea(linea) {
        this.ejecutarEvento(linea.alMostrar, [linea, this], 'alMostrar de la linea');
    }

    // Nibel: Elige y coloca el retrato de la linea. Prioridad: lo que traiga la linea, luego lo asignado al nombre
    // en \"retratos\" (puede ser un texto con la clave o un objeto con clave, lado, expresiones...), luego los valores por defecto.
    // Con \"retrato: false\" en la linea no sale retrato aunque el personaje tenga uno asignado.
    mostrarRetrato(linea) {
        const o = this.opciones;
        const config = Object.assign({}, o.retrato);
        let clave = null;

        const aplicar = (dato) => {
            if (typeof dato === 'string') {
                clave = dato;
            } else if (dato && typeof dato === 'object') {
                Object.assign(config, dato);
                if (dato.clave) clave = dato.clave;
            }
        };

        if (linea.retrato !== false) {
            if (linea.nombre) aplicar(o.retratos[linea.nombre]);
            aplicar(linea.retrato);
        }

        if (linea.limpiarRetratos) this.quitarTodosLosRetratos();

        // Nibel: Sin retrato en esta linea (narracion, clave sin cargar...). Con retratos simultaneos los demas
        // se quedan atenuados; si no, se van.
        if (!clave || !this.escena.textures.exists(clave)) {
            this.retratoHablante = null;
            if (!o.retratosSimultaneos) this.quitarTodosLosRetratos();
            this.actualizarBordeRetrato();
            return;
        }

        const lado = config.lado === 'izquierda' || config.lado === 'centro' ? config.lado : 'derecha';
        const identidad = linea.nombre || clave;

        // Nibel: Reviso los retratos que ya estan: el mismo personaje en el mismo lado se reutiliza (sin animar de nuevo);
        // el que ocupaba ese lado, o el mismo personaje en otro lado, se quita; los demas solo se quedan si son simultaneos.
        Object.keys(this.retratosActivos).forEach(ladoActivo => {
            const p = this.retratosActivos[ladoActivo];
            if (!p) return;

            const esElMismoLado = ladoActivo === lado;
            const esElMismoPersonaje = p.identidad === identidad;
            if (esElMismoLado && esElMismoPersonaje) return;

            if (esElMismoLado || esElMismoPersonaje || !o.retratosSimultaneos) this.quitarRetrato(p);
        });

        let retrato = this.retratosActivos[lado];
        const esNuevo = !retrato;
        if (esNuevo) {
            retrato = this.crearRetrato(identidad, lado);
            this.retratosActivos[lado] = retrato;
        }

        const expresion = linea.expresion !== undefined ? linea.expresion : config.expresion;
        this.configurarRetrato(retrato, config, clave, expresion);
        this.retratoHablante = retrato;

        if (esNuevo) this.animarEntradaRetrato(retrato);
        this.actualizarBordeRetrato();
    }

    // Nibel: Un retrato es un contenedor (posicion, entrada y salida) con la imagen dentro (rebote y atenuacion).
    // Asi las animaciones no se pisan entre si.
    crearRetrato(identidad, lado) {
        const imagen = this.escena.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1);
        const contenedor = this.escena.add.container(0, 0, [imagen]);
        contenedor.setScrollFactor(0);
        // Nibel: Un punto debajo de la caja, para que la caja tape los pies del retrato como antes.
        contenedor.setDepth(DIALOGOS_PROFUNDIDAD - 1);

        return {
            identidad,
            lado,
            imagen,
            contenedor,
            config: null,
            xFinal: 0,
            yFinal: 0,
            tiempoRebote: 0,
            estaDestruido: false
        };
    }

    // Nibel: Pone textura (con su expresion), tamano y posicion. Se usa tanto al crear el retrato como al
    // cambiarle la expresion o el ajuste fino en una linea posterior.
    configurarRetrato(retrato, config, clave, nombreExpresion) {
        const imagen = retrato.imagen;
        const textura = this.resolverExpresion(config, clave, nombreExpresion);

        imagen.setTexture(textura.clave, textura.frame);
        imagen.setFlipX(config.estaVolteado);
        if (textura.tinte !== null) {
            imagen.setTint(textura.tinte);
        } else {
            imagen.clearTint();
        }

        let escala = config.escala;
        if (config.alturaMaxima && imagen.height > config.alturaMaxima) {
            escala *= config.alturaMaxima / imagen.height;
        }
        imagen.setScale(escala);

        let x;
        if (retrato.lado === 'izquierda') {
            x = this.posicionX + config.separacionLado + imagen.displayWidth / 2;
        } else if (retrato.lado === 'centro') {
            x = this.posicionX + this.anchoCaja / 2;
        } else {
            x = this.posicionX + this.anchoCaja - config.separacionLado - imagen.displayWidth / 2;
        }

        retrato.config = config;
        retrato.xFinal = x + config.desplazamientoX;
        retrato.yFinal = this.posicionY + config.desplazamientoY;

        // Nibel: Si seguia entrando, lo dejo ya en su sitio: la linea nueva manda.
        this.escena.tweens.killTweensOf(retrato.contenedor);
        retrato.contenedor.setPosition(retrato.xFinal, retrato.yFinal);
        retrato.contenedor.setAlpha(1);
    }

    // Nibel: Busca la expresion en el catalogo del personaje. Cada expresion puede ser el nombre de una imagen, o un
    // objeto { clave, frame, tinte } (todo opcional). Si no existe, se usa el retrato normal.
    resolverExpresion(config, claveBase, nombreExpresion) {
        const resultado = { clave: claveBase, frame: undefined, tinte: null };
        if (!nombreExpresion) return resultado;

        let dato = config.expresiones ? config.expresiones[nombreExpresion] : undefined;
        // Nibel: Si no esta en el catalogo, acepto que el nombre sea directamente una imagen ya cargada.
        if (dato === undefined && this.escena.textures.exists(nombreExpresion)) dato = nombreExpresion;
        if (typeof dato === 'string') dato = { clave: dato };

        if (!dato || typeof dato !== 'object') {
            console.warn('MotorDialogos: la expresion \"' + nombreExpresion + '\" no existe, se usa el retrato normal');
            return resultado;
        }

        if (dato.clave) {
            if (this.escena.textures.exists(dato.clave)) {
                resultado.clave = dato.clave;
            } else {
                console.warn('MotorDialogos: la imagen \"' + dato.clave + '\" de la expresion \"' + nombreExpresion + '\" no esta cargada');
            }
        }
        if (dato.frame !== undefined) resultado.frame = dato.frame;
        resultado.tinte = this.convertirColor(dato.tinte);
        return resultado;
    }

    // Nibel: Acepta el numero de siempre (0xff0000) o texto, que es lo unico que puede traer un JSON ("#ff0000").
    // Devuelve null si no hay color o no se entiende.
    convertirColor(valor) {
        if (typeof valor === 'number') return valor;
        if (typeof valor === 'string') {
            const numero = parseInt(valor.trim().replace(/^#|^0x/i, ''), 16);
            if (!isNaN(numero)) return numero;
        }
        return null;
    }

    // Nibel: Entrada del retrato recien creado: parte de transparente (y desplazado si es \"deslizar\") hacia su sitio.
    animarEntradaRetrato(retrato) {
        const config = retrato.config;
        const duracion = config.duracionEntrada;
        if ((config.entrada !== 'fade' && config.entrada !== 'deslizar') || !(duracion > 0)) return;

        const contenedor = retrato.contenedor;
        contenedor.setAlpha(0);

        if (config.entrada === 'deslizar') {
            const distancia = config.distanciaDeslizar;
            if (retrato.lado === 'izquierda') {
                contenedor.x = retrato.xFinal - distancia;
            } else if (retrato.lado === 'derecha') {
                contenedor.x = retrato.xFinal + distancia;
            } else {
                contenedor.y = retrato.yFinal + distancia;
            }
        }

        this.escena.tweens.add({
            targets: contenedor,
            alpha: 1,
            x: retrato.xFinal,
            y: retrato.yFinal,
            duration: duracion,
            ease: 'Sine.easeOut'
        });
    }

    // Nibel: El retrato sale desvaneciendose (o de golpe si \"inmediato\" o duracionSalida es 0) y despues se destruye.
    quitarRetrato(retrato, inmediato = false) {
        if (this.retratosActivos[retrato.lado] === retrato) this.retratosActivos[retrato.lado] = null;
        if (this.retratoHablante === retrato) this.retratoHablante = null;

        const duracion = retrato.config ? retrato.config.duracionSalida : 0;
        if (inmediato || !(duracion > 0)) {
            this.destruirRetrato(retrato);
            return;
        }

        this.retratosSaliendo.add(retrato);
        this.escena.tweens.killTweensOf(retrato.contenedor);
        this.escena.tweens.add({
            targets: retrato.contenedor,
            alpha: 0,
            duration: duracion,
            onComplete: () => this.destruirRetrato(retrato)
        });
    }

    quitarTodosLosRetratos(inmediato = false) {
        Object.keys(this.retratosActivos).forEach(lado => {
            const retrato = this.retratosActivos[lado];
            if (retrato) this.quitarRetrato(retrato, inmediato);
        });

        // Nibel: Los que ya se estaban desvaneciendo, si es inmediato, tambien se van ahora.
        if (inmediato) this.retratosSaliendo.forEach(retrato => this.destruirRetrato(retrato));
    }

    destruirRetrato(retrato) {
        if (retrato.estaDestruido) return;
        retrato.estaDestruido = true;
        this.retratosSaliendo.delete(retrato);
        this.escena.tweens.killTweensOf(retrato.contenedor);
        retrato.contenedor.destroy();
    }

    // Nibel: Si hay un retrato a la izquierda, la etiqueta del nombre se corre para no taparlo.
    actualizarBordeRetrato() {
        const retrato = this.retratosActivos.izquierda;
        this.bordeRetratoIzquierdo = retrato ? retrato.xFinal + retrato.imagen.displayWidth / 2 + 12 : 0;
    }

    // Nibel: Cada cuadro: el retrato de quien habla rebota mientras se escribe el texto, y los que no hablan se
    // atenuan. Todo se mueve suavemente hacia su valor objetivo, sin tweens que se pisen.
    alActualizar(tiempo, delta) {
        const atenuado = this.opciones.alfaRetratoInactivo;
        const suavizadoAlfa = Math.min(1, delta / 100);
        const suavizadoReposo = Math.min(1, delta / 80);

        Object.keys(this.retratosActivos).forEach(lado => {
            const retrato = this.retratosActivos[lado];
            if (!retrato) return;
            const imagen = retrato.imagen;
            const config = retrato.config;

            const objetivoAlfa = retrato === this.retratoHablante ? 1 : atenuado;
            imagen.alpha += (objetivoAlfa - imagen.alpha) * suavizadoAlfa;
            if (Math.abs(objetivoAlfa - imagen.alpha) < 0.01) imagen.alpha = objetivoAlfa;

            const estaHablando = retrato === this.retratoHablante && this.estaEscribiendo && config.rebote;
            if (estaHablando) {
                const periodo = config.duracionRebote * 2;
                retrato.tiempoRebote = (retrato.tiempoRebote + delta) % periodo;
                const fase = retrato.tiempoRebote / periodo;
                imagen.y = -config.alturaRebote * (0.5 - 0.5 * Math.cos(fase * Math.PI * 2));
            } else {
                retrato.tiempoRebote = 0;
                if (imagen.y !== 0) {
                    imagen.y -= imagen.y * suavizadoReposo;
                    if (Math.abs(imagen.y) < 0.05) imagen.y = 0;
                }
            }
        });

        this.actualizarEfectosTexto(tiempo);
    }

    // Nibel: Mueve las letras con [temblor] y [onda]. El temblor cambia cada 40 ms (a cada cuadro se veria demasiado nervioso).
    actualizarEfectosTexto(tiempo) {
        if (!this.estaActivo || this.letrasEfecto.length === 0) return;

        const hayTemblorNuevo = tiempo - this.ultimoTemblor >= 40;
        if (hayTemblorNuevo) this.ultimoTemblor = tiempo;

        this.letrasEfecto.forEach(letra => {
            if (letra.temblor > 0 && hayTemblorNuevo) {
                letra.dx = (Math.random() * 2 - 1) * letra.temblor;
                letra.dy = (Math.random() * 2 - 1) * letra.temblor;
            }
            let dy = letra.temblor > 0 ? letra.dy : 0;
            if (letra.onda > 0) dy += Math.sin(tiempo / 160 + letra.indice * 0.55) * letra.onda;
            letra.objeto.setPosition(letra.baseX + (letra.temblor > 0 ? letra.dx : 0), letra.baseY + dy);
        });
    }

    // Nibel: ---------- Animacion de la caja ----------

    // Nibel: Devuelve true si la caja se anima al abrir y cerrar (hay modo valido y duracion mayor que 0).
    haySalidaCaja() {
        const o = this.opciones;
        return (o.animacionCaja === 'deslizar' || o.animacionCaja === 'fade') && o.duracionSalidaCaja > 0;
    }

    animarEntradaCaja() {
        const o = this.opciones;
        const contenedor = this.contenedor;
        this.escena.tweens.killTweensOf(contenedor);
        contenedor.setVisible(true);

        const seAnima = (o.animacionCaja === 'deslizar' || o.animacionCaja === 'fade') && o.duracionEntradaCaja > 0;
        if (!seAnima) {
            contenedor.setPosition(0, 0);
            contenedor.setAlpha(1);
            return;
        }

        contenedor.setAlpha(0);
        contenedor.setPosition(0, o.animacionCaja === 'deslizar' ? o.distanciaDeslizarCaja : 0);
        this.escena.tweens.add({
            targets: contenedor,
            alpha: 1,
            y: 0,
            duration: o.duracionEntradaCaja,
            ease: 'Sine.easeOut'
        });
    }

    // Nibel: Devuelve true si empezo una animacion de salida; si no, esconde la caja de golpe y devuelve false.
    animarSalidaCaja() {
        const o = this.opciones;
        const contenedor = this.contenedor;
        this.escena.tweens.killTweensOf(contenedor);

        const esconder = () => {
            contenedor.setVisible(false);
            contenedor.setPosition(0, 0);
            contenedor.setAlpha(1);
        };

        if (!this.haySalidaCaja()) {
            esconder();
            return false;
        }

        this.escena.tweens.add({
            targets: contenedor,
            alpha: 0,
            y: o.animacionCaja === 'deslizar' ? o.distanciaDeslizarCaja : 0,
            duration: o.duracionSalidaCaja,
            ease: 'Sine.easeIn',
            onComplete: () => { if (!this.estaActivo) esconder(); }
        });
        return true;
    }

    // Nibel: ---------- Auto-avance ----------

    cancelarAuto() {
        if (this.eventoAuto) {
            this.eventoAuto.remove(false);
            this.eventoAuto = null;
        }
    }

    // Nibel: Agenda el paso automatico a la siguiente linea. Solo si la linea ya termino de escribirse y no hay
    // respuestas por elegir ni el historial abierto.
    programarAuto() {
        this.cancelarAuto();
        if (!this.autoAvanceActivo || !this.estaActivo || this.estaEscribiendo
            || this.estaMostrandoRespuestas || this.estaHistorialAbierto) return;

        const o = this.opciones;
        const linea = this.listaDialogos[this.indiceActual];
        if (!linea || linea.autoAvanzar === false) return;

        const espera = typeof linea.esperaAuto === 'number'
            ? linea.esperaAuto
            : o.esperaAutoMs + this.textoPlano.length * o.esperaAutoPorLetraMs;

        this.eventoAuto = this.escena.time.delayedCall(espera, () => {
            this.eventoAuto = null;
            if (this.estaActivo && !this.estaHistorialAbierto && !this.estaMostrandoRespuestas) this.siguiente();
        });
    }

    establecerAutoAvance(valor) {
        this.autoAvanceActivo = !!valor;
        this.actualizarBotones();
        if (!this.autoAvanceActivo) {
            this.cancelarAuto();
            return;
        }
        // Nibel: Si la linea ya estaba terminada y esperando, el auto arranca desde ahora.
        this.programarAuto();
    }

    alternarAutoAvance() {
        this.establecerAutoAvance(!this.autoAvanceActivo);
    }

    // Nibel: ---------- Saltar ----------

    tieneRespuestas(linea) {
        return !!linea && Array.isArray(linea.respuestas) && linea.respuestas.length > 0;
    }

    puedeSaltarAhora() {
        if (!this.estaActivo || !this.opciones.puedeSaltar) return false;
        if (this.estaMostrandoRespuestas || this.estaHistorialAbierto) return false;
        const linea = this.listaDialogos[this.indiceActual];
        if (!linea || linea.puedeSaltar === false || this.tieneRespuestas(linea)) return false;
        return true;
    }

    // Nibel: Se salta lo que queda de la conversacion. Para en la proxima linea con respuestas (o con puedeSaltar: false);
    // si no hay ninguna, cierra el dialogo. Las lineas saltadas quedan en el historial.
    saltar() {
        if (!this.puedeSaltarAhora()) return;

        this.cancelarAuto();
        this.detenerEscritura();

        const lista = this.listaDialogos;
        let destino = lista.length;
        for (let i = this.indiceActual + 1; i < lista.length; i++) {
            if (this.tieneRespuestas(lista[i]) || lista[i].puedeSaltar === false) {
                destino = i;
                break;
            }
        }

        for (let i = this.indiceActual + 1; i < destino; i++) {
            const linea = lista[i];
            this.registrarEnHistorial(linea.nombre || '', this.interpretarEtiquetas(String(linea.texto || '')).plano, 'linea');
            if (this.opciones.saltarEjecutaEventos) {
                this.dispararEventoLinea(linea);
                // Nibel: Si el evento cerro el dialogo o abrio otro, ya no sigo con este.
                if (!this.estaActivo || this.listaDialogos !== lista) return;
            }
        }

        if (destino >= lista.length) {
            this.indiceActual = lista.length - 1;
            this.cerrar();
            return;
        }

        this.indiceActual = destino;
        this.mostrarLineaActual();
        // Nibel: Si la linea de destino trae respuestas, las muestro ya, sin esperar a que termine de escribirse.
        if (this.estaEscribiendo && this.tieneRespuestas(lista[destino])) this.completarEscritura();
    }

    // Nibel: ---------- Historial ----------

    // Nibel: Guarda una entrada. tipo 'linea' (lo que se dijo) o 'respuesta' (lo que eligio el jugador).
    registrarEnHistorial(nombre, texto, tipo) {
        texto = String(texto === undefined || texto === null ? '' : texto);
        if (texto === '' && !nombre) return;

        this.historial.push({ tipo, nombre: this.sustituirVariables(nombre || ''), texto });
        const maximo = this.opciones.historialMaximo;
        if (maximo > 0 && this.historial.length > maximo) this.historial.splice(0, this.historial.length - maximo);
    }

    // Nibel: Devuelve una copia del historial: [{ tipo, nombre, texto }].
    obtenerHistorial() {
        return this.historial.map(entrada => Object.assign({}, entrada));
    }

    limpiarHistorial() {
        this.historial = [];
        if (this.estaHistorialAbierto) {
            this.finHistorial = -1;
            this.dibujarHistorial();
        }
    }

    abrirHistorial() {
        if (!this.estaActivo || this.estaHistorialAbierto) return;

        this.estaHistorialAbierto = true;
        this.momentoApertura = this.escena.time.now;
        this.cancelarAuto();
        this.construirPanelHistorial();
        this.finHistorial = this.historial.length - 1;
        this.dibujarHistorial();
        this.actualizarBotones();
    }

    cerrarHistorial() {
        if (!this.estaHistorialAbierto) return;

        this.estaHistorialAbierto = false;
        this.momentoApertura = this.escena.time.now;
        if (this.panelHistorial) {
            this.panelHistorial.contenedor.destroy();
            this.panelHistorial = null;
        }
        this.actualizarBotones();
        // Nibel: Si el auto estaba esperando, sigue desde cero al cerrar (no hace nada si la linea aun se escribe).
        this.programarAuto();
    }

    // Nibel: Arma el panel: fondo atenuado (tocarlo cierra), titulo, zona de entradas y botones de abajo.
    construirPanelHistorial() {
        const h = this.opciones.estiloHistorial;
        const ancho = this.escena.scale.width;
        const alto = this.escena.scale.height;
        const contenedor = this.escena.add.container(0, 0);
        contenedor.setScrollFactor(0);
        contenedor.setDepth(DIALOGOS_PROFUNDIDAD + 20);

        const atenuado = this.escena.add.rectangle(0, 0, ancho, alto, h.colorAtenuado, h.opacidadAtenuado)
            .setOrigin(0, 0)
            .setInteractive();
        atenuado.esBotonMotor = true;
        atenuado.on('pointerdown', () => this.cerrarHistorial());

        const px = h.margen;
        const py = h.margenVertical;
        const anchoPanel = ancho - h.margen * 2;
        const altoPanel = alto - h.margenVertical * 2;

        // Nibel: El panel tambien es interactivo (sin accion) para que tocar dentro de el no cierre el historial.
        const fondo = this.escena.add.rectangle(px, py, anchoPanel, altoPanel, h.colorPanel, h.opacidadPanel)
            .setOrigin(0, 0)
            .setStrokeStyle(4, h.colorBorde)
            .setInteractive();
        fondo.esBotonMotor = true;

        const titulo = this.escena.add.text(px + h.relleno, py + h.relleno, h.titulo, {
            fontFamily: this.opciones.fuente,
            fontSize: h.tamanoTitulo + 'px',
            fontStyle: 'bold',
            color: h.colorTitulo
        });

        contenedor.add([atenuado, fondo, titulo]);

        // Nibel: Fila de abajo: [ARRIBA] [CERRAR] [ABAJO], centrada.
        const estiloBoton = Object.assign({}, this.opciones.estiloBotones, { tamanoTexto: 22, altoBoton: 44, anchoMinimo: 72 });
        const yFila = py + altoPanel - h.relleno - estiloBoton.altoBoton;
        const botonArriba = this.crearBotonMotor(contenedor, '\u25B2', 0, yFila, estiloBoton, () => this.desplazarHistorial(-1));
        const botonCerrar = this.crearBotonMotor(contenedor, h.textoCerrar, 0, yFila, estiloBoton, () => this.cerrarHistorial());
        const botonAbajo = this.crearBotonMotor(contenedor, '\u25BC', 0, yFila, estiloBoton, () => this.desplazarHistorial(1));

        const fila = [botonArriba, botonCerrar, botonAbajo];
        const total = fila.reduce((suma, b) => suma + b.ancho, 0) + estiloBoton.separacionBotones * (fila.length - 1);
        let x = px + (anchoPanel - total) / 2;
        fila.forEach(boton => {
            boton.fondo.setPosition(x, yFila);
            boton.texto.setPosition(x + boton.ancho / 2, yFila + estiloBoton.altoBoton / 2);
            x += boton.ancho + estiloBoton.separacionBotones;
        });

        const areaX = px + h.relleno;
        const areaY = py + h.relleno + titulo.height + 16;
        const areaAncho = anchoPanel - h.relleno * 2;
        const areaAlto = yFila - 16 - areaY;

        const contenedorEntradas = this.escena.add.container(areaX, areaY);
        contenedor.add(contenedorEntradas);

        this.panelHistorial = { contenedor, contenedorEntradas, botonArriba, botonAbajo, areaAncho, areaAlto };
    }

    // Nibel: Crea los textos de una entrada del historial (sin colocarlos aun). Devuelve { objetos, alto }.
    crearBloqueHistorial(entrada, ancho) {
        const h = this.opciones.estiloHistorial;
        const fuente = this.opciones.fuente;
        const objetos = [];
        let y = 0;

        if (entrada.tipo === 'linea' && entrada.nombre) {
            const nombre = this.escena.add.text(0, y, entrada.nombre, {
                fontFamily: fuente, fontSize: h.tamanoNombre + 'px', fontStyle: 'bold', color: h.colorNombre
            });
            objetos.push(nombre);
            y += nombre.height + 2;
        }

        let textoCuerpo = entrada.texto;
        let color = h.colorTexto;
        let estilo = 'normal';
        if (entrada.tipo === 'respuesta') {
            textoCuerpo = '\u2192 ' + entrada.texto;
            color = h.colorRespuesta;
            estilo = 'italic';
        } else if (!entrada.nombre) {
            color = h.colorNarracion;
            estilo = 'italic';
        }

        const cuerpo = this.escena.add.text(0, y, textoCuerpo, {
            fontFamily: fuente,
            fontSize: h.tamanoTexto + 'px',
            fontStyle: estilo,
            color,
            wordWrap: { width: ancho }
        });
        objetos.push(cuerpo);
        y += cuerpo.height;

        return { objetos, alto: y };
    }

    // Nibel: Dibuja las entradas que caben, terminando en "finHistorial" (la ultima visible). Va de abajo hacia arriba
    // hasta llenar el panel, asi nunca se corta una entrada por la mitad.
    dibujarHistorial() {
        const p = this.panelHistorial;
        if (!p) return;
        const h = this.opciones.estiloHistorial;

        p.contenedorEntradas.removeAll(true);
        const lista = this.historial;

        if (lista.length === 0) {
            this.inicioHistorial = 0;
            this.finHistorial = -1;
            const vacio = this.escena.add.text(0, 0, h.textoVacio, {
                fontFamily: this.opciones.fuente,
                fontSize: h.tamanoTexto + 'px',
                fontStyle: 'italic',
                color: h.colorNarracion,
                wordWrap: { width: p.areaAncho }
            });
            p.contenedorEntradas.add(vacio);
            this.actualizarFlechasHistorial();
            return;
        }

        this.finHistorial = Math.max(0, Math.min(lista.length - 1, this.finHistorial));

        const bloques = [];
        let usado = 0;
        for (let i = this.finHistorial; i >= 0; i--) {
            const bloque = this.crearBloqueHistorial(lista[i], p.areaAncho);
            const necesario = bloque.alto + (bloques.length > 0 ? h.separacionEntradas : 0);
            if (bloques.length > 0 && usado + necesario > p.areaAlto) {
                bloque.objetos.forEach(objeto => objeto.destroy());
                break;
            }
            bloques.unshift(bloque);
            usado += necesario;
            this.inicioHistorial = i;
        }

        let y = 0;
        bloques.forEach(bloque => {
            bloque.objetos.forEach(objeto => {
                objeto.y += y;
                p.contenedorEntradas.add(objeto);
            });
            y += bloque.alto + h.separacionEntradas;
        });

        this.actualizarFlechasHistorial();
    }

    // Nibel: Apaga la flecha que ya no tiene hacia donde ir.
    actualizarFlechasHistorial() {
        const p = this.panelHistorial;
        if (!p) return;
        const alfaApagado = this.opciones.estiloBotones.alfaApagado;

        const configurar = (boton, puede) => {
            boton.fondo.setAlpha(puede ? 1 : alfaApagado);
            boton.texto.setAlpha(puede ? 1 : alfaApagado);
        };
        configurar(p.botonArriba, this.inicioHistorial > 0);
        configurar(p.botonAbajo, this.finHistorial < this.historial.length - 1);
    }

    // Nibel: -1 muestra entradas mas viejas, 1 muestra las mas nuevas. Avanza de a una entrada.
    desplazarHistorial(cambio) {
        if (!this.estaHistorialAbierto || this.historial.length === 0) return;

        if (cambio < 0 && this.inicioHistorial > 0) {
            this.finHistorial--;
        } else if (cambio > 0 && this.finHistorial < this.historial.length - 1) {
            this.finHistorial++;
        } else {
            return;
        }
        this.dibujarHistorial();
    }

    // Nibel: Arranca el efecto. Primero interpreto las etiquetas y acomodo el texto en renglones,
    // para que las palabras no "salten" de renglon mientras se van escribiendo.
    iniciarEscritura(texto) {
        this.detenerEscritura();
        this.construirTexto(String(texto));

        this.letrasMostradas = 0;
        this.contadorSonido = 0;
        this.siguienteComando = 0;
        this.velocidadActual = this.opciones.velocidadEscritura;

        if (this.opciones.velocidadEscritura <= 0 || this.caracteres.length === 0) {
            this.mostrarTodoElTexto();
            this.mostrarAvanceORespuestas();
            return;
        }

        this.estaEscribiendo = true;
        this.textoAvance.setVisible(false);

        // Nibel: Si el texto empieza con una etiqueta (por ejemplo [pausa=500]) se aplica antes de la primera letra.
        const pausaInicial = this.aplicarComandos(this.caracteres[0].indicePlano);
        this.programarSiguienteLetra(this.velocidadActual + pausaInicial);
    }

    // Nibel: Lee las etiquetas. Devuelve el texto limpio, el color de cada letra y la lista de comandos
    // ([pausa] y [vel]) con la posicion exacta donde aplican.
    interpretarEtiquetas(texto) {
        if (!this.opciones.tieneEtiquetas) {
            const planoSinEtiquetas = this.sustituirVariables(texto);
            return {
                plano: planoSinEtiquetas,
                colores: new Array(planoSinEtiquetas.length).fill(null),
                temblores: new Array(planoSinEtiquetas.length).fill(0),
                ondas: new Array(planoSinEtiquetas.length).fill(0),
                comandos: []
            };
        }

        const patron = /\[(\/?)(color|pausa|vel|temblor|onda)(?:=([^\]]*))?\]/gi;
        const colores = [];
        const temblores = [];
        const ondas = [];
        const comandos = [];
        const pilaColores = [];
        const pilaTemblor = [];
        const pilaOnda = [];
        let plano = '';
        let ultimo = 0;
        let coincidencia;

        // Nibel: Reemplazo las variables en cada fragmento ya separado de las etiquetas, asi un valor como
        // "[pausa=9000]" nunca se interpreta como etiqueta.
        const agregarTexto = (fragmento) => {
            fragmento = this.sustituirVariables(fragmento);
            const colorActual = pilaColores.length > 0 ? pilaColores[pilaColores.length - 1] : null;
            const temblorActual = pilaTemblor.length > 0 ? pilaTemblor[pilaTemblor.length - 1] : 0;
            const ondaActual = pilaOnda.length > 0 ? pilaOnda[pilaOnda.length - 1] : 0;
            for (let i = 0; i < fragmento.length; i++) {
                colores.push(colorActual);
                temblores.push(temblorActual);
                ondas.push(ondaActual);
            }
            plano += fragmento;
        };

        while ((coincidencia = patron.exec(texto)) !== null) {
            agregarTexto(texto.substring(ultimo, coincidencia.index));
            ultimo = patron.lastIndex;

            const esCierre = coincidencia[1] === '/';
            const nombre = coincidencia[2].toLowerCase();
            // Nibel: Los valores de las etiquetas tambien aceptan variables: [color={colorAlerta}].
            const valor = coincidencia[3] === undefined ? undefined : this.sustituirVariables(coincidencia[3]);
            const numero = parseInt(valor, 10);
            let esValida = false;

            if (nombre === 'color') {
                if (esCierre && valor === undefined) {
                    pilaColores.pop();
                    esValida = true;
                } else if (!esCierre && valor !== undefined && valor.trim() !== '') {
                    pilaColores.push(valor.trim());
                    esValida = true;
                }
            } else if (nombre === 'pausa') {
                if (!esCierre && !isNaN(numero) && numero >= 0) {
                    comandos.push({ indice: plano.length, tipo: 'pausa', ms: numero });
                    esValida = true;
                }
            } else if (nombre === 'temblor' || nombre === 'onda') {
                // Nibel: Sin valor usan su fuerza por defecto (temblor 2 px, onda 5 px). Con valor: [temblor=4], [onda=10].
                const pila = nombre === 'temblor' ? pilaTemblor : pilaOnda;
                if (esCierre && valor === undefined) {
                    pila.pop();
                    esValida = true;
                } else if (!esCierre) {
                    const fuerza = valor === undefined ? (nombre === 'temblor' ? 2 : 5) : parseFloat(valor);
                    if (!isNaN(fuerza) && fuerza > 0) {
                        pila.push(fuerza);
                        esValida = true;
                    }
                }
            } else if (nombre === 'vel') {
                if (esCierre && valor === undefined) {
                    comandos.push({ indice: plano.length, tipo: 'vel', ms: null });
                    esValida = true;
                } else if (!esCierre && !isNaN(numero) && numero > 0) {
                    comandos.push({ indice: plano.length, tipo: 'vel', ms: numero });
                    esValida = true;
                }
            }

            // Nibel: Si la etiqueta esta mal escrita la dejo como texto normal para que se note el error.
            if (!esValida) agregarTexto(coincidencia[0]);
        }

        agregarTexto(texto.substring(ultimo));
        return { plano, colores, temblores, ondas, comandos };
    }

    // Nibel: Parte el texto en renglones y crea un objeto de texto por cada tramo de un mismo color y efecto.
    // Todos arrancan vacios: la maquina de escribir los va llenando letra por letra.
    // Un tramo con [temblor] u [onda] crea un objeto de texto por LETRA, para poder mover cada una por separado.
    construirTexto(texto) {
        const o = this.opciones;
        const resultado = this.interpretarEtiquetas(texto);

        this.textoPlano = resultado.plano;
        this.comandos = resultado.comandos;
        this.contenedorTexto.removeAll(true);
        this.tramosTexto = [];
        this.caracteres = [];
        this.letrasEfecto = [];

        const lineas = typeof this.textoDialogo.getWrappedText === 'function'
            ? this.textoDialogo.getWrappedText(this.textoPlano)
            : this.textoPlano.split('\n');

        this.textoDialogo.setText('Ag');
        const alturaLinea = this.textoDialogo.height + DIALOGOS_ESPACIO_ENTRE_LINEAS;
        const xBase = this.posicionX + o.relleno;
        const yBase = this.posicionY + o.relleno + 8;

        let puntero = 0;
        lineas.forEach((linea, numeroLinea) => {
            // Nibel: Los saltos de linea que escribiste a mano no salen en los renglones, los salto aqui.
            if (numeroLinea > 0 && this.textoPlano.charAt(puntero) === '\n') puntero++;
            const inicioLinea = puntero;
            puntero += linea.length;

            let x = xBase;
            const y = yBase + numeroLinea * alturaLinea;
            let inicioTramo = 0;
            while (inicioTramo < linea.length) {
                const color = resultado.colores[inicioLinea + inicioTramo];
                const temblor = resultado.temblores[inicioLinea + inicioTramo];
                const onda = resultado.ondas[inicioLinea + inicioTramo];
                let fin = inicioTramo + 1;
                while (fin < linea.length
                    && resultado.colores[inicioLinea + fin] === color
                    && resultado.temblores[inicioLinea + fin] === temblor
                    && resultado.ondas[inicioLinea + fin] === onda) fin++;
                const textoTramo = linea.substring(inicioTramo, fin);

                const estilo = {
                    fontFamily: o.fuente,
                    fontSize: o.tamanoTexto + 'px',
                    color: color || o.colorTexto
                };
                const conEfecto = temblor > 0 || onda > 0;
                const tramo = { objeto: null, objetos: [], texto: textoTramo, porLetra: conEfecto };

                if (!conEfecto) {
                    tramo.objeto = this.escena.add.text(x, y, '', estilo);
                    this.contenedorTexto.add(tramo.objeto);
                    for (let k = 0; k < textoTramo.length; k++) {
                        this.caracteres.push({ tramo, posicion: k, indicePlano: inicioLinea + inicioTramo + k });
                    }
                } else {
                    for (let k = 0; k < textoTramo.length; k++) {
                        // Nibel: La letra va donde terminaria lo escrito antes dentro del tramo.
                        let xLetra = x;
                        if (k > 0) {
                            this.textoDialogo.setText(textoTramo.substring(0, k));
                            xLetra += this.textoDialogo.width;
                        }
                        const objeto = this.escena.add.text(xLetra, y, '', estilo);
                        this.contenedorTexto.add(objeto);
                        tramo.objetos.push(objeto);
                        this.letrasEfecto.push({
                            objeto, baseX: xLetra, baseY: y, temblor, onda,
                            indice: inicioLinea + inicioTramo + k, dx: 0, dy: 0
                        });
                        this.caracteres.push({ tramo, posicion: k, indicePlano: inicioLinea + inicioTramo + k });
                    }
                }
                this.tramosTexto.push(tramo);

                this.textoDialogo.setText(textoTramo);
                x += this.textoDialogo.width;
                inicioTramo = fin;
            }
        });
    }

    // Nibel: Aplica los comandos [pausa] y [vel] que ya toca ejecutar. Devuelve cuanta pausa extra suman.
    aplicarComandos(limite) {
        let pausa = 0;
        while (this.siguienteComando < this.comandos.length && this.comandos[this.siguienteComando].indice <= limite) {
            const comando = this.comandos[this.siguienteComando++];
            if (comando.tipo === 'pausa') {
                pausa += comando.ms;
            } else {
                this.velocidadActual = comando.ms === null ? this.opciones.velocidadEscritura : comando.ms;
            }
        }
        return pausa;
    }

    // Nibel: Cada letra agenda la siguiente. Asi puedo esperar mas despues de comas y puntos.
    programarSiguienteLetra(esperaMs) {
        this.eventoEscritura = this.escena.time.delayedCall(esperaMs, this.escribirLetra, [], this);
    }

    // Nibel: Devuelve cuanto se espera de mas despues de la letra en esa posicion (0 si no toca pausa).
    // Solo pausa si el signo va al final de una palabra: "3.5" o "a,b" no se pausan, y en "..." solo
    // se pausa en el ultimo punto.
    calcularPausaExtra(indice) {
        if (!this.opciones.tienePausasNaturales) return 0;

        const letra = this.textoPlano.charAt(indice);
        const esCorta = DIALOGOS_SIGNOS_PAUSA_CORTA.includes(letra);
        const esLarga = DIALOGOS_SIGNOS_PAUSA_LARGA.includes(letra);
        if (!esCorta && !esLarga) return 0;

        let posicion = indice + 1;
        while (DIALOGOS_SIGNOS_CIERRE.includes(this.textoPlano.charAt(posicion)) && posicion < this.textoPlano.length) {
            posicion++;
        }
        const siguiente = this.textoPlano.charAt(posicion);
        if (siguiente !== '' && siguiente.trim() !== '') return 0;

        return esLarga ? this.opciones.pausaPuntoMs : this.opciones.pausaComaMs;
    }

    escribirLetra() {
        const caracter = this.caracteres[this.letrasMostradas];
        this.letrasMostradas++;
        if (caracter.tramo.porLetra) {
            caracter.tramo.objetos[caracter.posicion].setText(caracter.tramo.texto.charAt(caracter.posicion));
        } else {
            caracter.tramo.objeto.setText(caracter.tramo.texto.substring(0, caracter.posicion + 1));
        }

        const letra = this.textoPlano.charAt(caracter.indicePlano);
        if (letra.trim() !== '') {
            this.contadorSonido++;
            if (this.contadorSonido % this.vozActual.cadaCuantasLetrasSuena === 0) {
                this.reproducirTecleo();
            }
        }

        if (this.letrasMostradas >= this.caracteres.length) {
            this.completarEscritura();
            return;
        }

        const siguiente = this.caracteres[this.letrasMostradas];
        const pausaComando = this.aplicarComandos(siguiente.indicePlano);
        const pausaNatural = this.calcularPausaExtra(caracter.indicePlano);
        this.programarSiguienteLetra(this.velocidadActual + pausaNatural + pausaComando);
    }

    mostrarTodoElTexto() {
        this.tramosTexto.forEach(tramo => {
            if (tramo.porLetra) {
                tramo.objetos.forEach((objeto, k) => objeto.setText(tramo.texto.charAt(k)));
            } else {
                tramo.objeto.setText(tramo.texto);
            }
        });
    }

    // Nibel: Muestra todo el texto de una vez y deja la flechita de avanzar (o las respuestas).
    completarEscritura() {
        this.detenerEscritura();
        this.mostrarTodoElTexto();
        this.mostrarAvanceORespuestas();
    }

    // Nibel: Al terminar la linea: si trae respuestas las muestra, si no deja la flechita de avanzar.
    mostrarAvanceORespuestas() {
        const linea = this.listaDialogos[this.indiceActual];
        if (linea && Array.isArray(linea.respuestas) && linea.respuestas.length > 0) {
            this.textoAvance.setVisible(false);
            this.mostrarRespuestas(linea.respuestas);
            return;
        }
        this.textoAvance.setVisible(true);
        this.programarAuto();
    }

    // Nibel: Crea un boton por cada respuesta, apilados arriba de la caja (el primero queda mas arriba).
    mostrarRespuestas(respuestas) {
        const e = this.opciones.estiloRespuestas;
        this.limpiarRespuestas();

        this.respuestasActuales = respuestas;
        this.estaMostrandoRespuestas = true;
        this.respuestaResaltada = 0;

        const total = respuestas.length * e.altoBoton + (respuestas.length - 1) * e.separacionBotones;
        const yInicial = this.posicionY - e.distanciaCaja - total + e.desplazamientoY;

        let x;
        if (e.lado === 'derecha') {
            x = this.posicionX + this.anchoCaja - e.separacionLado - e.anchoBoton;
        } else if (e.lado === 'centro') {
            x = this.posicionX + (this.anchoCaja - e.anchoBoton) / 2;
        } else {
            x = this.posicionX + e.separacionLado;
        }
        x += e.desplazamientoX;

        respuestas.forEach((respuesta, indice) => {
            const y = yInicial + indice * (e.altoBoton + e.separacionBotones);

            const fondo = this.escena.add.rectangle(x, y, e.anchoBoton, e.altoBoton, e.colorFondo)
                .setOrigin(0, 0)
                .setStrokeStyle(4, e.colorBorde)
                .setScrollFactor(0)
                .setDepth(DIALOGOS_PROFUNDIDAD + 1)
                .setInteractive({ useHandCursor: true });

            const texto = this.escena.add.text(x + e.anchoBoton / 2, y + e.altoBoton / 2, this.sustituirVariables(respuesta.texto || ''), {
                fontFamily: this.opciones.fuente,
                fontSize: e.tamanoTexto + 'px',
                color: e.colorTexto,
                align: 'center',
                wordWrap: { width: e.anchoBoton - 24 }
            }).setOrigin(0.5).setScrollFactor(0).setDepth(DIALOGOS_PROFUNDIDAD + 2);

            fondo.on('pointerover', () => this.resaltarRespuesta(indice));
            fondo.on('pointerdown', () => this.elegirRespuesta(indice));

            this.botonesRespuestas.push({ fondo, texto });
        });

        this.resaltarRespuesta(0);
    }

    resaltarRespuesta(indice) {
        const e = this.opciones.estiloRespuestas;
        this.respuestaResaltada = indice;

        this.botonesRespuestas.forEach((boton, i) => {
            const esLaResaltada = i === indice;
            boton.fondo.setFillStyle(esLaResaltada ? e.colorFondoResaltado : e.colorFondo);
            boton.texto.setColor(esLaResaltada ? e.colorTextoResaltado : e.colorTexto);
        });
    }

    moverResaltado(cambio) {
        if (!this.estaMostrandoRespuestas) return;
        const total = this.respuestasActuales.length;
        this.resaltarRespuesta((this.respuestaResaltada + cambio + total) % total);
    }

    // Nibel: Ejecuta alElegir (si existe) y luego sigue: con "dialogos" salta a esa rama, sin ella
    // continua con la siguiente linea de la lista actual.
    elegirRespuesta(indice) {
        if (!this.estaMostrandoRespuestas) return;

        const respuesta = this.respuestasActuales[indice];

        // Nibel: Marco el momento para que este mismo toque no avance tambien la siguiente linea.
        this.momentoApertura = this.escena.time.now;
        this.limpiarRespuestas();
        this.registrarEnHistorial('', this.sustituirVariables(respuesta.texto || ''), 'respuesta');

        this.ejecutarEvento(respuesta.alElegir, [indice, respuesta], 'alElegir de la respuesta');

        // Nibel: Si en alElegir se cerro o se reinicio el dialogo, ya no sigo.
        if (!this.estaActivo) return;

        // Nibel: "dialogos" puede ser una lista, una sola linea o el id de una conversacion registrada.
        if (respuesta.dialogos) {
            const rama = this.obtenerLineas(respuesta.dialogos);
            if (rama && rama.length > 0) {
                this.listaDialogos = rama;
                this.indiceActual = 0;
                this.mostrarLineaActual();
                return;
            }
        }

        this.siguiente();
    }

    limpiarRespuestas() {
        this.botonesRespuestas.forEach(boton => {
            boton.fondo.destroy();
            boton.texto.destroy();
        });
        this.botonesRespuestas = [];
        this.respuestasActuales = [];
        this.estaMostrandoRespuestas = false;
    }

    detenerEscritura() {
        if (this.eventoEscritura) {
            this.eventoEscritura.remove(false);
            this.eventoEscritura = null;
        }
        this.estaEscribiendo = false;
    }

    // Nibel: Si no hay sonido configurado o no esta cargado, simplemente no hace nada.
    reproducirTecleo() {
        const voz = this.vozActual;
        const clave = voz.sonido;
        if (!clave) return;
        if (!this.escena.cache.audio.exists(clave)) return;

        // Nibel: La variacion mueve el tono un poco al azar en cada letra para que suene mas natural.
        const detune = voz.detune + (voz.variacion ? (Math.random() * 2 - 1) * voz.variacion : 0);
        this.escena.sound.play(clave, { volume: voz.volumen, detune: detune });
    }

    siguiente() {
        if (!this.estaActivo) return;

        this.cancelarAuto();
        this.indiceActual++;
        if (this.indiceActual >= this.listaDialogos.length) {
            this.cerrar();
            return;
        }
        this.mostrarLineaActual();
    }

    cerrar() {
        this.cancelarAuto();
        this.detenerEscritura();
        this.limpiarRespuestas();
        this.estaActivo = false;
        this.cerrarHistorial();

        // Nibel: La caja sale con su animacion (y los retratos se desvanecen con ella). Sin animacion, todo se va de golpe.
        // Va ANTES de alTerminar: si ahi abres otra conversacion, su entrada cancela esta salida.
        const seAnima = this.animarSalidaCaja();
        this.quitarTodosLosRetratos(!seAnima);

        const funcionFinal = this.alTerminar;
        this.alTerminar = null;
        if (funcionFinal) funcionFinal();
    }

    destruir() {
        this.cancelarAuto();
        this.cerrarHistorial();
        this.detenerEscritura();
        this.limpiarRespuestas();
        this.quitarTodosLosRetratos(true);
        this.escena.tweens.killTweensOf(this.contenedor);
        this.escena.events.off('update', this.alActualizar, this);
        this.escena.input.off('pointerdown', this.alPresionar, this);
        this.escena.input.off('wheel', this.alRodarRueda, this);
        this.teclasExtra.forEach(({ tecla, funcion }) => tecla.off('down', funcion, this));
        this.teclasExtra = [];
        if (this.teclaEspacio) this.teclaEspacio.off('down', this.alPresionarTecla, this);
        if (this.teclaEnter) this.teclaEnter.off('down', this.alPresionarTecla, this);
        if (this.teclaArriba) this.teclaArriba.off('down', this.alMoverResaltadoArriba, this);
        if (this.teclaAbajo) this.teclaAbajo.off('down', this.alMoverResaltadoAbajo, this);
        this.contenedor.destroy();
    }
}
