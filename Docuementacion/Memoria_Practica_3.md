# PRÁCTICA 3 · Prototipo avanzado y evaluación de usabilidad

**Football Vibration** · Interacción Persona-Ordenador · Universidad Francisco de Vitoria
Participantes: Rodrigo Lozano, Javier Sesmero, Antonio Zarza, Walter Dybek, Enrique González y Marcos Chimeno.

> **Cómo usar este documento.** Continúa la memoria de las Prácticas 1 y 2 (apartados 1 a 18), por eso empieza en el apartado 19. Todo lo que es plan, método e instrumentos está escrito. Los **resultados** no se pueden escribir antes de hacer las pruebas: están marcados como **`[RELLENAR]`** y el panel de evaluación los genera en Markdown listos para pegar (apartado 25). Igual que en la P2, **no se inventa ningún dato ni opinión**.

---

## Índice

19. Resumen del prototipo evaluado
20. Objetivos de la evaluación
21. Contexto y perfil de los participantes
22. Plan de prueba y escenarios
23. Instrumentos de evaluación
24. Ejecución de las pruebas
25. Resultados cuantitativos
26. Resultados cualitativos
27. Recomendaciones de mejora priorizadas
28. Iteración 3: cambios aplicados al prototipo
29. Uso de IA generativa en la Práctica 3
30. Conclusiones

Anexos: A. Consentimiento informado · B. Guion del moderador · C. Hoja de observación · D. Cuestionario completo · E. Plantilla de evaluación heurística · F. Manual de las herramientas de evaluación

---

## 19. Resumen del prototipo evaluado

### 19.1 Versión y enlaces

| Dato | Valor |
| --- | --- |
| Producto | Football Vibration: app móvil para seguir partidos de fútbol con un accesorio háptico, patrones de vibración y audiodescripción, dirigida a personas ciegas o con baja visión. |
| Versión evaluada | **Prototipo funcional v3** (Iteración 2 de la P2 + cambios de la Iteración 3, apartado 28). |
| Prototipo navegable online | https://rodrigo-lozano-alamo.github.io/Football-Vibration/ |
| Panel de evaluación (moderador) | https://rodrigo-lozano-alamo.github.io/Football-Vibration/prototipo/evaluacion.html |
| Código fuente | https://github.com/rodrigo-lozano-alamo/Football-Vibration |
| App Android (APK) | Se genera en `app-android/FootballVibration.apk` (apartado 28.4). No se sube al repositorio: para compartirla, adjuntarla como *Release* de GitHub. `[RELLENAR: enlace]` |
| Datos de partidos | Partidos **reales** del día (API pública de ESPN). Los partidos de ejemplo de la P2 se han quitado (apartado 28.3). |
| Conexión del accesorio | **Bluetooth real**: la app abre la ventana del sistema con los dispositivos cercanos y conecta con el elegido (apartado 28.5). |
| Mockups (Stitch) | Apartado 11 de la memoria P2. |
| Tecnología | HTML, CSS y JavaScript sin dependencias; APK con Capacitor 8 y un plugin nativo en Java. Desarrollado con apoyo de IA generativa (apartado 29). |

### 19.2 Alcance: tareas críticas completas

El enunciado pide como mínimo tres tareas críticas completas, con navegación, validaciones y feedback. El prototipo cubre las diez tareas de la P1. Las que se consideran críticas para los tres perfiles (tabla 4.6 de la P1) están completas:

| Tarea | Navegación | Validaciones / prevención de errores | Feedback |
| --- | --- | --- | --- |
| **T1 Configurar el perfil** | Bienvenida → 3 preguntas → resumen → Inicio. «Volver» conserva las respuestas. | No se avanza sin respuesta; error en texto asociado con `aria-describedby` y foco en el primer error. | Resumen antes de guardar, vista previa del tema, «Preferencias guardadas» por voz, texto y vibración. |
| **T2 Conectar el accesorio** | Inicio → Buscar → (lista y vibración de prueba la primera vez) → Conectado. | Nunca dice «conectado» antes de estarlo; error sin tecnicismos con «Reintentar» y «Volver». | Estado del accesorio y batería en Inicio y en Estado. |
| **T3 Calibrar y practicar** | Vibración y narración → Práctica (aprender, test, resultado). | Pregunta antes de salir sin guardar; no se puede responder sin reproducir el patrón. | Corrección inmediata por patrón y resultado «X de 5» en voz y texto. |
| **T4 Partido y entorno** | Elegir partido → confirmar equipo → entorno → iniciar. | Confirmación de equipos y hora; no avanza sin entorno; el equipo de la última vez viene marcado. | Propuesta de canales que cambia al elegir el entorno (`aria-live`). |
| **T6 Identificar un evento** | Pantalla Partido; «Repetir último evento» siempre en el mismo sitio. | La repetición se anuncia como «Repetición» para no confundirla con una jugada nueva. | Vibración + narración + texto del último evento. |
| **T7 Ajustes rápidos** | Controles fijos en Partido: pausar vibraciones/narración, volumen, nivel. | Línea de estado fija «Vibraciones en pausa»; recordatorio en el siguiente evento. | Confirmación que interrumpe la voz en curso. |
| **T9 Estado y reconexión** | Botón «Estado» fijo en todas las pantallas; aviso de conexión debajo de los controles. | No reproduce avisos atrasados al volver la conexión. | Aviso técnico por vibración, voz y `role="alert"`. |
| **T10 Finalizar** | Partido → Final → Sesión finalizada. | Confirmación si el partido sigue en juego; la opción segura recibe el foco. | «Ajustes guardados. Recuerda apagar el accesorio». |

T5 (seguir el balón) depende del accesorio físico y solo se puede simular (mini campo del simulador). T8 (ponerse al día) se prueba eligiendo un partido real que ya esté en juego.

### 19.3 Limitaciones del prototipo que afectan a la evaluación

- **Vibración: usar Android.** La mejor opción para las pruebas es la **APK** (vibración nativa con intensidad); si no, Chrome para Android. En iPhone (Safari) no existe `navigator.vibrate`: allí se puede activar «Sonido de los eventos», pero entonces se evalúa el ritmo, no la percepción táctil, y debe indicarse en los resultados.
- **No hay accesorio físico.** El móvil hace de accesorio: vibra con los patrones del accesorio. La percepción en las rodillas o en la mano sobre una superficie háptica no se evalúa.
- **Solo partidos reales.** Dependen de que haya partidos ese día y de una API no oficial. Las pruebas con usuarios se programan **durante un partido real** (o justo antes de que empiece); para que todos los participantes vivan la misma situación, el moderador lanza los eventos del escenario B desde las herramientas de prueba. Se anota en cada sesión qué partido se usó.
- **Accesorio: cualquier dispositivo Bluetooth de baja energía.** El accesorio háptico todavía no existe. La app busca y conecta de verdad por Bluetooth, así que para las pruebas sirve un reloj, una pulsera de actividad o unos auriculares con Bluetooth LE; las vibraciones salen del móvil.
- **APK compilada pero sin probar en un móvil.** Se generó y compiló (apartado 28.4), pero no había móvil ni emulador disponible al prepararla. `[RELLENAR: resultado de instalarla en un móvil del equipo]`.

