import { EJEMPLOS } from './ejemplos.js';
import { Recorte } from './recorte.js';
import {
  MIN, MAX, MAX_NOMBRE, leerFamilia, guardarPersona, borrarPersona, guardarFamilia,
  nuevoId, crearArchivo, leerArchivo, leerAjuste, guardarAjuste,
} from './datos.js';

const $ = (s, raiz = document) => raiz.querySelector(s);
const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

let familia = [];
let baraja = leerAjuste('baraja', 'familia');
let marcador = leerAjuste('marcador', { yo: 0, rival: 0 });
let partida = leerAjuste('partida', null); // { baraja, ids, secreto, descartadas, gana }
let secretoVisible = false;

/* ---------- Utilidades ---------- */

function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function imagen(foto) {
  const img = crear('img');
  img.src = foto;
  img.alt = '';
  img.draggable = false;
  return img;
}

// Los nombres largos ocupan dos líneas, con letra algo más pequeña
const rotulo = (nombre) => crear('span', nombre.length > 9 ? 'nombre largo' : 'nombre', nombre);

// Una carta con cara (foto y nombre) y dorso (interrogación)
function rellenarCarta(contenedor, persona, nombreEnDorso) {
  const giro = crear('span', 'giro');
  const cara = crear('span', 'cara');
  cara.append(imagen(persona.foto), rotulo(persona.nombre));
  const dorso = crear('span', 'dorso');
  dorso.append(crear('span', 'interrogacion', '?'));
  if (nombreEnDorso) dorso.append(rotulo(persona.nombre));
  giro.append(cara, dorso);
  contenedor.replaceChildren(giro);
}

function mostrar(id) {
  for (const p of $$('.pantalla')) p.hidden = p.id !== id;
  if (id === 'inicio') pintarInicio();
  if (id === 'familia') pintarFamilia();
  if (id === 'partida') pintarPartida();
  window.scrollTo(0, 0);
}

// Pregunta con botones. Devuelve el valor elegido, o null si se cierra.
function preguntar(titulo, texto, opciones) {
  const d = $('#dialogo-pregunta');
  $('h2', d).textContent = titulo;
  $('p', d).textContent = texto;
  return new Promise((ok) => {
    let elegido = null;
    $('.opciones', d).replaceChildren(...opciones.map(([texto, valor, clase = '']) => {
      const b = crear('button', `boton ${clase}`, texto);
      b.type = 'button';
      b.onclick = () => { elegido = valor; d.close(); };
      return b;
    }));
    d.addEventListener('close', () => ok(elegido), { once: true });
    d.showModal();
  });
}
const avisar = (titulo, texto) => preguntar(titulo, texto, [['Entendido', null, 'principal']]);
const avisarSinGuardar = () => avisar('No se ha podido guardar', 'Puede que el dispositivo no tenga espacio libre, o que estés en navegación privada.');

const plural = (n) => (n === 1 ? '1 persona' : `${n} personas`);

/* ---------- Inicio ---------- */

const cartasDe = (cual) => (cual === 'familia' ? familia : EJEMPLOS);

// La partida guardada solo vale si siguen siendo las mismas personas.
function partidaValida() {
  if (!partida || partida.baraja !== baraja) return false;
  const ids = cartasDe(baraja).map((p) => p.id);
  return ids.length === partida.ids.length && ids.every((id) => partida.ids.includes(id));
}

function pintarMarcador() {
  for (const m of $$('.marcador')) {
    m.replaceChildren(
      crear('span', 'yo', 'Tú'), crear('b', 'yo', marcador.yo),
      crear('b', 'rival', marcador.rival), crear('span', 'rival', 'Rival'),
    );
    m.setAttribute('role', 'img');
    m.setAttribute('aria-label', `Victorias: tú ${marcador.yo}, rival ${marcador.rival}`);
  }
}

