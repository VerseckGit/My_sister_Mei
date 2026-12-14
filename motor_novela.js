// MotorNovela: novelas visuales sobre MotorDialogos. Cargar: phaser_min.js, motor_dialogos.js, motor_novela.js
// motor_dialogos.js no se modifica: etiquetas, variables, retratos, voces e historial funcionan igual.

// ---------- El cuadro generico. Todo se puede cambiar con "caja" ----------
const CAJA_GENERICA = {
    forma: 'redondeado',   // redondeado | rectangulo | ovalo | nube | pensamiento | grito | pixel | ninguna
    x: 'centro',           // numero, '30%', 'izquierda' | 'centro' | 'derecha'
    y: 'abajo',            // numero, '30%', 'arriba' | 'centro' | 'abajo'
    ancla: 'esquina',      // con x,y numericos: 'esquina' (arriba-izquierda) o 'centro'
    ancho: '100%',         // numero, '80%' o 'auto'
    alto: 220,             // numero, '30%' o 'auto'
    anchoMin: 120, anchoMax: null, altoMin: 70, altoMax: null,
    margen: 24, relleno: 24, radio: 16,
    color: '#101820', opacidad: 0.92, colorBorde: '#ffffff', grosorBorde: 4,
    colorTexto: '#ffffff', fuente: 'Arial, sans-serif', tamanoTexto: 28, estiloTexto: '',
    colorNombreFondo: '#ffffff', colorNombreTexto: '#101820', tamanoNombre: 26,
    cola: null             // { x, y }: punto de la pantalla al que apunta el globo
};

// Modos de mezcla. En WebGL (el predeterminado de Phaser) solo funcionan normal, sumar, multiplicar y pantalla;
// los demas necesitan type: Phaser.CANVAS.
const NV_MEZCLAS = {
    normal: 0, sumar: 1, multiplicar: 2, pantalla: 3, superposicion: 4, oscurecer: 5, aclarar: 6, esquivar: 7,
    quemar: 8, luzfuerte: 9, luzsuave: 10, diferencia: 11, exclusion: 12, tono: 13, saturacion: 14,
    color: 15, luminosidad: 16
};

const nvColor = c => typeof c === 'number' ? c : Phaser.Display.Color.HexStringToColor(c).color;
const nvCss = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c;

function nvMedida(valor, total) {
    return typeof valor === 'string' && valor.endsWith('%') ? total * parseFloat(valor) / 100 : valor;
}

// Cuanto del cuadro puede ocupar el texto segun la forma
const nvUtil = forma => ({ ovalo: [0.74, 0.7], nube: [0.82, 0.76], pensamiento: [0.82, 0.76], grito: [0.7, 0.64] }[forma] || [1, 1]);

// Degradado vertical: oscuro arriba, se debilita hasta el borde inferior del cuadro (sin bordes laterales ni inferior).
// opacidad = fuerza arriba, opacidadFinal = fuerza abajo (0), curva: 1 lineal, >1 cae mas rapido, <1 se mantiene mas.
function nvDegradado(g, c, x, y, w, h) {
    const arriba = c.opacidad, abajo = c.opacidadFinal !== undefined ? c.opacidadFinal : 0, curva = c.curva || 1;
    // extension: margen invisible (px) que se dibuja a los lados y debajo para que al sacudir la pantalla no se vea el limite
    const ext = c.extension !== undefined ? c.extension : 300;
    const bandas = Math.max(2, Math.min(96, Math.round(h / 4)));
    const izq = x - ext, ancho = w + ext * 2;
    // invertido: refleja la franja (linea abajo, degradado y extension hacia arriba) para usarla en lo alto de la pantalla
    const franja = (fy, fh) => g.fillRect(izq, c.invertido ? 2 * y + h - fy - fh : fy, ancho, fh);
    let ultima = abajo;
    for (let i = 0; i < bandas; i++) {
        const t = (i + 0.5) / bandas;
        const a = ultima = abajo + (arriba - abajo) * Math.pow(1 - t, curva);
        const y0 = Math.floor(y + h * i / bandas), y1 = Math.floor(y + h * (i + 1) / bandas);
        g.fillStyle(nvColor(c.color), a);
        franja(y0, y1 - y0);
    }
    if (ext > 0) {
        g.fillStyle(nvColor(c.color), ultima);
        franja(y + h, ext);
    }
    if (c.grosorBorde) {
        g.fillStyle(nvColor(c.colorBorde), 1);
        franja(y, c.grosorBorde);   // la linea (arriba, o abajo si va invertido) ocupa todo el ancho
    }
}

