// Historia, personajes y estructura de los capítulos.

export const SPEAKERS = {
  narr: { name: '', color: '#e4dcff' },
  tibocs: { name: 'TIBOCS', color: '#4ff0d0' },
  nora: { name: 'NORA', color: '#c08bff' },
  recolector: { name: 'EL RECOLECTOR', color: '#ff9f1c' },
  volt: { name: 'VOLT', color: '#3ad7ff' },
  ohm: { name: 'OHM', color: '#ffe14d' },
  hidra: { name: 'NÚCLEO HIDRA', color: '#00e5c0' },
  spectra: { name: 'SPECTRA', color: '#c77dff' },
  trum: { name: 'CARLITOS TRUM', color: '#ff4d4d' },
}

export const PROLOGUE = [
  ['narr', 'Año 2099. Totown era una ciudad pequeña, ruidosa y feliz: mercados de neón, tranvías oxidados y vecinos que se saludaban por su nombre.'],
  ['narr', 'Hasta que llegó TrumCorp. Su dueño, el magnate Carlitos Trum, compró la ciudad entera con un contrato... que nadie firmó.'],
  ['narr', 'Su plan: demoler Totown y levantar en su lugar la Torre Trum, el casino más alto y más dorado de la historia.'],
  ['narr', 'En una sola noche, sus drones tomaron las calles. Los vecinos huyeron a los túneles del metro.'],
  ['narr', 'Pero en un taller escondido, la Resistencia terminó de reparar su última esperanza: el caza CHISPA-7.'],
  ['narr', 'Y a quien lo pilota: TIBOCS.'],
]