---

## 20. Objetivos de la evaluación

Los objetivos salen de los criterios de éxito de la P1 (apartado 2) y de lo que quedó pendiente en la P2 (apartado 17.4). Cada uno es medible y tiene un umbral.

| Id | Objetivo | Métrica | Umbral de éxito | Origen |
| --- | --- | --- | --- | --- |
| O1 | Determinar si la **puesta en marcha habitual** (conectar el accesorio ya emparejado, elegir partido y entorno, iniciar) se completa sin ayuda en menos de 2 minutos. | Tiempo de la tarea A y tasa de éxito sin ayuda. | ≤ 120 s con **≥ 90 %** de éxito sin ayuda. | P1 criterio 1, R9.2.1 |
| O2 | Comprobar si los usuarios **distinguen los patrones de vibración** después de la práctica guiada. | % de aciertos en la tarea C (práctica de 5 patrones) y evento reconocido en la tarea B. | **≥ 95 %** de aciertos (meta de la P1). Por debajo del 80 % se considera problema mayor. | P1 criterio 2, R9.3.2 |
| O3 | Comprobar si el usuario puede **reaccionar a un evento y hacer un ajuste rápido** sin perder el partido. | Tiempo de la tarea B, errores, tiempo desde el evento hasta el control pulsado (registro automático). | B completada en ≤ 30 s con ≥ 90 % de éxito; pausar la narración ≤ 3 s desde la instrucción. | P2 E7, R9.2.2 |
| O4 | Medir la **satisfacción** y la usabilidad percibida. | SUS (0–100) y medias de los ítems 11–25. | SUS medio **≥ 68** (media de referencia); ningún ítem positivo con media < 3. | Enunciado P3 |
| O5 | Medir la **tasa de errores**. | Errores por tarea (observados + registro automático). | Media ≤ 1 error por tarea; ningún error que impida terminar. | P1 criterio 3 |
| O6 | Detectar problemas de usabilidad y accesibilidad con **expertos**. | Hallazgos por heurística y severidad media. | Ningún problema de severidad 4 sin resolver al final de la P3. | Enunciado P3 |
| O7 | Validar decisiones que la P2 dejó abiertas. | Comentarios y errores relacionados con N-18 (diez controles en Partido), N-19 («Otra situación»), N-20 («Estado» lejos del pulgar). | Se mantiene la decisión si ningún participante tiene problemas con ella. | P2 apartado 17.2 |

---

## 21. Contexto y perfil de los participantes

### 21.1 Usuarios (mínimo 5)

Buscamos participantes de los tres perfiles de la P1. Se contactó con `[RELLENAR: fundaciones, asociaciones o conocidos contactados]`. Si no se consiguen personas con discapacidad visual, el enunciado permite **usuarios simulados**: en ese caso cada participante sin discapacidad visual representa un perfil con una simulación concreta y se indica en la tabla.

| Perfil de la P1 | Cómo se representa si no hay usuario real | Nº previsto |
| --- | --- | --- |
| Andrés · ceguera total (estadio) | Antifaz opaco + TalkBack activado; ruido de estadio reproducido a volumen alto. | 2 |
| Lucía · baja visión (bar) | Gafas de simulación de visión en túnel (o cartulina con un agujero) + texto al 200 %; luz tenue. | 2 |
| Manuel · persona mayor | Participante mayor de 60 años real (familiar), con letra grande. | 1 |

**Limitación declarada:** una persona con los ojos tapados no tiene la experiencia de un usuario ciego real con su lector de pantalla (no domina los gestos, tiene más miedo a equivocarse). Los resultados de usuarios simulados se marcan aparte y se interpretan con prudencia.

Tabla de participantes (la genera el panel, sección 1, sin datos personales):

`[RELLENAR: pegar la tabla «Participantes» del Markdown exportado]`

| Código | Perfil | Edad | Lector de pantalla | Dispositivo | Experiencia | Simulación |
| --- | --- | --- | --- | --- | --- | --- |
| U1 | | | | | | |
| U2 | | | | | | |
| U3 | | | | | | |
| U4 | | | | | | |
| U5 | | | | | | |

### 21.2 Evaluadores expertos (mínimo 3)

Tres personas con conocimientos de usabilidad que **no han participado en el diseño de las pantallas que evalúan** (por ejemplo, alumnos de IPO de otro grupo, o un miembro del equipo que no haya diseñado esas pantallas, declarándolo). Si alguno usa habitualmente un lector de pantalla, su revisión es especialmente valiosa.

| Código | Perfil (sin nombre) | Experiencia en usabilidad | Dispositivo usado |
| --- | --- | --- | --- |
| E1 | `[RELLENAR]` | | |
| E2 | `[RELLENAR]` | | |
| E3 | `[RELLENAR]` | | |

### 21.3 Aspectos éticos

- Participación voluntaria, con **consentimiento informado** (anexo A) antes de empezar.
- Solo se registran **códigos** (U1, E1…), rango de edad y perfil. No se graban ni la voz ni la cara.
- El participante puede parar en cualquier momento sin dar explicaciones.
- Se le recuerda que **se evalúa la app, no a la persona**.
- Los datos se guardan solo en los dispositivos del equipo y se borran al entregar la práctica.

---

## 22. Plan de prueba y escenarios

### 22.1 Método

Test de usabilidad **moderado y presencial**, con **protocolo de pensar en voz alta** (el participante cuenta lo que hace y lo que espera). Cada sesión dura unos 25–30 minutos.

| Rol | Quién | Qué hace |
| --- | --- | --- |
| Moderador | `[RELLENAR]` | Lee el guion (anexo B) y los escenarios **sin dar pistas**. Solo ayuda si el participante lleva 2 minutos bloqueado o lo pide (eso cuenta como «éxito con ayuda»). |
| Observador / cronometrador | `[RELLENAR]` | Usa el panel de evaluación en su propio móvil u ordenador: cronómetro, errores, resultado y comentarios literales. |

### 22.2 Materiales

- Móvil **Android con la APK instalada** (o con Chrome y el prototipo abierto), vibración activada y volumen medio (para el participante). Además, un **dispositivo Bluetooth de baja energía** (reloj, pulsera de actividad…) que hará de accesorio.
- Segundo dispositivo con el **panel de evaluación** (para el observador).
- Antifaz / gafas de simulación, auricular abierto, altavoz con ruido de estadio (opcional, escenario A y B en «estadio»).
- Consentimiento y guion impresos (anexos A y B).

### 22.3 Preparación del móvil antes de cada participante

1. Abrir el prototipo, desplegar «Herramientas de prueba» (al final) y pulsar **«Borrar perfil y reiniciar»**.
2. Crear el perfil del participante (T1) **o** dejar que lo cree él si se quiere observar T1 (opcional).
3. Emparejar el dispositivo Bluetooth una vez («Conectar accesorio» → «Buscar dispositivos cercanos» → elegirlo en la ventana → «Sí, la he notado») y finalizar sesión, para que el escenario A parta de un **accesorio ya emparejado y sin conectar** (uso habitual de la P1).
4. En «Prueba de usabilidad», escribir el código (U1…) y pulsar **«Empezar registro»**. Plegar las herramientas y volver a Inicio.

