================================================================================
                               ESPECTRO DE SONIDO
                            Documentación del Proyecto
================================================================================

1. DESCRIPCIÓN GENERAL
--------------------------------------------------------------------------------
"Espectro de Sonido" es una aplicación web interactiva diseñada para la 
visualización de audio en tiempo real con una estética sofisticada "Moderna y 
Femenina". El sistema permite a los usuarios reproducir música tanto desde su 
ordenador local como desde una librería alojada en el servidor, visualizando las 
frecuencias de audio a través de gráficos dinámicos (barras, circulares y formas 
de onda).

El proyecto combina un backend robusto de alto rendimiento escrito en C++ con un 
frontend moderno basado en HTML5, CSS3 y JavaScript (Web Audio API).

2. CARACTERÍSTICAS PRINCIPALES
--------------------------------------------------------------------------------
A. VISUALIZACIÓN EN TIEMPO REAL
   - Renderizado a 60 FPS utilizando HTML5 Canvas.
   - Algoritmos de suavizado para movimientos fluidos.
   - Colores dinámicos basados en la intensidad del sonido.

B. MODOS DE VISUALIZACIÓN
   1. Barras: Ecualizador clásico con barras verticales redondeadas.
   2. Circular: Espectro radial reflejado de 360 grados.
   3. Onda: Osciloscopio que muestra la forma de onda pura del audio.

C. LIBRERÍA MUSICAL INTEGRADA
   - Escaneo automático de la carpeta 'musica' en el servidor.
   - API RESTful (/api/music) para listar archivos MP3.
   - Reproducción instantánea desde el servidor.

D. INTERFAZ DE USUARIO (UI/UX)
   - Tema "Deep Violet & Rose Gold" (Violeta Profundo y Oro Rosa).
   - Efectos Glassmorphism (paneles de cristal semitransparente).
   - Barra de reproducción inferior estilo profesional (fija).
   - Controles completos: Play, Pause, Stop, Anterior, Siguiente, Seek.

3. ARQUITECTURA TÉCNICA
--------------------------------------------------------------------------------

[ BACKEND ] -> servidor.cpp
---------------------------------
El servidor es una aplicación de consola en C++ nativo que utiliza la API de 
Windows (Winsock2) directamente, sin frameworks externos, para máxima eficiencia.

Componentes del Servidor:
1. HTTP Server: Escucha en el puerto 8080 y procesa peticiones GET.
2. File Server: Sirve archivos estáticos (HTML, CSS, JS, MP3, Imágenes).
   - Detecta tipos MIME (text/html, audio/mpeg, etc.).
   - Decodifica URLs para soportar nombres de archivo con espacios.
3. Music Scanner API:
   - Endpoint: /api/music
   - Lógica: Utiliza `FindFirstFile` y `FindNextFile` de la API de Windows 
     para iterar sobre el directorio `e:\Computacion Grafica\ESPECTRO\musica\*`.
   - Salida: Retorna un JSON Array con los nombres de los archivos .mp3.
   - Logging: Genera un archivo `server_log.txt` para depuración.

[ FRONTEND ]
---------------------------------
1. index.html:
   - Estructura semántica.
   - Contenedores Flexbox para diseño responsivo.
   - Elemento <canvas> para el renderizado gráfico.

2. styles.css:
   - Diseño visual completo.
   - Animaciones y transiciones (hover effects).
   - Definición de gradientes y sombras (box-shadow/text-shadow).
   - Ocultamiento de reproductores nativos por defecto.

3. script.js (El Motor Lógico):
   - Inicialización del AudioContext (Web Audio API).
   - Conexión de nodos de audio:
     [Audio File] -> [Source Node] -> [Analyser Node] -> [Destination/Speakers]
   - Bucle de renderizado (requestAnimationFrame):
     - Limpia el canvas con transparencia para efecto de "estela".
     - Obtiene datos de frecuencia (byteFrequencyData).
     - Dibuja la geometría correspondiente al modo seleccionado.
   - Gestión de Playlist: Lógica para pasar canción automáticamente al terminar.

4. INSTALACIÓN Y USO
--------------------------------------------------------------------------------
REQUISITOS:
- Sistema Operativo: Windows (por dependencia de Winsock2).
- Compilador: MinGW (g++) o compatible.
- Archivos del proyecto en: e:\Computacion Grafica\ESPECTRO\

COMPILACIÓN:
Para recompilar el servidor si se hacen cambios en C++:
> g++ servidor.cpp -o servidor.exe -lws2_32

EJECUCIÓN:
1. Asegúrese de que existen los archivos mp3 en la carpeta 'musica'.
2. Ejecute el servidor:
> .\servidor.exe
3. Abra su navegador web.
4. Navegue a: http://localhost:8080

CONTROLES:
- Click en canción de la lista: Reproduce inmediatamente.
- Botones Inferiores: Controlan la reproducción.
- Barra Deslizante: Adelanta o retrocede la canción.
- Selector de Modo: Cambia entre Barras, Circular y Onda.
- Botón "Cargar Archivo": Permite reproducir un MP3 local de su PC.

5. CRÉDITOS Y NOTAS
--------------------------------------------------------------------------------
Desarrollado para la materia de Computación Gráfica.
Este software utiliza librerías estándar y APIs nativas del navegador, no requiere
instalación de node_modules ni librerías de terceros.
================================================================================