export const CHAPTERS = [
  {
    num: 1,
    title: 'Suburbios Oxidados',
    desc: 'Los drones de TrumCorp arrasan los barrios del sur. Hay que frenarlos.',
    theme: 'suburbios',
    boss: 'recolector',
    par: 240,
    transpose: 0,
    intro: [
      ['nora', 'Tibocs, ¿me copias? Aquí Nora, desde los túneles. ¿Cómo va el Chispa?'],
      ['tibocs', 'Ruidoso, rápido y con olor a quemado. Perfecto.'],
      ['nora', 'Los drones de TrumCorp están arrasando los Suburbios. Si los dejamos avanzar, encontrarán los túneles.'],
      ['nora', 'Limpia la zona. Muévete, apunta y no dejes de disparar.'],
      ['nora', 'Y acuérdate del IMPULSO: te vuelve intocable durante un instante. Úsalo para atravesar el peligro.'],
      ['tibocs', 'Entendido. Hora de devolverle el ruido a Totown.'],
    ],
    objectives: [
      {
        kind: 'kill', target: 20, text: 'Elimina drones de TrumCorp',
        spawn: { rate: 0.9, max: 10, mix: { grunt: 6, runner: 2 } },
        radio: [
          ['nora', 'Los cristales que sueltan son chatarra útil. Recógelos: el Chispa se hace más fuerte.'],
          ['nora', 'Al eliminar enemigos cargas el EMP. Cuando esté lleno, ¡suéltalo y borra todas las balas!'],
        ],
      },
      {
        kind: 'survive', target: 35, text: 'Resiste la contraofensiva',
        spawn: { rate: 1.5, max: 16, mix: { grunt: 5, runner: 3, kamikaze: 1.2 } },
        radio: [
          ['nora', '¡Kamikazes! Si uno empieza a parpadear, aléjate o atraviésalo con el impulso.'],
          ['tibocs', 'Entendido. Nada de abrazos.'],
        ],
      },
    ],
    bossIntro: [
      ['nora', '¡Tibocs, algo enorme viene por la avenida! La lectura de energía es... absurda.'],
      ['recolector', 'DEUDA DETECTADA. CIUDADANO SIN CONTRATO. PROCEDIENDO AL EMBARGO.'],
      ['tibocs', '¿Embargo? Yo no le debo nada a nadie.'],
      ['recolector', 'TODO TOTOWN LE DEBE A TRUMCORP. TODO SERÁ RECOLECTADO.'],
      ['nora', 'Cuando embista, esquívalo. ¡Si choca contra algo se quedará aturdido y expuesto!'],
    ],
    outro: [
      ['recolector', 'ERROR... DEUDA... CANCELADA...'],
      ['nora', '¡Lo lograste! Los Suburbios vuelven a ser nuestros. Los vecinos están saliendo a la calle.'],
      ['nora', 'Pero el Recolector transmitía datos a alguien. La señal viene del Mercado Neón.'],
      ['tibocs', 'Entonces vamos de compras.'],
    ],
  },
  {
    num: 2,
    title: 'Mercado Neón',
    desc: 'Recupera los núcleos con los planos de la Torre Trum.',
    theme: 'mercado',
    boss: 'gemelas',
    par: 300,
    transpose: 3,
    coreLabel: 'NÚCLEO',
    intro: [
      ['nora', 'El Mercado Neón. Antes vendían los mejores tacos de la ciudad. Ahora es un almacén de TrumCorp.'],
      ['nora', 'Los comerciantes escondieron núcleos de datos con los planos de la Torre Trum, pero los drones se los llevaron.'],
      ['tibocs', '¿Y cómo los recupero?'],
      ['nora', 'Los drones portadores llevan un aro dorado. Derríbalos y recoge lo que suelten.'],
    ],
    objectives: [
      {
        kind: 'collect', target: 6, text: 'Recupera los núcleos de datos', carrierChance: 0.2,
        spawn: { rate: 1.2, max: 14, mix: { grunt: 4, runner: 3, shooter: 2 } },
        radio: [['nora', 'Los artilleros mantienen la distancia. No te quedes quieto delante de ellos.']],
      },
      {
        kind: 'kill', target: 30, text: 'Despeja el mercado',
        spawn: { rate: 1.6, max: 18, mix: { grunt: 3, runner: 3, shooter: 3, kamikaze: 1.5 } },
        radio: [['nora', '¡Ya casi! Limpia el mercado y los comerciantes podrán volver.']],
      },
    ],
    bossIntro: [
      ['volt', 'Mira, Ohm. Una plaga en nuestro mercado.'],
      ['ohm', 'Las plagas se fríen, Volt. Con mucho voltaje.'],
      ['tibocs', '¿Ustedes dos son el comité de bienvenida?'],
      ['volt', 'Somos las GEMELAS VOLTIO. Y tú eres un cortocircuito.'],
      ['nora', '¡Cuidado con el rayo que las une! Cuando parpadee, sal de en medio: va a encenderse.'],
    ],
    outro: [
      ['ohm', 'Volt... se apagaron... las luces...'],
      ['nora', 'Los núcleos están intactos. Estoy descifrando los planos... ¡Ajá!'],
      ['nora', 'La Torre Trum se alimenta de la Planta Hidroeléctrica. Si la apagamos, sus defensas caen.'],
      ['tibocs', 'Siguiente parada: la planta.'],
    ],
  },
  {
    num: 3,
    title: 'Planta Hidroeléctrica',
    desc: 'Corta la energía que alimenta la Torre Trum.',
    theme: 'planta',
    boss: 'hidra',
    par: 330,
    transpose: -2,
    intro: [
      ['nora', 'La Planta Hidroeléctrica daba luz gratis a toda la ciudad. TrumCorp ahora cobra cada chispa.'],
      ['nora', 'Hay cuatro generadores reforzados. Destrúyelos y la Torre perderá la mitad de su energía.'],
      ['tibocs', 'Cuatro generadores, un Chispa. Me gustan esas probabilidades.'],
    ],
    objectives: [
      {
        kind: 'destroy', structure: 'generator', text: 'Destruye los generadores',
        positions: [[0.18, 0.22], [0.82, 0.22], [0.18, 0.78], [0.82, 0.78]],
        spawn: { rate: 1.1, max: 14, mix: { grunt: 3, shooter: 2, tank: 1, runner: 2 } },
        radio: [['nora', 'Las flechas del borde de la pantalla te guían hacia los generadores. Los blindados aguantan mucho: mantén la distancia.']],
      },
      {
        kind: 'survive', target: 45, text: 'Resiste la sobrecarga',
        spawn: { rate: 2.0, max: 22, mix: { grunt: 3, runner: 3, tank: 1.2, splitter: 1.5, kamikaze: 1.5 } },
        radio: [['nora', '¡Sobrecarga en la planta! Resiste hasta que se estabilice. Los divisores se parten al morir.']],
      },
    ],
    bossIntro: [
      ['nora', 'Tibocs... la planta no está vacía. Hay una IA controlando la red.'],
      ['hidra', 'SOY LA RED. SOY CADA ENCHUFE, CADA FAROLA, CADA BOMBILLA DE TOTOWN.'],
      ['hidra', 'SIN MÍ, VUESTRA CIUDAD ES OSCURIDAD.'],
      ['tibocs', 'Preferimos velas antes que pagar tu factura.'],
      ['nora', 'Sus cápsulas orbitales la protegen. ¡Destrúyelas para romper el escudo!'],
    ],
    outro: [
      ['hidra', 'APAGANDO... SISTEMAS... ¿QUÉ ES... ESTE SILENCIO...?'],
      ['nora', '¡Apagón total en la Torre! Funciona con generadores de emergencia.'],
      ['nora', 'Los ejecutivos huyen por el Distrito Financiero. Necesitamos sus tarjetas de acceso para subir.'],
      ['tibocs', 'Ya era hora de que alguien les pidiera una tarjeta a ellos.'],
    ],
  },
  {
    num: 4,
    title: 'Distrito Financiero',
    desc: 'Francotiradores en cada azotea y tarjetas de acceso que robar.',
    theme: 'financiero',
    boss: 'spectra',
    par: 360,
    transpose: 5,
    coreLabel: 'TARJETA',
    intro: [
      ['nora', 'El Distrito Financiero. Rascacielos de cristal y francotiradores en cada azotea.'],
      ['nora', 'Cuando veas una línea roja apuntándote, ¡muévete! Esa bala no perdona.'],
      ['tibocs', 'Línea roja, moverse. Anotado.'],
    ],
    objectives: [
      {
        kind: 'kill', target: 36, text: 'Neutraliza la seguridad del distrito',
        spawn: { rate: 1.6, max: 18, mix: { grunt: 2, runner: 2, shooter: 2, sniper: 1.5, splitter: 1.2 } },
        radio: [['nora', 'Los francotiradores se quedan lejos. Acércate rápido o usa el impulso cuando disparen.']],
      },
      {
        kind: 'collect', target: 5, text: 'Roba tarjetas de acceso', carrierChance: 0.2,
        spawn: { rate: 1.8, max: 20, mix: { grunt: 2, runner: 2, shooter: 2, sniper: 1.5, tank: 1, kamikaze: 1.5 } },
        radio: [['nora', 'Los ejecutivos se las dieron a los drones portadores. Ya sabes: aro dorado.']],
      },
    ],
    bossIntro: [
      ['spectra', 'Seguridad de TrumCorp. Nadie sube a la Torre sin cita previa.'],
      ['tibocs', '¿Y dónde pido una cita?'],
      ['spectra', 'En el más allá.'],
      ['nora', 'Es SPECTRA, la jefa de seguridad. Usa hologramas para confundirte.'],
      ['nora', '¡Las copias son más transparentes! Concéntrate en la real.'],
    ],
    outro: [
      ['spectra', 'Tienes talento, piloto... Él no es lo que parece... Su Torre... no es un casino...'],
      ['nora', '¿Qué quiso decir con eso? Tibocs, tengo las tarjetas. El ascensor principal está abierto.'],
      ['nora', 'Es la hora. Sube a la Torre Trum y acaba con esto.'],
      ['tibocs', 'Pon la tetera, Nora. Vuelvo para la cena.'],
    ],
  },
  {
    num: 5,
    title: 'Torre Trum',
    desc: 'El enfrentamiento final contra el dueño de TrumCorp.',
    theme: 'torre',
    boss: 'trum',
    par: 420,
    transpose: -4,
    intro: [
      ['nora', 'Estás en la base de la Torre Trum. Es... dorada. Muy dorada. Demasiado dorada.'],
      ['nora', 'Tres cañones antiaéreos protegen la entrada. Destrúyelos y la Resistencia entrará detrás de ti.'],
      ['tibocs', 'Toda la ciudad está mirando, ¿verdad?'],
      ['nora', 'Toda la ciudad, Tibocs. Todo Totown.'],
    ],
    objectives: [
      {
        kind: 'destroy', structure: 'turret', text: 'Destruye los cañones antiaéreos',
        positions: [[0.5, 0.16], [0.16, 0.8], [0.84, 0.8]],
        spawn: { rate: 1.4, max: 18, mix: { grunt: 2, shooter: 2, tank: 1.2, kamikaze: 1.5, sniper: 1 } },
        radio: [['nora', 'Los cañones disparan ráfagas. Muévete en círculos alrededor y no te quedes en su línea de fuego.']],
      },
      {
        kind: 'survive', target: 50, text: 'Resiste hasta que llegue la Resistencia',
        spawn: { rate: 2.3, max: 26, mix: { grunt: 2, runner: 3, tank: 1.5, splitter: 1.5, kamikaze: 2, sniper: 1, shooter: 2 } },
        radio: [['nora', '¡Aguanta! ¡Los vecinos vienen en camino con todo lo que tienen!']],
      },
    ],
    bossIntro: [
      ['trum', '¿Tibocs? Nunca había oído hablar de ti. Y eso que conozco a TODO el mundo. A los mejores.'],
      ['trum', 'Esta Torre es preciosa. La más alta. La más dorada. Todos dicen que es la mejor torre de la historia.'],
      ['tibocs', 'Todos los que trabajan para ti, querrás decir.'],
      ['trum', '¿Sabes qué es Totown sin mí? Un pueblito. ¡Yo la voy a hacer grandiosa otra vez!'],
      ['tibocs', 'Totown ya era grandiosa. Vengo a devolvérsela a su gente.'],
      ['trum', 'Error. Gran error. ¡Estás DESPEDIDO!'],
    ],
    outro: [
      ['trum', 'Esto... esto es fake news... Tremendamente... fake...'],
      ['nora', 'Tibocs... ¡TIBOCS! La señal de TrumCorp ha caído en toda la ciudad.'],
      ['nora', 'Los drones se están apagando. La gente sale de los túneles... ¡están cantando!'],
      ['tibocs', 'Dile a todos que ya pueden volver a casa.'],
    ],
    epilogue: [
      ['narr', 'Carlitos Trum fue encontrado horas después, intentando venderle la Torre a una bandada de palomas.'],
      ['narr', 'Los vecinos decidieron quedársela: hoy es el centro comunitario más alto del mundo, con tacos en la planta 80.'],
      ['narr', 'El Mercado Neón volvió a brillar. La Planta volvió a dar luz gratis. Y el Chispa-7 descansa en la plaza, cubierto de dibujos de niños.'],
      ['narr', 'Lo que de verdad había en la planta 100 de la Torre... sigue siendo un misterio.'],
      ['narr', 'Nadie sabe dónde está Tibocs ahora. Pero dicen que, cuando alguien abusa de Totown, se escucha un motor ruidoso, rápido... y con olor a quemado.'],
      ['narr', 'FIN. Gracias por jugar.'],
    ],
  },
]
