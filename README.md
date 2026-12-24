# entrenamiento-pruebas-fisicas---PIDEGUCI
Preparación pruebas físicas GC

## Gestión Fitness

Aplicación web para preparar las pruebas PIDEGUCI y seguir la evolución hacia un 10K. Incluye tres escenarios a seis meses, fichas de fuerza y un historial que calcula duración, distancia, ritmo y pulso medio cuando constan en la exportación.

### Conversación de referencia

[Chat compartido sobre Gestión Fitness](https://chatgpt.com/s/cx_6b2d5387338c8191b4f3ecc3927d8216)

### Abrir la aplicación

Desde la carpeta del repositorio:

```bash
python3 -m http.server 3000 --directory web
```

Abre http://localhost:3000 para usarla. Las fichas se pueden descargar desde la sección de casa y gimnasio.

### Importar entrenamientos

- **Garmin Connect:** abre la actividad en la versión web, pulsa el engranaje y exporta en formato TCX.
- **Salud de Apple:** abre Salud en el iPhone, toca tu foto de perfil y exporta los datos de salud. Descomprime el ZIP y selecciona `export.xml` en la app.
- Los archivos se procesan en el navegador. El historial agrega resúmenes de entrenamientos y los guarda en este navegador. La deduplicación usa el origen, el instante de inicio y el tipo de actividad. Una sesión exportada desde las dos plataformas puede aparecer dos veces.
- La sincronización directa requiere una integración posterior: permisos y acceso a Garmin Connect Developer Program o una aplicación iOS con autorización de HealthKit.
- Las marcas oficiales se consultan en la convocatoria correspondiente. El texto consolidado y la nota de IGC aparecen enlazados en la app como referencias distintas.
