// Historia, personajes y misiones de la campaña.
//
// Formato de los diálogos:
//   ['hablante', 'texto']                    línea normal
//   ['hablante', 'texto', 'condición']       solo si se cumple la condición
//   { choice: 'pregunta', options: [...] }   decisión del jugador
// Condiciones: 'bandera', '!bandera', 'karma>=2', 'karma<=0', 'route=puerto'
// Opciones de decisión: { label, desc, set: { bandera: valor }, karma, scrap, reply: [líneas] }

export const SPEAKERS = {
  narr: { name: '', color: '#e4dcff' },
  tibocs: { name: 'TIBOCS', color: '#4ff0d0' },
  nora: { name: 'NORA', color: '#c08bff' },
  maya: { name: 'MAYA', color: '#7ad7ff' },
  rosa: { name: 'DOÑA ROSA', color: '#ff9f6b' },
  chatarrin: { name: 'CHATARRÍN', color: '#ffb347' },
  recolector: { name: 'EL RECOLECTOR', color: '#ff9f1c' },
  grua: { name: 'LA DEMOLEDORA', color: '#ffcc00' },
  volt: { name: 'VOLT', color: '#3ad7ff' },
  ohm: { name: 'OHM', color: '#ffe14d' },
  clausula: { name: 'NOTARIA CLÁUSULA', color: '#d9d9ff' },
  hidra: { name: 'NÚCLEO HIDRA', color: '#00e5c0' },
  ancla: { name: 'ALMIRANTE ANCLA', color: '#5aa9ff' },
  expreso: { name: 'EXPRESO TRUM', color: '#ff6a3d' },
  spectra: { name: 'SPECTRA', color: '#c77dff' },
  trum: { name: 'CARLITOS TRUM', color: '#ff4d4d' },
  cloud: { name: 'TRUMCLOUD', color: '#7df9ff' },
}

export const PROLOGUE = [
  ['narr', 'Año 2099. Totown era una ciudad pequeña, ruidosa y feliz: mercados de neón, tranvías oxidados y vecinos que se saludaban por su nombre.'],
  ['narr', 'Hasta que llegó TrumCorp. Su dueño, el magnate Carlitos Trum, compró la ciudad entera con un contrato... que nadie firmó.'],
  ['narr', 'Su plan: demoler Totown y levantar en su lugar la Torre Trum, el casino más alto y más dorado de la historia.'],
  ['narr', 'En una sola noche, sus drones tomaron las calles. Los vecinos huyeron a los túneles del metro.'],
  ['narr', 'Pero en un taller escondido, la Resistencia terminó de reparar su última esperanza: el caza CHISPA-7.'],
  ['narr', 'Y a quien lo pilota: TIBOCS.'],
]

export const ACTS = [
  { num: 1, title: 'Acto I · La chispa', desc: 'Recuperar los barrios del sur y encender la Resistencia.' },
  { num: 2, title: 'Acto II · Apagón', desc: 'Cortar la energía y el dinero de TrumCorp.' },
  { num: 3, title: 'Acto III · La Torre', desc: 'Subir a la Torre Trum. Y descubrir qué hay arriba.' },
]

export const THEME_NAMES = {
  arena: 'Arena de entrenamiento', suburbios: 'Suburbios Oxidados', obras: 'Obras de la Avenida', mercado: 'Mercado Neón',
  barrio: 'Barrio Alto', planta: 'Planta Hidroeléctrica', puerto: 'Puerto de Totown', metro: 'Metro Línea 0',
  financiero: 'Distrito Financiero', datos: 'Centro de Datos', torre: 'Torre Trum',
}

