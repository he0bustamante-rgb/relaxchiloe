/**
 * Centralized SEO & editorial configuration for 8 strategic Chilean cities.
 * Shared between Express SSR (server/seo.js) and React frontend (src/).
 * Each city has 100% original copy (120-160 words), unique title (<= 60 chars),
 * unique meta description (140-155 chars), and 3 local FAQs to avoid doorway pages.
 */

export const CITIES_SEO_CONFIG = [
  {
    slug: 'puerto-montt',
    name: 'Puerto Montt',
    regionId: 'los_lagos',
    region: 'Región de Los Lagos',
    comunasRelacionadas: ['Puerto Montt', 'Pelluco', 'Puerto Varas', 'Frutillar', 'Calbuco'],
    matchTerms: ['puerto montt', 'pelluco', 'puerto varas', 'frutillar', 'calbuco'],
    defaultComunaValue: 'Puerto Montt',
    neighborSlugs: ['osorno', 'coyhaique', 'concepcion'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Puerto Montt (+18)',
    metaDescription:
      'Avisos verificados (+18) en Puerto Montt, Pelluco y Puerto Varas. Perfiles reales con control E-KYC, fotos sin metadatos y contacto directo por WhatsApp.',
    h1: 'Avisos Verificados y Acompañantes en Puerto Montt',
    motelTitle: 'Moteles y Cabañas Discretas en Puerto Montt | RelaxChiloé',
    motelDescription:
      'Guía verificada de moteles, suites y cabañas discretas con estacionamiento privado en Puerto Montt, Pelluco y ruta a Puerto Varas. Contacto directo.',
    motelIntro:
      'Selección de moteles, cabañas climatizadas y alojamientos discretos en sectores como Pelluco, Costanera, Panitao y la ruta hacia Puerto Varas.',
    editorialCopy:
      'Puerto Montt concentra la actividad ejecutiva, marítima y turística de la Región de Los Lagos, convirtiéndose en el puente natural entre la Isla Grande de Chiloé y la Carretera Austral. En RelaxChiloé reunimos avisos independientes para mayores de 18 años con verificación de identidad E-KYC, eliminando perfiles repetidos y fotografías manipuladas. Quienes visitan la capital regional por trabajo o descanso suelen coordinar encuentros discretos en departamentos privados del centro, hoteles de la Costanera frente al Seno de Reloncaví y cabañas climatizadas en el balneario de Pelluco o rumbo a Puerto Varas. Cada ficha muestra disponibilidad actualizada, modalidad de atención, tarifas referenciales en pesos chilenos y botón directo a WhatsApp sin intermediarios ni pagos anticipados sospechosos, priorizando la privacidad tanto en el borde costero como en sectores residenciales tranquilos.',
    localFaqs: [
      {
        question: '¿En qué sectores de Puerto Montt atienden las anunciantes verificadas?',
        answer:
          'La mayor parte de las coordinaciones se realizan en departamentos privados cercanos a la Costanera y el centro cívico, además de salidas a hoteles y cabañas en Pelluco, Angelmó y Puerto Varas según lo indicado en cada ficha.',
      },
      {
        question: '¿Cómo se verifica que los avisos de Puerto Montt sean reales?',
        answer:
          'Cada perfil publicado en RelaxChiloé pasa por verificación de identidad E-KYC mayor de 18 años, limpieza automática de metadatos EXIF en fotografías y monitoreo anti-suplantación antes de quedar visible.',
      },
      {
        question: '¿Es necesario transferir dinero por adelantado para agendar en Puerto Montt?',
        answer:
          'No recomendamos enviar abonos previos a desconocidos. La coordinación se hace directamente por WhatsApp con la anunciante y el acuerdo se concreta presencialmente al iniciar el encuentro.',
      },
    ],
  },
  {
    slug: 'osorno',
    name: 'Osorno',
    regionId: 'los_lagos',
    region: 'Región de Los Lagos',
    comunasRelacionadas: ['Osorno', 'Rahue', 'Pilauco', 'Francke', 'Río Bueno'],
    matchTerms: ['osorno', 'rahue', 'pilauco', 'francke'],
    defaultComunaValue: 'Osorno',
    neighborSlugs: ['puerto-montt', 'concepcion', 'coyhaique'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Osorno (+18)',
    metaDescription:
      'Directorio verificado (+18) en Osorno, Centro y Rahue. Anunciantes independientes con validación E-KYC, discreción total y contacto directo por WhatsApp.',
    h1: 'Directorio Verificado y Acompañantes en Osorno',
    motelTitle: 'Moteles y Cabañas Privadas en Osorno | RelaxChiloé',
    motelDescription:
      'Encuentra moteles y cabañas discretas en Osorno, Rahue y accesos por Ruta 5 Sur con estacionamiento techado y reserva directa sin intermediarios.',
    motelIntro:
      'Referencia de moteles y cabañas privadas en el eje Centro–Rahue, Pilauco y salidas hacia Ruta 5 Sur y Puyehue en la provincia de Osorno.',
    editorialCopy:
      'Osorno destaca por su dinamismo agroindustrial, comercial y universitario en el norte de la Región de Los Lagos, recibiendo viajeros frecuentes que recorren la Ruta 5 Sur o cruzan hacia Puyehue y Bariloche. Nuestro directorio editorial ofrece un espacio ordenado y seguro para mayores de 18 años, lejos de portales saturados de anuncios falsos. Las anunciantes activas en Osorno indican con claridad si reciben en espacios propios y reservados en el sector Centro, Pilauco o Rahue, o si coordinan visitas discretas a hoteles ejecutivos y cabañas privadas en los accesos urbanos. Toda fotografía se publica sin datos GPS y con respaldo de control E-KYC, facilitando un contacto directo por WhatsApp con horarios transparentes, respeto mutuo y privacidad garantizada durante todo el año.',
    localFaqs: [
      {
        question: '¿Qué zonas de Osorno concentran mayor disponibilidad de atención?',
        answer:
          'Las fichas activas suelen operar en el sector Centro de Osorno, alrededores de Plaza de Armas, eje oriente hacia Pilauco y Rahue, además de traslados coordinados a hoteles y moteles de la Ruta 5.',
      },
      {
        question: '¿Puedo filtrar perfiles con disponibilidad inmediata hoy en Osorno?',
        answer:
          'Sí. El filtro "Disponible hoy" muestra únicamente anunciantes que confirmaron agenda activa durante las últimas 6 horas, evitando perder tiempo con avisos desactualizados.',
      },
      {
        question: '¿Cómo protege RelaxChiloé la privacidad de usuarias y visitantes en Osorno?',
        answer:
          'Eliminamos metadatos EXIF de todas las fotos subidas, no intermediamos conversaciones privadas de WhatsApp y mantenemos un canal rápido de denuncia sin registro para bajar contenido no autorizado.',
      },
    ],
  },
  {
    slug: 'coyhaique',
    name: 'Coyhaique',
    regionId: 'aysen',
    region: 'Región de Aysén',
    comunasRelacionadas: ['Coyhaique', 'Avenida Baquedano', 'Balmaceda', 'El Blanco'],
    matchTerms: ['coyhaique', 'baquedano', 'balmaceda'],
    defaultComunaValue: 'Coyhaique',
    neighborSlugs: ['aysen', 'punta-arenas', 'puerto-montt'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Coyhaique (+18)',
    metaDescription:
      'Perfiles verificados (+18) en Coyhaique y Patagonia Aysén. Atención reservada en centro y Avenida Baquedano con verificación E-KYC y trato por WhatsApp.',
    h1: 'Perfiles Verificados y Acompañantes en Coyhaique',
    motelTitle: 'Moteles y Cabañas Discretas en Coyhaique | RelaxChiloé',
    motelDescription:
      'Guía de cabañas climatizadas y moteles privados en Coyhaique, Avenida Baquedano y ruta a Balmaceda. Privacidad patagónica y teléfonos directos.',
    motelIntro:
      'Alojamientos calefaccionados, cabañas independientes y suites reservadas en Coyhaique centro, eje Baquedano y accesos desde el aeropuerto de Balmaceda.',
    editorialCopy:
      'Rodeada por el Cerro Mackay y los valles patagónicos, Coyhaique es el corazón administrativo y hotelero de la Región de Aysén. Por tratarse de una capital regional donde la reserva personal es fundamental, RelaxChiloé ofrece un catálogo limpio, verificado y exclusivo para mayores de 18 años. Las anunciantes presentes en Coyhaique —tanto residentes como visitantes en gira por la Patagonia— publican fotografías auténticas protegidas sin metadatos y detallan si disponen de departamento climatizado en el casco céntrico, cercanías de Avenida Baquedano o coordinación discreta hacia cabañas privadas y hoteles boutique de la ciudad. Gracias a la verificación E-KYC y al botón directo a WhatsApp, residentes y viajeros que llegan vía Balmaceda pueden consultar horarios y tarifas de manera transparente y sin intermediarios.',
    localFaqs: [
      {
        question: '¿Hay perfiles en Coyhaique durante todo el año o solo en temporada turística?',
        answer:
          'El directorio opera los 12 meses del año, reuniendo tanto anunciantes establecidas en Coyhaique como perfiles verificados en estadía temporal por la Región de Aysén, siempre indicando si están activas hoy.',
      },
      {
        question: '¿Dónde suelen coordinarse los encuentros en Coyhaique?',
        answer:
          'Predominan departamentos calefaccionados en el centro y alrededores de Avenida Baquedano, así como salidas discretas a cabañas privadas y hoteles para viajeros que arriban por Balmaceda.',
      },
      {
        question: '¿Cómo publico mi perfil si viajo de gira a Coyhaique?',
        answer:
          'Puedes crear tu cuenta, seleccionar Región de Aysén y comuna Coyhaique, subir fotos recientes y completar la validación E-KYC; al aprobarse tu aviso queda activo de inmediato en esta portada local.',
      },
    ],
  },
  {
    slug: 'aysen',
    name: 'Puerto Aysén',
    regionId: 'aysen',
    region: 'Región de Aysén',
    comunasRelacionadas: ['Puerto Aysén', 'Aysén', 'Puerto Chacabuco', 'Villa Mañihuales'],
    matchTerms: ['aysen', 'puerto aysen', 'puerto chacabuco', 'chacabuco'],
    defaultComunaValue: 'Puerto Aysén',
    neighborSlugs: ['coyhaique', 'puerto-montt', 'punta-arenas'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Puerto Aysén (+18)',
    metaDescription:
      'Avisos verificados (+18) en Puerto Aysén y Puerto Chacabuco. Control E-KYC, máxima reserva en la Patagonia y coordinación directa por WhatsApp.',
    h1: 'Avisos Verificados en Puerto Aysén y Puerto Chacabuco',
    motelTitle: 'Moteles y Cabañas Privadas en Puerto Aysén | RelaxChiloé',
    motelDescription:
      'Cabañas y alojamientos discretos en Puerto Aysén, ribera del río Aysén y Puerto Chacabuco. Información verificada, calefacción y contacto directo.',
    motelIntro:
      'Espacios privados y cabañas calefaccionadas en Puerto Aysén, puente Presidente Ibáñez y el corredor portuario hacia Puerto Chacabuco.',
    editorialCopy:
      'Puerto Aysén y el cercano terminal marítimo de Puerto Chacabuco registran un flujo constante de tripulaciones, técnicos de la industria acuícola y viajeros que cruzan los fiordos australes desde Puerto Montt y Chiloé. En una comuna donde prima la tranquilidad y el trato cercano, contar con avisos verificados marca la diferencia frente a anuncios informales sin respaldo. RelaxChiloé centraliza perfiles mayores de 18 años en Puerto Aysén, alrededores del puente Presidente Ibáñez, Ribera Sur y el corredor portuario hacia Puerto Chacabuco, validando cada identidad mediante E-KYC antes de su publicación. Las fichas especifican disponibilidad real, atención en cabañas privadas temperadas o visitas a hoteles y alojamientos locales, permitiendo coordinar de forma directa por WhatsApp con total confidencialidad, claridad en tarifas y absoluto respeto.',
    localFaqs: [
      {
        question: '¿Esta sección cubre tanto Puerto Aysén como Puerto Chacabuco?',
        answer:
          'Sí. Agrupa avisos verificados de la comuna de Aysén, incluyendo centro de Puerto Aysén, Ribera Sur y coordinaciones hacia hoteles y cabañas en Puerto Chacabuco.',
      },
      {
        question: '¿Puedo ver perfiles cercanos de Coyhaique si estoy en Puerto Aysén?',
        answer:
          'Desde la barra de regiones puedes cambiar en un clic a toda la Región de Aysén para ver simultáneamente las anunciantes activas en Puerto Aysén y Coyhaique.',
      },
      {
        question: '¿Qué garantías ofrece la insignia de perfil verificado en Aysén?',
        answer:
          'Acredita que el perfil completó la revisión de mayoría de edad y consistencia fotográfica E-KYC por parte de administración, reduciendo suplantaciones en ciudades australes.',
      },
    ],
  },
  {
    slug: 'punta-arenas',
    name: 'Punta Arenas',
    regionId: 'magallanes',
    region: 'Región de Magallanes',
    comunasRelacionadas: ['Punta Arenas', 'Costanera del Estrecho', 'Zona Franca', 'Puerto Natales'],
    matchTerms: ['punta arenas', 'magallanes', 'puerto natales', 'zona franca'],
    defaultComunaValue: 'Punta Arenas',
    neighborSlugs: ['coyhaique', 'aysen', 'puerto-montt'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Punta Arenas (+18)',
    metaDescription:
      'Perfiles verificados (+18) en Punta Arenas, Centro, Costanera y Zona Franca. Control E-KYC, fotos reales y contacto directo por WhatsApp en Magallanes.',
    h1: 'Avisos Verificados y Acompañantes en Punta Arenas',
    motelTitle: 'Moteles y Cabañas Discretas en Punta Arenas | RelaxChiloé',
    motelDescription:
      'Moteles, suites y cabañas calefaccionadas en Punta Arenas, sector Costanera y Zona Franca. Estacionamiento privado y teléfonos directos verificados.',
    motelIntro:
      'Directorio de moteles, suites y cabañas discretas con calefacción central y acceso vehicular reservado en Punta Arenas y ruta norte hacia Zona Franca.',
    editorialCopy:
      'Frente al Estrecho de Magallanes, Punta Arenas reúne actividad portuaria, energética, logística antártica y turismo internacional durante todo el año. Para responder a una audiencia exigente que valora la puntualidad y la discreción en el extremo sur de Chile, RelaxChiloé presenta perfiles independientes mayores de 18 años sometidos a control E-KYC real. En esta guía local encontrarás anunciantes disponibles en departamentos privados calefaccionados del Centro histórico, Barrio Croata, la Costanera del Estrecho y el eje norte cercano a Zona Franca, además de atención coordinada en hoteles ejecutivos de la ciudad y escapadas discretas hacia Puerto Natales. Cada perfil exhibe fotografías limpias sin metadatos EXIF, videos cortos opcionales, servicios detallados, tarifas en pesos chilenos y acceso directo a WhatsApp para coordinar con tranquilidad.',
    localFaqs: [
      {
        question: '¿En qué barrios de Punta Arenas se coordina habitualmente la atención?',
        answer:
          'Las fichas activas suelen ubicar sus espacios privados en el Centro de Punta Arenas, cercanías de la Costanera del Estrecho, Barrio Croata y el sector norte camino a Zona Franca, además de visitas a hoteles.',
      },
      {
        question: '¿Existen perfiles con video de presentación en Punta Arenas?',
        answer:
          'Sí. Cuando una anunciante carga su clip corto verificado, aparece el filtro "Con Video" y el reproductor directo en su tarjeta para comprobar autenticidad antes de escribir.',
      },
      {
        question: '¿Cómo encontrar moteles o cabañas discretas en Punta Arenas?',
        answer:
          'Desde el botón "Moteles en Punta Arenas" accedes a la guía dedicada con direcciones reales, tarifas referenciales y contacto telefónico directo de recintos autorizados en Magallanes.',
      },
    ],
  },
  {
    slug: 'concepcion',
    name: 'Concepción',
    regionId: 'biobio',
    region: 'Región del Biobío',
    comunasRelacionadas: ['Concepción', 'San Pedro de la Paz', 'Talcahuano', 'Chiguayante', 'Hualpén'],
    matchTerms: ['concepcion', 'san pedro', 'talcahuano', 'chiguayante', 'hualpen'],
    defaultComunaValue: 'Concepción',
    neighborSlugs: ['osorno', 'puerto-montt', 'vina-del-mar'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Concepción (+18)',
    metaDescription:
      'Avisos verificados (+18) en Concepción, San Pedro de la Paz y Talcahuano. Perfiles reales con control E-KYC, filtro con video y contacto por WhatsApp.',
    h1: 'Avisos Verificados y Acompañantes en Concepción',
    motelTitle: 'Moteles y Suites Privadas en Concepción | RelaxChiloé',
    motelDescription:
      'Guía de moteles y cabañas discretas en Concepción, San Pedro de la Paz y Talcahuano. Tarifas referenciales, estacionamiento privado y teléfono directo.',
    motelIntro:
      'Selección de moteles y suites reservadas en el Gran Concepción, eje Paicaví, camino a Talcahuano y accesos discretos en San Pedro de la Paz.',
    editorialCopy:
      'El Gran Concepción es el principal polo urbano, universitario y empresarial del centro-sur de Chile, integrando diariamente movimiento entre Concepción centro, San Pedro de la Paz, Talcahuano y Chiguayante. En RelaxChiloé aplicamos un criterio editorial estricto para ofrecer una alternativa limpia, rápida y verificada para mayores de 18 años en la Región del Biobío. Las anunciantes activas en el Gran Concepción validan su identidad mediante E-KYC y detallan con claridad su zona de atención —desde departamentos discretos cerca del Parque Ecuador y el centro penquista hasta sectores residenciales de San Pedro de la Paz, Hualpén y hoteles cercanos al aeropuerto Carriel Sur—. Filtra en segundos por disponibilidad hoy, video real, modalidad de atención o categoría VIP y coordina directamente por WhatsApp con total privacidad.',
    localFaqs: [
      {
        question: '¿Incluye avisos de San Pedro de la Paz y Talcahuano además de Concepción centro?',
        answer:
          'Sí. Esta portada agrupa perfiles verificados de todo el Gran Concepción, incluyendo Concepción centro, San Pedro de la Paz, Talcahuano, Hualpén y Chiguayante.',
      },
      {
        question: '¿Cómo diferenciar perfiles VIP o Elite en Concepción?',
        answer:
          'En la barra superior del listado puedes activar en un clic los filtros VIP, Elite, Top, Verificadas o Con Video para ordenar los perfiles según tu preferencia y presupuesto.',
      },
      {
        question: '¿Hay hoteles o moteles recomendados cerca de Concepción y San Pedro?',
        answer:
          'Contamos con una guía separada de Moteles en Concepción que reúne únicamente recintos reales autorizados con estacionamiento privado y contacto telefónico directo.',
      },
    ],
  },
  {
    slug: 'vina-del-mar',
    name: 'Viña del Mar',
    regionId: 'valparaiso',
    region: 'Región de Valparaíso',
    comunasRelacionadas: ['Viña del Mar', 'Reñaca', 'Concón', 'Valparaíso', 'Quilpué'],
    matchTerms: ['vina del mar', 'renaca', 'concon', 'valparaiso'],
    defaultComunaValue: 'Viña del Mar',
    neighborSlugs: ['concepcion', 'antofagasta', 'puerto-montt'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Viña del Mar (+18)',
    metaDescription:
      'Directorio verificado (+18) en Viña del Mar, Plan, Reñaca y Concón. Perfiles reales con control E-KYC, fotos auténticas y contacto directo por WhatsApp.',
    h1: 'Avisos Verificados en Viña del Mar, Reñaca y Concón',
    motelTitle: 'Moteles y Suites Discretas en Viña del Mar | RelaxChiloé',
    motelDescription:
      'Moteles, boutiques y cabañas privadas en Viña del Mar, Reñaca, Concón y Valparaíso. Privacidad garantizada, tarifas en CLP y contacto directo.',
    motelIntro:
      'Recintos privados, suites temáticas y moteles discretos en el Plan de Viña del Mar, camino a Reñaca, borde costero de Concón y accesos de Valparaíso.',
    editorialCopy:
      'Viña del Mar mantiene una agenda turística, gastronómica y ejecutiva vibrante en toda época del año, extendiéndose desde el Plan, Avenida Libertad y San Martín hasta los balnearios de Reñaca y Concón. Frente a la saturación de avisos duplicados en la Quinta Región, RelaxChiloé aporta un directorio editorial selecto para mayores de 18 años donde cada perfil cuenta con respaldo de verificación E-KYC y fotografía limpia sin metadatos GPS. Ya sea para encuentros reservados en departamentos propios del Plan de Viña, salidas a hoteles boutique frente al mar en Reñaca o escapadas discretas hacia Concón y Valparaíso, aquí puedes revisar tarifas claras en pesos chilenos, servicios incluidos y disponibilidad confirmada del día antes de escribir directamente por WhatsApp con absoluta confidencialidad.',
    localFaqs: [
      {
        question: '¿Qué sectores costeros abarca la sección de Viña del Mar?',
        answer:
          'Reúne anunciantes verificadas en el Plan de Viña del Mar, Avenida Libertad y San Martín, Reñaca, Concón y Valparaíso, permitiendo filtrar fácilmente por comuna o modalidad.',
      },
      {
        question: '¿Las anunciantes en Viña del Mar atienden en hoteles y departamentos propios?',
        answer:
          'Cada tarjeta indica explícitamente si la anunciante cuenta con departamento privado propio, si realiza salidas a hoteles y domicilios, o ambas modalidades.',
      },
      {
        question: '¿Por qué usar RelaxChiloé para buscar perfiles en la Quinta Región?',
        answer:
          'Porque exige validación E-KYC mayor de 18 años, elimina datos GPS de las fotos y evita perfiles repetidos o agencias ocultas, asegurando trato directo con cada anunciante.',
      },
    ],
  },
  {
    slug: 'antofagasta',
    name: 'Antofagasta',
    regionId: 'antofagasta',
    region: 'Región de Antofagasta',
    comunasRelacionadas: ['Antofagasta', 'Parque Brasil', 'Costanera Norte', 'Mejillones', 'Calama'],
    matchTerms: ['antofagasta', 'parque brasil', 'mejillones', 'calama'],
    defaultComunaValue: 'Antofagasta',
    neighborSlugs: ['vina-del-mar', 'concepcion', 'punta-arenas'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Antofagasta (+18)',
    metaDescription:
      'Perfiles verificados (+18) en Antofagasta, Parque Brasil y Costanera. Control E-KYC real, disponibilidad diaria y coordinación directa por WhatsApp.',
    h1: 'Avisos Verificados y Acompañantes en Antofagasta',
    motelTitle: 'Moteles y Suites Privadas en Antofagasta | RelaxChiloé',
    motelDescription:
      'Guía de moteles y suites discretas en Antofagasta, sector sur, Costanera y acceso norte. Estacionamiento reservado y teléfonos de recepción directos.',
    motelIntro:
      'Establecimientos y suites discretas con acceso vehicular privado en Antofagasta sector sur, Costanera y ejes de salida hacia aeropuerto y Mejillones.',
    editorialCopy:
      'Capital minera y portuaria del norte grande de Chile, Antofagasta recibe a diario ejecutivos, profesionales en turnos rotativos y viajeros que valoran la eficiencia, la seguridad y la discreción real. RelaxChiloé extiende su estándar de curaduría y verificación E-KYC a la Región de Antofagasta para ofrecer fichas auténticas de mayores de 18 años sin anuncios engañosos ni perfiles repetidos. Las anunciantes activas en la ciudad suelen operar en departamentos privados del sector Parque Brasil, Avenida Angamos y la Costanera sur, además de coordinar visitas reservadas a hoteles ejecutivos del borde costero y traslados discretos hacia Mejillones o Calama según disponibilidad. Cada publicación presenta galería optimizada sin metadatos EXIF, estado de disponibilidad por 6 horas, tarifas transparentes y contacto directo a WhatsApp sin intermediarios.',
    localFaqs: [
      {
        question: '¿Qué sectores de Antofagasta tienen más perfiles activos?',
        answer:
          'La mayoría de los avisos se concentran en el sector sur de Antofagasta, Parque Brasil, Avenida Angamos, Costanera y entorno hotelero céntrico, con detalle de modalidad en cada perfil.',
      },
      {
        question: '¿Sirve el directorio si trabajo por turnos y busco atención el mismo día?',
        answer:
          'Sí. Activando el botón "Disponible hoy" ves únicamente perfiles que confirmaron disponibilidad real dentro de las últimas 6 horas, ideal para agendas ajustadas en Antofagasta.',
      },
      {
        question: '¿Cómo verifican que las fotografías de Antofagasta no sean robadas?',
        answer:
          'Toda cuenta pública debe pasar por validación E-KYC de identidad antes de activarse y contamos con botón de denuncia inmediata para retirar perfiles sospechosos o suplantaciones.',
      },
    ],
  },
  {
    slug: 'santiago',
    name: 'Santiago',
    regionId: 'metropolitana',
    region: 'Región Metropolitana de Santiago',
    comunasRelacionadas: ['Santiago Centro', 'Providencia', 'Las Condes', 'Ñuñoa', 'Vitacura'],
    matchTerms: [
      'santiago',
      'providencia',
      'las condes',
      'nunoa',
      'vitacura',
      'la florida',
      'maipu',
      'puente alto',
      'san miguel',
      'lo barnechea',
      'estacion central',
      'recoleta',
      'independencia',
      'penalolen',
      'san bernardo',
    ],
    defaultComunaValue: 'Santiago Centro',
    neighborSlugs: ['vina-del-mar', 'valparaiso', 'concepcion'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Santiago (+18)',
    metaDescription:
      'Directorio verificado (+18) en Santiago Centro, Providencia, Las Condes, Ñuñoa y Vitacura. Control E-KYC, fotos sin EXIF y trato directo por WhatsApp.',
    h1: 'Avisos Verificados y Acompañantes en Santiago',
    motelTitle: 'Moteles y Suites Discretas en Santiago | RelaxChiloé',
    motelDescription:
      'Guía de moteles, suites ejecutivas y alojamientos discretos en Santiago Centro, Providencia, Las Condes y Vicuña Mackenna con contacto directo.',
    motelIntro:
      'Referencia de moteles y suites reservadas en ejes clave de la Región Metropolitana como Providencia, Santiago Centro, Ñuñoa y Las Condes.',
    editorialCopy:
      'La Región Metropolitana concentra la mayor agenda ejecutiva, hotelera y nocturna del país, abarcando desde departamentos privados en Santiago Centro y Providencia hasta sectores exclusivos de Las Condes, Vitacura y Ñuñoa. Frente a directorios saturados de avisos duplicados, RelaxChiloé lleva su estándar de curaduría editorial y validación de identidad E-KYC a la capital chilena. Cada anunciante mayor de 18 años publica fotografías reales con limpieza automática de metadatos GPS y especifica con transparencia su comuna exacta, modalidad de atención —departamento propio, visitas a hoteles o salidas discretas—, disponibilidad confirmada por 6 horas y tarifas claras en pesos chilenos. Sin intermediarios ni comisiones ocultas, el contacto ocurre directamente por WhatsApp para coordinar con puntualidad y respeto en todo el Gran Santiago.',
    localFaqs: [
      {
        question: '¿Qué comunas de la Región Metropolitana cubre el directorio de Santiago?',
        answer:
          'Incluye perfiles verificados en Santiago Centro, Providencia, Las Condes, Vitacura, Ñuñoa, La Florida, Maipú, San Miguel y todas las comunas principales del Gran Santiago.',
      },
      {
        question: '¿Cómo filtrar anunciantes disponibles ahora mismo en Santiago?',
        answer:
          'Activa el filtro "Disponible hoy" o "Con Video" en la barra superior para ver solo perfiles con agenda confirmada en las últimas 6 horas o clip real verificado.',
      },
      {
        question: '¿RelaxChiloé cobra comisiones por encuentro en Santiago?',
        answer:
          'No. RelaxChiloé es un directorio editorial neutral; cada anunciante define sus horarios y tarifas de manera independiente y atiende directamente por WhatsApp.',
      },
    ],
  },
  {
    slug: 'valparaiso',
    name: 'Valparaíso',
    regionId: 'valparaiso',
    region: 'Región de Valparaíso',
    comunasRelacionadas: ['Valparaíso', 'Cerro Alegre', 'Plan de Valparaíso', 'Viña del Mar', 'Placilla'],
    matchTerms: ['valparaiso', 'cerro alegre', 'cerro concepcion', 'placilla', 'curauma'],
    defaultComunaValue: 'Valparaíso',
    neighborSlugs: ['vina-del-mar', 'santiago', 'la-serena'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Valparaíso (+18)',
    metaDescription:
      'Avisos verificados (+18) en Valparaíso, Plan, Cerro Alegre y Curauma. Control E-KYC, máxima privacidad y coordinación directa por WhatsApp.',
    h1: 'Avisos Verificados y Acompañantes en Valparaíso',
    motelTitle: 'Moteles y Suites Privadas en Valparaíso | RelaxChiloé',
    motelDescription:
      'Moteles, boutiques y alojamientos discretos en Valparaíso, acceso por Ruta 68, Curauma y borde costero. Tarifas referenciales y contacto directo.',
    motelIntro:
      'Opciones reservadas y hoteles boutique discretos en el Plan de Valparaíso, cerros patrimoniales, Curauma y eje costero hacia Viña del Mar.',
    editorialCopy:
      'Puerto histórico, polo universitario y destino bohemio del Pacífico chileno, Valparaíso mantiene movimiento constante de residentes, visitantes de fin de semana y tripulaciones internacionales. En RelaxChiloé ordenamos los avisos independientes para mayores de 18 años con verificación real de identidad E-KYC, descartando perfiles falsos y fotografías con metadatos expuestos. Las anunciantes presentes en Valparaíso indican claramente si reciben en departamentos privados del Plan, cercanías de Avenida Brasil, Cerro Alegre o Curauma, o si coordinan traslados discretos hacia hoteles boutique del borde costero y comunas vecinas del Gran Valparaíso. Con tarifas transparentes en pesos chilenos y botón directo a WhatsApp, puedes revisar disponibilidad actualizada y acordar sin intermediarios ni sobresaltos.',
    localFaqs: [
      {
        question: '¿En qué sectores de Valparaíso operan las anunciantes activas?',
        answer:
          'Las fichas se concentran principalmente en el Plan de Valparaíso, entorno de Avenida Brasil, cerros turísticos y Curauma, además de salidas coordinadas a hoteles en Viña del Mar.',
      },
      {
        question: '¿Puedo ver juntas a las anunciantes de Valparaíso y Viña del Mar?',
        answer:
          'Sí. Seleccionando "Región de Valparaíso" en el filtro superior ves en un mismo listado los perfiles activos de Valparaíso, Viña del Mar, Reñaca, Concón y Quilpué.',
      },
      {
        question: '¿Cómo se protegen las fotos subidas en Valparaíso?',
        answer:
          'El sistema elimina automáticamente los datos EXIF y GPS de cada imagen al cargarse y ofrece un botón de baja inmediata ante cualquier reporte de uso no autorizado.',
      },
    ],
  },
  {
    slug: 'temuco',
    name: 'Temuco',
    regionId: 'araucania',
    region: 'Región de La Araucanía',
    comunasRelacionadas: ['Temuco', 'Avenida Alemania', 'Padre Las Casas', 'Villarrica', 'Pucón'],
    matchTerms: ['temuco', 'avenida alemania', 'padre las casas', 'villarrica', 'pucon'],
    defaultComunaValue: 'Temuco',
    neighborSlugs: ['valdivia', 'concepcion', 'osorno'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Temuco (+18)',
    metaDescription:
      'Perfiles verificados (+18) en Temuco, Avenida Alemania y Padre Las Casas. Validación E-KYC, fotos reales sin GPS y contacto directo por WhatsApp.',
    h1: 'Avisos Verificados y Acompañantes en Temuco',
    motelTitle: 'Moteles y Cabañas Privadas en Temuco | RelaxChiloé',
    motelDescription:
      'Guía verificada de moteles y cabañas discretas en Temuco, salida norte y sur por Ruta 5 y camino a Padre Las Casas con acceso vehicular reservado.',
    motelIntro:
      'Establecimientos privados y cabañas calefaccionadas en Temuco, Avenida Alemania, Padre Las Casas y accesos discretos por Ruta 5 Sur.',
    editorialCopy:
      'Temuco es el epicentro comercial, académico y turístico de La Araucanía, recibiendo a diario viajeros ejecutivos y visitantes rumbo a la zona lacustre de Villarrica y Pucón. Pensado para quienes buscan seriedad y reserva en el sur de Chile, RelaxChiloé presenta un catálogo exclusivo para mayores de 18 años donde cada perfil cuenta con revisión E-KYC y fotografías libres de metadatos EXIF. Las anunciantes activas en Temuco detallan su atención en departamentos privados del eje Avenida Alemania, el centro cívico y el sector poniente, así como salidas coordinadas a hoteles ejecutivos y cabañas discretas hacia Padre Las Casas o la zona lacustre. Revisa horarios actualizados, servicios ofrecidos y tarifas referenciales en CLP antes de escribir directamente por WhatsApp.',
    localFaqs: [
      {
        question: '¿Qué sectores de Temuco tienen mayor oferta verificada?',
        answer:
          'Principalmente el eje Avenida Alemania, Centro de Temuco y sector poniente, además de visitas coordinadas a hoteles y cabañas en Padre Las Casas, Villarrica y Pucón.',
      },
      {
        question: '¿Las anunciantes que viajan de gira a Temuco se identifican en el perfil?',
        answer:
          'Sí. Las perfiles en visita temporal muestran la etiqueta discreta "De paso" junto a su comuna y fecha aproximada de estadía para que puedas coordinar a tiempo.',
      },
      {
        question: '¿Qué hago si no encuentro perfiles en una comuna pequeña de La Araucanía?',
        answer:
          'El portal muestra automáticamente perfiles cercanos activos dentro de la Región de La Araucanía y opciones de videollamadas verificadas disponibles en todo Chile.',
      },
    ],
  },
  {
    slug: 'valdivia',
    name: 'Valdivia',
    regionId: 'los-rios',
    region: 'Región de Los Ríos',
    comunasRelacionadas: ['Valdivia', 'Isla Teja', 'Costanera', 'La Unión', 'Panguipulli'],
    matchTerms: ['valdivia', 'isla teja', 'niebla', 'la union', 'panguipulli'],
    defaultComunaValue: 'Valdivia',
    neighborSlugs: ['osorno', 'temuco', 'puerto-montt'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Valdivia (+18)',
    metaDescription:
      'Directorio verificado (+18) en Valdivia, Isla Teja y Costanera. Perfiles independientes con validación E-KYC y coordinación directa por WhatsApp.',
    h1: 'Avisos Verificados y Acompañantes en Valdivia',
    motelTitle: 'Moteles y Cabañas Discretas en Valdivia | RelaxChiloé',
    motelDescription:
      'Cabañas climatizadas, suites y moteles discretos en Valdivia, Isla Teja, salida norte y camino a Niebla con estacionamiento reservado y teléfono directo.',
    motelIntro:
      'Alojamientos privados, cabañas temperadas y suites discretas en Valdivia centro, Isla Teja, ruta costera a Niebla y salidas por Ruta 202.',
    editorialCopy:
      'Rodeada por ríos navegables y bosque valdiviano, Valdivia combina vida universitaria, gastronomía de primer nivel y turismo durante las cuatro estaciones. Para una ciudad donde la discreción y la calidad del trato importan tanto como la veracidad de las fotos, RelaxChiloé centraliza anuncios independientes mayores de 18 años con validación E-KYC real y eliminación automática de metadatos GPS. Quienes residen o viajan a la capital de Los Ríos pueden consultar perfiles con departamento privado calefaccionado en el centro, cercanías de la Costanera del río Calle-Calle e Isla Teja, o coordinar encuentros en hoteles y cabañas discretas rumbo a Niebla. Cada ficha exhibe disponibilidad confirmada hoy, tarifas en pesos chilenos y acceso directo a WhatsApp sin intermediarios.',
    localFaqs: [
      {
        question: '¿Dónde atienden las anunciantes verificadas en Valdivia?',
        answer:
          'Suelen recibir en departamentos privados del centro de Valdivia, alrededores de la Costanera e Isla Teja, además de coordinar salidas discretas a hoteles y cabañas de la comuna.',
      },
      {
        question: '¿Cómo confirmar si un perfil en Valdivia atiende hoy?',
        answer:
          'Usa el filtro "Disponible hoy" o revisa el distintivo verde en la tarjeta: indica que la anunciante confirmó agenda activa en las últimas 6 horas.',
      },
      {
        question: '¿Puedo publicar gratis o de forma independiente en Valdivia sin exclusividad?',
        answer:
          'Sí. RelaxChiloé no exige exclusividad a ninguna anunciante en las 16 regiones de Chile y permite pausar o dar de baja tu anuncio en 1 clic.',
      },
    ],
  },
  {
    slug: 'la-serena',
    name: 'La Serena',
    regionId: 'coquimbo',
    region: 'Región de Coquimbo',
    comunasRelacionadas: ['La Serena', 'Avenida del Mar', 'Coquimbo', 'Peñuelas', 'Ovalle'],
    matchTerms: ['la serena', 'serena', 'avenida del mar', 'coquimbo', 'penuelas', 'ovalle'],
    defaultComunaValue: 'La Serena',
    neighborSlugs: ['vina-del-mar', 'antofagasta', 'santiago'],
    title: 'RelaxChiloé | Avisos y Acompañantes en La Serena (+18)',
    metaDescription:
      'Avisos verificados (+18) en La Serena, Avenida del Mar y Coquimbo. Perfiles reales con control E-KYC, fotos auténticas y WhatsApp directo.',
    h1: 'Avisos Verificados en La Serena y Coquimbo',
    motelTitle: 'Moteles y Suites Privadas en La Serena | RelaxChiloé',
    motelDescription:
      'Guía de moteles, suites y cabañas privadas en La Serena, Avenida del Mar, Peñuelas y Coquimbo con privacidad garantizada y contacto directo.',
    motelIntro:
      'Recintos reservados, cabañas y moteles discretos en la conurbación La Serena–Coquimbo, eje Avenida del Mar, Peñuelas y acceso por Ruta 5 Norte.',
    editorialCopy:
      'La conurbación La Serena–Coquimbo es uno de los polos turísticos, universitarios y de servicios más activos del norte chico chileno, con gran flujo todo el año por Avenida del Mar, Peñuelas y el eje céntrico. En RelaxChiloé brindamos un directorio limpio, moderno y verificado para mayores de 18 años en la Región de Coquimbo, dejando atrás sitios desordenados con avisos repetidos. Cada anunciante supera el control E-KYC de mayoría de edad y sube fotografías optimizadas sin datos GPS, especificando si atiende en departamento privado frente a la costa en Avenida del Mar, sector centro de La Serena o Coquimbo, o mediante salidas discretas a hoteles y cabañas del Valle del Elqui. Contacto directo por WhatsApp y tarifas claras en CLP.',
    localFaqs: [
      {
        question: '¿Esta guía incluye perfiles tanto de La Serena como de Coquimbo?',
        answer:
          'Sí. Agrupa la conurbación completa —La Serena centro, Avenida del Mar, Peñuelas y Coquimbo— y permite filtrar por comuna específica dentro de la Región de Coquimbo.',
      },
      {
        question: '¿Hay anunciantes de paso durante verano o fines de semana largos en La Serena?',
        answer:
          'Sí. Las perfiles que visitan temporalmente la zona llevan la etiqueta discreta "De paso" indicando las fechas estimadas de atención en la costa.',
      },
      {
        question: '¿Cómo verifico la autenticidad de las fotos en La Serena?',
        answer:
          'Prioriza los perfiles con insignia de Verificada E-KYC y el filtro "Con Video", que muestra clips cortos grabados directamente por la anunciante.',
      },
    ],
  },
  {
    slug: 'iquique',
    name: 'Iquique',
    regionId: 'tarapaca',
    region: 'Región de Tarapacá',
    comunasRelacionadas: ['Iquique', 'Playa Cavancha', 'Playa Brava', 'Alto Hospicio', 'Zona Franca'],
    matchTerms: ['iquique', 'cavancha', 'playa brava', 'alto hospicio', 'zofri'],
    defaultComunaValue: 'Iquique',
    neighborSlugs: ['antofagasta', 'la-serena', 'santiago'],
    title: 'RelaxChiloé | Avisos y Acompañantes en Iquique (+18)',
    metaDescription:
      'Perfiles verificados (+18) en Iquique, Cavancha y Playa Brava. Validación E-KYC, privacidad garantizada y contacto directo por WhatsApp en Tarapacá.',
    h1: 'Avisos Verificados y Acompañantes en Iquique',
    motelTitle: 'Moteles y Suites Discretas en Iquique | RelaxChiloé',
    motelDescription:
      'Moteles, suites y alojamientos discretos en Iquique, sector sur, Playa Brava y accesos de Tarapacá. Estacionamiento privado y teléfono directo.',
    motelIntro:
      'Establecimientos reservados y suites privadas en Iquique, entorno de Playa Cavancha, Playa Brava y salidas hacia Alto Hospicio y aeropuerto.',
    editorialCopy:
      'Con clima costero privilegiado, actividad minera, portuaria y comercial en torno a Zona Franca (ZOFRI), Iquique recibe visitantes y trabajadores por turnos durante los doce meses del año. RelaxChiloé aporta a la Región de Tarapacá una plataforma editorial rigurosa exclusiva para mayores de 18 años, respaldada por verificación E-KYC y protección automática de privacidad fotográfica (borrado de EXIF y GPS). Las anunciantes activas en Iquique detallan su atención en departamentos privados en el eje Playa Cavancha, Península, Playa Brava y el centro, además de salidas discretas a hoteles costeros y traslados coordinados. Filtra fácilmente por disponibilidad hoy, categoría VIP o perfiles con video corto y coordina directamente por WhatsApp sin intermediarios.',
    localFaqs: [
      {
        question: '¿En qué sectores de Iquique suelen atender las anunciantes?',
        answer:
          'Principalmente en departamentos privados de Playa Cavancha, Península de Cavancha, Playa Brava y centro de Iquique, además de visitas a hoteles del borde costero.',
      },
      {
        question: '¿Incluye también avisos de Alto Hospicio o comunas cercanas?',
        answer:
          'Al seleccionar Región de Tarapacá puedes explorar tanto Iquique como Alto Hospicio y Pozo Almonte, además de filtrar por cada comuna con búsqueda instantánea.',
      },
      {
        question: '¿Es seguro contactar a través de RelaxChiloé en Iquique?',
        answer:
          'Exigimos control E-KYC mayor de 18 años a anunciantes públicas, nunca solicitamos transferencias previas y contamos con canal de denuncia rápida sin registro.',
      },
    ],
  },
];

export function normalizeCityText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/gi, 'n')
    .toLowerCase()
    .trim();
}

export function findCityBySlug(rawSlug) {
  const slug = String(rawSlug || '').trim().toLowerCase();
  if (!slug) return null;
  if (slug === 'puerto-aysen') {
    return CITIES_SEO_CONFIG.find((c) => c.slug === 'aysen') || null;
  }
  return CITIES_SEO_CONFIG.find((c) => c.slug === slug) || null;
}

export function findCityByRegionOrComuna(regionId, comuna) {
  const normComuna = normalizeCityText(comuna);
  if (normComuna) {
    const byComuna = CITIES_SEO_CONFIG.find((city) =>
      city.matchTerms.some((term) => normComuna.includes(normalizeCityText(term)))
    );
    if (byComuna) return byComuna;
  }
  if (regionId) {
    const normReg = normalizeCityText(regionId);
    return (
      CITIES_SEO_CONFIG.find(
        (city) =>
          city.regionId === regionId ||
          city.regionId === normReg ||
          normalizeCityText(city.region) === normReg
      ) || null
    );
  }
  return null;
}

export function matchesCityListing(listing, city) {
  if (!listing || !city) return false;
  if (listing.citySlug && listing.citySlug === city.slug) {
    return true;
  }
  // Santiago umbrella covers all Región Metropolitana communes
  if (
    city.slug === 'santiago' &&
    (listing.regionSlug === 'metropolitana' ||
      normalizeCityText(listing.region).includes('metropolitana'))
  ) {
    return true;
  }
  const itemComuna = normalizeCityText(listing.comuna);
  if (city.matchTerms.some((term) => itemComuna.includes(normalizeCityText(term)))) {
    return true;
  }
  // For single-city focus regions, also match legacy regionId/regionSlug when comuna isn't specific
  const regSlug = listing.regionSlug || normalizeCityText(listing.region);
  if (
    ['magallanes', 'biobio', 'antofagasta', 'araucania', 'los-rios', 'coquimbo', 'tarapaca'].includes(
      city.regionId
    ) &&
    (listing.region === city.regionId || regSlug === city.regionId)
  ) {
    return true;
  }
  return false;
}

export function matchesCityMotel(motel, city) {
  if (!motel || !city) return false;
  const target = normalizeCityText(`${motel.comuna || ''} ${motel.address || ''}`);
  return city.matchTerms.some((term) => target.includes(normalizeCityText(term)));
}
