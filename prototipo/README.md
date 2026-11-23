# Football Vibration — prototipo funcional (versión 3 · Práctica 3 de IPO)

> **Novedades de la Práctica 3**
> - `evaluacion.html`: **panel del moderador** para la evaluación de usabilidad (participantes, cronómetro de tareas, cuestionario SUS + 15 preguntas, evaluación heurística de expertos, resultados con tablas y gráficos, exportación a Markdown/CSV/JSON).
> - `js/traza.js`: **registro automático de la prueba**. Se activa con `?prueba=U1` en la dirección o desde «Herramientas de prueba → Prueba de usabilidad». Mide la puesta en marcha, errores de validación, «Volver», reintentos, aciertos de la práctica por patrón y tiempos de reacción. Se descarga en JSON y se importa en el panel.
> - Cuestionario inicial (P02): el botón «Siguiente» va justo debajo de las opciones (feedback de la P2).
> - La guía de la evaluación está en `../Docuementacion/Memoria_Practica_3.md`.
> - **Partidos reales** (`js/directo.js`): «Elegir partido» muestra los partidos de hoy de LaLiga, Hypermotion, Copa, competiciones UEFA, Premier, Serie A, Bundesliga, Ligue 1 y Liga Portugal, con la API pública de ESPN (sin clave). Cada jugada (gol, córner, falta, penalti, gol anulado, tarjetas, disparos, cambios) se traduce al español y vibra igual que en los partidos de ejemplo. Si la API no responde dos veces seguidas, salta el aviso real de «Sin conexión». Los partidos de ejemplo se mantienen para practicar y para las pruebas de usabilidad.
> - **Sonido de los eventos** (Vibración y narración): pitidos con el ritmo de cada patrón, para iPhone (no vibra desde la web) o para quien nota poco la vibración.
> - **App Android**: `js/nativo.js` conecta con el plugin nativo de la APK (vibración con intensidad real, voz nativa, pantalla encendida). Ver `../app-android/README.md`.
> - Texto «Muy grande» con zoom al 200 %: sin desplazamiento horizontal en ninguna pantalla y con menos palabras partidas.

App móvil accesible para seguir partidos de fútbol con un accesorio háptico, patrones de vibración y audiodescripción. Este prototipo es una **web móvil** en HTML, CSS y JavaScript, sin instalación ni dependencias.

> Es un prototipo: los datos del partido son simulados, no hay Bluetooth real ni servidor. La función «Seguir solo con el móvil» está marcada como **beta**.

## Cómo abrirlo

**Opción A — doble clic.** Abre `index.html` en Chrome o Edge. Funciona tal cual.

**Opción B — servidor local en el puerto 8080 (recomendada para probar en el móvil).** Haz doble clic en `iniciar-servidor.bat` o, desde esta carpeta, ejecuta:

```
node servidor.js
```

y abre `http://localhost:8080` en el navegador. Para probarlo en un móvil Android de la misma wifi, abre `http://IP-DEL-ORDENADOR:8080` en Chrome.

Para verlo a tamaño de móvil en el ordenador: F12 → icono de dispositivo → 412 × 915.

## Qué se puede probar

| Tarea | Cómo |
|---|---|
| T1 Configurar el perfil | Al abrir por primera vez: tres preguntas, resumen y guardar. Pulsa «Siguiente» sin elegir para ver la validación. |
| T2 Conectar el accesorio | Inicio → «Conectar accesorio». La primera vez pide elegirlo y confirmar la vibración de prueba. |
| T3 Calibrar y practicar | Tras conectar → «Ajustar vibración y narración» → «Practicar patrones». |
| T4 Partido y entorno | «Elegir partido» → equipo → entorno → «Iniciar seguimiento». |
| T5–T7 Seguir el partido | Pantalla Partido: el partido avanza solo (1 minuto de juego = 2 segundos). Controles rápidos siempre visibles. |
| T8 Ponerse al día | Elige «Sevilla contra Valencia», que ya está en el minuto 34. |
| T9 Fallos de conexión | El partido Atlético–Betis pierde internet en el minuto 70 y lo recupera en el 72. También se puede provocar desde el simulador. |
| T10 Finalizar | «Finalizar sesión» durante el partido (pide confirmación) o al terminar. |

## Simulador del accesorio

Está **plegado al final de la página**, bajo «Herramientas de prueba (equipo de desarrollo)»: es para quien prueba, no para el usuario. Se abre pulsándolo, o añadiendo `?pruebas` a la dirección. Es una **herramienta de prueba y no forma parte de la app**. Sirve para probar sin hardware:

