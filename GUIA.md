# Guía rápida

Abre `index.html`. Tu historia va en `historia.js`.

## Cuadro por línea
    { nombre: 'Riko', texto: 'Hola' }                       // genérico
    { texto: 'Hola', caja: 'grito' }                        // estilo guardado
    { texto: 'Hola', caja: { x: 100, y: 300, ancho: 'auto', anchoMin: 200, anchoMax: 500,
        alto: 'auto', altoMin: 80, altoMax: 400, forma: 'nube', color: '#ffffff',
        colorTexto: '#000000', fuente: 'Georgia', tamanoTexto: 30, cola: { x: 200, y: 700 } } }
    { texto: 'Hola', caja: { estilo: 'globo', y: 100 } }    // estilo + cambios

- `x`, `y`: número, `'30%'`, `'centro'`, `'izquierda'/'derecha'`, `'arriba'/'abajo'`. Con `ancla: 'centro'` las coordenadas son el centro.
- `forma`: redondeado, rectangulo, ovalo, nube, pensamiento, grito, pixel, ninguna.
- Si el texto no cabe en el alto fijo o máximo, la letra se achica (hasta 12).
- Todas las opciones están en `CAJA_GENERICA` (motor_novela.js).
- Cambiar el genérico: `cajaBase: { color: '#300030' }`. Caja fija por personaje: `personajes: { Riko: { caja: 'globo' } }`.

## Pasos de una escena
    { fondo: 'claveImagen' o '#223344', fundido: 600 }
    { musica: 'tema' }   { musica: null }   { sonido: 'puerta' }
    { fijar: { llave: true } }   { sumar: { amistad: 1 } }
    { si: 'amistad>=2', ir: 'finalBueno' }
    { esperar: 800 }   { limpiarRetratos: true }   { fin: true }
    { cuadro: { id: 'a', texto: 'Cartel', caja: { x: 20, y: 90 } } }   { quitarCuadro: 'a' }
    { hacer: motor => motor.escena.cameras.main.shake(300, 0.01) }

Las respuestas aceptan `ir`, `fijar`, `sumar`, `si` y `alElegir`.

## Imágenes y audio
Cárgalos en un `preload()` de la escena (`this.load.image`, `this.load.audio`). Los retratos y voces se configuran en
`dialogos: { retratos: { Riko: { clave: 'riko', lado: 'izquierda' } } }`.

## Guardado
4 ranuras con los botones, o `novela.guardar(1)` / `novela.cargar(1)`. Se guarda escena y número de línea:
si insertas pasos antes en esa escena, una partida vieja caerá en otra línea.

## Imágenes libres
    { imagen: { id: 'gato', clave: 'gato', x: 200, y: '60%', capa: 'delante', ancho: 200,
                entrada: 'deslizar', desde: 'izquierda', efecto: ['flotar', 'estirar'] } }
    { mover: { id: 'gato', x: 500, estirarY: 1.4, duracion: 800 } }
    { quitarImagen: 'gato' }

- `capa`: 'detras' o 'delante' del cuadro. `profundidad` (número) ordena varias imágenes entre sí.
- `x`, `y`: centro de la imagen (con `ancla: 'abajo'`, la base).
- `entrada`: fade, deslizar, estirar, ninguna. `efecto`: rebote, flotar, estirar, temblor (con `fuerza` y `velocidad`).
- También se pueden poner en la misma línea que un `texto`.
- `origen: { x, y }` (0 a 1): punto de la imagen que se coloca en `x`, `y` y sobre el que gira y se estira.

## Archivos .novela
Una escena por archivo en `escenas/`. Agrega cada nombre a `ESCENAS` en index.html.

    fondo aula fundido=600
    musica tema          (musica nada para parar)
    sonido puerta
    mostrar mei = mei_normal x=360 y=1280 escala=0.5 origen=0.5,1 entrada=estirar
    mostrar mei = mei_triste      (cambia la imagen y conserva lo demás)
    mover mei x=500 duracion=800 efecto=rebote
    quitar mei

    Mei: Hola, {jugador}.
    Mei (feliz) [grito x=100 y=300]: Con expresión y cuadro propio.
    Texto sin nombre: lo dice el narrador.
    : Usa dos puntos delante si la narración empieza como un comando.

    poner amistad += 1
    - Sí
        Mei: Lo que va con sangría pasa solo si eliges esto.
    - Abrir [si tieneLlave] => sotano

    si amistad >= 2 y no enfadada:
        Mei: Bien.
    sino si amistad == 1:
        Mei: Regular.
    sino:
        Mei: Mal.

    ~ marca           (punto de regreso)
    => marca          (salta a una marca o a otro archivo)
    => FIN
    esperar 800
    cartel hora "8:00" x=20 y=90
    quitar cartel hora
    hacer temblar     (función definida en dialogos: { eventos: { temblar() {} } })

## Pre-configuración de imágenes
En index.html, dentro de `new MotorNovela(this, { ... })`:

    imagenes: {
        mei: { clave: 'mei_normal', x: 360, y: 1280, escala: 0.5, origen: { x: 0.5, y: 1 }, entrada: 'estirar' }
    }

En el guion, `mostrar mei` ya sale con todo eso. Lo que escribas se suma y pasa a ser la nueva pre-configuración
(también con `mover`), aunque quites la imagen:

    mostrar mei                       # pre-configuración
    mostrar mei = mei_triste x=500    # cambia clave y x; desde ahora Mei sale con mei_triste en x=500
    quitar mei
    mostrar mei                       # reaparece con mei_triste en x=500

Cada partida nueva vuelve a las pre-configuraciones de index.html; las partidas guardadas conservan las suyas.
En JS: `{ imagen: 'mei' }` o `{ imagen: { id: 'mei', x: 500 } }`.
