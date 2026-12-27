// Recorta y reduce una foto a un cuadrado. Lo que se ve en el lienzo es lo que se guarda.
// Al redibujarla desaparecen también los datos ocultos de la foto (lugar, fecha...).

const LADO = 480;
const TRABAJO = 1200; // tamaño intermedio, para no llenar la memoria del móvil
const ZOOM_MAX = 4;

export class Recorte {
  constructor(lienzo, alCambiar) {
    this.lienzo = lienzo;
    this.alCambiar = alCambiar;
    lienzo.width = LADO;
    lienzo.height = LADO;
    this.ctx = lienzo.getContext('2d');
    this.dedos = new Map();
    lienzo.addEventListener('pointerdown', (e) => {
      if (!this.origen) return;
      lienzo.setPointerCapture(e.pointerId);
      this.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    });
    lienzo.addEventListener('pointermove', (e) => this.mover(e));
    for (const fin of ['pointerup', 'pointercancel']) {
      lienzo.addEventListener(fin, (e) => this.dedos.delete(e.pointerId));
    }
    this.vaciar();
  }

  vaciar() {
    this.origen = null;
    this.cambiada = false;
    this.zoom = 1;
    this.dedos.clear();
    this.ctx.clearRect(0, 0, LADO, LADO);
  }

  async cargar(url, esNueva) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: an, naturalHeight: al } = img;
    if (!an || !al) throw new Error('foto vacía');
    const escala = Math.min(1, TRABAJO / Math.min(an, al));
    const c = document.createElement('canvas');
    // Se limita también el lado largo, por si es una panorámica.
    c.width = Math.max(1, Math.min(4096, Math.round(an * escala)));
    c.height = Math.max(1, Math.min(4096, Math.round(al * escala)));
    const usoAn = c.width / escala;
    const usoAl = c.height / escala;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, (an - usoAn) / 2, (al - usoAl) / 2, usoAn, usoAl, 0, 0, c.width, c.height);
    this.origen = c;
    this.zoom = 1;
    this.x = c.width / 2;
    // En fotos verticales la cara suele estar en la parte de arriba.
    this.y = c.height > c.width ? c.width / 2 + (c.height - c.width) * 0.3 : c.height / 2;
    this.cambiada = esNueva;
    this.pintar();
  }

  // Lado del cuadrado que se ve, medido en la foto original
  get ventana() { return Math.min(this.origen.width, this.origen.height) / this.zoom; }

  ponerZoom(z) {
    if (!this.origen) return;
    this.zoom = Math.min(ZOOM_MAX, Math.max(1, z));
    this.cambiada = true;
    this.pintar();
  }

  mover(e) {
    const antes = this.dedos.get(e.pointerId);
    if (!antes || !this.origen) return;
    const puntos = () => [...this.dedos.values()];
    const distancia = ([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const n = this.dedos.size;
    const d0 = n === 2 ? distancia(puntos()) : 0;
    this.dedos.set(e.pointerId, [e.clientX, e.clientY]);
    const factor = this.ventana / this.lienzo.getBoundingClientRect().width / n;
    this.x -= (e.clientX - antes[0]) * factor;
    this.y -= (e.clientY - antes[1]) * factor;
    this.ponerZoom(d0 ? this.zoom * distancia(puntos()) / d0 : this.zoom);
  }

  pintar() {
    const v = this.ventana;
    const { width, height } = this.origen;
    this.x = Math.min(width - v / 2, Math.max(v / 2, this.x));
    this.y = Math.min(height - v / 2, Math.max(v / 2, this.y));
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(this.origen, this.x - v / 2, this.y - v / 2, v, v, 0, 0, LADO, LADO);
    this.alCambiar(this.zoom);
  }

  resultado() { return this.lienzo.toDataURL('image/jpeg', 0.84); }
}
