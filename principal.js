const ESCENAS = ["inicio", "game_over_1", "game_over_2", "agarrar_pechos"]; // un archivo escenas/NOMBRE.novela por cada una
new Phaser.Game({
  type: Phaser.AUTO,
  width: 720,
  height: 1280,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: {
    preload() {
      // PNGs de Mei
      this.load.image("mei_normal", "assets/imgs/mei/normal.png");
      this.load.image("mei_molesta_1", "assets/imgs/mei/molesta_1.png");
      this.load.image("mei_molesta_2", "assets/imgs/mei/molesta_2.png");
      this.load.image("mei_triste", "assets/imgs/mei/triste.png");
      this.load.image("mei_puchero", "assets/imgs/mei/puchero.png");
      this.load.image("mei_pensativa", "assets/imgs/mei/pensativa.png");
      this.load.image("mei_sonrisa", "assets/imgs/mei/sonrisa.png");
      this.load.image("mei_gritando", "assets/imgs/mei/gritando.png");
      this.load.image("mei_juguetona", "assets/imgs/mei/juguetona.png");
      this.load.image("mei_nerviosa", "assets/imgs/mei/nerviosa.png");
      this.load.image("mei_asustada", "assets/imgs/mei/asustada.png");

      // Tatjetas de Mei
      this.load.image(
        "mei_tocando_pechos",
        "assets/imgs/tarjetas/tocando_pechos.png"
      );
      this.load.image(
        "mei_tocando_pechos_2",
        "assets/imgs/tarjetas/tocando_pechos_2.png"
      );
      this.load.image(
        "mei_tocando_pechos_3",
        "assets/imgs/tarjetas/tocando_pechos_3.png"
      );
      this.load.image(
        "mei_tocando_pechos_4",
        "assets/imgs/tarjetas/tocando_pechos_4.png"
      );

      // Fondos
      this.load.image("casa_puerta", "assets/imgs/fondos/casa_puerta.png");
      this.load.image("habitacion", "assets/imgs/fondos/habitacion.png");
      this.load.image("rosa", "assets/imgs/fondos/rosa.png");

      // Capas de color
      this.load.image("capa_roja", "assets/imgs/capas/capa_roja.png");

      // Sonidos
      this.load.audio("tecleo", "assets/audio/sonidos/tecleo_maquina.wav");
      this.load.audio("voz", "assets/audio/sonidos/voz.wav");
      this.load.audio("telefono", "assets/audio/sonidos/telefono.mp3");
      this.load.audio("pasos", "assets/audio/sonidos/pasos.mp3");

      // Musica
      this.load.audio("divertido", "assets/audio/musica/divertido.mp3");
      this.load.audio("neutro", "assets/audio/musica/neutro.mp3");
      this.load.audio("error", "assets/audio/musica/error.mp3");

      LectorNovela.cargar(this, ESCENAS);
    },
    create() {
      let historia;
      try {
        historia = LectorNovela.historia(this, ESCENAS);
      } catch (e) {
        this.add.text(20, 20, e.message, {
          fontSize: "28px",
          wordWrap: { width: 680 },
        });
        return;
      }
      window.novela = new MotorNovela(this, {
        cajaBase: ESTILOS.cine,
        dialogos: {
          sonidoTecleo: "tecleo",
          volumenTecleo: 0.5,
          cadaCuantasLetrasSuena: 2, // 1 = en todas las letras; 2 o 3 suena menos pesado
          voces: {
            Mei: { detune: 300, volumen: 0.2, variacion: 80 }, // más aguda
            Yo: { detune: -600, volumen: 0.2, variacion: 80 }, // más grave y con variación al azar
            Pensamientos: { detune: -600, volumen: 0.2, variacion: 80 }, // más grave y con variación al azar
          },
        },
        imagenes: {
          mei: {
            clave: "mei_normal",
            x: 360,
            y: 1280,
            escala: 0.5,
            origen: { x: 0.5, y: 1 },
            entrada: "estirar",
          },
          mei_cerca: {
            clave: "mei_normal",
            x: 360,
            y: 1280,
            escala: 0.55,
            origen: { x: 0.5, y: 1 },
            entrada: "estirar",
          },
          mei_tarjeta: {
            clave: "mei_normal",
            x: 360,
            y: 640,
            escala: 0.63,
            origen: { x: 0.5, y: 0.5 },
            entrada: "arriba",
          },
        },
        capasHablante: {
          Mei: { colorFondo: { color: "#B9473D", alfa: 0.5 } },
          Yo: { colorFondo: { color: "#403CB7", alfa: 0.5 } },
        },
        id: "demo",
        historia,
        estilos: ESTILOS,
        variables: { jugador: "Alejandro", amistad: 0 },
        alFinal: (n) => this.time.delayedCall(1500, () => n.iniciar()),
      });
      window.novela.iniciar();
    },
  },
});
