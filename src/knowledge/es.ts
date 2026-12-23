import type { Article } from './types'

const articles: Article[] = [
  {
    id: 'what-is-a-file-format',
    group: 'Lo básico',
    title: 'Qué es realmente un formato de archivo',
    summary: 'El nombre al final de un archivo, y lo que hay de verdad dentro.',
    body: `Un formato de archivo es una forma acordada de organizar la información para que un programa sepa leerla. Una foto JPEG, una grabación WAV y un documento de Word son solo largas filas de bytes; el formato es el conjunto de reglas que indica qué significa cada byte.

## La extensión es solo una etiqueta

Las letras que siguen al punto en el nombre de un archivo, como .jpg o .mp3, son la extensión. Tu dispositivo las usa para adivinar qué programa debe abrir el archivo. Pero la extensión es solo una etiqueta por fuera. El formato real lo decide cómo está organizado el contenido.

Por eso cambiar el nombre de un archivo no lo convierte. Si cambias foto.png por foto.jpg, sigues teniendo un PNG, solo que con un nombre engañoso. Algunos programas lo abrirán igualmente, porque miran el contenido, y otros lo rechazarán. Convertir significa leer de verdad el archivo y volver a escribir la información con otra organización.

## Contenedores y lo que llevan dentro

El vídeo y el audio añaden una segunda capa. Un archivo de vídeo como MP4 o MOV es un **contenedor**: una caja que guarda una pista de imagen, una pista de sonido y algo de información de tiempos. La imagen y el sonido de dentro se guardan con un **códec**, un método para comprimirlos, como H.264 para el vídeo o AAC para el sonido.

Así, dos archivos pueden terminar en .mp4 y contener códecs distintos, y dos archivos con extensiones distintas pueden contener exactamente el mismo códec. Cuando un vídeo no se reproduce, o un conversor no lo acepta, el motivo suele ser el contenedor o el códec, más que el archivo en conjunto.

## Por qué hay tantos formatos

Los formatos se diseñan para tareas distintas. Unos conservan cada detalle, otros cambian detalle por un archivo más pequeño, algunos admiten transparencia o animación, y otros son simplemente los que eligió un dispositivo o un programa concreto. Un conversor existe para llevar tu contenido del formato en que está al que tú necesitas.`,
  },
  {
    id: 'why-conversions-lose-things',
    group: 'Lo básico',
    title: 'Por qué algunas conversiones pierden calidad, o no se pueden hacer',
    summary: 'Qué se pierde por el camino, y por qué no siempre se recupera.',
    body: `Convertir un archivo no es como pasar agua de un vaso a otro. Cada formato puede guardar unas cosas y otras no, y una conversión solo puede trasladar lo que ambos formatos entienden.

## Los formatos con pérdida descartan detalle

Formatos como JPEG, WebP, MP3, AAC y el vídeo H.264 reducen el tamaño descartando detalles que difícilmente notarías. Cada vez que un archivo se escribe en uno de estos formatos, se pierde un poco más. Convertir entre dos formatos con pérdida, o volver a guardar en el mismo, cuesta algo de calidad cada vez.

Además, no se puede deshacer. Convertir un MP3 a un formato sin pérdida como WAV o FLAC te da un archivo mucho más grande, pero no recupera lo que el MP3 ya había descartado. Solo conserva lo que queda.

## Funciones que faltan

A veces el formato de destino simplemente no tiene sitio para algo que tenía el original:

- **Transparencia.** JPEG no puede guardar zonas transparentes, así que se rellenan de blanco.
- **Animación.** PNG, JPEG, WebP y AVIF se escriben aquí como imágenes fijas, así que un GIF animado convertido a uno de ellos conserva solo su primer fotograma.
- **Colores.** Un GIF admite como máximo 256 colores por fotograma, así que las fotos y los degradados suaves se ven más toscos.
- **Sonido.** Un GIF no tiene pista de sonido, así que un vídeo convertido en GIF queda mudo.
- **Diseño de página.** Un documento convertido a PDF se vuelve a maquetar a partir de su contenido. Las fuentes, columnas, encabezados y pies de página, cuadros de texto y formas flotantes no se conservan.

Universal Converter te avisa de estas pérdidas en la fila del archivo o en el panel, en lugar de dejar que las descubras más tarde.

## Conversiones que no se pueden hacer

Algunos archivos no se pueden convertir aquí en absoluto, normalmente porque leerlos requeriría un programa muy distinto. Algunos ejemplos: los vídeos MKV, AVI y WMV, cuyos contenedores esta aplicación no puede abrir; los archivos de Excel y PowerPoint; y los PDF, que esta aplicación solo escribe. En cada caso, el archivo se rechaza con una frase que explica el motivo y, cuando existe, qué hacer en su lugar.`,
  },
  {
    id: 'what-universal-converter-can-do',
    group: 'Cómo funciona',
    title: 'Qué puede convertir Universal Converter',
    summary: 'Las pestañas, los formatos que aceptan y lo que producen.',
    body: `Universal Converter tiene cinco pestañas. **Todo** acepta cualquier cosa y coloca cada archivo en la pestaña adecuada por ti. Las otras cuatro se ocupan cada una de un tipo de archivo.

## Audio

- **Entrada:** WAV, MP3, M4A y AAC, FLAC, OGG, Opus, AIFF y audio WebM.
- **Salida:** MP3, M4A, Opus, FLAC, WAV y AIFF. M4A y Opus dependen de que tu navegador los admita.
- Puedes recortar, cambiar la frecuencia de muestreo, pasar a mono e igualar el volumen. Datos como el título y el artista pueden copiarse en archivos MP3 y Opus.
- Suelta un vídeo aquí para obtener solo su sonido.

## Imágenes

- **Entrada:** PNG, JPEG, HEIC y HEIF de iPhone, WebP, GIF, BMP, AVIF y SVG.
- **Salida:** WebP, JPEG, PNG, AVIF si tu navegador puede escribirlo, y GIF.
- Puedes cambiar el tamaño y ajustar la calidad. Cada fila muestra una estimación del nuevo tamaño antes de convertir. Un GIF animado convertido a GIF sigue animado.

## Video (vídeo)

- **Entrada:** MP4, M4V y MOV.
- **Salida:** MP4 con vídeo H.264 y sonido AAC, o un GIF animado.
- Puedes recortar, cambiar el tamaño y ajustar la calidad. Los recortes empiezan en el fotograma clave más cercano, una imagen completa de la que dependen los fotogramas de alrededor, así que un corte puede empezar algo antes del punto elegido.
- La salida MP4 necesita un navegador con codificador de vídeo H.264 integrado, como Chrome, Edge o Safari 16.4 o posterior.

## Archivos

- **Entrada:** DOCX, DOC, ODT, RTF, TXT, Markdown, HTML, CSV y JSON.
- **Salida:** PDF, texto sin formato, HTML y Markdown. CSV y JSON solo se ofrecen cuando el archivo ya tiene filas y columnas, como un archivo CSV o JSON.

## Otras exportaciones

Algunas tareas convierten un tipo de archivo en otro, y cada una indica lo que sacrifica antes de empezar:

- **Guardar como un solo PDF.** Cada imagen de la cola se convierte en una página. La transparencia se rellena de blanco y el texto no es seleccionable.
- **Guardar solo el sonido.** Extrae la pista de sonido de un vídeo, como MP3, M4A o WAV.
- **Unir en un solo PDF.** Todos los documentos de la cola en un solo archivo, cada uno empezando en una página nueva.`,
  },
  {
    id: 'converting-documents',
    group: 'Cómo funciona',
    title: 'Convertir documentos',
    summary: 'Qué se conserva de Word y de otros archivos, y qué no.',
    body: `La pestaña Archivos lee un documento, averigua su estructura y luego vuelve a escribir esa estructura en el formato que tú elijas. No hace una foto de cada página. Por eso el resultado tiene texto real y seleccionable, pero también por eso no se ve exactamente igual que el original.

## Qué se conserva

De un documento de Word (DOCX), el conversor mantiene:

- títulos y párrafos
- listas con viñetas y numeradas, incluidas las anidadas
- tablas
- texto en negrita, cursiva y subrayado
- enlaces
- imágenes colocadas en el texto
- saltos de página que hayas añadido

Los archivos OpenDocument (ODT) y RTF se conservan de forma parecida.

## Qué no se conserva

- **El aspecto exacto de la página.** El documento se vuelve a maquetar, así que las fuentes, las columnas y los espacios cambian.
- **Encabezados, pies de página, notas al pie y comentarios.** Se omiten, igual que los gráficos, los cuadros de texto y todo lo que esté colocado libremente en la página. Si el archivo los tenía, la fila lo indica.
- **Archivos antiguos de Word (DOC).** Solo se traslada el texto, sin formato. El texto eliminado con el control de cambios activado puede seguir apareciendo, porque el formato antiguo lo guarda junto al resto.

## Letras de otros alfabetos

Los PDF se escriben con fuentes estándar que todo lector de PDF ya tiene. Cubren los alfabetos latinos. Para el griego, el cirílico y el hebreo, la aplicación descarga una fuente adicional la primera vez que un documento la necesita y la guarda para la próxima vez. El chino, el japonés, el coreano y el árabe todavía no se pueden escribir. El hebreo se compone de derecha a izquierda, y los párrafos en hebreo se alinean a la derecha. Los caracteres que no se han podido escribir se indican en la fila, para que sepas exactamente qué falta.

## Algunos consejos

- Para una hoja de cálculo, guárdala primero como CSV y convierte ese archivo.
- Para una presentación, expórtala a PDF desde el programa que la creó.
- Para editar, dividir o firmar un PDF, usa Universal PDF. Esta aplicación escribe PDF, pero no los lee.
- Pon varios documentos en la cola y usa **Unir en un solo PDF** para unirlos en un solo archivo.`,
  },
  {
    id: 'converting-folders',
    group: 'Cómo funciona',
    title: 'Convertir carpetas enteras',
    summary: 'Suelta una carpeta y recíbela en un solo ZIP, con la misma estructura.',
    body: `Puedes darle a Universal Converter una carpeta entera en lugar de elegir los archivos uno a uno. Se convierte todo lo que se puede, y los resultados vuelven con la misma estructura de carpetas con la que empezaste.

## Cómo añadir una carpeta

1. Arrastra la carpeta al círculo. En un ordenador también puedes usar **o elegir una carpeta**, debajo del círculo. Los teléfonos solo permiten elegir archivos sueltos, así que esa opción no aparece en ellos.
2. La aplicación mira dentro de la carpeta y de todas sus subcarpetas, y coloca cada archivo en la pestaña adecuada: imágenes, audio, vídeo o documentos.
3. Elige los ajustes en cada pestaña y convierte como siempre.

## Qué pasa con los archivos que no se pueden convertir

Una carpeta se entiende como «convierte lo que puedas de aquí». Los archivos que no son una imagen, un sonido, un vídeo o un documento que la aplicación sepa leer se omiten. Verás cuántos se han omitido en lugar de una larga lista de nombres. Simplemente quedan fuera del resultado; a los originales no les pasa nada.

## Recibir los resultados

Cuando descargas varios archivos convertidos a la vez, llegan en un solo archivo ZIP:

- Cada archivo convertido ocupa el mismo lugar en el árbol de carpetas que el original. Por ejemplo, Vacaciones/Día 1/IMG_0001.heic vuelve como Vacaciones/Día 1/IMG_0001.jpg si lo convertiste a JPEG.
- Si todo venía de una sola carpeta, el ZIP lleva su nombre.
- Si dos archivos acabaran con el mismo nombre, por ejemplo foto.png y foto.heic convertidos ambos en foto.jpg, el segundo se numera, como foto (2).jpg, para que ninguno sobrescriba al otro.
- Si una carpeta tenía varios tipos de archivo, sus resultados quedan repartidos en varias pestañas. Entonces un botón te permite descargar todo lo de todas las pestañas en un solo ZIP.

El ZIP solo agrupa los archivos. No los comprime más, ya que la mayoría de los archivos convertidos ya están comprimidos.`,
  },
  {
    id: 'your-files-stay-on-your-device',
    group: 'Privacidad y seguridad',
    title: 'Tus archivos se quedan en tu dispositivo',
    summary: 'Qué se envía a un servidor y qué nunca se envía.',
    body: `Universal Converter hace todas las conversiones en tu propio dispositivo. Tus archivos nunca se suben para convertirlos.

## Dónde se hace el trabajo

Cuando añades un archivo, la aplicación que se ejecuta en tu dispositivo lo lee y escribe la nueva versión. Las imágenes se convierten con las herramientas de imagen de tu navegador. El vídeo usa el descodificador y el codificador de vídeo integrados en tu navegador. El sonido lo descodifica tu navegador y lo escriben codificadores que funcionan dentro de la aplicación. Los documentos los lee y maqueta la propia aplicación. Abrir aquí un archivo HTML no ejecuta ninguno de los scripts que contenga.

Los resultados se guardan directamente en tu dispositivo. Tus archivos solo se mantienen en memoria mientras la aplicación está abierta, la aplicación no los almacena y desaparecen al cerrarla. Como no se sube nada, no hay límite de tamaño ni cupo diario, solo la memoria de tu dispositivo.

## Lo que descarga la aplicación

Algunas partes de la aplicación son grandes y solo se necesitan de vez en cuando, así que se descargan de nuestro propio sitio la primera vez que las necesitas y se guardan para la próxima: el codificador FLAC, el descodificador de fotos HEIC de iPhone y la fuente adicional para documentos en griego, cirílico y hebreo. Son descargas de código del programa. No se envía nada de tus archivos para obtenerlas.

## Qué envía la aplicación

- **La búsqueda de actualizaciones** y la descarga de la lista de novedades.

No hay una cuenta propia, ni recuento de uso, ni publicidad, ni seguimiento de terceros: la aplicación ni siquiera nos avisa de que se ha abierto. Si ya has iniciado sesión en UNI·SIM (en el teléfono, a través de otra de nuestras apps), la aplicación lo reconoce: tus ajustes comunes a todo el conjunto, como el esquema de colores y el idioma, te acompañan, y los ajustes de Ajustar esta app y el nombre con el que prefieres que te llamen se guardan en esa cuenta. La app del teléfono no tiene inicio de sesión propio; en el sitio web, Ajustar esta app ofrece un discreto inicio de sesión. Tus archivos nunca se vinculan a él.

## Compruébalo tú mismo

Desconecta internet y convierte algo. Sigue funcionando, salvo las partes ocasionales mencionadas arriba que todavía no hayas usado. La aplicación además es de código abierto, así que cualquiera puede leer exactamente lo que hace.`,
  },
]

export default articles