function pintarInicio() {
  const lista = familia.length >= MIN;
  if (!lista) baraja = 'ejemplos';
  for (const cual of ['familia', 'ejemplos']) {
    const b = $(`#baraja-${cual}`);
    b.setAttribute('aria-pressed', cual === baraja);
    const caras = cartasDe(cual).slice(0, 4).map((p) => imagen(p.foto));
    while (caras.length < 4) caras.push(crear('i', '', '?'));
    $('.caras', b).replaceChildren(...caras);
  }
  $('#baraja-familia small').textContent = lista
    ? plural(familia.length)
    : familia.length === MIN - 1 ? 'Falta 1 persona' : `Faltan ${MIN - familia.length} personas`;
  $('#baraja-ejemplos small').textContent = plural(EJEMPLOS.length);
  $('#jugar').textContent = partidaValida() && !partida.gana ? 'Continuar partida' : 'Empezar partida';
  $('#ir-familia').textContent = familia.length ? 'Editar mi familia' : 'Crear mi familia';
  $('#reiniciar-marcador').hidden = !(marcador.yo || marcador.rival);
  pintarMarcador();
}

function elegirBaraja(cual) {
  if (cual === 'familia' && familia.length < MIN) { mostrar('familia'); return; }
  baraja = cual;
  guardarAjuste('baraja', baraja);
  pintarInicio();
}
$('#baraja-familia').onclick = () => elegirBaraja('familia');
$('#baraja-ejemplos').onclick = () => elegirBaraja('ejemplos');
$('#ir-familia').onclick = () => mostrar('familia');
$('#jugar').onclick = () => {
  if (!partidaValida() || partida.gana) nuevaPartida();
  mostrar('partida');
};
$('#reiniciar-marcador').onclick = async () => {
  if (await preguntar('¿Poner el marcador a cero?', 'Se borrarán las victorias de los dos.', [['Poner a cero', true, 'peligro'], ['Cancelar', null]])) {
    marcador = { yo: 0, rival: 0 };
    guardarAjuste('marcador', marcador);
    pintarInicio();
  }
};

/* ---------- Partida ---------- */

const guardarPartida = () => guardarAjuste('partida', partida);

function alAzar(n) {
  const limite = Math.floor(2 ** 32 / n) * n; // para que todas tengan la misma probabilidad
  const v = new Uint32Array(1);
  do crypto.getRandomValues(v); while (v[0] >= limite);
  return v[0] % n;
}

function nuevaPartida() {
  const ids = cartasDe(baraja).map((p) => p.id);
  partida = { baraja, ids, secreto: ids[alAzar(ids.length)], descartadas: [], gana: null };
  secretoVisible = false;
  guardarPartida();
}

function pintarPartida() {
  pintarMarcador();
  $('#tablero').replaceChildren(...cartasDe(baraja).map((persona) => {
    const b = crear('button', 'carta');
    b.type = 'button';
    rellenarCarta(b, persona, true);
    const marcar = () => {
      const fuera = partida.descartadas.includes(persona.id);
      b.classList.toggle('girada', fuera);
      b.setAttribute('aria-pressed', fuera);
      b.setAttribute('aria-label', fuera ? `${persona.nombre}, descartada` : persona.nombre);
    };
    b.onclick = () => {
      const d = partida.descartadas;
      partida.descartadas = d.includes(persona.id) ? d.filter((x) => x !== persona.id) : [...d, persona.id];
      marcar();
      guardarPartida();
      pintarQuedan();
    };
    marcar();
    return b;
  }));
  $('#tablero').scrollTop = 0;
  pintarQuedan();
  pintarSecreto();
  $('#resolver').textContent = partida.gana ? 'Ver resultado' : 'Resolver';
  ajustarTablero();
}

function pintarQuedan() {
  const n = partida.ids.length - partida.descartadas.length;
  $('#quedan').textContent = n === 1 ? 'Queda 1' : `Quedan ${n}`;
}

