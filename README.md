# entrenamiento-pruebas-fisicas---PIDEGUCI
Preparación pruebas físicas GC

## Gestión Fitness

Aplicación para programar sesiones de fuerza en casa y en gimnasio, marcha y carrera. El entrenador permite revisar 26 semanas, elegir el lugar, consultar cada ejercicio y registrar el trabajo en el navegador. La progresión se selecciona manualmente.

### Código y datos locales

Clona la rama `codex/gestion-fitness` con GitHub Desktop en una carpeta de desarrollo fuera de las carpetas sincronizadas. También puedes abrir la URL del repositorio en otro equipo y seleccionar esa rama al clonar. Las actualizaciones del código llegan al pulsar **Fetch origin** y **Pull origin**.

Guarda tus archivos privados fuera del repositorio y de la carpeta que sirve la web. Las fichas JSON se abren desde Estiramientos. La configuración, notas, sesiones, fecha de pruebas y resúmenes importados se guardan en el almacenamiento local del navegador. Cambiar de perfil, dirección, puerto o equipo puede dar acceso a otro historial. Conserva los archivos de origen en una copia privada. El historial del navegador puede borrarse al limpiar sus datos.

### Abrir la aplicación

Desde la carpeta del repositorio:

```bash
python3 -m http.server 3000 --bind 127.0.0.1 --directory web
```

Abre http://localhost:3000 para usarla. Las fichas se pueden descargar desde la sección de casa y gimnasio.

### Importar entrenamientos

- **Garmin Connect:** abre la actividad en la versión web, pulsa el engranaje y exporta en formato TCX.
- **Salud de Apple:** abre Salud en el iPhone, toca tu foto de perfil y exporta los datos de salud. Descomprime el ZIP y selecciona `export.xml` en la app.
- Los archivos se procesan en el navegador. El historial agrega resúmenes de entrenamientos y los guarda en este navegador. La deduplicación usa el origen, el instante de inicio y el tipo de actividad. Una sesión exportada desde las dos plataformas puede aparecer dos veces.
- La sincronización directa requiere una integración posterior: permisos y acceso a Garmin Connect Developer Program o una aplicación iOS con autorización de HealthKit.
- Las marcas oficiales se consultan en la convocatoria correspondiente. El texto consolidado y la nota de IGC aparecen enlazados en la app como referencias distintas.