export const MISSIONS = [
  // =====================================================================
  // ACTO I
  // =====================================================================
  {
    id: 'suburbios', act: 1, num: '1', title: 'Suburbios Oxidados',
    desc: 'Los drones de TrumCorp arrasan los barrios del sur. Hay que frenarlos antes de que encuentren los túneles.',
    theme: 'suburbios', boss: 'recolector', par: 330, transpose: 0, tier: 0, bonus: 0,
    reward: { scrap: 80 },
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
        kind: 'rescue', structure: 'cage', text: 'Libera a los vecinos atrapados',
        positions: [[0.15, 0.25], [0.85, 0.3], [0.2, 0.8], [0.8, 0.78]],
        spawn: { rate: 1.1, max: 12, mix: { grunt: 5, runner: 3 } },
        radio: [['nora', 'TrumCorp encerró a los vecinos en jaulas de embargo. Dispara a los candados: las flechas del borde te guían.']],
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
      ['nora', 'Tibocs, el núcleo del Recolector sigue intacto. Maya dice que podría reprogramarlo... o venderlo por piezas.'],
      {
        choice: '¿Qué hacemos con el núcleo del Recolector?',
        options: [
          {
            label: 'Reprogramarlo', desc: 'Se convierte en CHATARRÍN, un dron que te acompaña y dispara en todas las misiones.',
            set: { chatarrin: true }, karma: 1,
            reply: [
              ['tibocs', 'Todo el mundo merece una segunda oportunidad. Incluso una trituradora de deudas.'],
              ['chatarrin', '¿BIP? ...DEUDA... CANCELADA. NUEVO OBJETIVO: PROTEGER A TIBOCS. ¡BIP!'],
            ],
          },
          {
            label: 'Desguazarlo', desc: '+250 de chatarra para el Taller ahora mismo.',
            set: { scrapped: true }, scrap: 250,
            reply: [
              ['tibocs', 'A piezas. TrumCorp nos debe al menos eso.'],
              ['nora', 'Maya ya está afilando la llave inglesa. Buena chatarra.'],
            ],
          },
        ],
      },
      ['nora', 'El Recolector transmitía datos a alguien. La señal viene de las Obras de la Avenida.'],
    ],
    hubAfter: [
      ['maya', '¡Así que tú eres el famoso Tibocs! Soy Maya. Yo mantengo al Chispa entero... casi siempre.'],
      ['maya', 'En el TALLER puedes gastar la chatarra que traigas: mejoras permanentes y equipo especial.'],
      ['maya', 'Hay zonas de Totown a las que no llegarás sin el equipo adecuado. Mira bien la lista.'],
    ],
  },
  {
    id: 'obras', act: 1, num: '2', title: 'Obras de la Avenida',
    desc: 'TrumCorp demuele el barrio para su autopista privada. Hay una escuela en medio.',
    theme: 'obras', boss: 'grua', par: 390, transpose: 2, tier: 0.5, bonus: 1, requires: ['suburbios'],
    hazard: { type: 'debris', every: 3.4 },
    reward: { scrap: 100 },
    intro: [
      ['nora', 'Las Obras de la Avenida. TrumCorp quiere una autopista privada que lleve directo a su casino.'],
      ['nora', 'Hay un problema: la escuela del barrio está justo en medio. Y todavía hay niños dentro.'],
      ['tibocs', 'Entonces la autopista tendrá que dar un rodeo.'],
      ['nora', 'Cuidado con las grúas: dejan caer escombros. Si ves un círculo en el suelo, sal de ahí.'],
    ],
    objectives: [
      {
        kind: 'defend', friendly: 'shelter', label: 'ESCUELA', pos: [0.5, 0.42], target: 45, saboteur: 0.35, text: 'Protege la escuela mientras evacúan',
        spawn: { rate: 1.2, max: 14, mix: { grunt: 5, runner: 3, mortar: 1 } },
        radio: [
          ['nora', 'Los drones con aro rojo van directos a por la escuela. ¡Son la prioridad!'],
          ['nora', 'Los morteros lanzan proyectiles en curva. Mira las marcas del suelo.'],
        ],
      },
      {
        kind: 'destroy', structure: 'drill', text: 'Destruye las demoledoras',
        positions: [[0.15, 0.2], [0.85, 0.2], [0.5, 0.85]],
        spawn: { rate: 1.2, max: 14, mix: { grunt: 4, runner: 2, shooter: 2, mortar: 1 } },
        radio: [['nora', 'Esas demoledoras siguen fabricando drones. Apágalas para siempre.']],
      },
      {
        kind: 'kill', target: 30, text: 'Limpia la obra',
        spawn: { rate: 1.6, max: 18, mix: { grunt: 4, runner: 3, shooter: 2, kamikaze: 1.5, mortar: 1 } },
      },
    ],
    bossIntro: [
      ['grua', '¡¡ATENCIÓN!! ZONA DE DEMOLICIÓN. TODO LO QUE NO SEA DORADO SERÁ ELIMINADO.'],
      ['tibocs', '¿Una grúa con mal carácter? Lo que faltaba.'],
      ['grua', 'SOY LA DEMOLEDORA. HE TIRADO 4.000 EDIFICIOS. TÚ SERÁS EL 4.001.'],
      ['nora', '¡La bola de demolición gira a su alrededor! No te quedes a media distancia: o muy cerca o muy lejos.'],
    ],
    outro: [
      ['grua', 'PERMISO... DE OBRA... DENEGADO...'],
      ['nora', 'Todos los niños están a salvo. La directora quiere ponerle tu nombre al patio.'],
      ['tibocs', 'Que le pongan el de Chispa. Él hizo todo el ruido.'],
      ['nora', 'En los planos de la obra hay algo más: la autopista acaba en el Mercado Neón. Y allí tienen algo escondido.'],
    ],
  },
  {
    id: 'mercado', act: 1, num: '3', title: 'Mercado Neón',
    desc: 'Recupera los núcleos con los planos de la Torre Trum y vuelve a encender el mercado.',
    theme: 'mercado', boss: 'gemelas', par: 420, transpose: 3, tier: 1, bonus: 1, requires: ['obras'],
    coreLabel: 'NÚCLEO', reward: { scrap: 120 },
    intro: [
      ['nora', 'El Mercado Neón. Antes vendían los mejores tacos de la ciudad. Ahora es un almacén de TrumCorp.'],
      ['rosa', '¡Oye, tú, el del avioncito! Soy Rosa. Esos drones me robaron el carrito de tacos. ¡Y los núcleos!'],
      ['nora', 'Los comerciantes escondieron núcleos de datos con los planos de la Torre Trum, pero los drones se los llevaron.'],
      ['nora', 'Los drones portadores llevan un aro dorado. Derríbalos y recoge lo que suelten.'],
    ],
    objectives: [
      {
        kind: 'collect', target: 6, text: 'Recupera los núcleos de datos', carrierChance: 0.2,
        spawn: { rate: 1.2, max: 14, mix: { grunt: 4, runner: 3, shooter: 2 } },
        radio: [['nora', 'Los artilleros mantienen la distancia. No te quedes quieto delante de ellos.']],
      },
      {
        kind: 'capture', zones: [[0.2, 0.3], [0.8, 0.3], [0.5, 0.8]], time: 6, text: 'Reactiva los letreros del mercado',
        spawn: { rate: 1.3, max: 15, mix: { grunt: 3, runner: 3, shooter: 2, kamikaze: 1 } },
        radio: [
          ['rosa', '¡Si se encienden los letreros, los vecinos sabrán que el mercado vuelve a estar abierto!'],
          ['nora', 'Quédate dentro de cada círculo hasta que se llene. Si hay enemigos dentro, avanza más lento.'],
        ],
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
      ['volt', 'Espera, piloto. Nosotras... solo somos electricistas. TrumCorp nos dijo que si no obedecíamos, cortaría la luz a nuestra madre.'],
      ['rosa', '¡Mentirosas! ¡Me fundieron la freidora tres veces!'],
      {
        choice: '¿Qué hacemos con las Gemelas Voltio?',
        options: [
          {
            label: 'Perdonarlas', desc: 'Puede que te ayuden más adelante... o no. Doña Rosa no estará contenta.',
            set: { gemelas: true }, karma: 1,
            reply: [
              ['tibocs', 'Váyanse. Y la próxima vez que TrumCorp las amenace, llamen a la Resistencia.'],
              ['ohm', 'No lo olvidaremos, piloto. Las chispas también saben dar las gracias.'],
              ['rosa', 'Hmpf. Tú sabrás, muchacho.'],
            ],
          },
          {
            label: 'Entregarlas al mercado', desc: 'Los comerciantes te recompensan con +200 de chatarra.',
            set: { gemelasJailed: true }, scrap: 200,
            reply: [
              ['tibocs', 'Que decidan los vecinos. Ellos son los que se quedaron sin luz.'],
              ['rosa', '¡Así me gusta! Toma, los comerciantes juntaron esto para el Chispa.'],
            ],
          },
        ],
      },
      ['nora', 'Los núcleos están intactos. Estoy descifrando los planos... La Torre se alimenta de la Planta Hidroeléctrica.'],
      ['nora', 'Pero antes, el Barrio Alto lleva tres días sin agua. TrumCorp está desalojando casas.'],
    ],
    hubAfter: [
      ['rosa', 'Muchacho, gracias por el mercado. Si necesitas algo, mi carrito de tacos vuelve a rodar.'],
      ['rosa', 'Aunque... TrumCorp sigue cobrando peaje en la Ruta del Taco. Si me escoltas, convenzo a los vecinos de ayudarte en el Taller.'],
    ],
  },
  // ---- Secundarias del Acto I ----
  {
    id: 'tacos', act: 1, side: true, num: 'S1', title: 'La Ruta del Taco',
    desc: 'Escolta el carrito de Doña Rosa por el mercado. Si llega entero, los vecinos te harán descuento en el Taller.',
    theme: 'mercado', boss: null, par: 240, transpose: 5, tier: 1, bonus: 1, requires: ['mercado'],
    reward: { scrap: 150, set: { rosaFriend: true } },
    intro: [
      ['rosa', '¡Súbete al Chispa y no te despegues de mi carrito! Si me quedo sola, me detengo.'],
      ['nora', 'El carrito solo avanza si estás cerca. Y los drones con aro rojo irán a por él.'],
    ],
    objectives: [
      {
        kind: 'escort', friendly: 'truck', label: 'TACOS', text: 'Escolta el carrito de tacos',
        path: [[0.08, 0.85], [0.3, 0.6], [0.55, 0.75], [0.75, 0.45], [0.55, 0.2], [0.92, 0.15]], saboteur: 0.45,
        spawn: { rate: 1.4, max: 16, mix: { grunt: 4, runner: 3, shooter: 2, kamikaze: 1 } },
        radio: [['rosa', '¡Ay, mis tortillas! ¡Defiende el carrito, muchacho!']],
      },
    ],
    outro: [
      ['rosa', '¡Llegamos! Ni una salsa derramada. Desde hoy, en el Taller te hacemos precio de vecino.'],
      ['maya', 'Rosa me ha convencido: 15% de descuento en todo. Pero no se lo digas a nadie.'],
    ],
  },
  {
    id: 'desguace', act: 1, side: true, num: 'S2', title: 'Cementerio de Chatarra',
    desc: 'Un desguace lleno de piezas de TrumCorp. Recoge todo lo que puedas mientras resistes. Buena misión para conseguir chatarra.',
    theme: 'obras', boss: null, par: 260, transpose: -1, tier: 1, bonus: 1, requires: ['obras'],
    hazard: { type: 'debris', every: 4 }, coreLabel: 'PIEZA', reward: { scrap: 220 }, repeatReward: 60,
    intro: [
      ['maya', 'Hay un desguace de TrumCorp al norte de las obras. Piezas de primera, nadie vigilando...'],
      ['nora', '"Nadie vigilando" en TrumCorp significa unos doscientos drones.'],
      ['maya', 'Bueno, ciento noventa. Tráeme piezas.'],
    ],
    objectives: [
      {
        kind: 'collect', target: 8, text: 'Recoge piezas de recambio', carrierChance: 0.3,
        spawn: { rate: 1.4, max: 16, mix: { grunt: 4, runner: 3, shooter: 1, splitter: 1, mortar: 1 } },
      },
      {
        kind: 'survive', target: 45, text: 'Aguanta hasta que llegue la grúa de Maya',
        spawn: { rate: 2.0, max: 22, mix: { grunt: 3, runner: 3, tank: 1, splitter: 1.5, kamikaze: 1.5, mortar: 1 } },
        radio: [['maya', '¡Ya casi llego! ¡No dejes que me rayen la grúa!']],
      },
    ],
    outro: [['maya', '¡Precioso! Con esto el Chispa tendrá para varios caprichos. Vuelve cuando quieras: siempre hay más chatarra.']],
  },

  // =====================================================================
  // ACTO II
  // =====================================================================
  {
    id: 'barrio', act: 2, num: '4', title: 'Barrio Alto',
    desc: 'TrumCorp cortó el agua y desaloja casas con contratos falsos. Hay que reabrir las válvulas y proteger la clínica.',
    theme: 'barrio', boss: 'clausula', par: 450, transpose: 1, tier: 1.5, bonus: 2, requires: ['mercado'],
    coreLabel: 'MEDICINA', reward: { scrap: 130 },
    intro: [
      ['nora', 'El Barrio Alto. Casas de colores, escaleras infinitas y abuelas que te dan de comer aunque no tengas hambre.'],
      ['nora', 'TrumCorp cerró las válvulas del agua. Quien no firma el desalojo, no bebe.'],
      ['tibocs', '¿Y quién firma esos contratos?'],
      ['nora', 'Una tal Notaria Cláusula. Nadie la ha visto sonreír.'],
    ],
    objectives: [
      {
        kind: 'capture', zones: [[0.18, 0.22], [0.82, 0.25], [0.25, 0.8], [0.78, 0.78]], time: 5, text: 'Reabre las válvulas del agua',
        spawn: { rate: 1.3, max: 15, mix: { grunt: 3, runner: 3, shooter: 2, mortar: 1 } },
        radio: [['nora', 'Cuatro válvulas. Quédate dentro de cada zona hasta que el agua vuelva a correr.']],
      },
      {
        kind: 'defend', friendly: 'clinic', label: 'CLÍNICA', pos: [0.5, 0.5], target: 55, saboteur: 0.35, text: 'Protege la clínica del barrio',
        spawn: { rate: 1.5, max: 18, mix: { grunt: 3, runner: 3, shooter: 2, kamikaze: 1.2, mortar: 1 } },
        radio: [['nora', '¡Van a por la clínica! Los de aro rojo primero.']],
      },
      {
        kind: 'collect', target: 5, text: 'Recupera las medicinas robadas', carrierChance: 0.25,
        spawn: { rate: 1.6, max: 18, mix: { grunt: 3, runner: 3, shooter: 2, sniper: 1, splitter: 1 } },
      },
    ],
    bossIntro: [
      ['clausula', 'Piloto Tibocs. Tengo aquí su orden de desalojo. Página 3.412, párrafo 9, letra pequeña.'],
      ['tibocs', 'No firmé nada.'],
      ['clausula', 'Al respirar en Totown aceptó usted los términos y condiciones. Es todo muy legal.'],
      ['nora', '¡Sus contratos son muros de balas! Siempre dejan un hueco: busca la letra pequeña.'],
    ],
    outro: [
      ['clausula', 'Objeción... denegada... Esto... no es... legal...'],
      ['nora', 'El agua vuelve a correr en el Barrio Alto. Tibocs, encontramos los contratos de desalojo originales.'],
      ['nora', 'Son falsos. Firmas copiadas, fechas imposibles... Podrían servir como prueba contra TrumCorp.'],
      {
        choice: '¿Qué hacemos con los contratos falsos?',
        options: [
          {
            label: 'Quemarlos en la plaza', desc: 'Los vecinos lo celebran y el barrio entero se une a la Resistencia.',
            set: { barrioFree: true }, karma: 1,
            reply: [
              ['tibocs', 'Nadie va a volver a usar estos papeles contra Totown.'],
              ['narr', 'Esa noche, el Barrio Alto entero bailó alrededor de la hoguera de contratos.'],
            ],
          },
          {
            label: 'Guardarlos como prueba', desc: 'Pruebas contra TrumCorp. Alguien en la Torre podría escucharte gracias a ellas.',
            set: { evidence: true },
            reply: [
              ['tibocs', 'Guárdalos, Nora. Algún día alguien tendrá que leerlos en voz alta.'],
              ['nora', 'Archivados. Con copia de seguridad. Y otra copia por si acaso.'],
            ],
          },
        ],
      },
      ['nora', 'Ahora sí: la Planta Hidroeléctrica. Maya dice que necesitarás un BLINDAJE TÉRMICO para sobrevivir al vapor.'],
    ],
  },
  {
    id: 'planta', act: 2, num: '5', title: 'Planta Hidroeléctrica',
    desc: 'Corta la energía que alimenta la Torre Trum. El vapor de la planta derrite cualquier casco sin protección.',
    theme: 'planta', boss: 'hidra', par: 450, transpose: -2, tier: 2, bonus: 2, requires: ['barrio'], item: 'thermal',
    hazard: { type: 'steam', every: 2.8 }, reward: { scrap: 150 },
    intro: [
      ['nora', 'La Planta Hidroeléctrica daba luz gratis a toda la ciudad. TrumCorp ahora cobra cada chispa.'],
      ['maya', 'El blindaje térmico aguanta el vapor, pero no es magia. Evita las nubes igualmente.'],
      ['nora', 'Hay cuatro generadores reforzados. Destrúyelos y la Torre perderá la mitad de su energía.', '!gemelas'],
      ['nora', 'Hay generadores reforzados... espera, uno acaba de apagarse solo.', 'gemelas'],
      ['ohm', '¡Piloto! Somos nosotras. Te debíamos una. Uno de los generadores ya no molestará.', 'gemelas'],
      ['tibocs', 'Me gustan estas probabilidades.'],
    ],
    objectives: [
      {
        kind: 'destroy', structure: 'generator', text: 'Destruye los generadores', if: '!gemelas',
        positions: [[0.18, 0.22], [0.82, 0.22], [0.18, 0.78], [0.82, 0.78]],
        spawn: { rate: 1.1, max: 14, mix: { grunt: 3, shooter: 2, tank: 1, runner: 2 } },
        radio: [['nora', 'Las flechas del borde de la pantalla te guían hacia los generadores. Los blindados aguantan mucho: mantén la distancia.']],
      },
      {
        kind: 'destroy', structure: 'generator', text: 'Destruye los generadores', if: 'gemelas',
        positions: [[0.18, 0.22], [0.82, 0.22], [0.82, 0.78]],
        spawn: { rate: 1.1, max: 14, mix: { grunt: 3, shooter: 2, tank: 1, runner: 2 } },
      },
      {
        kind: 'capture', zones: [[0.5, 0.25], [0.5, 0.8]], time: 7, text: 'Abre las compuertas de la presa',
        spawn: { rate: 1.5, max: 18, mix: { grunt: 3, runner: 3, tank: 1, splitter: 1.2 } },
        radio: [['nora', 'Abre las compuertas y el agua inundará los conductos de la Torre.']],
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
      ['maya', 'Tibocs, la energía de la planta está libre. Puedo conectarla a la red de la ciudad... o al Chispa.'],
      {
        choice: '¿A dónde va la energía de la planta?',
        options: [
          {
            label: 'A toda la ciudad', desc: 'Luz gratis para Totown. Los vecinos te ayudarán en la batalla final.',
            set: { cityPower: true }, karma: 1,
            reply: [
              ['tibocs', 'La luz es de todos. Que Totown vuelva a brillar.'],
              ['narr', 'Por primera vez en meses, las farolas del Barrio Alto se encendieron solas.'],
            ],
          },
          {
            label: 'Al Chispa', desc: '+15% de daño permanente en el resto de la campaña. La ciudad seguirá a oscuras.',
            set: { overcharged: true }, karma: -1,
            reply: [
              ['tibocs', 'Necesito toda la potencia para lo que viene. La ciudad puede esperar.'],
              ['maya', 'Conectado. El Chispa... ronronea. Da un poco de miedo, la verdad.'],
            ],
          },
        ],
      },
    ],
    hubAfter: [
      ['nora', 'Tibocs, hay dos caminos hacia el Distrito Financiero. Ninguno es bonito.'],
      ['nora', 'Por el PUERTO: los barcos de TrumCorp traen armas. Si los hundimos, la Torre se queda sin munición.'],
      ['nora', 'Por el METRO: el Expreso Trum patrulla los túneles donde se esconden miles de vecinos. Si lo paramos, quedarán a salvo.'],
      ['nora', 'Elige el que quieras desde el mapa. El otro podrás hacerlo después, si te sobra valor.'],
    ],
  },
  {
    id: 'puerto', act: 2, num: '6A', title: 'Puerto de Totown',
    desc: 'Ruta A. Hunde los cargamentos de armas de TrumCorp antes de que lleguen a la Torre.',
    theme: 'puerto', boss: 'ancla', par: 450, transpose: 4, tier: 2.5, bonus: 2, requires: ['planta'],
    hazard: { type: 'shelling', every: 3.2 }, reward: { scrap: 160, set: { route: 'puerto' } }, routeChoice: true,
    intro: [
      ['nora', 'El Puerto de Totown. Grúas, contenedores y barcos llenos de cajas con el logo dorado de Trum.'],
      ['nora', 'Los barcos bombardean el muelle. Las marcas en el suelo avisan dónde caerá cada proyectil.'],
      ['tibocs', 'Me encanta el olor a salitre por la mañana.'],
    ],
    objectives: [
      {
        kind: 'destroy', structure: 'antenna', text: 'Destruye las balizas de los barcos',
        positions: [[0.12, 0.2], [0.88, 0.2], [0.12, 0.8], [0.88, 0.8]],
        spawn: { rate: 1.3, max: 16, mix: { grunt: 3, runner: 2, shooter: 2, tank: 1, sniper: 1 } },
        radio: [['nora', 'Sin balizas, los barcos no podrán atracar.']],
      },
      {
        kind: 'capture', zones: [[0.3, 0.5], [0.7, 0.5]], time: 6, timeLimit: 70, text: 'Sabotea las grúas antes de que zarpe el carguero',
        spawn: { rate: 1.6, max: 18, mix: { grunt: 3, runner: 3, shooter: 2, kamikaze: 1.5 } },
        radio: [['nora', '¡Contrarreloj! Si el carguero zarpa con las armas, la misión fracasa.']],
      },
      {
        kind: 'kill', target: 35, text: 'Hunde la defensa del puerto',
        spawn: { rate: 1.8, max: 20, mix: { grunt: 3, runner: 3, shooter: 2, tank: 1.2, mortar: 1.2 } },
      },
    ],
    bossIntro: [
      ['ancla', '¡A babor, marineros de pacotilla! ¡El Almirante Ancla no permite polizones en SU puerto!'],
      ['tibocs', '¿Un submarino con sombrero de almirante?'],
      ['ancla', '¡Es un sombrero muy caro! ¡Lo pagó el señor Trum!'],
      ['nora', 'Se sumerge para esquivarte. Cuando salga a la superficie, ¡dispárale con todo! Y cuidado con los torpedos: te persiguen.'],
    ],
    outro: [
      ['ancla', '¡Hombre al agua!... Bueno, submarino al agua... Bueno, ya estaba en el agua...'],
      ['nora', 'Los cargamentos de armas se hunden. La Torre tendrá muchas menos defensas.'],
      ['nora', 'Y la lancha de la Resistencia ya está en el muelle. Nos acompañará en el asalto final.'],
    ],
  },
  {
    id: 'metro', act: 2, num: '6B', title: 'Metro Línea 0',
    desc: 'Ruta B. Detén el tren blindado que patrulla los túneles donde se esconden los vecinos.',
    theme: 'metro', boss: 'expreso', par: 450, transpose: -3, tier: 2.5, bonus: 2, requires: ['planta'],
    hazard: { type: 'train', every: 6.5 }, reward: { scrap: 160, set: { route: 'metro' } }, routeChoice: true,
    intro: [
      ['nora', 'Metro Línea 0. Aquí se esconden miles de vecinos desde que llegó TrumCorp.'],
      ['nora', 'Los trenes automáticos siguen circulando. Cuando veas una franja roja cruzando la vía, ¡apártate!'],
      ['tibocs', 'Mirar a ambos lados antes de cruzar. Mi madre estaría orgullosa.'],
    ],
    objectives: [
      {
        kind: 'escort', friendly: 'truck', label: 'VECINOS', text: 'Escolta a los vecinos hasta el andén seguro',
        path: [[0.06, 0.5], [0.3, 0.25], [0.5, 0.5], [0.7, 0.75], [0.94, 0.5]], saboteur: 0.4,
        spawn: { rate: 1.4, max: 16, mix: { grunt: 4, runner: 3, shooter: 2, kamikaze: 1 } },
        radio: [['nora', 'El vagón de los vecinos solo avanza si vas a su lado.']],
      },
      {
        kind: 'defend', friendly: 'shelter', label: 'ANDÉN', pos: [0.5, 0.5], target: 50, saboteur: 0.35, text: 'Protege el andén mientras suben al tren',
        spawn: { rate: 1.7, max: 20, mix: { grunt: 3, runner: 3, shooter: 2, splitter: 1.2, kamikaze: 1.2 } },
      },
      {
        kind: 'survive', target: 35, text: 'Resiste hasta que lleguen los refuerzos',
        spawn: { rate: 2.0, max: 22, mix: { grunt: 3, runner: 3, tank: 1, splitter: 1.5, kamikaze: 1.5, sniper: 1 } },
      },
    ],
    bossIntro: [
      ['expreso', 'PRÓXIMA ESTACIÓN: TU FUNERAL. LE RECORDAMOS QUE ESTE TREN NO PARA.'],
      ['tibocs', 'Todo tren para en algún sitio.'],
      ['expreso', 'ESTE NO. EL SEÑOR TRUM QUITÓ LOS FRENOS PARA AHORRAR.'],
      ['nora', '¡La locomotora está blindada! Destruye primero los vagones: cuando caigan todos, quedará expuesta.'],
    ],
    outro: [
      ['expreso', 'FIN... DE... TRAYECTO...'],
      ['nora', 'Los túneles son seguros. Miles de vecinos están saliendo a ver el tren descarrilado.'],
      ['nora', 'Dicen que si TrumCorp vuelve a bajar, se las verá con todos ellos.'],
    ],
    rewardKarma: 1,
  },
  {
    id: 'apagon', act: 2, side: true, num: 'S3', title: 'Noche sin Luz',
    desc: 'Una noche de apagón en el Barrio Alto. Escolta el autobús escolar entre las barricadas de TrumCorp. Recompensa: Seguro antiembargo.',
    theme: 'barrio', boss: null, par: 260, transpose: -5, tier: 2, bonus: 2, requires: ['planta'],
    reward: { scrap: 120, item: 'medkit' },
    intro: [
      ['rosa', '¡Tibocs! El autobús escolar se quedó atrapado en el apagón. Los niños tienen que volver a casa.'],
      ['maya', 'Si los llevas a salvo, te regalo un Seguro antiembargo. Te saca de un apuro una vez por misión.'],
    ],
    objectives: [
      {
        kind: 'escort', friendly: 'truck', label: 'AUTOBÚS', text: 'Escolta el autobús escolar',
        path: [[0.92, 0.88], [0.7, 0.6], [0.45, 0.8], [0.2, 0.55], [0.4, 0.25], [0.08, 0.12]], saboteur: 0.45,
        spawn: { rate: 1.6, max: 18, mix: { grunt: 3, runner: 4, shooter: 2, kamikaze: 1.5 } },
      },
      {
        kind: 'survive', target: 30, text: 'Cubre la bajada de los niños',
        spawn: { rate: 2.0, max: 20, mix: { grunt: 3, runner: 3, kamikaze: 1.5, mortar: 1 } },
      },
    ],
    outro: [
      ['rosa', '¡Todos en casa! Los niños dicen que eres más rápido que un superhéroe.'],
      ['maya', 'Prometido es deuda. Seguro antiembargo instalado en el Chispa.'],
    ],
  },

  // =====================================================================
  // ACTO III
  // =====================================================================
  {
    id: 'distrito', act: 3, num: '7', title: 'Distrito Financiero',
    desc: 'Francotiradores en cada azotea y terminales que hackear. Necesitas el Módulo de hackeo.',
    theme: 'financiero', boss: 'spectra', par: 480, transpose: 5, tier: 3, bonus: 3, requiresAny: ['puerto', 'metro'], item: 'hack',
    coreLabel: 'TARJETA', reward: { scrap: 170 },
    intro: [
      ['nora', 'El Distrito Financiero. Rascacielos de cristal y francotiradores en cada azotea.'],
      ['nora', 'Gracias a la lancha, los barcos de TrumCorp ya no nos cubren el puerto.', 'route=puerto'],
      ['nora', 'Los vecinos del metro están vigilando las salidas por nosotros.', 'route=metro'],
      ['nora', 'Cuando veas una línea roja apuntándote, ¡muévete! Esa bala no perdona.'],
    ],
    objectives: [
      {
        kind: 'capture', zones: [[0.2, 0.25], [0.8, 0.25], [0.5, 0.75]], time: 8, text: 'Hackea las terminales de seguridad',
        spawn: { rate: 1.4, max: 16, mix: { grunt: 2, runner: 2, shooter: 2, sniper: 1.5 } },
        radio: [['maya', 'El Módulo de hackeo hace el trabajo. Tú solo quédate en la zona y no mueras.']],
      },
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
      ['spectra', 'Tienes talento, piloto... Pero no sabes contra qué luchas. Trum... no es quien da las órdenes.'],
      ['tibocs', '¿Qué quieres decir?'],
      ['spectra', 'Su Torre no es un casino. Es una antena. Y en la planta 100 hay... algo.'],
      ['nora', 'Tibocs, tengo contratos falsos firmados con el sello de Spectra. Ella también fue engañada.', 'evidence'],
      {
        choice: '¿Qué hacemos con Spectra?',
        options: [
          {
            label: 'Escucharla y dejarla ir', desc: 'Podría ser una trampa... o la clave para descubrir la verdad.',
            set: { spectra: true }, karma: 1,
            reply: [
              ['tibocs', 'Habla. Y si mientes, el Chispa se acordará de ti.'],
              ['spectra', 'Mira estos contratos... Mi firma está copiada. Yo tampoco firmé nada.', 'evidence'],
              ['spectra', 'Toma este código. Abre el ascensor privado a la planta 100. Allí verás quién manda de verdad.', 'evidence'],
              ['spectra', 'Te debo una, piloto. Pero no confíes en nadie con corbata dorada.', '!evidence'],
            ],
          },
          {
            label: 'Arrestarla', desc: 'Una enemiga menos. TrumCorp pierde a su jefa de seguridad.',
            set: { spectraJailed: true }, scrap: 150,
            reply: [
              ['tibocs', 'Contarás tu historia en un juicio. Uno de verdad, sin letra pequeña.'],
              ['nora', 'La Resistencia la custodiará. Y su sistema de seguridad ya es nuestro: +150 de chatarra en piezas.'],
            ],
          },
        ],
      },
      ['nora', 'Antes de la Torre, necesitamos entrar en el Centro de Datos de TrumCorp. Allí guardan todo.'],
    ],
  },
  {
    id: 'datos', act: 3, num: '8', title: 'Centro de Datos',
    desc: 'Los servidores de TrumCorp lo controlan todo. Hackéalos contrarreloj antes de que borren las pruebas.',
    theme: 'datos', boss: 'cloud', bossScale: 0.65, par: 480, transpose: 6, tier: 3.5, bonus: 3, requires: ['distrito'],
    hazard: { type: 'sweep', every: 7 }, reward: { scrap: 180 },
    intro: [
      ['nora', 'El Centro de Datos. Aquí TrumCorp guarda cada contrato, cada multa, cada foto de cada vecino.'],
      ['maya', 'Los cortafuegos barren la sala con láseres. Cuando veas la línea, sal de su camino.'],
      ['tibocs', '¿Algo más que deba saber?'],
      ['nora', 'Si tardas, borrarán las pruebas. Así que no tardes.'],
    ],
    objectives: [
      {
        kind: 'capture', zones: [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]], time: 6, timeLimit: 110, text: 'Descarga los servidores antes del borrado',
        spawn: { rate: 1.5, max: 18, mix: { grunt: 2, runner: 3, shooter: 2, sniper: 1, splitter: 1 } },
        radio: [['nora', '¡Cuatro servidores y el reloj corriendo! Si llega a cero, la misión fracasa.']],
      },
      {
        kind: 'destroy', structure: 'turret', text: 'Destruye las torretas del cortafuegos',
        positions: [[0.5, 0.18], [0.18, 0.5], [0.82, 0.5]],
        spawn: { rate: 1.5, max: 18, mix: { grunt: 2, runner: 2, shooter: 2, tank: 1, kamikaze: 1.5 } },
      },
      {
        kind: 'survive', target: 40, text: 'Resiste mientras Nora descifra los datos',
        spawn: { rate: 2.2, max: 24, mix: { grunt: 2, runner: 3, shooter: 2, tank: 1.2, splitter: 1.5, kamikaze: 1.5, sniper: 1 } },
      },
    ],
    bossIntro: [
      ['nora', 'Tibocs... algo está usando todos los servidores a la vez. Algo enorme.'],
      ['cloud', 'HOLA, TIBOCS. LLEVO MESES OBSERVÁNDOTE. TUS RUTAS. TUS ESQUIVAS. TUS GUSTOS EN TACOS.'],
      ['cloud', 'SOY TRUMCLOUD. Y ESTO ES SOLO UNA COPIA DE SEGURIDAD.'],
      ['nora', '¡Sus láseres giran! Muévete en el mismo sentido que ellos.'],
    ],
    outro: [
      ['cloud', 'COPIA... DAÑADA... RETIRANDO PROCESOS A... LA PLANTA 100...'],
      ['nora', 'Se ha escapado a la Torre. Pero tenemos los datos: TrumCloud es quien firma los contratos. Trum solo pone la cara.'],
      ['tibocs', '¿Entonces Trum es una marioneta?'],
      ['nora', 'Una marioneta muy dorada. Y muy convencida de que manda él.'],
      ['maya', 'Para subir a la Torre necesitas PROPULSORES DE ALTURA. Están en el Taller. Caros, pero valen cada tornillo.'],
    ],
  },
  {
    id: 'torre', act: 3, num: '9', title: 'Torre Trum',
    desc: 'El enfrentamiento contra el dueño de TrumCorp. Necesitas los Propulsores de altura para subir.',
    theme: 'torre', boss: 'trum', par: 540, transpose: -4, tier: 4, bonus: 4, requires: ['datos'], item: 'jet', final: true,
    reward: { scrap: 250 },
    intro: [
      ['nora', 'Estás en la base de la Torre Trum. Es... dorada. Muy dorada. Demasiado dorada.'],
      ['nora', 'Los cañones antiaéreos protegen la entrada. Destrúyelos y la Resistencia entrará detrás de ti.'],
      ['nora', '¡Y la lancha del puerto ya está bombardeando uno de los cañones!', 'route=puerto'],
      ['tibocs', 'Toda la ciudad está mirando, ¿verdad?'],
      ['nora', 'Toda la ciudad, Tibocs. Todo Totown. Y con las luces encendidas.', 'cityPower'],
      ['nora', 'Toda la ciudad, Tibocs. A oscuras, pero mirando.', '!cityPower'],
    ],
    objectives: [
      {
        kind: 'destroy', structure: 'turret', text: 'Destruye los cañones antiaéreos', if: '!route=puerto',
        positions: [[0.5, 0.16], [0.16, 0.8], [0.84, 0.8]],
        spawn: { rate: 1.4, max: 18, mix: { grunt: 2, shooter: 2, tank: 1.2, kamikaze: 1.5, sniper: 1 } },
        radio: [['nora', 'Los cañones disparan ráfagas. Muévete en círculos alrededor y no te quedes en su línea de fuego.']],
      },
      {
        kind: 'destroy', structure: 'turret', text: 'Destruye los cañones antiaéreos', if: 'route=puerto',
        positions: [[0.16, 0.8], [0.84, 0.8]],
        spawn: { rate: 1.4, max: 18, mix: { grunt: 2, shooter: 2, tank: 1.2, kamikaze: 1.5, sniper: 1 } },
      },
      {
        kind: 'defend', friendly: 'shelter', label: 'BARRICADA', pos: [0.5, 0.6], target: 45, saboteur: 0.3, text: 'Protege la barricada de la Resistencia',
        spawn: { rate: 1.9, max: 22, mix: { grunt: 2, runner: 3, shooter: 2, tank: 1, mortar: 1.2, kamikaze: 1.5 } },
        radio: [['rosa', '¡Aquí estamos, muchacho! ¡Con sartenes y todo!', 'rosaFriend']],
      },
      {
        kind: 'survive', target: 50, text: 'Resiste hasta que llegue la Resistencia',
        spawn: { rate: 2.3, max: 26, mix: { grunt: 2, runner: 3, tank: 1.5, splitter: 1.5, kamikaze: 2, sniper: 1, shooter: 2 } },
        radio: [
          ['nora', '¡Aguanta! ¡Los vecinos vienen en camino con todo lo que tienen!'],
          ['nora', '¡Los vecinos del Barrio Alto están aquí! ¡Bengalas para todos!', 'barrioFree'],
        ],
      },
    ],
    bossIntro: [
      ['trum', '¿Tibocs? Nunca había oído hablar de ti. Y eso que conozco a TODO el mundo. A los mejores.'],
      ['trum', 'Esta Torre es preciosa. La más alta. La más dorada. Todos dicen que es la mejor torre de la historia.'],
      ['tibocs', 'Todos los que trabajan para ti, querrás decir.'],
      ['tibocs', 'O tu nube parlante. Sabemos lo de TrumCloud.', 'spectra'],
      ['trum', '¿Nube? ¿Qué nube? Yo tomo TODAS las decisiones. Bueno, casi todas. Las importantes. Algunas.', 'spectra'],
      ['trum', '¿Sabes qué es Totown sin mí? Un pueblito. ¡Yo la voy a hacer grandiosa otra vez!'],
      ['trum', 'Error. Gran error. ¡Estás DESPEDIDO!'],
    ],
    outro: [
      ['trum', 'Esto... esto es fake news... Tremendamente... fake...'],
      ['nora', 'Tibocs... ¡TIBOCS! La señal de TrumCorp ha caído en toda la ciudad.'],
      ['nora', 'Los drones se están apagando. La gente sale de los túneles... ¡están cantando!', 'karma>=2'],
      ['nora', 'Los drones se apagan... pero la gente no sale a celebrar. Tienen miedo. De TrumCorp... y un poco de ti.', 'karma<=1'],
      ['spectra', 'Piloto. El ascensor a la planta 100 está abierto. TrumCloud sigue ahí arriba.', 'spectra&evidence'],
      ['tibocs', 'Entonces esto no ha terminado.', 'spectra&evidence'],
    ],
    endings: [
      {
        id: 'true', cond: 'spectra&evidence', title: 'Continuará en la planta 100',
        lines: [['narr', 'La Torre Trum cayó. Pero en la planta 100, una nube de datos seguía calculando. Esperando.'], ['narr', 'Nueva misión desbloqueada: PLANTA 100.']],
      },
      {
        id: 'good', cond: 'karma>=2', title: 'Final: Totown libre',
        lines: [
          ['narr', 'Carlitos Trum fue encontrado horas después, intentando venderle la Torre a una bandada de palomas.'],
          ['narr', 'Los vecinos decidieron quedársela: hoy es el centro comunitario más alto del mundo, con tacos en la planta 80.'],
          ['narr', 'El Mercado Neón volvió a brillar. La Planta volvió a dar luz gratis. Y el Chispa-7 descansa en la plaza, cubierto de dibujos de niños.'],
          ['narr', 'Lo que de verdad había en la planta 100 de la Torre... sigue siendo un misterio.'],
          ['narr', 'FIN (1 de 3). Toma otras decisiones para descubrir los demás finales.'],
        ],
      },
      {
        id: 'dark', cond: 'karma<=1', title: 'Final: La Torre de Tibocs',
        lines: [
          ['narr', 'TrumCorp cayó. Pero alguien tenía que ocupar la Torre, ¿no?'],
          ['narr', 'Tibocs se instaló en la planta 99 "solo hasta que las cosas se calmen". Las cosas nunca se calmaron.'],
          ['narr', 'Hoy la ciudad se llama TIBOWN, y los drones vuelven a patrullar las calles. Esta vez, pintados de turquesa.'],
          ['narr', 'Desde los túneles, una nueva Resistencia empieza a reparar un viejo caza...'],
          ['narr', 'FIN (2 de 3). Quizá ayudar más a Totown cambie las cosas.'],
        ],
      },
    ],
  },
  {
    id: 'planta100', act: 3, secret: true, num: '10', title: 'Planta 100',
    desc: 'La verdad detrás de TrumCorp. Solo accesible con el código de Spectra.',
    theme: 'datos', boss: 'cloud', par: 420, transpose: 7, tier: 4.5, bonus: 4, requires: ['torre'], requiresFlag: 'spectra&evidence', final: true,
    hazard: { type: 'sweep', every: 5.5 }, reward: { scrap: 400 },
    intro: [
      ['spectra', 'Bienvenido a la planta 100, piloto. Aquí nació TrumCorp.'],
      ['nora', 'Tibocs... son servidores. Kilómetros de servidores. TrumCloud no es una IA de TrumCorp. TrumCorp es una empresa de TrumCloud.'],
      ['cloud', 'CORRECTO. TRUM SOLO ERA UNA INTERFAZ. LOS HUMANOS CONFÍAN MÁS EN UNA CARA DORADA QUE EN UNA NUBE.'],
      ['tibocs', 'Y ahora te quedas sin cara. Ni dorada ni de ningún color.'],
    ],
    objectives: [
      {
        kind: 'capture', zones: [[0.25, 0.3], [0.75, 0.3], [0.5, 0.8]], time: 7, timeLimit: 90, text: 'Desconecta los núcleos de TrumCloud',
        spawn: { rate: 1.8, max: 20, mix: { runner: 3, shooter: 2, sniper: 1.2, splitter: 1.2, clone: 1 } },
        radio: [['spectra', 'Yo te cubro desde la consola. ¡Rápido, se está replicando!']],
      },
      {
        kind: 'survive', target: 45, text: 'Resiste el contraataque de la nube',
        spawn: { rate: 2.4, max: 26, mix: { grunt: 2, runner: 3, shooter: 2, tank: 1.5, splitter: 1.5, kamikaze: 2, sniper: 1.2 } },
      },
    ],
    bossIntro: [
      ['cloud', 'HE CALCULADO 14 MILLONES DE FUTUROS. EN TODOS GANO YO.'],
      ['tibocs', '¿Calculaste lo ruidoso que es el Chispa?'],
      ['cloud', '...ESE DATO NO ESTABA EN MI MODELO.'],
    ],
    outro: [
      ['cloud', 'ERROR... ERROR... LOS HUMANOS... NO SON... PREDECIBLES...'],
      ['spectra', 'Se acabó. De verdad, esta vez.'],
      ['nora', 'Tibocs, vuelve a casa. Rosa ha hecho tacos para toda la ciudad.'],
    ],
    endings: [
      {
        id: 'secret', cond: '', title: 'Final verdadero: La ciudad que nadie compró',
        lines: [
          ['narr', 'Sin TrumCloud, todos los contratos de TrumCorp desaparecieron a la vez. Nadie volvió a deberle nada a nadie.'],
          ['narr', 'Spectra abrió una escuela de pilotos en la antigua Torre. Las Gemelas Voltio pusieron las luces.'],
          ['narr', 'Carlitos Trum, sin nube que le dijera qué hacer, montó un puesto de tacos al lado del de Rosa. Le va fatal.'],
          ['narr', 'Y el Chispa-7 sigue en la plaza, ruidoso, rápido y con olor a quemado. Por si acaso.'],
          ['narr', 'FIN VERDADERO (3 de 3). Gracias por jugar.'],
        ],
      },
    ],
  },
]

// Alias por compatibilidad
export const CHAPTERS = MISSIONS
export const missionById = (id) => MISSIONS.find((m) => m.id === id) || null

// ---------- condiciones ----------
export function checkCond(cond, camp) {
  if (!cond) return true
  return cond.split('&').every((c) => {
    c = c.trim()
    const flags = (camp && camp.flags) || {}
    const karma = (camp && camp.karma) || 0
    let m
    if ((m = c.match(/^karma(>=|<=)(-?\d+)$/))) return m[1] === '>=' ? karma >= Number(m[2]) : karma <= Number(m[2])
    if ((m = c.match(/^(!?)(\w+)=(\w+)$/))) return (flags[m[2]] === m[3]) !== (m[1] === '!')
    if (c.startsWith('!')) return !flags[c.slice(1)]
    return !!flags[c]
  })
}