function pintarSecreto() {
  const persona = cartasDe(baraja).find((p) => p.id === partida.secreto);
  const hueco = $('.carta-secreta');
  if (hueco.dataset.id !== persona.id || !secretoVisible) {
    hueco.dataset.id = persona.id;
    rellenarCarta(hueco, persona, false);
  }
  hueco.classList.toggle('girada', !secretoVisible);
  $('#secreto strong').textContent = secretoVisible ? persona.nombre : 'Toca para verlo';
  $('#secreto').setAttribute('aria-label', secretoVisible
    ? `Tu personaje secreto es ${persona.nombre}. Toca para ocultarlo`
    : 'Tu personaje secreto está oculto. Toca para verlo');
}

// Busca el número de columnas con el que las cartas salen más grandes sin tener que deslizar.
// Si aun así quedarían demasiado pequeñas, usa un tamaño cómodo y el tablero se desliza.
const ALTO = 1.22; // alto de la carta respecto a su ancho
const MINIMO = 70;
const COMODO = 80;
const MAXIMO = 250;
function ajustarTablero() {
  const t = $('#tablero');
  const n = t.children.length;
  if (!n || !t.clientWidth) return;
  const estilo = getComputedStyle(t);
  const W = t.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
  const H = t.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
  const hueco = Math.min(W, H) > 600 ? 12 : 7;
  let mejor = { ancho: 0, columnas: 1 };
  for (let columnas = 1; columnas <= n; columnas++) {
    const filas = Math.ceil(n / columnas);
    const ancho = Math.min((W - hueco * (columnas - 1)) / columnas, (H - hueco * (filas - 1)) / filas / ALTO);
    if (ancho > mejor.ancho) mejor = { ancho, columnas };
  }
  if (mejor.ancho < MINIMO) {
    const columnas = Math.max(1, Math.floor((W + hueco) / (COMODO + hueco)));
    mejor = { columnas, ancho: (W - hueco * (columnas - 1)) / columnas };
  }
  t.style.setProperty('--columnas', mejor.columnas);
  t.style.setProperty('--ancho', `${Math.floor(Math.min(mejor.ancho, MAXIMO))}px`);
  t.style.setProperty('--hueco', `${hueco}px`);
}
new ResizeObserver(ajustarTablero).observe($('#tablero'));

$('#secreto').onclick = () => { secretoVisible = !secretoVisible; pintarSecreto(); };
$('#salir').onclick = () => { secretoVisible = false; mostrar('inicio'); };
$('#nueva').onclick = async () => {
  if (!partida.gana && !await preguntar('¿Empezar otra partida?', 'Tendrás otro personaje secreto y se levantarán todas las cartas. El marcador no cambia.', [['Nueva partida', true, 'principal'], ['Seguir con esta', null]])) return;
  nuevaPartida();
  pintarPartida();
};
// Si se bloquea la pantalla o se cambia de app, el secreto se tapa solo.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && secretoVisible) { secretoVisible = false; pintarSecreto(); }
});

/* ---------- Resolver ---------- */

const COLORES = ['#ef4f4f', '#2f6fde', '#ffd34e', '#2fa84f', '#d8437e', '#ff8a1f'];

function verResultado() {
  const gano = partida.gana === 'yo';
  $('#resultado-titulo').textContent = gano ? '¡Has ganado!' : 'Esta vez gana tu rival';
  $('.confeti').replaceChildren(...(gano ? Array.from({ length: 40 }, () => {
    const i = crear('i');
    i.style.left = `${Math.random() * 100}%`;
    i.style.background = COLORES[Math.floor(Math.random() * COLORES.length)];
    i.style.animationDelay = `${Math.random() * 0.8}s`;
    return i;
  }) : []));
  $('#dialogo-resultado').showModal();
}

function sumar(quien, cuanto) {
  marcador[quien] = Math.max(0, marcador[quien] + cuanto);
  guardarAjuste('marcador', marcador);
  pintarMarcador();
}

