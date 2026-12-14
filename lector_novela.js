// LectorNovela: convierte archivos .novela (texto) en los pasos que entiende MotorNovela.
const LectorNovela = {
    // En preload()
    cargar(escena, nombres, carpeta = 'escenas/') {
        nombres.forEach(n => escena.load.text('novela:' + n, carpeta + n + '.novela'));
    },

    // En create(): devuelve el objeto historia
    historia(escena, nombres) {
        const h = {};
        nombres.forEach(n => {
            const texto = escena.cache.text.get('novela:' + n);
            if (texto === undefined) throw new Error('No se pudo cargar ' + n + '.novela');
            h[n] = this.compilar(texto, n);
        });
        return h;
    },

    // 'x=10 origen=0.5,1 efecto=flotar,estirar' -> objeto
    opciones(texto) {
        const o = {};
        (texto.match(/[^\s=]+=("[^"]*"|\S+)|\S+/g) || []).forEach(trozo => {
            const i = trozo.indexOf('=');
            if (i < 0) { o.estilo = trozo; return; }
            const k = trozo.slice(0, i), v = trozo.slice(i + 1).replace(/^"|"$/g, '');
            const valor = x => x === 'true' ? true : x === 'false' ? false : x !== '' && !isNaN(x) ? Number(x) : x;
            if (k === 'origen' || k === 'cola') {
                const [x, y] = v.split(',').map(valor);
                o[k] = { x, y };
            } else if (k === 'efecto') o[k] = v === 'nada' ? [] : v.split(',');
            else o[k] = valor(v);
        });
        return o;
    },

    compilar(fuente, archivo) {
        const lineas = [];
        fuente.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((cruda, i) => {
            const t = cruda.trim();
            if (!t || t.startsWith('#') || t.startsWith('//')) return;
            lineas.push({ t, n: i + 1, s: cruda.match(/^\s*/)[0].replace(/\t/g, '    ').length });
        });

        const pasos = [], etiquetas = {}, saltos = [];
        let i = 0;
        const error = (l, msg) => { throw new Error(archivo + '.novela, línea ' + l.n + ': ' + msg); };
        const saltarA = destino => {
            if (destino === 'FIN') pasos.push({ fin: true });
            else { const p = { destino }; pasos.push(p); saltos.push(p); }
        };

        // Lee todas las líneas con sangría >= la del bloque
        const bloque = sangria => {
            let pregunta = null;
            while (i < lineas.length && lineas[i].s >= sangria) {
                const l = lineas[i], t = l.t;
                let m;
                if (l.s > sangria) error(l, 'sangría de más');

                if (t.startsWith('- ')) { respuestas(sangria, pregunta); pregunta = null; continue; }
                if (/^si\s.+:$/.test(t)) { condicion(sangria); pregunta = null; continue; }
                if (/^sino(\s+si\s.+)?:$/.test(t)) error(l, '"sino" sin un "si" antes');
                i++;
                pregunta = null;

                if ((m = t.match(/^~\s*(\S+)$/))) etiquetas[m[1]] = pasos.length;
                else if ((m = t.match(/^=>\s*(\S+)$/))) saltarA(m[1]);
                else if ((m = t.match(/^fondo\s+(\S+)(?:\s+fundido=(\d+))?$/))) pasos.push({ fondo: m[1] === 'nada' ? null : m[1], fundido: Number(m[2]) || 0 });
                else if ((m = t.match(/^colorear\s+fondo\s+(.+)$/))) pasos.push({ colorFondo: this.opciones(m[1]) });
                else if (t === 'colorear nada') pasos.push({ colorFondo: null });
                else if ((m = t.match(/^musica\s+(\S+)(?:\s+fundido=(\d+))?$/))) pasos.push({ musica: m[1] === 'nada' ? null : m[1], fundidoMusica: Number(m[2]) || 0 });
                else if ((m = t.match(/^sonido\s+(\S+)$/))) pasos.push({ sonido: m[1] });
                else if ((m = t.match(/^esperar\s+(\d+)$/))) pasos.push({ esperar: Number(m[1]) });
                else if ((m = t.match(/^hacer\s+(\w+)((?:\s+\S+)*)$/))) {
                    const args = m[2].trim() ? m[2].trim().split(/\s+/).map(x => isNaN(x) ? x : Number(x)) : [];
                    pasos.push({ hacer: args.length ? [m[1]].concat(args) : m[1] });
                }
                else if ((m = t.match(/^sacudir(?:\s+(\d+))?(?:\s+([\d.]+))?$/))) pasos.push({ sacudir: { ms: Number(m[1]) || 400, fuerza: Number(m[2]) || 0.01 } });
                else if (t === 'limpiar retratos') pasos.push({ limpiarRetratos: true });
                else if ((m = t.match(/^poner\s+([\w.]+)\s*(\+=|-=|=)\s*(.+)$/))) {
                    const crudo = m[3].trim();
                    const v = crudo === 'true' ? true : crudo === 'false' ? false : !isNaN(crudo) ? Number(crudo) : crudo.replace(/^["']|["']$/g, '');
                    if (m[2] === '=') pasos.push({ fijar: { [m[1]]: v } });
                    else if (typeof v !== 'number') error(l, 'solo se pueden sumar o restar números');
                    else pasos.push({ sumar: { [m[1]]: m[2] === '+=' ? v : -v } });
                }
                else if ((m = t.match(/^mostrar\s+(\w+)(?:\s*=\s*(\w+))?((?:\s+\w+=("[^"]*"|\S+))*)$/))) {
                    const img = Object.assign(this.opciones(m[3]), { id: m[1], heredar: true });
                    if (m[2]) img.clave = m[2];
                    pasos.push({ imagen: img });
                }
                else if ((m = t.match(/^mover\s+(\w+)((?:\s+\w+=\S+)+)$/))) pasos.push({ mover: Object.assign(this.opciones(m[2]), { id: m[1] }) });
                else if ((m = t.match(/^quitar\s+cartel\s+(\w+)$/))) pasos.push({ quitarCuadro: m[1] });
                else if ((m = t.match(/^quitar\s+(\w+)$/))) pasos.push({ quitarImagen: m[1] });
                else if ((m = t.match(/^cartel\s+(\w+)\s+"([^"]*)"\s*(.*)$/))) pasos.push({ cuadro: { id: m[1], texto: m[2], caja: this.opciones(m[3]) } });
                else {
                    // Diálogo:  Nombre (expresión) [caja]: texto      Narrador: texto suelto
                    const paso = {};
                    let caja;
                    if ((m = t.match(/^([^:\[\]()]{1,30}?)\s*(?:\(([^)]*)\))?\s*(?:\[([^\]]*)\])?\s*:\s+(.*)$/))) {
                        paso.nombre = m[1];
                        if (m[2]) paso.expresion = m[2];
                        caja = m[3];
                        paso.texto = m[4];
                    } else if ((m = t.match(/^(?:\[([^\]\/]*=[^\]]*)\])?\s*:?\s*(.*)$/))) {
                        caja = m[1];
                        paso.texto = m[2];
                    }
                    if (caja) paso.caja = this.opciones(caja);
                    pasos.push(paso);
                    pregunta = paso;
                }
            }
        };

        const hijos = sangria => {
            if (i < lineas.length && lineas[i].s > sangria) bloque(lineas[i].s);
        };

        const respuestas = (sangria, pregunta) => {
            if (!pregunta) pasos.push(pregunta = { texto: '' });
            pregunta.respuestas = [];
            const finales = [];
            while (i < lineas.length && lineas[i].s === sangria && lineas[i].t.startsWith('- ')) {
                const m = lineas[i].t.match(/^-\s+(.*?)(?:\s*\[si\s+([^\]]+)\])?(?:\s*=>\s*(\S+))?$/);
                const r = { texto: m[1], salta: pasos.length };
                if (m[2]) r.si = m[2];
                pregunta.respuestas.push(r);
                i++;
                hijos(sangria);
                if (m[3]) saltarA(m[3]);
                const salida = { salta: 0 };
                pasos.push(salida);
                finales.push(salida);
            }
            finales.forEach(p => { p.salta = pasos.length; });
        };

        const condicion = sangria => {
            const finales = [];
            let m = lineas[i].t.match(/^si\s+(.+):$/);
            while (m) {
                const prueba = m[1] ? { saltaSiNo: m[1], salta: 0 } : null;
                if (prueba) pasos.push(prueba);
                i++;
                hijos(sangria);
                const salida = { salta: 0 };
                pasos.push(salida);
                finales.push(salida);
                if (prueba) prueba.salta = pasos.length;
                const sig = lineas[i];
                m = prueba && sig && sig.s === sangria ? sig.t.match(/^sino(?:\s+si\s+(.+))?:$/) : null;
            }
            finales.forEach(p => { p.salta = pasos.length; });
        };

        if (lineas.length) bloque(lineas[0].s);
        if (i < lineas.length) error(lineas[i], 'sangría incorrecta');
        // Un destino es una marca de este archivo o, si no existe, otro archivo
        saltos.forEach(p => {
            if (p.destino in etiquetas) p.salta = etiquetas[p.destino];
            else p.ir = p.destino;
            delete p.destino;
        });
        return pasos;
    }
};
if (typeof module !== 'undefined') module.exports = LectorNovela;