- «Probar vibración del móvil»: comprueba la vibración directamente y explica qué revisar si no se nota.
- «Sonido de los patrones»: reproduce cada patrón como pitidos con el mismo ritmo, para iPhone, ordenador o móviles con la vibración desactivada.

- Mini campo con la posición del balón y su descripción en texto.
- Registro de los patrones emitidos (origen, evento y valores en milisegundos).
- Botones para lanzar eventos, cortar internet, desconectar el accesorio, simular batería baja o que está apagado.
- «Saltar al siguiente evento» para no esperar, y «Borrar perfil y reiniciar» para volver a empezar.

## Vibración y voz

- **Vibración:** usa `navigator.vibrate()`. Funciona en Chrome para Android. **En iPhone no existe**: los patrones se ven en el registro del simulador. En ordenador tampoco se nota.
- **Voz:** usa la síntesis de voz del navegador (`speechSynthesis`) en español. Si el navegador no tiene voz, el texto aparece en pantalla.
- Los patrones están en `js/patrones.js`.

## Estructura

```
index.html                  Estructura fija: barra, aviso de conexión, zona de pantallas, avisos y simulador
css/estilos.css             Dos temas (estándar y alto contraste), tamaños en rem, iconos decorativos
fuentes/                    Tipografía Atkinson Hyperlegible (regular y negrita)
data/partido-simulado.json  Partidos, eventos y posiciones del balón (simulados)
js/almacen.js               Preferencias (localStorage con try/catch) y estado de la sesión
js/patrones.js              Tabla de patrones y función de vibración
js/voz.js                   Narración, avisos aria-live y lectura del resumen
js/app.js                   Navegación, gestión del foco, validación, diálogos
js/partido.js               Motor del partido: temporizador, eventos, conexión
js/simulador.js             Simulador del accesorio
js/pantallas-*.js           Las 17 pantallas
js/datos-respaldo.js        Copia del JSON para cuando se abre con doble clic
```

Si cambias `data/partido-simulado.json`, regenera la copia desde esta carpeta:

```
node -e "const fs=require('fs');fs.writeFileSync('js/datos-respaldo.js','window.FV_DATOS_RESPALDO = '+JSON.stringify(JSON.parse(fs.readFileSync('data/partido-simulado.json','utf8')),null,1)+';\n')"
```

## Accesibilidad

- HTML semántico, `lang="es"`, un `h1` por pantalla, zonas `header`, `main` y `aside`.
- Todo se maneja con teclado. Al cambiar de pantalla, el foco va al título.
- Confirmaciones en una región `aria-live="polite"`; los fallos de conexión, en `role="alert"`.
- Contraste de texto superior a 7:1 en los dos temas. Botones de 56 px de alto como mínimo.
- Estados con texto e icono, nunca solo con color.
- Respeta `prefers-reduced-motion` y `prefers-contrast`.
- Tipografía: Atkinson Hyperlegible, incluida en la carpeta `fuentes` (licencia abierta SIL OFL). Funciona sin conexión.

## Limitaciones conocidas

- La intensidad de la vibración no se puede regular desde la web; se simula con la opción «Pulsos reforzados».
- No se ha probado todavía con VoiceOver ni TalkBack reales, solo con teclado y revisando el marcado.
- El botón «atrás» del móvil hace lo mismo que «Volver»; en Partido pide confirmación antes de salir.

## Iteraciones

- `../prototipo-iteracion1/` conserva el primer prototipo, tal como se evaluó.
- Esta carpeta contiene la Iteración 3 (Iteración 2 + cambios de la Práctica 3).

## Abrirlo desde fuera con un túnel (puerto 8080)

1. Arranca el servidor: doble clic en `iniciar-servidor.bat` (o `node servidor.js`). Deja la ventana abierta.
2. En la extensión de túneles de VS Code, abre un túnel al puerto **8080** (`localhost:8080`, protocolo HTTP).
3. Abre en el móvil la dirección pública que te dé la extensión.

Notas:

- El servidor no necesita instalar nada: solo Node.js. Sirve únicamente los archivos de esta carpeta y sin caché, así que el móvil carga siempre la última versión.
- Para usar otro puerto: `node servidor.js 9000`.
- Si el puerto 8080 está ocupado, el servidor avisa con el error `EADDRINUSE`: cierra el otro programa o usa otro puerto.
- La dirección pública deja el prototipo accesible a quien tenga el enlace. Cierra el túnel cuando termines.