$('#resolver').onclick = () => (partida.gana ? verResultado() : $('#dialogo-resolver').showModal());
for (const b of $$('[data-gana]')) {
  b.onclick = () => {
    if (partida.gana) return; // evita contar dos veces un doble toque
    partida.gana = b.dataset.gana;
    guardarPartida();
    sumar(partida.gana, 1);
    $('#resolver').textContent = 'Ver resultado';
    $('#dialogo-resolver').close();
    verResultado();
  };
}
$('#resultado-nueva').onclick = () => {
  $('#dialogo-resultado').close();
  nuevaPartida();
  pintarPartida();
};
$('#corregir').onclick = () => {
  if (!partida.gana) return;
  sumar(partida.gana, -1);
  partida.gana = null;
  guardarPartida();
  $('#resolver').textContent = 'Resolver';
  $('#dialogo-resultado').close();
  $('#dialogo-resolver').showModal();
};
for (const b of $$('[data-cerrar]')) b.onclick = () => b.closest('dialog').close();

/* ---------- Familia ---------- */

function pintarFamilia() {
  const n = familia.length;
  $('#cuenta').textContent = `${n} de ${MAX}`;
  $('#estado-familia').textContent = n < MIN
    ? `Añade ${n ? 'al menos ' : ''}${plural(MIN - n)}${n ? ' más' : ' o más'} para poder jugar.`
    : n < MAX ? 'Toca una persona para cambiarla o borrarla.' : `Ya tienes el máximo de ${MAX} personas. Toca una para cambiarla o borrarla.`;
  const fichas = familia.map((p) => {
    const b = crear('button', 'ficha');
    b.type = 'button';
    b.append(imagen(p.foto), rotulo(p.nombre));
    b.setAttribute('aria-label', `Editar a ${p.nombre}`);
    b.onclick = () => abrirEditor(p);
    return b;
  });
  if (n < MAX) {
    const mas = crear('button', 'ficha anadir');
    mas.type = 'button';
    mas.innerHTML = '<svg><use href="#i-mas"/></svg><span class="nombre">Añadir</span>';
    mas.onclick = () => abrirEditor(null);
    fichas.unshift(mas);
  }
  $('#lista').replaceChildren(...fichas);
  $('#exportar').disabled = !n;
}
$('#familia-salir').onclick = () => mostrar('inicio');

async function recargarFamilia() {
  familia = await leerFamilia();
  // Pide al navegador que no borre los datos para liberar espacio.
  navigator.storage?.persist?.().catch(() => {});
}

/* ---------- Editor de persona ---------- */

const editor = $('#editor');
const error = $('.error', editor);
let editando = null;
let turnoFoto = 0; // si se elige otra foto antes de acabar de cargar la anterior, gana la última
const recorte = new Recorte($('#lienzo'), (z) => { $('#zoom').value = z; });

function verFoto(hay) {
  $('#lienzo').hidden = !hay;
  $('#ajustes-foto').hidden = !hay;
  $('#elegir-foto').hidden = hay;
}

async function ponerFoto(url, esNueva) {
  const turno = ++turnoFoto;
  try {
    await recorte.cargar(url, esNueva);
    if (turno === turnoFoto) { verFoto(true); error.textContent = ''; }
  } catch {
    if (turno === turnoFoto) error.textContent = 'No se ha podido abrir esa foto. Prueba con otra.';
  }
}

function abrirEditor(persona) {
  editando = persona;
  turnoFoto++;
  recorte.vaciar();
  verFoto(false);
  error.textContent = '';
  $('#editor-titulo').textContent = persona ? 'Editar persona' : 'Nueva persona';
  $('#nombre').value = persona?.nombre ?? '';
  $('#borrar').hidden = !persona;
  editor.showModal();
  if (persona) ponerFoto(persona.foto, false);
}

$('#nombre').oninput = () => { error.textContent = ''; };
const pedirFoto = () => $('#archivo-foto').click();
$('#elegir-foto').onclick = pedirFoto;
$('#cambiar-foto').onclick = pedirFoto;
$('#zoom').oninput = (e) => recorte.ponerZoom(Number(e.target.value));
$('#archivo-foto').onchange = async (e) => {
  const [archivo] = e.target.files;
  if (!archivo) return;
  const url = URL.createObjectURL(archivo);
  await ponerFoto(url, true);
  URL.revokeObjectURL(url);
  e.target.value = '';
};