function nvDibujar(g, c, x, y, w, h) {
    g.clear();
    if (c.forma === 'ninguna') return;
    if (c.forma === 'degradado') return nvDegradado(g, c, x, y, w, h);
    const cx = x + w / 2, cy = y + h / 2;
    const relleno = nvColor(c.color), borde = nvColor(c.colorBorde), gr = c.grosorBorde;
    g.fillStyle(relleno, c.cola ? 1 : c.opacidad);   // con cola va opaco para que no se transparente la base
    g.lineStyle(gr, borde, 1);

    // La cola va primero para que el cuerpo tape su base
    if (c.cola && c.forma !== 'pensamiento') {
        const a = Math.atan2(c.cola.y - cy, c.cola.x - cx) + Math.PI / 2;
        const base = Math.min(w, h) * 0.18;
        const p = [cx + Math.cos(a) * base, cy + Math.sin(a) * base, cx - Math.cos(a) * base, cy - Math.sin(a) * base];
        g.fillTriangle(p[0], p[1], p[2], p[3], c.cola.x, c.cola.y);
        if (gr) {
            g.lineBetween(p[0], p[1], c.cola.x, c.cola.y);
            g.lineBetween(p[2], p[3], c.cola.x, c.cola.y);
        }
    }

    const poligono = puntos => {
        g.fillPoints(puntos, true);
        if (gr) g.strokePoints(puntos, true, true);
    };
    const contorno = (n, radio) => Array.from({ length: n }, (_, i) => {
        const t = i / n * Math.PI * 2, r = radio(i, t);
        return { x: cx + Math.cos(t) * w / 2 * r, y: cy + Math.sin(t) * h / 2 * r };
    });

    if (c.forma === 'ovalo') {
        poligono(contorno(64, () => 1));
    } else if (c.forma === 'grito') {
        poligono(contorno(36, i => i % 2 ? 0.88 : 1.1));
    } else if (c.forma === 'nube' || c.forma === 'pensamiento') {
        poligono(contorno(96, (i, t) => 0.93 + 0.1 * Math.abs(Math.sin(t * 7))));
        if (c.forma === 'pensamiento' && c.cola) {
            [[0.55, 14], [0.75, 10], [0.93, 6]].forEach(([f, r]) => {
                const px = cx + (c.cola.x - cx) * f, py = cy + (c.cola.y - cy) * f;
                g.fillCircle(px, py, r);
                if (gr) g.strokeCircle(px, py, r);
            });
        }
    } else if (c.forma === 'pixel') {
        const s = 8;
        poligono([[s, 0], [w - s, 0], [w - s, s], [w, s], [w, h - s], [w - s, h - s], [w - s, h], [s, h],
            [s, h - s], [0, h - s], [0, s], [s, s]].map(([a, b]) => ({ x: x + a, y: y + b })));
    } else {
        const r = c.forma === 'rectangulo' ? 0 : Math.min(c.radio, w / 2, h / 2);
        g.fillRoundedRect(x, y, w, h, r);
        if (gr) g.strokeRoundedRect(x, y, w, h, r);
    }
}

// ---------- Cuadro de dialogo con forma, posicion y estilo por linea ----------
class DialogosNovela extends MotorDialogos {
    // Prioridad: generico < personaje < estilo con nombre < lo escrito en la linea
    resolverCaja(linea) {
        const n = this.novela;
        const expandir = v => {
            if (!v) return {};
            if (typeof v === 'string') return n.estilos[v] || {};
            return Object.assign({}, n.estilos[v.estilo], v);
        };
        return Object.assign({}, CAJA_GENERICA, n.cajaBase,
            expandir(n.cajasPersonaje[linea.nombre]), expandir(linea.caja));
    }

    prepararFuente(c, tamano) {
        const t = this.textoDialogo;
        t.setFontFamily(c.fuente);
        t.setFontSize(tamano);
        t.setFontStyle(c.estiloTexto);
    }

    // Calcula tamano y posicion. Si el texto no cabe en un alto fijo o maximo, achica la letra.
    medirCaja(c, texto) {
        const W = this.escena.scale.width, H = this.escena.scale.height, m = c.margen;
        const [ux, uy] = nvUtil(c.forma);
        const plano = this.interpretarEtiquetas(String(texto)).plano;
        const anchoMax = Math.min(nvMedida(c.anchoMax, W) || W - m * 2, W - m * 2);
        const anchoFijo = c.ancho === 'auto' ? null : Math.min(nvMedida(c.ancho, W), W - m * 2);
        const altoFijo = c.alto === 'auto' ? null : nvMedida(c.alto, H);
        const altoTope = altoFijo || nvMedida(c.altoMax, H) || H - m * 2;
        let tamano = c.tamanoTexto, w, h;

        for (;;) {
            this.prepararFuente(c, tamano);
            const util = Math.max(40, (anchoFijo || anchoMax) * ux - c.relleno * 2);
            this.textoDialogo.setWordWrapWidth(util);
            const renglones = this.textoDialogo.getWrappedText(plano);
            let mayor = 0;
            renglones.forEach(r => {
                this.textoDialogo.setText(r);
                mayor = Math.max(mayor, this.textoDialogo.width);
            });
            this.textoDialogo.setText('Ag');
            const altoTexto = renglones.length * (this.textoDialogo.height + DIALOGOS_ESPACIO_ENTRE_LINEAS);

            w = anchoFijo || Phaser.Math.Clamp((mayor + c.relleno * 2 + 4) / ux, nvMedida(c.anchoMin, W), anchoMax);
            const necesario = (altoTexto + c.relleno * 2 + 12) / uy;
            h = altoFijo || Phaser.Math.Clamp(necesario, nvMedida(c.altoMin, H), altoTope);
            if (necesario <= h + 1 || tamano <= 12) break;
            tamano -= 2;
        }

        const eje = (v, total, lado, inicio, fin) => {
            if (v === inicio) return m;
            if (v === 'centro') return (total - lado) / 2;
            if (v === fin) return total - lado - m;
            const p = nvMedida(v, total) - (c.ancla === 'centro' ? lado / 2 : 0);
            return Phaser.Math.Clamp(p, 0, Math.max(0, total - lado));
        };
        return { x: eje(c.x, W, w, 'izquierda', 'derecha'), y: eje(c.y, H, h, 'arriba', 'abajo'), w, h, tamano };
    }

    aplicarCaja(linea) {
        const c = this.resolverCaja(linea);
        const r = this.medirCaja(c, linea.texto || '');
        const [ux, uy] = nvUtil(c.forma);
        const iw = r.w * ux, ih = r.h * uy;
        this.caja = c;
        this.rect = r;
        Object.assign(this.opciones, {
            fuente: c.fuente, tamanoTexto: r.tamano, colorTexto: nvCss(c.colorTexto), relleno: c.relleno
        });
        // El motor base escribe usando estas medidas (zona interior del cuadro)
        this.posicionX = r.x + (r.w - iw) / 2;
        this.posicionY = r.y + (r.h - ih) / 2;
        this.anchoCaja = iw;
        this.prepararFuente(c, r.tamano);
        this.textoDialogo.setWordWrapWidth(Math.max(40, iw - c.relleno * 2));
        nvDibujar(this.fondoCaja, c, r.x, r.y, r.w, r.h);
        this.novela.colocarBarra(c.invertido);
        this.textoAvance.setColor(nvCss(c.colorTexto)).setPosition(this.posicionX + iw - 10, this.posicionY + ih - 4);
    }

