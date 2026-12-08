'use strict';
// =====================================================================
//  VIDA 2.5D EN COMBATE
//  - Relieve: de cada sprite se calcula un "volumen" (distancia al borde + textura del dibujo) y con el
//    sus normales; una luz que se mueve despacio pinta brillos en los bordes iluminados y sombra en los
//    otros. Asi el dibujo plano parece tener volumen. Se calcula una vez por imagen y se guarda.
//  - Vida: en reposo los ecos respiran, se balancean y ondulan (colas, alas, pelo); los que vuelan o
//    flotan suben y bajan. Todo sin tocar la duracion de los combates.
// =====================================================================
const Vida = {
  cache: new WeakMap(),
  // relieve de una imagen para una direccion de luz (lx, ly en el plano; flip = el eco del jugador, espejado)
  relieve(img, flip) {
    let R = this.cache.get(img);
    if (!R) { R = this.normales(img); this.cache.set(img, R); }
    if (!R) return null;
    const key = flip ? 'f' : 'n';
    if (!R[key]) R[key] = [-30, 30].map(deg => this.iluminar(R, deg, flip));   // dos luces: se mezclan para que la luz se mueva
    return R[key];
  },
  // TU eco, a contraluz: como si lo vieras de espaldas mirando al rival (no hay dibujos de espaldas)
  contraluz(img) {
    let R = this.cache.get(img);
    if (!R) { R = this.normales(img); this.cache.set(img, R); }
    if (!R) return null;
    if (!R.c) R.c = [-14, 14].map(deg => this.recorte(R, deg));
    return R.c;
  },
  recorte(R, deg) {
    const { w, h, A, S, D, y0, y1 } = R;
    // la luz viene del rival (arriba a la derecha de la pantalla); la imagen se dibuja espejada: en la imagen, arriba a la izquierda
    const ang = (-150 + deg) * Math.PI / 180, lx = Math.cos(ang), ly = Math.sin(ang);
    const [cs, xs] = makeCanvas(w, h), [cl, xl] = makeCanvas(w, h);
    const is = xs.createImageData(w, h), il = xl.createImageData(w, h), os = is.data, ol = il.data;
    const alto = Math.max(1, y1 - y0);
    for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) {
      const i = yy * w + xx; if (!A[i]) continue;
      const gx = (A[i - 1] ? S[i - 1] : 0) - (A[i + 1] ? S[i + 1] : 0), gy = (A[i - w] ? S[i - w] : 0) - (A[i + w] ? S[i + w] : 0);
      const g = Math.hypot(gx, gy) || 1, f = (gx * lx + gy * ly) / g, k = i * 4;
      // cuerpo en sombra (mas oscuro abajo); la cara y el pecho, que miran hacia ti, quedan en penumbra
      const bajo = (yy - y0) / alto;
      os[k] = 44; os[k + 1] = 38; os[k + 2] = 78; os[k + 3] = (0.5 + bajo * 0.18) * 255;
      // borde recortado por la luz del lado del rival
      if (D[i] <= 3.2 && f > 0.15) { ol[k] = 255; ol[k + 1] = 236; ol[k + 2] = 190; ol[k + 3] = Math.min(0.85, (f - 0.15) * 1.25) * (1 - (D[i] - 1) / 3) * 255; }
    }
    xs.putImageData(is, 0, 0); xl.putImageData(il, 0, 0);
    return { sombra: cs, luz: cl };
  },
  normales(img) {
    let d;
    const w = img.width, h = img.height;
    try { d = img.getContext('2d').getImageData(0, 0, w, h).data; } catch (e) { return null; }
    const N = w * h, A = new Uint8Array(N), L = new Float32Array(N);
    let n = 0;
    for (let i = 0; i < N; i++) { A[i] = d[i * 4 + 3] > 40 ? 1 : 0; n += A[i]; L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; }
    if (!n) return null;
    // distancia al borde (chaflan en dos pasadas)
    const D = new Float32Array(N), INF = 1e4;
    for (let i = 0; i < N; i++) D[i] = A[i] ? INF : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!D[i]) continue; let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 1); else v = 0; if (y > 0) v = Math.min(v, D[i - w] + 1); else v = 0;
      if (x > 0 && y > 0) v = Math.min(v, D[i - w - 1] + 1.414); if (x < w - 1 && y > 0) v = Math.min(v, D[i - w + 1] + 1.414); D[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!D[i]) continue; let v = D[i];
      if (x < w - 1) v = Math.min(v, D[i + 1] + 1); else v = 0; if (y < h - 1) v = Math.min(v, D[i + w] + 1); else v = 0;
      if (x < w - 1 && y < h - 1) v = Math.min(v, D[i + w + 1] + 1.414); if (x > 0 && y < h - 1) v = Math.min(v, D[i + w - 1] + 1.414); D[i] = v; }
    // altura: cupula redondeada en los bordes + un poco del relieve del propio dibujo (lo claro sobresale)
    const RAD = Math.max(5, Math.min(14, Math.sqrt(n) * 0.09)), H = new Float32Array(N);
    for (let i = 0; i < N; i++) { if (!A[i]) continue; const t = Math.min(1, D[i] / RAD); H[i] = Math.sqrt(1 - (1 - t) * (1 - t)) + (L[i] - 0.5) * 0.22; }
    // suavizado
    const S = new Float32Array(N);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!A[i]) continue; let s = 0, c = 0;
      for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) { const q = i + k * w + j; if (A[q]) { s += H[q]; c++; } } S[i] = s / c; }
    // caja visible (para la sombra baja de "contacto con el suelo")
    let y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A[y * w + x]) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { w, h, A, S, D, y0, y1 };
  },
  // devuelve { luz, sombra }: la luz se suma en modo "pantalla" (borde iluminado) y la sombra se multiplica
  // (lado contrario y parte de abajo). Respeta los colores del dibujo: solo matiza el volumen.
  iluminar(R, deg, flip) {
    const { w, h, A, S, D, y0, y1 } = R;
    const ang = (-135 + deg) * Math.PI / 180;                     // luz desde arriba a la izquierda (en pantalla)
    let lx = Math.cos(ang), ly = Math.sin(ang); if (flip) lx = -lx;  // el eco del jugador se dibuja espejado
    const lz = 0.62, nz = 0.42;
    const [cl, xl] = makeCanvas(w, h), [cs, xs] = makeCanvas(w, h);
    const il = xl.createImageData(w, h), is = xs.createImageData(w, h), ol = il.data, os = is.data;
    const alto = Math.max(1, y1 - y0);
    for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) {
      const i = yy * w + xx; if (!A[i]) continue;
      const gx = (A[i - 1] ? S[i - 1] : 0) - (A[i + 1] ? S[i + 1] : 0), gy = (A[i - w] ? S[i - w] : 0) - (A[i + w] ? S[i + w] : 0);
      const inv = 1 / Math.hypot(gx, gy, nz), d = (gx * lx + gy * ly) * inv + nz * inv * lz - lz;   // mas (o menos) luz que una superficie plana
      const borde = D[i] <= 2.6, bajo = Math.max(0, (yy - y0) / alto - 0.6) / 0.4, k = i * 4;
      let aL = d > 0 ? (borde ? Math.min(0.55, d * 1.7) : Math.min(0.16, d * 0.55)) : 0;
      let aS = d < 0 ? (borde ? Math.min(0.5, -d * 1.4) : Math.min(0.22, -d * 0.6)) : 0;
      aS = Math.min(0.55, aS + bajo * 0.18);
      if (aL > 0) { ol[k] = 255; ol[k + 1] = 238; ol[k + 2] = 196; ol[k + 3] = aL * 255; }
      if (aS > 0) { os[k] = 64; os[k + 1] = 52; os[k + 2] = 118; os[k + 3] = aS * 255; }
    }
    xl.putImageData(il, 0, 0); xs.putImageData(is, 0, 0);
    return { luz: cl, sombra: cs };
  },
  // dibuja el eco con relieve y, en reposo, con vida (ondulacion por franjas)
  dibujar(c, img, X, Y, S, o) {
    const lit = o.lit && (o.contra ? this.contraluz(img) : this.relieve(img, o.flip)), ond = o.idle ? o.ondula || 0 : 0;
    const capas = [[img, 1, 'source-over']];
    if (lit) {   // dos luces que se mezclan: la luz se mueve despacio
      const m = 0.5 + 0.5 * Math.sin((o.t || 0) * 0.7);
      capas.push([lit[0].sombra, 1 - m, 'multiply'], [lit[1].sombra, m, 'multiply'], [lit[0].luz, 1 - m, 'screen'], [lit[1].luz, m, 'screen']);
    }
    const a0 = c.globalAlpha, op0 = c.globalCompositeOperation;
    if (!ond) { for (const [im, a, op] of capas) { c.globalAlpha = a0 * a; c.globalCompositeOperation = op; c.drawImage(im, X, Y, S, S); } c.globalAlpha = a0; c.globalCompositeOperation = op0; return; }
    // ondulacion: la parte de arriba se mece mas que la de abajo (los pies quedan quietos)
    const N = 24, ih = img.height / N, dh = S / N, t = o.t || 0;
    for (const [im, a, op] of capas) {
      c.globalAlpha = a0 * a; c.globalCompositeOperation = op;
      for (let k = 0; k < N; k++) {
        const f = 1 - k / N, off = Math.sin(t * 2.1 + k * 0.42) * ond * f * f + Math.sin(t * 1.1) * ond * 0.6 * f;
        c.drawImage(im, 0, k * ih, im.width, ih + 0.6, X + off, Y + k * dh, S, dh + 0.6);
      }
    }
    c.globalAlpha = a0; c.globalCompositeOperation = op0;
  },
  // movimiento en reposo segun el estilo del eco
  reposo(m, t, style) {
    const sp = SPECIES[m.ref.species] || {}, b = sp.parts && sp.parts.body;
    const vuela = style === 'picado' || style === 'serpenteo' || style === 'teletransporte' || b === 'flotante';
    const r = Math.sin(t * 2.3);
    return {
      sx: 1 - 0.014 * r, sy: 1 + 0.026 * r,                         // respira
      rot: Math.sin(t * 0.9) * 0.025,                                // se balancea un poco
      dy: vuela ? -6 - Math.sin(t * 2) * 4 : 0,                     // los que vuelan o flotan: suben y bajan
      ondula: vuela ? 2.2 : b === 'serpiente' ? 2 : 1.1,             // ondulacion de cola, alas, pelo
      vuela,
    };
  },
};