let guardando = false;
$('form', editor).onsubmit = async (e) => {
  e.preventDefault();
  if (guardando) return;
  const nombre = $('#nombre').value.trim().slice(0, MAX_NOMBRE);
  if (!recorte.origen) { error.textContent = 'Falta la foto.'; return; }
  if (!nombre) { error.textContent = 'Falta el nombre.'; $('#nombre').focus(); return; }
  guardando = true;
  try {
    await guardarPersona({
      id: editando?.id ?? nuevoId(),
      nombre,
      foto: recorte.cambiada ? recorte.resultado() : editando.foto,
    });
    await recargarFamilia();
    editor.close();
    pintarFamilia();
  } catch {
    error.textContent = 'No se ha podido guardar. Puede que no quede espacio en el dispositivo.';
  } finally {
    guardando = false;
  }
};
$('#borrar').onclick = async () => {
  const { id, nombre } = editando;
  if (!await preguntar(`¿Borrar a ${nombre}?`, 'Se borrarán su foto y su nombre de este dispositivo.', [['Borrar', true, 'peligro'], ['Cancelar', null]])) return;
  try {
    await borrarPersona(id);
    await recargarFamilia();
    editor.close();
    pintarFamilia();
  } catch { avisarSinGuardar(); }
};

/* ---------- Exportar e importar ---------- */

function descargar(archivo) {
  const a = crear('a');
  a.href = URL.createObjectURL(archivo);
  a.download = archivo.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

$('#exportar').onclick = async () => {
  const archivo = crearArchivo(familia);
  if (!navigator.canShare?.({ files: [archivo] })) { descargar(archivo); return; }
  try {
    await navigator.share({ files: [archivo] }); // abre el menú Compartir, con AirDrop
  } catch (e) {
    if (e.name !== 'AbortError') descargar(archivo);
  }
};

$('#importar').onclick = () => $('#archivo-familia').click();
$('#archivo-familia').onchange = async (e) => {
  const [archivo] = e.target.files;
  if (!archivo) return;
  let nuevas;
  try {
    nuevas = leerArchivo(await archivo.text());
  } catch (err) {
    avisar('No se ha podido importar', err.message);
    return;
  } finally {
    e.target.value = '';
  }
  if (familia.length) {
    const modo = await preguntar(`El archivo tiene ${plural(nuevas.length)}`, `Aquí ya tienes ${plural(familia.length)}. ¿Qué quieres hacer?`, [
      ['Sustituir mi familia', 'sustituir', 'principal'], ['Juntar las dos', 'juntar'], ['Cancelar', null],
    ]);
    if (!modo) return;
    if (modo === 'juntar') {
      const juntas = new Map([...familia, ...nuevas].map((p) => [p.id, p]));
      if (juntas.size > MAX) {
        avisar('Son demasiadas personas', `Juntas serían ${juntas.size} y el máximo es ${MAX}.`);
        return;
      }
      nuevas = [...juntas.values()];
    }
  }
  try {
    await guardarFamilia(nuevas);
    await recargarFamilia();
  } catch { avisarSinGuardar(); return; }
  if (familia.length >= MIN) { baraja = 'familia'; guardarAjuste('baraja', baraja); }
  pintarFamilia();
  avisar('Familia importada', `Ahora tienes ${plural(familia.length)}.`);
};

/* ---------- Arranque ---------- */

const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
for (const a of $$('.solo-ios')) a.hidden = !esIOS || instalada;

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

try {
  familia = await leerFamilia();
} catch {
  avisar('No se puede abrir tu familia', 'El navegador no deja guardar datos. Si estás en navegación privada, sal de ella. Mientras tanto puedes jugar con los personajes de ejemplo.');
}
mostrar('inicio');
