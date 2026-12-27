// Personajes inventados, dibujados con código, para probar el juego sin fotos.

const PIEL = { clara: '#ffd9bd', media: '#eeb488', morena: '#c98552', oscura: '#8a5434' };
const PELO = {
  negro: '#2b2430', castano: '#74432a', rubio: '#f2bf3f', pelirrojo: '#d9582b', gris: '#b9bcc6', blanco: '#f4f2ee',
};

// nombre, piel, color de pelo, peinado, extras, fondo, camiseta
const LISTA = [
  ['Alba', 'clara', 'rubio', 'largo', ['lazo'], '#8fd3f4', '#ef4f4f'],
  ['Bruno', 'media', 'castano', 'corto', ['barba'], '#ffb3a7', '#2f6fde'],
  ['Carla', 'morena', 'negro', 'rizado', ['pendientes'], '#b9e59a', '#ff8a1f'],
  ['Darío', 'oscura', 'negro', 'corto', ['gafas'], '#ffc2dd', '#12a594'],
  ['Elena', 'clara', 'pelirrojo', 'melena', ['pecas'], '#a9e3d6', '#7a4fd0'],
  ['Fermín', 'clara', 'gris', 'calvo', ['bigote'], '#cbbcf6', '#3c4a6b'],
  ['Gala', 'oscura', 'negro', 'mono', ['pendientes'], '#ffb27a', '#f2c200'],
  ['Hugo', 'media', 'rubio', 'punta', ['pecas'], '#9fc5ff', '#2fa84f'],
  ['Inés', 'media', 'castano', 'coleta', ['gafas'], '#ffb3a7', '#12a594'],
  ['Jacinto', 'morena', 'blanco', 'corto', ['bigote', 'gafas'], '#b9e59a', '#ef4f4f'],
  ['Kira', 'clara', 'negro', 'melena', ['gorro'], '#ffc2dd', '#2f6fde'],
  ['Leo', 'oscura', 'negro', 'rizado', [], '#8fd3f4', '#ff8a1f'],
  ['Marga', 'clara', 'blanco', 'mono', ['gafas', 'pendientes'], '#a9e3d6', '#d8437e'],
  ['Nico', 'media', 'castano', 'corto', ['gorra'], '#cbbcf6', '#2fa84f'],
  ['Olivia', 'morena', 'castano', 'largo', ['sombrero'], '#9fc5ff', '#f2c200'],
  ['Paco', 'media', 'negro', 'calvo', ['barba'], '#ffb27a', '#7a4fd0'],
  ['Queta', 'media', 'gris', 'rizado', ['lazo'], '#b9e59a', '#d8437e'],
  ['Ramón', 'clara', 'pelirrojo', 'corto', ['barba', 'gafas'], '#8fd3f4', '#3c4a6b'],
  ['Sara', 'oscura', 'castano', 'coleta', ['pecas'], '#ffc2dd', '#ef4f4f'],
  ['Teo', 'clara', 'rubio', 'corto', ['gorro'], '#ffb3a7', '#12a594'],
  ['Uma', 'morena', 'negro', 'melena', ['pendientes', 'gafas'], '#cbbcf6', '#ff8a1f'],
  ['Vera', 'media', 'pelirrojo', 'mono', [], '#9fc5ff', '#2fa84f'],
  ['Walter', 'oscura', 'gris', 'calvo', ['barba', 'gafas'], '#a9e3d6', '#f2c200'],
  ['Zoe', 'clara', 'castano', 'punta', ['pendientes'], '#ffb27a', '#2f6fde'],
];

const TINTA = '#2b2430';

