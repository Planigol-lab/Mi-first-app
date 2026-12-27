// Todo se guarda SOLO en este dispositivo. Nada de aquí se envía por internet.

export const MIN = 6;
export const MAX = 24;
export const MAX_NOMBRE = 18;

const BD = 'quien-es-quien-familia';
const TABLA = 'personas';
const FORMATO = 'quien-es-quien-familia';

function abrir() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABLA, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

// Se abre y se cierra en cada uso: iOS corta las conexiones que quedan abiertas en segundo plano.
async function usar(modo, accion) {
  const bd = await abrir();
  try {
    return await new Promise((ok, mal) => {
      const t = bd.transaction(TABLA, modo);
      const peticion = accion(t.objectStore(TABLA));
      t.oncomplete = () => ok(peticion?.result);
      t.onabort = () => mal(t.error);
      t.onerror = () => mal(t.error);
    });
  } finally {
    bd.close();
  }
}

// Orden alfabético: así el tablero sale igual en los dos dispositivos.
const ordenar = (lista) => lista.sort(
  (a, b) => a.nombre.localeCompare(b.nombre, 'es') || (a.id < b.id ? -1 : 1),
);

export const leerFamilia = async () => ordenar(await usar('readonly', (t) => t.getAll()));
export const guardarPersona = (p) => usar('readwrite', (t) => t.put(p));
export const borrarPersona = (id) => usar('readwrite', (t) => t.delete(id));
export const guardarFamilia = (lista) => usar('readwrite', (t) => {
  t.clear();
  lista.forEach((p) => t.put(p));
});

export function nuevoId() {
  return [...crypto.getRandomValues(new Uint8Array(12))].map((n) => n.toString(16).padStart(2, '0')).join('');
}

export function crearArchivo(familia) {
  const texto = JSON.stringify({
    formato: FORMATO,
    version: 1,
    personas: familia.map(({ id, nombre, foto }) => ({ id, nombre, foto })),
  });
  return new File([texto], 'familia-quien-es-quien.json', { type: 'application/json' });
}

// Devuelve la lista de personas del archivo, o lanza un Error con un mensaje para mostrar.
export function leerArchivo(texto) {
  const malo = new Error('Este archivo no es una familia del juego, o está dañado.');
  let datos;
  try { datos = JSON.parse(texto); } catch { throw malo; }
  if (datos?.formato !== FORMATO || !Array.isArray(datos.personas) || !datos.personas.length) throw malo;
  if (datos.personas.length > MAX) throw new Error(`El archivo tiene más de ${MAX} personas.`);
  const vistos = new Set();
  return datos.personas.map((p) => {
    const nombre = typeof p?.nombre === 'string' ? p.nombre.trim().slice(0, MAX_NOMBRE) : '';
    const fotoValida = typeof p?.foto === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(p.foto);
    if (!nombre || !fotoValida || typeof p.id !== 'string' || !p.id || vistos.has(p.id)) throw malo;
    vistos.add(p.id);
    return { id: p.id, nombre, foto: p.foto };
  });
}

// Cosas pequeñas: marcador, partida a medias...
export function leerAjuste(clave, porDefecto) {
  try { return JSON.parse(localStorage.getItem(`quien-es-quien-${clave}`)) ?? porDefecto; } catch { return porDefecto; }
}
export function guardarAjuste(clave, valor) {
  try { localStorage.setItem(`quien-es-quien-${clave}`, JSON.stringify(valor)); } catch { /* sin espacio: se juega igual */ }
}