### 22.4 Escenarios con usuarios

El enunciado pide **dos tareas críticas**. Elegimos las dos que corresponden a los criterios de éxito de la P1 y a los momentos de más presión del contexto de uso (antes de que empiece el partido y durante una jugada). La tarea C es complementaria y sirve para medir el reconocimiento de patrones (O2).

**Escenario A · Puesta en marcha (T2 + T4)** — tarea crítica 1

> «Acabas de llegar a tu asiento del estadio para ver el **[PARTIDO]**. Tu accesorio ya está emparejado de otra vez. Prepara la app para seguir el partido desde el estadio, apoyando al **[EQUIPO]**. Avísame cuando creas que ya está siguiendo el partido.»
>
> *[PARTIDO] y [EQUIPO]: el moderador los sustituye por un partido real de ese día, en juego o a punto de empezar, y lo anota.*

- Inicio del tiempo: cuando el moderador termina de leer. Fin: el participante dice que ha terminado o llega a la pantalla Partido.
- Éxito: está en Partido (o en «Ponerse al día») con el partido indicado, entorno «estadio» y el equipo indicado.
- Errores que se cuentan: elegir otro partido o entorno, pulsar «Siguiente/Confirmar» sin elegir (error de validación), entrar en una pantalla que no lleva al objetivo y tener que volver, no entender el mensaje de error del accesorio.
- Variante (opcional, para T9): dejar el dispositivo Bluetooth apagado al empezar para que el primer intento falle, como en el escenario E2 de la P2 (fallo real, no simulado).

**Escenario B · Identificar un evento y hacer un ajuste rápido (T6 + T7)** — tarea crítica 2

> «Estás siguiendo el partido. En cuanto notes un aviso, dime qué ha pasado; si no estás seguro, puedes pedir que se repita. Después, imagina que un amigo empieza a hablarte: haz que la app deje de hablar sin que dejen de llegar las vibraciones.»

- El observador lanza un evento (por ejemplo «Córner») desde las herramientas de prueba en el móvil del participante, o se espera a la siguiente jugada real del partido.
- Éxito: nombra correctamente el evento (por la vibración o con una repetición) **y** pausa la narración sin pausar las vibraciones.
- Errores: nombrar otro evento, pulsar «Pausar vibraciones» en vez de «Pausar narración», salir de Partido, pulsar «Finalizar sesión».
- Se anota si reconoció el evento **solo por la vibración** o necesitó audio o repetición.

**Escenario C · Práctica de patrones (T3)** — complementaria

> «Antes del partido quieres aprender las vibraciones. Entra en la práctica de patrones, nótalos y haz la prueba de los cinco.»

- Se anota el resultado «X de 5» y qué patrones confunde (el registro automático lo guarda por patrón).

Orden recomendado: **C → A → B** (primero aprende los patrones, luego pone en marcha el partido y por último reacciona a un evento). Si se quiere medir la puesta en marcha sin el efecto aprendizaje, se puede hacer A antes que C en la mitad de los participantes.

### 22.5 Métricas

| Métrica | Cómo se mide | Herramienta |
| --- | --- | --- |
| Tasa de éxito | Éxito / éxito con ayuda / fracaso por tarea | Panel, sección 2 |
| Tiempo | Segundos desde el fin de la lectura del escenario hasta el fin de la tarea | Cronómetro del panel; se contrasta con las marcas del registro automático |
| Errores | Conteo durante la observación + errores de validación, «Volver» y reintentos registrados | Panel + registro automático |
| Reconocimiento de patrones | X de 5 en la práctica; evento acertado en B | Panel + registro automático (por patrón) |
| Satisfacción | SUS (10 ítems) + 15 ítems Likert + 5 preguntas abiertas | Panel, sección 3 |

---

## 23. Instrumentos de evaluación

### 23.1 Evaluación heurística por expertos

1. Cada experto recibe el enlace del prototipo, la lista de tareas T1–T10 y la plantilla del anexo E.
2. Revisa el prototipo **por separado** (unos 45 minutos), dos pasadas: una para conocer el flujo y otra para buscar problemas.
3. Para cada problema anota: heurística o principio, pantalla, descripción, severidad (0–4) y propuesta.
4. Se aplican las **10 heurísticas de Nielsen** y los **7 principios del Diseño Universal**. Se recomienda que al menos uno de los expertos haga la revisión con TalkBack o VoiceOver activado.
5. Los hallazgos se introducen en el panel (sección 4). El panel **consolida** los iguales (misma heurística y pantalla), calcula la severidad media y asigna la prioridad.

Escala de severidad (Nielsen): 0 no es un problema · 1 cosmético · 2 menor · 3 mayor · 4 catástrofe.
Prioridad de la recomendación: severidad media ≥ 3 → **Alta** · 2 → **Media** · 0–1 → **Baja**.

### 23.2 Test con usuarios: observación directa

- Hoja de observación (anexo C) o panel de evaluación (sección 2): usuario, tarea, tiempo, resultado, errores, comentarios literales.
- **Registro automático del prototipo** (`js/traza.js`): guarda con la hora las pantallas, toques, errores de validación, diálogos, eventos del partido y respuestas de la práctica. Calcula la puesta en marcha, el tiempo entre «Inicio de tarea» y «Fin de tarea», los aciertos por patrón y el tiempo de reacción tras un evento. No guarda datos personales. Sirve para comprobar lo anotado a mano.

### 23.3 Encuesta de usabilidad

El enunciado pide **mínimo 15 preguntas tipo + 5 personalizadas según tareas**. Usamos el modelo de la asignatura completo (anexo D):

| Bloque | Ítems | Tipo |
| --- | --- | --- |
| SUS (System Usability Scale) | Q1–Q10 | Likert 1–5, obligatorios |
| Claridad y navegación; feedback; accesibilidad; satisfacción | Q11–Q20 | Likert 1–5 (modelo de la asignatura) |
| **Preguntas personalizadas de nuestras tareas** | Q21–Q25 | Likert 1–5 |
| Preguntas abiertas | 26–30 | Texto |

En total, **25 preguntas tipo Likert** (20 del modelo + 5 personalizadas) y **5 abiertas**.

**Cálculo del SUS** (fórmula estándar): ítems impares → valor − 1; ítems pares → 5 − valor; suma × 2,5 → escala 0–100. El panel lo calcula automáticamente. Interpretación (Bangor, Kortum y Miller, 2009): ≥ 80,3 excelente · 68–80,2 bueno · 51–67,9 aceptable / marginal · < 51 pobre. La media de referencia es 68.

Con participantes que no ven la pantalla, el moderador lee cada afirmación y las cinco opciones, y marca la respuesta. El formulario del panel es accesible con lector de pantalla por si el participante prefiere responderlo solo.