function dibujar([, piel, pelo, peinado, extras, fondo, ropa]) {
  const p = PIEL[piel];
  const h = PELO[pelo];
  const tiene = (x) => extras.includes(x);
  const flequillo = `<path fill="${h}" d="M55 100C48 36 152 36 145 100 140 78 126 68 100 70 74 68 60 78 55 100Z"/>`;

  let detras = '';
  let delante = flequillo;
  if (peinado === 'largo') detras = `<path fill="${h}" d="M46 96C42 28 158 28 154 96L160 168Q100 184 40 168Z"/>`;
  if (peinado === 'melena') detras = `<path fill="${h}" d="M46 96C42 30 158 30 154 96L156 130Q148 142 128 138H72Q52 142 44 130Z"/>`;
  if (peinado === 'mono') detras = `<circle cx="100" cy="36" r="21" fill="${h}"/>`;
  if (peinado === 'coleta') detras = `<path fill="${h}" d="M138 62C182 50 182 110 164 146 154 126 158 96 138 88Z"/>`;
  if (peinado === 'rizado') {
    const rizos = [[54, 98], [50, 78], [60, 58], [78, 46], [100, 41], [122, 46], [140, 58], [150, 78], [146, 98]];
    detras = rizos.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${h}"/>`).join('');
  }
  if (peinado === 'punta') delante = `<path fill="${h}" d="M55 98L50 62 66 66 68 40 86 54 100 32 114 54 132 40 134 66 150 62 145 98C138 78 122 72 100 73 78 72 62 78 55 98Z"/>`;
  if (peinado === 'calvo') delante = `<path fill="${h}" d="M54 112C44 100 46 82 58 76 60 88 60 100 58 114ZM146 112C156 100 154 82 142 76 140 88 140 100 142 114Z"/>`;

  let cima = '';
  if (tiene('gorra')) cima = '<path fill="#ef4f4f" d="M52 78C52 32 148 32 148 78Z"/><path fill="#b93434" d="M50 74H172Q176 86 160 86H50Z"/>';
  if (tiene('gorro')) cima = '<path fill="#7a4fd0" d="M52 76C52 26 148 26 148 76Z"/><rect x="46" y="68" width="108" height="18" rx="9" fill="#ffd34e"/><circle cx="100" cy="33" r="12" fill="#ffd34e"/>';
  if (tiene('sombrero')) cima = '<ellipse cx="100" cy="74" rx="78" ry="13" fill="#e8b04a"/><path fill="#f4c767" d="M62 72C62 26 138 26 138 72Z"/><path fill="#ef4f4f" d="M62 72Q61 64 62 60H138Q139 64 138 72Z"/>';
  if (tiene('lazo')) cima = '<path fill="#d8437e" d="M128 50L106 36V66ZM128 50L152 36V66Z"/><circle cx="129" cy="51" r="7" fill="#a92a5c"/>';

  const barba = tiene('barba')
    ? `<path fill="${h}" d="M56 104C54 172 146 172 144 104 140 122 128 122 118 119 108 114 92 114 82 119 72 122 60 122 56 104Z"/>` : '';
  const boca = tiene('barba')
    ? '<path d="M87 129Q100 141 113 129Z" fill="#fff"/>'
    : `<path d="M84 126Q100 142 116 126" fill="none" stroke="${TINTA}" stroke-width="4" stroke-linecap="round"/>`;
  const bigote = tiene('bigote')
    ? `<path fill="${h}" stroke="${TINTA}" stroke-opacity=".25" d="M100 118C88 110 74 116 70 128 82 130 94 130 100 123 106 130 118 130 130 128 126 116 112 110 100 118Z"/>` : '';
  const gafas = tiene('gafas')
    ? `<g fill="#fff" fill-opacity=".35" stroke="${TINTA}" stroke-width="4.5"><circle cx="81" cy="98" r="15"/><circle cx="119" cy="98" r="15"/><path fill="none" d="M96 97Q100 93 104 97M66 96L57 93M134 96L143 93"/></g>` : '';
  const pecas = tiene('pecas')
    ? [[70, 114], [76, 118], [82, 113], [118, 113], [124, 118], [130, 114]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#b5562c"/>`).join('') : '';
  const pendientes = tiene('pendientes')
    ? '<g fill="#ffd34e" stroke="#c98a00" stroke-width="2"><circle cx="53" cy="122" r="7"/><circle cx="147" cy="122" r="7"/></g>' : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">
<rect width="200" height="200" fill="${fondo}"/>${detras}
<path fill="${ropa}" d="M22 200C24 164 58 158 100 158 142 158 176 164 178 200Z"/>
<path fill="${p}" d="M84 138H116V160Q100 176 84 160Z"/>
<circle cx="55" cy="104" r="10" fill="${p}"/><circle cx="145" cy="104" r="10" fill="${p}"/>
<path fill="${p}" d="M56 92C56 42 144 42 144 92 144 130 124 152 100 152 76 152 56 130 56 92Z"/>
${barba}${delante}${cima}
<circle cx="81" cy="98" r="5.5" fill="${TINTA}"/><circle cx="119" cy="98" r="5.5" fill="${TINTA}"/>
<path d="M98 104Q94 114 102 114" fill="none" stroke="${TINTA}" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
${pecas}${boca}${bigote}${gafas}${pendientes}</svg>`;
}

export const EJEMPLOS = LISTA.map((datos, i) => ({
  id: `ejemplo-${i}`,
  nombre: datos[0],
  foto: `data:image/svg+xml,${encodeURIComponent(dibujar(datos))}`,
}));