    construirTexto(texto) {
        super.construirTexto(texto);
        if (this.caja) this.contenedorTexto.each(o => o.setFontStyle(this.caja.estiloTexto));
    }

    dibujarEtiquetaNombre(nombre) {
        this.fondoNombre.clear();
        this.textoNombre.setVisible(!!nombre);
        if (!nombre) return;
        const c = this.caja, r = this.rect;
        this.textoNombre.setFontFamily(c.fuente);
        this.textoNombre.setFontSize(c.tamanoNombre);
        this.textoNombre.setColor(nvCss(c.colorNombreTexto));
        this.textoNombre.setText(this.sustituirVariables(nombre));
        const w = this.textoNombre.width + 32, h = this.textoNombre.height + 16;
        const x = r.x + 20;
        const y = c.invertido ? r.y + r.h - 6 : Math.max(0, r.y - h + 6);
        this.fondoNombre.fillStyle(nvColor(c.colorNombreFondo), 1);
        this.fondoNombre.fillRoundedRect(x, y, w, h, 10);
        this.textoNombre.setPosition(x + 16, y + 8);
    }

    mostrarLineaActual() {
        this.aplicarCaja(this.listaDialogos[this.indiceActual]);
        super.mostrarLineaActual();
    }

    // Los retratos no siguen al cuadro flotante: se apoyan siempre sobre la zona del cuadro generico
    mostrarRetrato(linea) {
        const antes = [this.posicionX, this.posicionY, this.anchoCaja];
        const W = this.escena.scale.width, H = this.escena.scale.height;
        [this.posicionX, this.posicionY, this.anchoCaja] = [24, H - this.novela.baseRetratos, W - 48];
        super.mostrarRetrato(linea);
        [this.posicionX, this.posicionY, this.anchoCaja] = antes;
    }

    // Respuestas centradas en pantalla (o en linea.respuestasY)
    mostrarRespuestas(respuestas) {
        const e = this.opciones.estiloRespuestas;
        const total = respuestas.length * (e.altoBoton + e.separacionBotones) - e.separacionBotones;
        const linea = this.listaDialogos[this.indiceActual];
        const y = linea.respuestasY !== undefined ? linea.respuestasY : (this.escena.scale.height - total) / 2;
        const antes = [this.posicionX, this.posicionY, this.anchoCaja];
        e.lado = 'centro';
        [this.posicionX, this.posicionY, this.anchoCaja] = [0, y + e.distanciaCaja + total, this.escena.scale.width];
        super.mostrarRespuestas(respuestas);
        [this.posicionX, this.posicionY, this.anchoCaja] = antes;
    }

    // El avance lo decide la historia, no una lista fija
    siguiente() {
        if (!this.estaActivo) return;
        this.cancelarAuto();
        this.novela.avanzar();
    }

    elegirRespuesta(indice) {
        if (!this.estaMostrandoRespuestas || this.novela.panel) return;
        const respuesta = this.respuestasActuales[indice];
        this.momentoApertura = this.escena.time.now;
        this.limpiarRespuestas();
        this.registrarEnHistorial('', this.sustituirVariables(respuesta.texto || ''), 'respuesta');
        this.novela.alElegir(respuesta, indice);
    }

    saltar() { if (this.puedeSaltarAhora() && !this.novela.panel) this.novela.saltar(); }
    alPresionar(p, sobre) { if (!this.novela.panel && !this.novela.ocupado) super.alPresionar(p, sobre); }
    alPresionarTecla() { if (!this.novela.panel && !this.novela.ocupado) super.alPresionarTecla(); }
    alTeclaAuto() { if (!this.novela.panel) super.alTeclaAuto(); }
    alTeclaHistorial() { if (!this.novela.panel) super.alTeclaHistorial(); }

    abrirHistorial() {
        super.abrirHistorial();
        if (this.estaHistorialAbierto) this.novela.barra.setVisible(false);
    }

    cerrarHistorial() {
        super.cerrarHistorial();
        if (this.novela && this.novela.barra) this.novela.barra.setVisible(true);
    }

    actualizarBotones() {
        super.actualizarBotones();
        if (this.novela && this.novela.botonAuto) {
            this.novela.botonAuto.setColor(this.autoAvanceActivo ? '#ffd166' : '#ffffff');
        }
    }
}

// ---------- Historia, escenas, guardado y menus ----------
class MotorNovela {
    constructor(escena, config) {
        this.escena = escena;
        this.historia = config.historia;
        this.estilos = config.estilos || {};
        this.cajaBase = config.cajaBase || {};
        this.cajasPersonaje = config.personajes || {};
        this.baseRetratos = config.baseRetratos || 244;
        this.clave = 'novela:' + (config.id || 'juego') + ':';
        this.ranuras = config.ranuras || 4;
        this.alFinal = config.alFinal || null;
        this.variables = config.variables || {};
        this.variablesIniciales = JSON.stringify(this.variables);
        this.generacion = 0;
        this.ocupado = false;
        this.panel = null;
        this.cuadros = {};
        this.imagenes = {};
        this.capasPorHablante = config.capasHablante || {};
        this.preajustesIniciales = config.imagenes || {};   // imagenes con su pre-configuracion
        this.preajustes = {};
        this.visibles = {};
        this.estado = { escena: null, indice: -1, fondo: null, musica: null, colorFondo: null, colorAuto: false };

        this.fondo = escena.add.container(0, 0).setDepth(-10);
        this.dialogos = new DialogosNovela(escena, Object.assign({
            retratosSimultaneos: true, animacionCaja: 'fade', mantenerHistorial: true
        }, config.dialogos, {
            variables: this.variables, botonAuto: false, botonHistorial: false, botonSaltar: false
        }));
        this.dialogos.novela = this;
        this.crearBarra();
        if (config.depurar) this.depurar(true);
    }