---

## 24. Ejecución de las pruebas

| Dato | Valor |
| --- | --- |
| Fechas | `[RELLENAR]` |
| Lugares | `[RELLENAR: casa, aula, bar…]` |
| Dispositivo del participante | `[RELLENAR: modelo Android, versión de Chrome]` |
| Moderadores y observadores | `[RELLENAR]` |
| Incidencias | `[RELLENAR: por ejemplo, el móvil tenía la vibración desactivada, se repitió la tarea…]` |

Instrucciones dadas a todos los participantes: las del guion (anexo B), leídas literalmente. No se explicó cómo funciona la app antes de las tareas.

**Tabla de resultados** (formato del enunciado). `[RELLENAR: pegar «Tabla de resultados por tarea» del Markdown exportado por el panel]`

| Usuario | Tarea | Tiempo (s) | Éxito/Fracaso | Errores | Comentarios |
| --- | --- | --- | --- | --- | --- |
| U1 | Puesta en marcha | | | | |
| U1 | Evento y ajuste rápido | | | | |
| … | | | | | |

---

## 25. Resultados cuantitativos

> **Cómo se rellena:** en el panel, sección 6 «Datos», pulsar **«Descargar resultados en Markdown»** y pegar aquí cada tabla. Las gráficas se obtienen con una captura de la sección 5 «Resultados» del panel; cada imagen debe llevar su texto alternativo en el PDF (abajo hay uno propuesto para cada una).

### 25.1 Éxito, tiempo y errores por tarea

`[RELLENAR: tabla «Resumen por tarea»]`

`[RELLENAR: captura de «Tasa de éxito sin ayuda por tarea»]`
Texto alternativo propuesto: *Gráfico de barras con la tasa de éxito sin ayuda de cada tarea; la línea discontinua marca el objetivo del 90 %. Tarea A: X %, tarea B: Y %, tarea C: Z %.*

`[RELLENAR: capturas «Tiempo por participante» de las tareas A y B]`
Texto alternativo propuesto: *Gráfico de barras con el tiempo de cada participante en la tarea A; la línea discontinua marca el objetivo de 120 segundos. N de 5 participantes quedan por debajo.*

Comparación con los objetivos:

| Objetivo | Umbral | Resultado | ¿Cumple? |
| --- | --- | --- | --- |
| O1 Puesta en marcha | ≤ 120 s, ≥ 90 % éxito | `[RELLENAR]` | `[Sí / No]` |
| O2 Reconocimiento de patrones | ≥ 95 % | `[RELLENAR]` | |
| O3 Evento y ajuste rápido | ≤ 30 s, ≥ 90 % éxito | `[RELLENAR]` | |
| O4 SUS | ≥ 68 | `[RELLENAR]` | |
| O5 Errores | ≤ 1 por tarea | `[RELLENAR]` | |

### 25.2 Reconocimiento de patrones

`[RELLENAR: aciertos por patrón a partir del registro automático (Ver resumen) de cada participante]`

| Patrón | Aciertos / intentos | % | Se confunde con |
| --- | --- | --- | --- |
| Gol | | | |
| Gol anulado | | | |
| Falta | | | |
| Córner | | | |
| Penalti | | | |

Atención especial a **falta frente a córner** (empiezan igual) y **gol frente a penalti**, señalados como riesgo en la P2 (apartado 17.4).

### 25.3 SUS

`[RELLENAR: SUS medio, DE, rango y tabla por participante]`
`[RELLENAR: captura «Puntuación SUS por participante» — línea de referencia en 68]`

### 25.4 Media por ítem del cuestionario

`[RELLENAR: tabla «Media por ítem» y captura del gráfico (línea neutra en 3)]`
Recordatorio para el análisis: en los ítems 2, 4, 6, 8 y 10 una media **baja** es buena.

### 25.5 Datos automáticos del prototipo

`[RELLENAR: tabla «Datos automáticos del prototipo» (importar en el panel los archivos traza-U1.json…)]`

---

## 26. Resultados cualitativos

### 26.1 Comentarios de los participantes

`[RELLENAR: pegar «Respuestas abiertas» y los comentarios literales de la tabla de tareas]`

### 26.2 Clasificación de los comentarios por categoría

Como pide el modelo de encuesta, los comentarios abiertos se agrupan en categorías:

| Categoría | Nº de comentarios | Ejemplo literal | Participantes |
| --- | --- | --- | --- |
| Navegación | | | |
| Feedback y mensajes | | | |
| Vibración y patrones | | | |
| Narración y audio | | | |
| Accesibilidad visual (contraste, tamaño) | | | |
| Lector de pantalla | | | |
| Funciones que faltan | | | |

### 26.3 Errores más frecuentes

| Error observado | Tarea | Nº de participantes | Causa probable | Heurística relacionada |
| --- | --- | --- | --- | --- |
| `[RELLENAR]` | | | | |

### 26.4 Heurísticas incumplidas (evaluación de expertos)

`[RELLENAR: tabla «Evaluación heurística consolidada» del Markdown exportado]`

Resumen por heurística: `[RELLENAR: cuántos hallazgos tiene cada heurística y cuál concentra más severidad]`

### 26.5 Decisiones abiertas de la P2

| Id | Decisión pendiente | Qué ha pasado en las pruebas | Se mantiene / se cambia |
| --- | --- | --- | --- |
| N-18 | Diez controles en la pantalla Partido | `[RELLENAR]` | |
| N-19 | «Otra situación» en el cuestionario | `[RELLENAR]` | |
| N-20 | Botón «Estado» lejos del pulgar | `[RELLENAR]` | |
| N-21 | Vibración real en un móvil | `[RELLENAR]` | |

---

## 27. Recomendaciones de mejora priorizadas

Cada recomendación indica el problema, la evidencia (usuarios, expertos o ambos), la heurística y el requisito afectados. Criterio de prioridad: **Alta** = impide o retrasa mucho una tarea crítica, o severidad media ≥ 3; **Media** = provoca errores recuperables o severidad 2; **Baja** = cosmético o severidad 0–1.

| Prioridad | Recomendación | Evidencia | Heurística / principio | Requisito |
| --- | --- | --- | --- | --- |
| Alta | `[RELLENAR]` | | | |
| Media | `[RELLENAR]` | | | |
| Baja | `[RELLENAR]` | | | |

Ejemplo de redacción (del enunciado, adaptado a nuestro caso): *Alta: si dos de cinco participantes confunden falta y córner, alargar el pulso final del córner y añadir esa pareja a «Repetir los fallados» (heurística: relación con el mundo real; R9.3.2).*

---

## 28. Iteración 3: cambios aplicados al prototipo

### 28.1 Revisión de los pendientes de la Práctica 2

Antes de la evaluación se repasó la memoria de la P2 entera y se recogieron todas las mejoras que dejamos anotadas. Este es su estado:

| # | Pendiente en la P2 | Dónde se dijo | Estado en la P3 | Cómo se ha resuelto |
| --- | --- | --- | --- | --- |
| 1 | Partidos de ejemplo: «buscar algún API donde salgan los partidos en vivo» | 14.1 y aviso «Partidos de ejemplo» en la app | **Hecho** | Partidos reales del día con la API pública de ESPN (28.3). Los partidos de ejemplo se han quitado. |
| 2 | La web no vibra: «crear un apk para poder implementar la vibración» | 14.1, 14.4, N-21 | **Hecho (falta probar en móvil)** | APK con Capacitor y plugin nativo (28.4). |
| 3 | «Desde la web no se puede controlar la intensidad de la vibración» | 15.1 (prompt 1), README | **Hecho en la APK** | Vibración nativa con amplitud 1–255 según «Intensidad». En la web sigue simulándose con «Pulsos reforzados». |
| 4 | Comprobar las vibraciones de verdad con la APK en Android Studio | 14.4 | **Pendiente** | APK compilada; falta instalarla en un móvil y hacer las comprobaciones de `app-android/README.md`. |
| 5 | Valorar efectos de sonido en lugar de (o además de) los patrones de vibración | 18, «Facilidad de aprendizaje» | **Hecho como opción** | «Sonido de los eventos» en Vibración y narración: pitidos con el mismo ritmo que cada patrón. Útil en iPhone, que no vibra desde la web. Se mantiene la vibración como canal principal (decisión de la P1 por el ruido del estadio). |
| 6 | Botón «Siguiente» de P02 demasiado abajo para usar con una mano | 17.5 (feedback) | **Hecho** | Va justo debajo de las opciones. |
| 7 | N-22: desbordamiento con «Muy grande» + 200 % en 412 px | 17.2 | **Hecho** | Medido en las 19 pantallas: 0 px de desplazamiento horizontal. Menos márgenes en pantallas muy estrechas y guion al partir palabras. |
| 8 | Medir con personas la puesta en marcha < 2 min y el reconocimiento > 95 % | 17.4 | **Preparado** | Escenarios A y C, objetivos O1 y O2, registro automático y panel (apartados 20–23). |
| 9 | N-18 (diez controles en Partido), N-19 («Otra situación»), N-20 («Estado» lejos del pulgar): validar con usuarios | 17.2 | **Preparado** | Objetivo O7 y tabla 26.5. |
| 10 | Comprobar con lector de pantalla real, también en Apple | 16 (WCAG) y 18.2 | **Pendiente** | Se recomienda que un experto haga la evaluación heurística con TalkBack o VoiceOver (23.1). |
| 11 | «Seguir solo con el móvil» en desarrollo | 14.1, 18 «Flexibilidad» | **Parcial** | Funciona con los partidos reales (los eventos vibran y se narran en el móvil). Sigue marcado como beta porque no hay posición del balón. |
| 12 | N-23: control por voz y botones físicos | 17.2, 18.2 | **Pendiente** | Fuera del alcance de esta práctica. Con la APK sería posible (reconocimiento de voz de Android). |
| 13 | Mockups de Stitch sin generar y enlace «ENLACE» sin rellenar; repetir la evaluación sobre los mockups | 11.1, 12.1, 16 | **Pendiente del equipo** | No es código: hay que generarlos en Stitch y poner el enlace. `[RELLENAR]` |
| 14 | Datos inventados con nombres reales de jugadores | 15, «Limitaciones» | **Resuelto** | Ya no hay partidos de ejemplo; todos los nombres, alineaciones y jugadas son reales. |
| 15 | Búsqueda del accesorio simulada (dos accesorios inventados «Táctil 4F21» y «Táctil 9A03» y batería fija al 90 %) | 12.2 (P05), 14.2 | **Hecho** | Bluetooth real: ventana del sistema con los dispositivos cercanos, conexión real, batería real si el dispositivo la da y aviso real de desconexión (28.5). |

### 28.2 Cambios aplicados

| # | Antes (Iteración 2) | Después (Iteración 3) | Motivo | Requisito |
| --- | --- | --- | --- | --- |
| 1 | En el cuestionario inicial (P02), «Siguiente» quedaba al fondo de la pantalla. | Va justo debajo de las opciones. | Feedback de la P2: difícil de alcanzar con el pulgar usando una mano. DU 6, Nielsen 7. | R9.2.2 |
| 2 | No había forma objetiva de medir tiempos y errores. | Registro automático de la prueba (`js/traza.js`), activable con `?prueba=U1` o desde las herramientas de prueba. | Medir O1, O2, O3 y O5 sin depender solo del cronómetro manual. | R9.7.1 |
| 3 | La evaluación se apuntaba en papel. | Panel de evaluación (`evaluacion.html`): participantes, cronómetro, cuestionario de 25 + 5 preguntas, heurística, resultados y exportación. | Recoger los datos de la P3 de forma homogénea entre los moderadores. | — |
| 4 | Solo partidos simulados. | «Elegir partido» muestra los partidos reales de hoy agrupados por competición (los del equipo del usuario, primero). La pantalla Partido indica la competición y el origen de los datos. Se quitan los partidos de ejemplo. | Pendiente 1 de la P2; honestidad con el usuario (N2). | R9.3.4, R9.7.1 |
| 5 | Un fallo de conexión solo se podía simular. | Si la API no responde dos veces seguidas, salta el aviso real «Sin conexión»; al volver, se anuncia el marcador actual sin repetir los avisos atrasados. | La tarea T9 pasa a funcionar con fallos de red reales. | R9.5.2, R9.5.3 |
| 6 | Vibración solo en navegador y sin intensidad. | APK con vibración nativa con intensidad, voz nativa y pantalla encendida durante el partido. | Pendientes 2 y 3 de la P2. | R9.4.1, R9.3.5 |
| 7 | Los patrones solo se podían oír en las herramientas de prueba. | Opción del usuario «Sonido de los eventos». | Pendiente 5 de la P2; iPhone. DU 2, DU 4. | R9.1.3, R9.4.1 |
| 8 | Con «Muy grande» + 200 % había desbordamiento en algunas pantallas. | Sin desbordamiento en ninguna pantalla. | N-22. WCAG 1.4.10. | R9.1.2 |
| 9 | «Conectar accesorio» mostraba dos accesorios inventados y la batería siempre al 90 %. | Botón «Buscar dispositivos cercanos»: se abre la ventana del sistema con los dispositivos Bluetooth reales. Conexión real, batería real (si el dispositivo la ofrece) y aviso si se desconecta. Mensajes sin tecnicismos para Bluetooth apagado, sin permiso, no conecta o navegador sin Bluetooth. | Petición del equipo tras probar la APK: la conexión parecía de mentira. N1, N2, N9. | R9.2.1, R9.5.1, R9.5.2 |
| 10 | `[RELLENAR: cambios que salgan de las recomendaciones de prioridad Alta]` | | | |

### 28.3 Partidos reales en directo

