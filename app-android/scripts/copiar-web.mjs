// Copia el prototipo web (../prototipo) a www/, que es lo que Capacitor mete dentro de la APK.
// Se dejan fuera las herramientas que no forman parte de la app: el servidor local y el panel del moderador.
import { cpSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origen = join(raiz, '..', 'prototipo');
const destino = join(raiz, 'www');
const FUERA = ['servidor.js', 'iniciar-servidor.bat', 'README.md', 'evaluacion.html',
  join('js', 'evaluacion.js'), join('css', 'evaluacion.css')];

if (!existsSync(join(origen, 'index.html'))) {
  console.error('No encuentro ../prototipo/index.html');
  process.exit(1);
}
rmSync(destino, { recursive: true, force: true });
cpSync(origen, destino, {
  recursive: true,
  filter: (ruta) => !FUERA.includes(relative(origen, ruta).split('/').join(sep))
});
console.log('Prototipo copiado en www/');
