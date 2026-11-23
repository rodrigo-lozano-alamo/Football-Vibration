// Compila la APK de depuración con Gradle y la deja en app-android/FootballVibration.apk.
// Necesita el SDK de Android (ANDROID_HOME o ANDROID_SDK_ROOT) y un JDK 21 (JAVA_HOME).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const android = join(raiz, 'android');

// Gradle necesita saber dónde está el SDK: si no hay local.properties, se crea con la variable de entorno.
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
const propiedades = join(android, 'local.properties');
if (!existsSync(propiedades)) {
  if (!sdk) { console.error('Falta ANDROID_HOME (ruta del SDK de Android). Ábrelo una vez con Android Studio o define la variable.'); process.exit(1); }
  writeFileSync(propiedades, 'sdk.dir=' + sdk.replace(/\\/g, '\\\\') + '\n');
}

const windows = process.platform === 'win32';
const r = spawnSync(windows ? '"' + join(android, 'gradlew.bat') + '"' : './gradlew', ['assembleDebug'], { cwd: android, stdio: 'inherit', shell: windows });
if (r.status !== 0) process.exit(r.status || 1);

const apk = join(android, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
copyFileSync(apk, join(raiz, 'FootballVibration.apk'));
console.log('\nAPK lista: app-android/FootballVibration.apk');