- **Fuente:** API pública de ESPN (`site.api.espn.com`). Es gratuita, no necesita clave y admite llamadas desde el navegador. **No es oficial**: puede cambiar sin aviso, por eso, si falla, la app lo dice con un mensaje claro y un botón «Volver a buscar».
- **Competiciones:** LaLiga, LaLiga Hypermotion, Copa del Rey, Liga de Campeones, Liga Europa, Conference League, Premier League, Serie A, Bundesliga, Ligue 1 y Liga Portugal.
- **Qué se usa:** marcador, minuto, estado (sin empezar, primera parte, descanso, segunda parte, final), alineaciones y **cada jugada con su tipo**. La app consulta el partido cada 15 segundos.
- **Traducción de las jugadas** a los eventos de la app (mismo patrón de vibración que en la P2):

| Jugada de ESPN | Evento de la app | Ejemplo de narración (generada en español) |
| --- | --- | --- |
| Gol, gol de penalti, gol en propia puerta | Gol | «Gol de Oliver McBurnie, del Hull City. Hull City 1, Brighton 0.» |
| Gol anulado (VAR) | Gol anulado | «Gol anulado al Betis. Decisión del árbitro tras revisar la jugada.» |
| Penalti señalado | Penalti | «Penalti a favor del Brighton.» |
| Córner | Córner | «Córner para el Hull City.» |
| Falta | Falta | «Falta de Nobel Mendy, del Hull City.» |
| Tarjetas, fuera de juego, disparos, cambios | Comentario (solo con narración «Detallada», sin vibración) | «Tarjeta amarilla para Luka Vuskovic, del Brighton.» |

- **Posición del balón:** ESPN da la posición aproximada en el campo de cada jugada, no de forma continua. El accesorio la recibiría en cada jugada; entre jugadas no hay dato.
- **Lo que no se dice en un partido real:** hacia qué lado ataca cada equipo (la API no lo indica). Antes de decir algo que puede ser falso, la app no lo dice.
- **Comprobado:** con un partido en juego (Ceuta–Almería, LaLiga Hypermotion, 23/11/2026) la app cargó la lista, el marcador, el minuto y las alineaciones reales. Con un partido terminado (Hull City–Brighton, Premier League) tradujo 77 jugadas y reconstruyó el marcador 2-0 y el resumen.
- **Consideración de diseño a validar:** en un partido real hay del orden de 40–50 faltas. Si las pruebas muestran que tantas vibraciones cansan, se podría hacer opcional el aviso de faltas `[RELLENAR tras las pruebas]`.

### 28.4 App Android (APK)

En la P2 se dijo que la web no podía vibrar bien y que se haría una APK con Android Studio. Se ha hecho con **Capacitor 8**, que mete el mismo prototipo web dentro de una app Android, y un **plugin nativo propio en Java** (`FootballVibrationPlugin`) para lo que el navegador no permite:

| Función | En la web | En la APK |
| --- | --- | --- |
| Vibración | Solo duración (y nada en iPhone) | Patrones nativos con **intensidad real**: «Intensidad 4 de 5» → amplitud 204/255 |
| Voz | Voz del navegador | Voz nativa de Android en español, con el volumen de la app |
| Pantalla | Se puede apagar en mitad del partido | Se mantiene encendida mientras hay un partido en seguimiento |
| Bluetooth | Web Bluetooth (Chrome) | Plugin `@capacitor-community/bluetooth-le`: ventana nativa de dispositivos cercanos, permisos y conexión |

- El código web es el mismo: `prototipo/js/nativo.js` detecta si está dentro de la APK.
- La APK queda en `app-android/FootballVibration.apk`. Para regenerarla: `cd app-android`, `npm install` y `npm run apk` (instrucciones en `app-android/README.md`). También se puede abrir `app-android/android` con Android Studio.
- **Comprobado:** la APK compila (Gradle, SDK 36). Además, simulando el plugin en Chrome se verificó que la app le envía los patrones con la intensidad elegida, la voz con su volumen, «Pausar narración» la corta y la pantalla se mantiene encendida solo durante el partido.
- **No comprobado:** la APK no se ha ejecutado en un móvil (no había ninguno conectado). `[RELLENAR tras instalarla]`
- **Limitaciones:** es una APK de depuración (sin firmar para la Play Store); si se bloquea el móvil, Android puede pausar la app (un producto real necesitaría un servicio en primer plano); en iPhone no se pueden instalar APK.

### 28.5 Conexión Bluetooth real

En la P2 la búsqueda del accesorio era simulada: siempre aparecían dos accesorios inventados y la batería estaba fija al 90 %. Al probar la APK, el equipo vio que «parecía de ejemplo». Ahora la conexión es real:

| Paso | Qué hace la app |
| --- | --- |
| 1. «Conectar accesorio» | Explica qué va a pasar: «Al pulsar el botón se abrirá una ventana con los dispositivos Bluetooth cercanos: elige el tuyo». La ventana no se abre sola: el navegador exige un toque del usuario, y así nadie se encuentra una ventana inesperada (N3). |
| 2. «Buscar dispositivos cercanos» | Se abre la ventana **del sistema** con los dispositivos reales: la de Chrome en la web y una ventana nativa en español en la APK («Dispositivos Bluetooth cercanos»). La primera vez, Android pide el permiso «Dispositivos cercanos»; en Android 12 o superior no pide la ubicación. |
| 3. Conectando | «Conectando con «Mi Band 7»…» y botón Cancelar. Espera como máximo 10 segundos. |
| 4. Primera vez | Vibración de prueba y «¿La has notado?», como en la P2. Solo después dice «conectado». |
| 5. Conectado | Nombre real del dispositivo y su **batería real** si ofrece el servicio estándar de batería (si no, no se inventa: Estado dice «el dispositivo no informa de su batería»). |
| Siguientes veces | «Conectar con «Mi Band 7»»: en la APK conecta directamente; en Chrome se vuelve a abrir la ventana mostrando solo ese dispositivo. |
| Si se desconecta | Si el dispositivo se apaga o se aleja, el móvil avisa con vibración, voz y texto (aviso que ya existía en la P2, ahora con desconexiones reales). |

Mensajes de error, sin tecnicismos y con una salida en cada caso:

| Situación | Mensaje | Botones |
| --- | --- | --- |
| El usuario cierra la ventana sin elegir | «No has elegido ningún dispositivo…» | Buscar dispositivos cercanos · Volver |
| Bluetooth apagado | «El Bluetooth del móvil está apagado.» | APK: Activar Bluetooth · Web: Reintentar |
| Sin permiso | «La app no tiene permiso para buscar dispositivos cercanos…» | Abrir los ajustes de la app · Reintentar |
| No conecta / no responde | «No he podido conectar con ese dispositivo. Comprueba que está encendido, cerca del móvil…» | Reintentar · Buscar dispositivos cercanos · Volver |
| Navegador sin Bluetooth (iPhone, Firefox) | «Este navegador no puede usar el Bluetooth… Usa la app de Android, o Chrome» | Seguir solo con el móvil (beta) · Volver |