    // Panel con FPS y contadores (config: depurar: true, o novela.depurar(true) desde la consola)
    depurar(activo = true) {
        if (this.panelDepuracion) { this.panelDepuracion.reloj.remove(); this.panelDepuracion.texto.destroy(); this.panelDepuracion = null; }
        if (!activo) return;
        const e = this.escena;
        const texto = e.add.text(8, 80, '', { fontSize: '18px', fontFamily: 'monospace', color: '#7CFF7C', backgroundColor: '#000000bb' })
            .setDepth(DIALOGOS_PROFUNDIDAD + 50);
        const reloj = e.time.addEvent({ delay: 500, loop: true, callback: () => {
            const r = e.game.renderer.type === Phaser.WEBGL ? 'WEBGL' : 'CANVAS';
            texto.setText([
                'FPS ' + Math.round(e.game.loop.actualFps) + '  ' + r,
                'texturas ' + e.textures.getTextureKeys().length + '  tweens ' + e.tweens.getTweens().length,
                'imagenes: ' + (Object.keys(this.imagenes).join(',') || '-')
            ]);
        } });
        this.panelDepuracion = { texto, reloj };
    }

    // ----- Flujo -----
    iniciar(escenaId = 'inicio') {
        this.reiniciar();
        this.reemplazarVariables(JSON.parse(this.variablesIniciales));
        this.dialogos.limpiarHistorial();
        this.irA(escenaId);
        this.avanzar();
    }

    reiniciar() {
        const d = this.dialogos;
        this.preajustes = JSON.parse(JSON.stringify(this.preajustesIniciales));
        this.generacion++;
        this.ocupado = false;
        d.cancelarAuto();
        d.detenerEscritura();
        d.limpiarRespuestas();
        d.cerrarHistorial();
        d.quitarTodosLosRetratos(true);
        this.visibles = {};
        Object.keys(this.cuadros).forEach(id => this.quitarCuadro(id));
        Object.keys(this.imagenes).forEach(id => this.quitarImagen(id, true));
        this.ponerFondo(null);
        this.colorearFondo(null, true);
        this.ponerMusica(null);
        d.estaActivo = true;
        d.momentoApertura = this.escena.time.now;
        d.animarEntradaCaja();
        d.contenedor.setVisible(false);
    }

    irA(id) {
        if (!this.historia[id]) console.warn('MotorNovela: no existe la escena "' + id + '"');
        this.estado.escena = id;
        this.estado.indice = -1;
    }

    // Ejecuta comandos hasta encontrar la siguiente linea con texto
    avanzar(saltando = false) {
        if (this.ocupado) return;
        for (let pasos = 0; pasos < 1000; pasos++) {
            const lista = this.historia[this.estado.escena] || [];
            const paso = lista[++this.estado.indice];
            if (!paso || paso.fin) return this.terminar();
            if (!this.cumple(paso.si)) continue;
            // Saltos dentro de la misma escena (los generan los archivos .novela)
            if (paso.salta !== undefined) {
                if (!paso.saltaSiNo || !this.cumple(paso.saltaSiNo)) this.estado.indice = paso.salta - 1;
                continue;
            }

            if (paso.texto !== undefined && !paso.cuadro) return this.mostrar(paso, saltando);

            if (paso.limpiarRetratos) this.limpiarRetratos();
            if (paso.fondo !== undefined) this.ponerFondo(paso.fondo);
            if (paso.colorFondo !== undefined) this.colorearFondo(paso.colorFondo, saltando);
            if (paso.musica !== undefined) this.ponerMusica(paso.musica, saltando ? 0 : paso.fundidoMusica || 0);
            if (paso.sonido) this.escena.sound.play(paso.sonido);
            if (paso.sacudir && !saltando) this.escena.cameras.main.shake(paso.sacudir.ms || 400, paso.sacudir.fuerza || 0.01);
            this.aplicarVariables(paso);
            if (paso.quitarCuadro) this.quitarCuadro(paso.quitarCuadro);
            if (paso.cuadro) this.ponerCuadro(paso.cuadro);
            this.aplicarImagenes(paso, saltando);
            if (paso.hacer) this.dialogos.ejecutarEvento(paso.hacer, [this], 'hacer');
            if (paso.ir) this.irA(paso.ir);

            const ms = paso.esperar || paso.fundido;
            if (ms && !saltando) {
                if (paso.fundido) this.escena.cameras.main.fadeIn(ms);
                this.ocupado = true;
                this.dialogos.contenedor.setVisible(false);
                const g = this.generacion;
                this.escena.time.delayedCall(ms, () => {
                    if (g !== this.generacion) return;
                    this.ocupado = false;
                    this.avanzar();
                });
                return;
            }
        }
        console.warn('MotorNovela: bucle sin dialogos en "' + this.estado.escena + '"');
    }

    mostrar(paso, saltando) {
        const linea = Object.assign({}, paso);
        this.aplicarImagenes(linea, saltando);
        if (linea.respuestas) linea.respuestas = linea.respuestas.filter(r => this.cumple(r.si));
        if (linea.colorFondo !== undefined) this.colorearFondo(linea.colorFondo, saltando);
        this.capasDeHablante(linea.nombre, saltando);
        if (linea.limpiarRetratos) this.limpiarRetratos();
        if (linea.nombre && !linea.sinRetrato) {
            this.visibles[linea.nombre] = { nombre: linea.nombre, expresion: linea.expresion, retrato: linea.retrato };
        }

        // Al saltar, las lineas sin decisiones solo quedan en el historial
        if (saltando && !this.dialogos.tieneRespuestas(linea) && linea.puedeSaltar !== false) {
            const plano = this.dialogos.interpretarEtiquetas(linea.texto).plano;
            this.dialogos.registrarEnHistorial(linea.nombre || '', plano, 'linea');
            return this.avanzar(true);
        }

        const d = this.dialogos;
        d.listaDialogos = [linea];
        d.indiceActual = 0;
        d.contenedor.setVisible(true);
        d.mostrarLineaActual();
    }

