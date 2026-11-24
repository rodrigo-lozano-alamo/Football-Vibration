# Football Vibration — app Android (APK)

La APK envuelve el prototipo web (`../prototipo`) con **Capacitor 8** y le añade un plugin nativo propio, `FootballVibrationPlugin`, que da lo que el navegador no puede:

| Función | En la web | En la APK |
| --- | --- | --- |
| Vibración | `navigator.vibrate()`: solo duración; en iPhone no existe | Vibración nativa **con intensidad real** (amplitud 1–255 según «Intensidad 1–5») si el motor del móvil lo admite |
| Voz | `speechSynthesis` del navegador | Voz nativa de Android (`TextToSpeech`) en español, con el volumen de la app |
| Pantalla | Se puede apagar durante el partido | Se mantiene encendida mientras hay un partido en seguimiento |
| Partidos reales | API pública de ESPN | La misma |
| Bluetooth del accesorio | Web Bluetooth: ventana de Chrome con los dispositivos cercanos | Plugin `@capacitor-community/bluetooth-le`: ventana nativa en español con los dispositivos cercanos, permisos, «Activar Bluetooth», conexión directa al de siempre y aviso de desconexión |
| Lector de pantalla | TalkBack sobre Chrome | TalkBack sobre la app (mismo HTML accesible) |

El código web es **el mismo**: `prototipo/js/nativo.js` detecta si está dentro de la APK y, si no, no hace nada.

## Instalar la APK ya compilada

1. Copia `FootballVibration.apk` al móvil Android (cable, Drive, correo…).
2. Ábrela y acepta «Instalar aplicaciones de origen desconocido» para esa app (es una APK de depuración, sin firmar para la Play Store).
3. La app se llama **Football Vibration**.

## Volver a compilarla después de cambiar el prototipo

Requisitos: Node.js 22 o superior, JDK 21 (`JAVA_HOME`) y el SDK de Android (`ANDROID_HOME`; lo instala Android Studio).

```
cd app-android
npm install          # solo la primera vez
npm run apk          # copia ../prototipo a www/, sincroniza y compila
```

Deja la APK en `app-android/FootballVibration.apk`. La primera compilación tarda unos minutos (Gradle descarga sus dependencias).

Con Android Studio: `npm run sync` y después `npm run abrir` (o *File → Open* sobre `app-android/android`). Desde ahí se puede ejecutar en un móvil conectado por USB o en un emulador.

## Estructura

```
app-android/
  package.json, capacitor.config.json   Configuración (appId es.ufv.footballvibration)
  scripts/copiar-web.mjs                Copia ../prototipo a www/ sin el servidor ni el panel del moderador
  scripts/compilar-apk.mjs              Ejecuta Gradle y copia la APK
  android/                              Proyecto Android generado por Capacitor
    app/src/main/java/es/ufv/footballvibration/
      MainActivity.java                 Registra el plugin
      FootballVibrationPlugin.java      Vibración con intensidad, voz nativa, pantalla encendida
    app/src/main/AndroidManifest.xml    Permisos: INTERNET, VIBRATE; consulta del motor de voz
```

## Qué falta comprobar en un móvil real

La APK compila, pero aquí no había móvil ni emulador, así que **no se ha ejecutado todavía**. Hay que comprobar:

- Que los cinco patrones se notan y se distinguen, y que «Intensidad» cambia la fuerza (en «Herramientas de prueba → Probar vibración del móvil» la app dice si el móvil permite regular la intensidad).
- Bluetooth: que «Buscar dispositivos cercanos» muestra los dispositivos reales (la primera vez Android pide «Dispositivos cercanos»), que conecta con un reloj o pulsera Bluetooth, que muestra su batería si la ofrece y que, al apagarlo, la app avisa de la desconexión.
- Que la voz habla en español y que «Pausar narración» la corta al momento.
- Que TalkBack lee las pantallas igual que en Chrome.
- Que la pantalla no se apaga durante un partido y sí al finalizar la sesión.

## Limitaciones

- Es una APK de **depuración**. Para publicarla haría falta firmarla (`assembleRelease` con un almacén de claves).
- Si se bloquea el móvil o se cambia de app, Android puede pausar la app: un producto real necesitaría un servicio en primer plano.
- La API de ESPN no es oficial: puede cambiar sin aviso. Si falla, la app lo dice y ofrece «Volver a buscar».
- iPhone: Apple no permite instalar APK. Con Capacitor se podría generar la app de iOS desde el mismo código, pero hace falta un Mac con Xcode.
