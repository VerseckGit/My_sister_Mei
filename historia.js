// Estilos de cuadro. La historia va en escenas/*.novela
const ESTILOS = {
    // Franja inferior: linea fina arriba a todo el ancho y degradado oscuro que se desvanece hacia abajo
    cine:     { forma: 'degradado', x: 0, y: 'abajo', ancho: '100%', alto: 244, margen: 0,   // 244 = misma altura de arranque (y=1036) que la caja base, llegando al borde de la pantalla
                color: '#05070d', opacidad: 0.92, opacidadFinal: 0.37, curva: 1,
                colorBorde: '#ffffff', grosorBorde: 3, relleno: 36, colorTexto: '#ffffff',
                tamanoNombre: 26, colorNombreFondo: '#ffffff', colorNombreTexto: '#05070d' },
    // Igual que cine pero arriba: linea abajo, degradado hacia el borde superior y nombre por debajo
    cine_arriba: { forma: 'degradado', invertido: true, x: 0, y: 'arriba', ancho: '100%', alto: 244, margen: 0,
                color: '#05070d', opacidad: 0.92, opacidadFinal: 0.37, curva: 1,
                colorBorde: '#ffffff', grosorBorde: 3, relleno: 36, colorTexto: '#ffffff',
                tamanoNombre: 26, colorNombreFondo: '#ffffff', colorNombreTexto: '#05070d' },
    grito:    { forma: 'grito', color: '#ffffff', colorBorde: '#e63946', colorTexto: '#101820',
                ancho: 'auto', alto: 'auto', anchoMax: 520, estiloTexto: 'bold', tamanoTexto: 36 },
    pensar:   { forma: 'pensamiento', color: '#eef4ff', colorBorde: '#5a6b8c', colorTexto: '#26324a',
                ancho: 'auto', alto: 'auto', anchoMax: 500, estiloTexto: 'italic' },
    globo:    { forma: 'ovalo', color: '#ffffff', colorBorde: '#101820', colorTexto: '#101820',
                ancho: 'auto', alto: 'auto', anchoMax: 480 },
    terminal: { forma: 'pixel', color: '#06130a', colorBorde: '#39ff88', colorTexto: '#39ff88',
                fuente: 'Courier New, monospace', ancho: 'auto', alto: 'auto', anchoMax: 520 }
};

