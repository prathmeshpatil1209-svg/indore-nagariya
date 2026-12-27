import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function configureTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createAsphaltTexture(repeatX = 1, repeatY = 12) {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#2d2f34';
  ctx.fillRect(0, 0, 512, 512);

  // Fine asphalt noise
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 32 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire tracks
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(110, 0, 70, 512);
  ctx.fillRect(332, 0, 70, 512);

  // Side curb paint stripes (yellow-black Indori roads!)
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(10, 0, 10, 512);
  ctx.fillRect(492, 0, 10, 512);

  // Center dashed line
  ctx.fillStyle = '#facc15';
  for (let y = 0; y < 512; y += 96) {
    ctx.fillRect(250, y, 12, 52);
  }

  return configureTex(c, repeatX, repeatY);
}

export function createGroundTileTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#d6c7ae';
  ctx.fillRect(0, 0, 512, 512);

  // Warm sandstone courtyard tile grid
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = 200 + Math.floor(Math.random() * 24);
      const r = shade + 12;
      const g = shade - 4;
      const b = shade - 28;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = 'rgba(110, 82, 55, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  return configureTex(c, 36, 36);
}

export function createGrassTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#4e7c3e';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 105 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${55 + Math.floor(Math.random() * 30)},${g},${42 + Math.floor(Math.random() * 20)})`;
    ctx.fillRect(x, y, 2, 4);
  }
  return configureTex(c, 12, 12);
}

export function createRajwadaFacadeTexture() {
  const { c, ctx } = makeCanvas(1024, 512);
  // Warm Maratha sandstone base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c8915c');
  grad.addColorStop(0.5, '#d7a872');
  grad.addColorStop(1, '#b57b47');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Stone block courses
  ctx.strokeStyle = 'rgba(85, 45, 20, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 1024; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
    }
  }

  // Ornate carved horizontal bands (Maratha wood-stone trim)
  const bands = [76, 154, 232, 310, 392];
  bands.forEach(by => {
    ctx.fillStyle = '#5f3720';
    ctx.fillRect(0, by, 1024, 16);
    ctx.fillStyle = '#e7be82';
    for (let x = 8; x < 1024; x += 28) {
      ctx.fillRect(x, by + 4, 14, 8);
    }
  });

  // Arched Rajwada windows row by row
  for (let row = 0; row < 4; row++) {
    const wy = 20 + row * 78;
    const cols = 12;
    const gap = 1024 / cols;
    for (let i = 0; i < cols; i++) {
      const wx = i * gap + gap * 0.24;
      const ww = gap * 0.52;
      const wh = 48;

      // Dark wood frame
      ctx.fillStyle = '#3f2213';
      ctx.beginPath();
      ctx.roundRect(wx - 4, wy - 4, ww + 8, wh + 6, [18, 18, 2, 2]);
      ctx.fill();

      // Warm lit inner arch / lattice
      ctx.fillStyle = (row + i) % 3 === 0 ? '#ffd089' : '#2a1810';
      ctx.beginPath();
      ctx.roundRect(wx, wy, ww, wh, [15, 15, 0, 0]);
      ctx.fill();

      // Delicate jali crossbar
      ctx.strokeStyle = '#734528';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh * 0.55);
      ctx.lineTo(wx + ww, wy + wh * 0.55);
      ctx.stroke();
    }
  }

  // Ground floor arcade arches
  for (let i = 0; i < 8; i++) {
    const ax = i * 128 + 20;
    ctx.fillStyle = '#472816';
    ctx.beginPath();
    ctx.roundRect(ax, 416, 88, 96, [44, 44, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#24130a';
    ctx.beginPath();
    ctx.roundRect(ax + 10, 428, 68, 84, [34, 34, 0, 0]);
    ctx.fill();
  }

  return configureTex(c, 1, 1);
}

export function createGlassTowerTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#1b3650';
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.45, '#0ea5e9');
  grad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 512; x += 64) {
      const lit = Math.random() > 0.55;
      ctx.fillStyle = lit ? 'rgba(255, 240, 196, 0.35)' : 'rgba(10, 30, 50, 0.38)';
      ctx.fillRect(x + 4, y + 4, 56, 24);
    }
  }
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  return configureTex(c, 1, 2);
}

export function createBuildingFacadeTexture(baseHex, accentHex, rows = 4, cols = 4) {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Plaster texture dots
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  // Accent cornice band
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillRect(0, 190, 256, 10);

  const cw = 256 / cols;
  const ch = 180 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + cw * 0.22;
      const wy = 28 + r * ch;
      const ww = cw * 0.56;
      const wh = ch * 0.56;
      ctx.fillStyle = '#3b2c26';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      ctx.fillStyle = (r + col) % 2 === 0 ? '#93c5fd' : '#fde68a';
      ctx.globalAlpha = 0.72;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.globalAlpha = 1.0;
    }
  }
  return configureTex(c, 1, 1);
}

export function createSignTexture(title, subtitle, bg = '#b91c1c', fg = '#fef08a', border = '#f59e0b') {
  const { c, ctx } = makeCanvas(512, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = fg;
  ctx.font = 'bold 54px "Barlow Condensed", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 64 : 84);

  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(subtitle, 256, 118);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWaterfallTexture() {
  const { c, ctx } = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.3, '#7dd3fc');
  grad.addColorStop(0.5, '#e0f2fe');
  grad.addColorStop(0.7, '#7dd3fc');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 4 + Math.random() * 10, 40 + Math.random() * 90);
  }
  return configureTex(c, 1, 2);
}

export function createKachraTruckBanner() {
  return createSignTexture(
    'SWACHH INDORE NO.1',
    'Gaadi Wala Aaya Ghar Se Kachra Nikal!',
    '#059669',
    '#fef08a',
    '#ecfdf5'
  );
}