- **Qué se puede conectar:** cualquier dispositivo **Bluetooth de baja energía** (relojes, pulseras, muchos auriculares). El accesorio háptico de Football Vibration sería uno de ellos. Los dispositivos solo con Bluetooth clásico (algunos altavoces antiguos) no aparecen.
- **Las vibraciones siguen saliendo del móvil:** un reloj cualquiera no entiende los patrones de Football Vibration. Cuando exista el accesorio, se le enviarían por una característica Bluetooth propia.
- **Comprobado** (simulando la ventana de dispositivos en Chrome y el plugin nativo): cancelar, Bluetooth apagado, falta de permiso, fallo al conectar y reintento, vibración de prueba, lectura de la batería, desconexión del dispositivo y reconexión directa. **Falta comprobarlo con un dispositivo Bluetooth real en el móvil.** `[RELLENAR]`

### 28.6 Comprobación

Comprobación de los cambios: se recorrió automáticamente el prototipo en Chrome (sin interfaz) con el registro activo: cuestionario con un error de validación, conexión del accesorio, práctica de patrones, escenario A completo hasta Partido y un córner seguido de «Pausar narración». El registro calculó la puesta en marcha, el tiempo de la tarea marcada y la reacción al evento, y no hubo errores de JavaScript. El panel se probó dando de alta participantes, tareas, un cuestionario (SUS calculado correctamente: 75,0 para las respuestas de prueba) y un hallazgo heurístico; los datos de prueba se borraron después. **Esto comprueba que las herramientas funcionan, no la usabilidad: eso solo lo dicen las pruebas con personas.**

---

## 29. Uso de IA generativa en la Práctica 3

| N.º / objetivo | Prompt utilizado | Resultado obtenido | Decisiones del equipo |
| --- | --- | --- | --- |
| 1. Continuar el proyecto | «Quiero que leas el enunciado de la práctica 3 y después leas la memoria de la práctica 2 para que tengas el contexto de nuestro documento y puedas continuar y terminar nuestro proyecto. Sobre la documentación que se necesite hazla en un md.» | La IA (Claude Code) leyó los dos PDF y el código, propuso las herramientas de evaluación, implementó el registro automático y el panel del moderador, corrigió el botón de P02 y redactó este plan de evaluación con huecos para los resultados. | `[RELLENAR: qué se revisó, qué se cambió del plan (escenarios, umbrales, preguntas personalizadas) y por qué]` |
| 2. Pendientes de la P2, partidos reales y APK | «Quiero que revises de nuevo la memoria de la práctica 2 y veas todas las cosas que pusimos para mejorar que había unas cuantas por toda la práctica, por ejemplo que se viesen de verdad los partidos y no sea un ejemplo. Y por último que intentes pulir el proyecto para que pueda hacer una apk en Android Studio o donde tú veas mejor.» | La IA listó 14 pendientes de la P2 (tabla 28.1); propuso la API de ESPN tras comprobar que respondía sin clave; implementó los partidos reales, la APK con Capacitor y un plugin nativo, el sonido de los eventos y la corrección del zoom. Lo probó en Chrome automatizado y compiló la APK. | `[RELLENAR: qué se comprobó en el móvil, qué se aceptó o se cambió]` |
| 3. Bluetooth real y sin partidos de ejemplo | «Va todo fenomenal, puedes eliminar los partidos de ejemplos ya que los verdaderos se ven bien, pero lo único que falla es lo del bluetooth, es como si pusiese ejemplos también, haz mejor que salga una pestaña del dispositivo bluetooth y se vean de verdad los dispositivos cercanos. Cámbialo también en la apk.» | La IA quitó los partidos de ejemplo y sus datos, sustituyó la búsqueda simulada por Bluetooth real (Web Bluetooth en Chrome y el plugin `bluetooth-le` en la APK), con lectura de la batería real y aviso de desconexión, y recompiló la APK. | `[RELLENAR: resultado al probarlo con un dispositivo Bluetooth real]` |
| 4. `[RELLENAR]` | | | |

**Reflexión.** La IA puede preparar el método, los instrumentos y el cálculo (por ejemplo, la fórmula del SUS), pero **no puede hacer la evaluación**: no observa a un participante dudar, no nota una vibración y no sabe si un mensaje se entiende. Por eso los resultados se dejan vacíos hasta tener datos reales, y cualquier cifra de este documento debe poder rastrearse a un registro del panel. `[RELLENAR: reflexión propia del equipo]`

---

## 30. Conclusiones

`[RELLENAR tras las pruebas: qué objetivos se cumplen, qué problemas principales se han encontrado, qué se ha cambiado en la Iteración 3 y qué queda para una versión futura (APK, API de partidos reales, control por voz, accesorio físico).]`

---

## Anexo A · Consentimiento informado

> **Prueba de usabilidad del prototipo Football Vibration**
> Asignatura Interacción Persona-Ordenador, Universidad Francisco de Vitoria.
>
> Te invitamos a probar el prototipo de una app para seguir partidos de fútbol mediante vibración y narración. La sesión dura unos 30 minutos. Te pediremos que hagas algunas tareas con el móvil, que digas en voz alta lo que piensas mientras las haces y que respondas un cuestionario.
>
> - **Evaluamos la app, no a ti.** No hay respuestas correctas ni incorrectas.
> - Anotaremos el tiempo, los pasos y tus comentarios. **No grabamos tu voz ni tu imagen** y no guardamos tu nombre: usamos un código (por ejemplo, U3).
> - Los datos se usan solo para esta práctica y se borran al terminar la asignatura.
> - Puedes dejar la prueba en cualquier momento, sin dar explicaciones.
>
> ☐ He entendido la información y acepto participar.
> Código del participante: ______ Fecha: ______
>
> (Para participantes ciegos, el moderador lee este texto en voz alta y anota el consentimiento verbal.)

## Anexo B · Guion del moderador

1. **Bienvenida (2 min).** «Gracias por venir. Vamos a probar una app que aún está en desarrollo. Si algo no funciona o no se entiende, es culpa de la app, no tuya: justo eso es lo que buscamos.»
2. **Consentimiento** (anexo A).
3. **Datos del perfil** (sección 1 del panel): perfil, rango de edad, lector de pantalla, experiencia con apps.
4. **Pensar en voz alta.** «Mientras usas la app, cuéntame qué buscas, qué esperas que pase y qué te sorprende. Yo no podré ayudarte durante las tareas, pero al final te responderé a todo.»
5. **Preparación del móvil** (apartado 22.3) si no se hizo antes. Comprobar que vibra con «Probar vibración del móvil».
6. **Escenario C**, luego **A**, luego **B**. Leer cada escenario **literalmente** (apartado 22.4) y, si lo pide, repetirlo. El observador marca «Inicio de tarea» y «Fin de tarea» en el registro del prototipo y usa el cronómetro del panel.
7. Si el participante se bloquea: esperar. Solo tras 2 minutos sin avanzar, o si lo pide, preguntar «¿Qué estás buscando?». Si hace falta una pista, la tarea cuenta como **éxito con ayuda**.
8. Frases permitidas: «¿Qué esperabas que pasara?», «Sigue como lo harías normalmente», «¿Qué te dice la pantalla?». **No** decir dónde está un botón ni si va bien o mal.
9. **Cuestionario** (anexo D) al terminar las tareas.
10. **Cierre.** Responder a sus dudas y agradecer. Parar y **descargar el registro** del prototipo (traza-Ux.json).