    saltar() { this.avanzar(true); }

    alElegir(respuesta, indice) {
        this.aplicarVariables(respuesta);
        this.dialogos.ejecutarEvento(respuesta.alElegir, [indice, respuesta], 'alElegir');
        if (respuesta.salta !== undefined) this.estado.indice = respuesta.salta - 1;
        if (respuesta.ir) this.irA(respuesta.ir);
        this.avanzar();
    }

    terminar() {
        this.dialogos.cerrar();
        if (this.alFinal) this.alFinal(this);
    }

    // ----- Variables y condiciones -----
    aplicarVariables(paso) {
        Object.entries(paso.fijar || {}).forEach(([k, v]) => this.dialogos.establecerVariable(k, v));
        Object.entries(paso.sumar || {}).forEach(([k, v]) =>
            this.dialogos.establecerVariable(k, (this.dialogos.obtenerVariable(k) || 0) + v));
    }

    // si: 'puntos>=2' | 'tieneLlave' | { nombre: 'Ana' } | funcion(variables)
    cumple(si) {
        if (!si) return true;
        if (typeof si === 'function') return !!si(this.variables);
        if (typeof si === 'object') return Object.entries(si).every(([k, v]) => this.dialogos.obtenerVariable(k) === v);
        // Varias condiciones: "a>=1 y llave" / "a o b" / "no llave"
        for (const [union, metodo] of [[/\s+o\s+/, 'some'], [/\s+y\s+/, 'every']]) {
            const partes = si.split(union);
            if (partes.length > 1) return partes[metodo](x => this.cumple(x));
        }
        si = si.replace(/^\s*no\s+/, '!');
        const m = si.match(/^\s*(!?)([\w.]+)\s*(?:(==|!=|>=|<=|>|<)\s*(.+?))?\s*$/);
        if (!m) return false;
        const a = this.dialogos.obtenerVariable(m[2]);
        if (!m[3]) return m[1] ? !a : !!a;
        const b = isNaN(m[4]) ? m[4].replace(/^['"]|['"]$/g, '') : Number(m[4]);
        return { '==': a == b, '!=': a != b, '>=': a >= b, '<=': a <= b, '>': a > b, '<': a < b }[m[3]];
    }

    reemplazarVariables(datos) {
        Object.keys(this.variables).forEach(k => {
            if (typeof this.variables[k] !== 'function') delete this.variables[k];
        });
        Object.assign(this.variables, datos);
    }

    // ----- Fondo, musica, retratos y cuadros fijos -----
    ponerFondo(valor) {
        this.estado.fondo = valor;
        this.fondo.removeAll(true);
        if (!valor) return;
        const W = this.escena.scale.width, H = this.escena.scale.height;
        if (valor.startsWith('#')) {
            this.fondo.add(this.escena.add.rectangle(0, 0, W, H, nvColor(valor)).setOrigin(0));
        } else {
            const img = this.escena.add.image(W / 2, H / 2, valor);
            img.setScale(Math.max(W / img.width, H / img.height));
            this.fondo.add(img);
        }
    }

    // ms > 0: la cancion anterior baja y la nueva sube en ese tiempo (con clave null solo baja)
    ponerMusica(clave, ms = 0) {
        if (this.estado.musica === clave) return;
        const e = this.escena, volumen = 0.6;
        this.estado.musica = clave;
        this.saliendo = this.saliendo || [];
        if (ms <= 0) { this.saliendo.forEach(p => p.destroy()); this.saliendo = []; }

        const vieja = this.pista;
        this.pista = null;
        if (vieja) {
            if (ms > 0) {
                this.saliendo.push(vieja);
                e.tweens.add({ targets: vieja, volume: 0, duration: ms, onComplete: () => {
                    this.saliendo = this.saliendo.filter(p => p !== vieja);
                    vieja.destroy();
                } });
            } else vieja.destroy();
        }
        if (clave && e.cache.audio.exists(clave)) {
            const nueva = e.sound.add(clave, { loop: true, volume: ms > 0 ? 0 : volumen });
            this.pista = nueva;
            nueva.play();
            if (ms > 0) e.tweens.add({ targets: nueva, volume: volumen, duration: ms });
        }
    }

    // Tinte "color" sobre el fondo (no sobre los personajes). Funciona en WebGL; es el mismo resultado que
    // el modo de mezcla color de Canvas, pero sin gastar CPU. datos: { color: '#e63946', alfa: 0.5 } o null.
    colorearFondo(datos, instantaneo, auto = false) {
        const e = this.escena, f = this.fondo;
        if (!f.enableFilters) {
            if (datos) console.warn('MotorNovela: colorFondo necesita el renderer WebGL (type: Phaser.AUTO)');
            return;
        }
        const igual = JSON.stringify(datos) === JSON.stringify(this.estado.colorFondo);
        this.estado.colorFondo = datos ? Object.assign({}, datos) : null;
        this.estado.colorAuto = !!datos && auto;
        if (igual) return;

        const anterior = this.fxColor;
        if (this.tweenColor) { this.tweenColor.stop(); this.tweenColor = null; }
        const quitar = fx => { if (fx && fx.active !== undefined) f.filters.internal.remove(fx); };
        if (!datos) {
            this.fxColor = null;
            if (!anterior) return;
            if (instantaneo) return quitar(anterior);
            this.tweenColor = e.tweens.addCounter({ from: anterior.__alfa, to: 0, duration: 250,
                onUpdate: t => this.matrizColor(anterior, t.getValue()), onComplete: () => quitar(anterior) });
            return;
        }
        f.enableFilters();
        const fx = anterior || f.filters.internal.addColorMatrix();
        this.fxColor = fx;
        fx.__color = nvColor(datos.color);
        const meta = datos.alfa === undefined ? 1 : datos.alfa;
        if (instantaneo) return this.matrizColor(fx, meta);
        this.tweenColor = e.tweens.addCounter({ from: anterior ? anterior.__alfa : 0, to: meta, duration: 300,
            onUpdate: t => this.matrizColor(fx, t.getValue()) });
    }

    matrizColor(fx, a) {
        fx.__alfa = a;
        const hex = fx.__color, c = [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
        const w = [0.3, 0.59, 0.11], ls = w[0] * c[0] + w[1] * c[1] + w[2] * c[2];
        const m = [];
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) m.push((1 - a) * (i === j ? 1 : 0) + a * w[j]);
            m.push(0, a * (c[i] - ls) * 255);
        }
        m.push(0, 0, 0, 1, 0);
        fx.colorMatrix.set(m);
    }

    limpiarRetratos() {
        this.visibles = {};
        this.dialogos.quitarTodosLosRetratos(true);
    }

    // Cuadro flotante fijo (carteles, pensamientos). Se queda hasta quitarCuadro(id).
    ponerCuadro(datos) {
        const id = datos.id || 'cuadro';
        this.quitarCuadro(id);
        const d = this.dialogos;
        const c = Object.assign({}, CAJA_GENERICA, this.cajaBase,
            { ancho: 'auto', alto: 'auto' },
            this.estilos[typeof datos.caja === 'string' ? datos.caja : (datos.caja || {}).estilo],
            typeof datos.caja === 'object' ? datos.caja : {});
        const r = d.medirCaja(c, datos.texto);
        const g = this.escena.add.graphics();
        nvDibujar(g, c, r.x, r.y, r.w, r.h);
        const [ux] = nvUtil(c.forma);
        const t = this.escena.add.text(r.x + r.w / 2, r.y + r.h / 2, d.interpretarEtiquetas(datos.texto).plano, {
            fontFamily: c.fuente, fontSize: r.tamano + 'px', fontStyle: c.estiloTexto, color: nvCss(c.colorTexto),
            align: 'center', wordWrap: { width: Math.max(40, r.w * ux - c.relleno * 2) }
        }).setOrigin(0.5);
        const capa = this.escena.add.container(0, 0, [g, t]).setDepth(DIALOGOS_PROFUNDIDAD - 5);
        this.cuadros[id] = { capa, datos };
    }

    quitarCuadro(id) {
        if (!this.cuadros[id]) return;
        this.cuadros[id].capa.destroy();
        delete this.cuadros[id];
    }

    // ----- Imagenes libres (no dependen del cuadro de dialogo) -----
    // Capas que aparecen solo mientras habla cierto personaje (config.capasHablante)
    capasDeHablante(nombre, inmediato) {
        const quiere = this.capasPorHablante[nombre];
        // colorFondo: tinte tipo "color" (matiz y saturacion del color, luminosidad del fondo) solo mientras habla
        const hayAuto = Object.values(this.capasPorHablante).some(c => c.colorFondo);
        if (hayAuto) {
            const deseado = quiere && quiere.colorFondo || null;
            if (deseado) this.colorearFondo(deseado, inmediato, true);
            else if (this.estado.colorAuto) this.colorearFondo(null, inmediato);
        }
        Object.entries(this.capasPorHablante).forEach(([quien, cfg]) => {
            const id = cfg.id || 'capa_' + quien;
            if (cfg !== quiere && cfg.clave && this.imagenes[id]) this.quitarImagen(id, inmediato);
        });
        if (!quiere || !quiere.clave) return;
        const id = quiere.id || 'capa_' + nombre;
        if (!this.imagenes[id]) {
            this.ponerImagen(Object.assign({ ancho: '100%', alto: '100%', profundidad: -5 }, quiere, { id }), inmediato);
        }
    }

    aplicarImagenes(paso, saltando) {
        [].concat(paso.quitarImagen || []).forEach(id => this.quitarImagen(id, saltando));
        [].concat(paso.imagen || []).forEach(i => this.ponerImagen(typeof i === 'string' ? { id: i } : i, saltando));
        [].concat(paso.mover || []).forEach(m => this.moverImagen(m, saltando));
    }

    // Cada imagen tiene una pre-configuracion (la de config.imagenes). Lo que se escriba al ponerla
    // o moverla se suma a ella y queda como la nueva pre-configuracion, aunque la imagen se quite.
    ponerImagen(datos, sinEntrada = false, guardar = true) {
        const e = this.escena;
        datos = Object.assign({}, datos);
        delete datos.heredar;
        if (!datos.id) datos.id = datos.clave;
        if (guardar) this.preajustes[datos.id] = Object.assign({}, this.preajustes[datos.id], datos);
        datos = Object.assign({}, guardar ? this.preajustes[datos.id] : {}, datos);
        if (sinEntrada) datos.entrada = 'ninguna';
        const d = Object.assign({
            id: datos.clave, x: '50%', y: '50%', capa: 'detras', escala: 1, angulo: 0, alfa: 1,
            ancla: 'centro', entrada: 'fade', desde: 'izquierda', duracion: 300
        }, datos);
        this.quitarImagen(d.id, true);
        if (!e.textures.exists(d.clave)) return console.warn('MotorNovela: no cargaste la imagen "' + d.clave + '"');

        const img = e.add.image(0, 0, d.clave, d.frame);
        // origen: { x, y } de 0 a 1. Es el punto que va en x,y y sobre el que gira y se estira
        const o = Object.assign({ x: 0.5, y: d.ancla === 'abajo' ? 1 : 0.5 }, d.origen);
        img.setOrigin(o.x, o.y);
        const W = e.scale.width, H = e.scale.height;
        const ancho = nvMedida(d.ancho, W), alto = nvMedida(d.alto, H);
        const ex = ancho ? ancho / img.width : alto ? alto / img.height : d.escala;
        const ey = alto ? alto / img.height : ancho ? ex : d.escala;
        img.setScale(ex, ey).setFlipX(!!d.voltear);
        if (d.tinte !== undefined) img.setTint(nvColor(d.tinte));
        if (d.mezcla !== undefined) {
            const modo = NV_MEZCLAS[d.mezcla] !== undefined ? NV_MEZCLAS[d.mezcla] : d.mezcla;
            img.setBlendMode(modo);
        }

        // El contenedor se coloca y se mueve; la imagen de adentro hace los efectos repetidos
        const capa = e.add.container(nvMedida(d.x, W), nvMedida(d.y, H), [img])
            .setAngle(d.angulo).setAlpha(d.alfa)
            .setDepth(d.profundidad !== undefined ? d.profundidad
                : d.capa === 'delante' ? DIALOGOS_PROFUNDIDAD + 0.5 : DIALOGOS_PROFUNDIDAD - 10);
        this.imagenes[d.id] = { capa, img, datos: d, ex, ey };
        this.ponerEfectos(this.imagenes[d.id]);
        capa.setScale(d.estirarX !== undefined ? d.estirarX : 1, d.estirarY !== undefined ? d.estirarY : 1);

        if (d.entrada === 'ninguna') return;
        const desde = { duration: d.duracion, ease: 'Sine.easeOut', targets: capa };
        if (d.entrada === 'estirar') {
            Object.assign(desde, { scaleX: capa.scaleX, scaleY: capa.scaleY, alpha: d.alfa, ease: 'Back.easeOut' });
            capa.setScale(0.2, 1.6).setAlpha(0);
        } else {
            const x = capa.x, y = capa.y;
            capa.setAlpha(0);
            if (d.entrada === 'deslizar') {
                const dist = d.distancia || 150;
                capa.x += { izquierda: -dist, derecha: dist }[d.desde] || 0;
                capa.y += { arriba: -dist, abajo: dist }[d.desde] || 0;
            }
            Object.assign(desde, { x, y, alpha: d.alfa });
        }
        e.tweens.add(desde);
    }

    // efecto: 'rebote' | 'flotar' | 'estirar' | 'temblor', o una lista para combinarlos
    ponerEfectos(i) {
        const t = this.escena.tweens, img = i.img;
        t.killTweensOf(img);
        img.setPosition(0, 0).setScale(i.ex, i.ey);
        [].concat(i.datos.efecto || []).forEach(nombre => {
            const f = i.datos.fuerza, base = { targets: img, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' };
            const efecto = {
                rebote: { y: -(f || 12), duration: 180 },
                flotar: { y: -(f || 20), duration: 1400 },
                temblor: { x: { from: -(f || 4), to: f || 4 }, duration: 45 },
                estirar: { scaleY: i.ey * (1 + (f || 8) / 100), scaleX: i.ex * (1 - (f || 8) / 200), duration: 600 }
            }[nombre];
            if (!efecto) return console.warn('MotorNovela: efecto desconocido "' + nombre + '"');
            if (i.datos.velocidad) efecto.duration /= i.datos.velocidad;
            t.add(Object.assign(base, efecto));
        });
    }

    // mover: { id, x, y, angulo, alfa, estirarX, estirarY, duracion, efecto }
    moverImagen(m, instantaneo) {
        const i = this.imagenes[m.id];
        if (!i) return console.warn('MotorNovela: no hay ninguna imagen "' + m.id + '"');
        const W = this.escena.scale.width, H = this.escena.scale.height;
        const fin = {};
        if (m.x !== undefined) fin.x = nvMedida(m.x, W);
        if (m.y !== undefined) fin.y = nvMedida(m.y, H);
        if (m.angulo !== undefined) fin.angle = m.angulo;
        if (m.alfa !== undefined) fin.alpha = m.alfa;
        if (m.estirarX !== undefined) fin.scaleX = m.estirarX;
        if (m.estirarY !== undefined) fin.scaleY = m.estirarY;
        ['x', 'y', 'angulo', 'alfa', 'estirarX', 'estirarY', 'efecto', 'fuerza', 'velocidad'].forEach(k => {
            if (m[k] === undefined) return;
            i.datos = Object.assign({}, i.datos, { [k]: m[k] });
            this.preajustes[m.id] = Object.assign({}, this.preajustes[m.id], { [k]: m[k] });
        });

        // Si habia un movimiento a medias, termina donde le tocaba antes de empezar el nuevo
        this.escena.tweens.getTweensOf(i.capa).forEach(t => t.complete());
        if (instantaneo || m.duracion === 0) Object.entries(fin).forEach(([k, v]) => { i.capa[k] = v; });
        else this.escena.tweens.add(Object.assign({ targets: i.capa, duration: m.duracion || 500, ease: m.curva || 'Sine.easeInOut' }, fin));
        if (m.efecto !== undefined || m.fuerza !== undefined || m.velocidad !== undefined) this.ponerEfectos(i);
    }

    quitarImagen(id, inmediato) {
        const i = this.imagenes[id];
        if (!i) return;
        delete this.imagenes[id];
        const borrar = () => {
            this.escena.tweens.killTweensOf([i.img, i.capa]);
            i.capa.destroy();
        };
        if (inmediato) return borrar();
        this.escena.tweens.killTweensOf(i.capa);
        this.escena.tweens.add({ targets: i.capa, alpha: 0, duration: 200, onComplete: borrar });
    }

    // ----- Guardar y cargar -----
    leerRanura(ranura) {
        try { return JSON.parse(localStorage.getItem(this.clave + ranura)); } catch (e) { return null; }
    }

    guardar(ranura = 1) {
        const d = this.dialogos;
        if (this.ocupado || !d.estaActivo) return false;
        const datos = {
            version: 1, fecha: new Date().toLocaleString(), estado: this.estado,
            variables: this.variables, visibles: this.visibles,
            cuadros: Object.values(this.cuadros).map(c => c.datos),
            imagenes: Object.values(this.imagenes).map(i => i.datos),
            preajustes: this.preajustes,
            historial: d.obtenerHistorial(), vista: d.textoPlano.slice(0, 40)
        };
        try {
            localStorage.setItem(this.clave + ranura, JSON.stringify(datos));
            return true;
        } catch (e) {
            console.error('MotorNovela: no se pudo guardar', e);
            return false;
        }
    }

    cargar(ranura = 1) {
        const datos = this.leerRanura(ranura);
        if (!datos) return false;
        const paso = (this.historia[datos.estado.escena] || [])[datos.estado.indice];
        if (!paso) return false;   // el guion cambio y esa linea ya no existe

        this.reiniciar();
        this.reemplazarVariables(datos.variables);
        Object.assign(this.estado, { escena: datos.estado.escena, indice: datos.estado.indice });
        this.ponerFondo(datos.estado.fondo);
        this.colorearFondo(datos.estado.colorFondo || null, true, !!datos.estado.colorAuto);
        this.ponerMusica(datos.estado.musica);
        datos.cuadros.forEach(c => this.ponerCuadro(c));
        (datos.imagenes || []).forEach(i => this.ponerImagen(i, true, false));
        if (datos.preajustes) this.preajustes = datos.preajustes;
        this.visibles = datos.visibles;
        Object.values(this.visibles).forEach(v => this.dialogos.mostrarRetrato(v));
        // Sin alMostrar: sus efectos ya estan dentro de lo guardado
        this.mostrar(Object.assign({}, paso, { alMostrar: null, limpiarRetratos: false, imagen: null, mover: null, quitarImagen: null }), false);
        this.dialogos.historial = datos.historial;
        return true;
    }

    // ----- Interfaz -----
    boton(x, y, etiqueta, alPulsar, tamano = 22) {
        const b = this.escena.add.text(x, y, etiqueta, {
            fontFamily: 'Arial, sans-serif', fontSize: tamano + 'px', color: '#ffffff',
            backgroundColor: '#1d2b3a', padding: { x: 12, y: 10 }
        }).setInteractive({ useHandCursor: true });
        b.esBotonMotor = true;
        b.on('pointerdown', () => {
            this.dialogos.momentoApertura = this.escena.time.now;
            alPulsar();
        });
        return b;
    }

    // Con el cuadro arriba, los botones bajan al pie de la pantalla para no tapar el texto
    colocarBarra(abajo) {
        if (!this.barra || !this.barra.list.length) return;
        this.barra.y = abajo ? this.escena.scale.height - this.barra.list[0].height - 24 : 0;
    }

    crearBarra() {
        this.barra = this.escena.add.container(0, 0).setDepth(DIALOGOS_PROFUNDIDAD + 3);
        const d = this.dialogos;
        let x = this.escena.scale.width - 12;
        [
            ['Cargar', () => this.abrirRanuras('cargar')],
            ['Guardar', () => this.abrirRanuras('guardar')],
            ['Saltar', () => d.saltar()],
            ['Auto', () => d.alternarAutoAvance()],
            ['Historial', () => d.abrirHistorial()]
        ].forEach(([nombre, accion]) => {
            const b = this.boton(0, 12, nombre, () => { if (!this.panel) accion(); });
            x -= b.width;
            b.setX(x);
            x -= 8;
            this.barra.add(b);
            if (nombre === 'Auto') this.botonAuto = b;
        });
    }

    abrirRanuras(modo) {
        if (this.panel) return;
        const d = this.dialogos, W = this.escena.scale.width, H = this.escena.scale.height;
        d.cancelarAuto();
        if (d.eventoEscritura) d.eventoEscritura.paused = true;

        const velo = this.escena.add.rectangle(0, 0, W, H, 0x000000, 0.85).setOrigin(0).setInteractive();
        velo.esBotonMotor = true;
        this.panel = this.escena.add.container(0, 0, [velo]).setDepth(DIALOGOS_PROFUNDIDAD + 100);
        // Los botones de respuesta no deben recibir toques detras del panel
        d.botonesRespuestas.forEach(b => b.fondo.disableInteractive());

        const poner = (y, etiqueta, accion) => {
            const b = this.boton(W / 2, y, etiqueta, accion, 24).setOrigin(0.5);
            this.panel.add(b);
        };
        const alto = 90, inicio = H / 2 - (this.ranuras + 1) * alto / 2;
        poner(inicio, modo === 'guardar' ? 'GUARDAR PARTIDA' : 'CARGAR PARTIDA', () => {});
        for (let i = 1; i <= this.ranuras; i++) {
            const s = this.leerRanura(i);
            poner(inicio + i * alto, i + '. ' + (s ? s.fecha + '\n' + s.vista : '- vacia -'), () => {
                if (modo === 'guardar') {
                    const bien = this.guardar(i);
                    this.cerrarPanel();
                    if (bien) this.abrirRanuras('guardar');
                } else if (s) {
                    this.cerrarPanel();
                    this.cargar(i);
                }
            });
        }
        poner(inicio + (this.ranuras + 1) * alto, 'Cerrar', () => this.cerrarPanel());
    }

    cerrarPanel() {
        if (!this.panel) return;
        const d = this.dialogos;
        this.panel.destroy();
        this.panel = null;
        d.botonesRespuestas.forEach(b => b.fondo.setInteractive({ useHandCursor: true }));
        if (d.eventoEscritura) d.eventoEscritura.paused = false;
        else d.programarAuto();
    }
}