## Anexo C · Hoja de observación

| Campo | Tarea A | Tarea B | Tarea C |
| --- | --- | --- | --- |
| Participante | | | |
| Hora de inicio / fin | | | |
| Tiempo (s) | | | |
| Resultado (éxito / con ayuda / fracaso) | | | |
| Errores (marcar uno por error) | ☐☐☐☐☐ | ☐☐☐☐☐ | ☐☐☐☐☐ |
| Descripción de los errores | | | |
| ¿Reconoce el evento solo por la vibración? | — | Sí / Con repetición / No | — |
| Aciertos de la práctica (X de 5) | — | — | |
| Comentarios literales («…») | | | |
| Observaciones (dudas, gestos, búsquedas) | | | |

## Anexo D · Cuestionario completo

Escala: 1 = Totalmente en desacuerdo · 2 = En desacuerdo · 3 = Neutral · 4 = De acuerdo · 5 = Totalmente de acuerdo.

**Sección 1 · SUS**

1. Creo que usaría esta aplicación con frecuencia.
2. Considero que la aplicación es innecesariamente compleja.
3. Me pareció fácil de usar.
4. Creo que necesitaría ayuda técnica para poder usar la aplicación.
5. Las funciones de la aplicación están bien integradas.
6. Encontré demasiada inconsistencia en la aplicación.
7. Imagino que la mayoría de las personas aprenderían a usar la aplicación rápidamente.
8. Considero que la aplicación es muy engorrosa de usar.
9. Me sentí seguro al usar la aplicación.
10. Necesité aprender muchas cosas nuevas antes de poder usar la aplicación.

**Sección 2 · Preguntas específicas**

*A. Claridad y navegación*
11. Pude identificar fácilmente dónde estaba en la aplicación en todo momento.
12. Los iconos y etiquetas fueron claros y fáciles de interpretar.
13. Pude completar las tareas sin perderme en la navegación.

*B. Feedback y respuesta del sistema*
14. El sistema me informó claramente de los errores cometidos.
15. El feedback tras completar una acción fue suficiente y comprensible.
16. Los tiempos de respuesta (carga, confirmación) me parecieron adecuados.

*C. Accesibilidad y comodidad*
17. El contraste, tamaño de letra y botones me permitieron interactuar cómodamente.
18. La aplicación puede usarse fácilmente en diferentes dispositivos (móvil, tablet, PC).
19. Pude realizar las acciones incluso en condiciones de distracción o presión.

*D. Satisfacción global*
20. Estoy satisfecho con la experiencia general de uso del prototipo.

*E. Preguntas personalizadas de nuestras tareas*
21. Supe en todo momento si el accesorio estaba conectado o no. *(T2, T9 · R9.5.1)*
22. Cuando algo fallaba (accesorio no encontrado, sin conexión), el mensaje me dijo qué tenía que hacer. *(T2, T9 · Nielsen 9)*
23. Pude distinguir qué evento había ocurrido solo por la vibración, sin necesitar el audio. *(T6 · R9.3.2)*
24. Encontré el botón «Repetir último evento» sin tener que buscarlo. *(T6 · R9.5.4)*
25. Pude pausar la narración o cambiar el volumen sin perder el hilo del partido. *(T7 · R9.2.2, R9.6.1)*

**Sección 3 · Preguntas abiertas**

26. ¿Qué fue lo que más te gustó del prototipo?
27. ¿Qué fue lo que menos te gustó o encontraste más difícil?
28. Si pudieras mejorar un aspecto de la aplicación, ¿cuál sería y por qué?
29. Describe un momento concreto en el que sentiste frustración o confusión.
30. ¿Qué función o característica te hubiera resultado útil y no estaba presente?

## Anexo E · Plantilla de evaluación heurística

Experto: ____ · Dispositivo y lector de pantalla: ____ · Fecha: ____

| # | Heurística o principio | Pantalla | Problema | Severidad (0–4) | Propuesta |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |

Heurísticas de Nielsen: N1 Visibilidad del estado · N2 Relación con el mundo real · N3 Control y libertad · N4 Consistencia y estándares · N5 Prevención de errores · N6 Reconocer antes que recordar · N7 Flexibilidad y eficiencia · N8 Diseño estético y minimalista · N9 Recuperarse de errores · N10 Ayuda y documentación.
Diseño Universal: DU1 Uso equitativo · DU2 Flexibilidad · DU3 Uso simple e intuitivo · DU4 Información perceptible · DU5 Tolerancia al error · DU6 Bajo esfuerzo físico · DU7 Tamaño y espacio.

Pantallas: P01 Bienvenida · P02 Cuestionario · P03 Perfil propuesto · P04 Inicio · P05 Conectar accesorio · P06 Vibración y narración · P07 Práctica · P08 Elegir partido · P09 Entorno · P10 Ponerse al día · P11 Partido · P12 Ajustes del partido · P13 Estado · P14 Aviso de conexión · P15 Final · P16 Sesión finalizada · P17 Configuración.

## Anexo F · Manual de las herramientas de evaluación

### F.1 Registro automático en el prototipo

1. Abrir el prototipo con `?prueba=U1` al final de la dirección, **o** desplegar «Herramientas de prueba» (al final de la página) → «Prueba de usabilidad» → escribir el código → «Empezar registro».
2. Durante la sesión, el observador puede pulsar «Marcar inicio de tarea» y «Marcar fin de tarea» (las tareas se numeran 1, 2, 3 en el orden en que se marcan).
3. Al terminar: «Parar registro» → «Ver resumen» (puesta en marcha, errores, aciertos por patrón, reacciones) → «Descargar registro (JSON)».
4. «Borrar registro de la prueba» antes del siguiente participante.

El registro se queda en el navegador del móvil (localStorage) y no se envía a ningún sitio.

### F.2 Panel de evaluación

| Sección | Para qué |
| --- | --- |
| 1. Participantes | Alta con código, perfil, edad, lector, dispositivo, experiencia, simulación y consentimiento. |
| 2. Tareas | Escenarios para leer, cronómetro (Empezar/Parar), contador de errores, resultado y comentarios. |
| 3. Cuestionario | 25 ítems Likert + 5 abiertas. Calcula el SUS al guardar. |
| 4. Evaluación heurística | Alta de expertos y hallazgos con heurística, pantalla, severidad y propuesta. |
| 5. Resultados | Resumen por tarea, gráficos de éxito, tiempo y SUS, medias por ítem, respuestas abiertas, heurística consolidada y datos automáticos. |
| 6. Datos | Markdown para la memoria, CSV, exportar/importar JSON para juntar los datos de todo el equipo, borrar. |

Para juntar los datos: cada moderador exporta su JSON; uno de ellos los importa todos (y los `traza-Ux.json`) en su panel y descarga el Markdown final.

Para probarlo en local: `node servidor.js` dentro de `prototipo/` y abrir `http://localhost:8080/evaluacion.html`.
