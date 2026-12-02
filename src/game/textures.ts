import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createAsphaltTexture(
  maxAnisotropy: number,
  asphaltColor = '#252930',
  laneLineColor = 'rgba(248, 250, 252, 0.45)',
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = asphaltColor;
  ctx.fillRect(0, 0, 512, 512);

  // Fine mineral aggregate noise
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle racing line rubber wear bands
  const leftTrackGrad = ctx.createLinearGradient(90, 0, 190, 0);
  leftTrackGrad.addColorStop(0, 'rgba(0,0,0,0)');
  leftTrackGrad.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  leftTrackGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftTrackGrad;
  ctx.fillRect(90, 0, 100, 512);

  const rightTrackGrad = ctx.createLinearGradient(322, 0, 422, 0);
  rightTrackGrad.addColorStop(0, 'rgba(0,0,0,0)');
  rightTrackGrad.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  rightTrackGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightTrackGrad;
  ctx.fillRect(322, 0, 100, 512);

  // Crisp outer boundary lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  ctx.fillRect(16, 0, 10, 512);
  ctx.fillRect(486, 0, 10, 512);

  // Dashed center lane guide in level accent color
  ctx.fillStyle = laneLineColor;
  ctx.fillRect(253, 36, 7, 176);
  ctx.fillRect(253, 292, 7, 176);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createKerbTexture(
  maxAnisotropy: number,
  colorA = '#dc2626',
  colorB = '#f1f5f9',
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 128, 128, 128);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 124, 128, 4);
  ctx.fillRect(0, 252, 128, 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createCheckeredTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  const cell = 32;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 512; x += cell) {
      const dark = ((x / cell + y / cell) & 1) === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createGantryBannerTexture(
  maxAnisotropy: number,
  levelNumber: number,
  levelName: string,
  accentColor: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);

  ctx.fillStyle = '#0c111d';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 1024, 20);
  ctx.fillRect(0, 236, 1024, 20);

  const cell = 24;
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = ((row + col) & 1) === 0 ? '#f8fafc' : '#1e293b';
      ctx.fillRect(col * cell, 20 + row * cell, cell, cell);
      ctx.fillRect(1024 - (col + 1) * cell, 20 + row * cell, cell, cell);
    }
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 72px Oxanium, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`LEVEL ${String(levelNumber).padStart(2, '0')} · ${levelName.toUpperCase()}`, 512, 114);

  ctx.fillStyle = '#f59e0b';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('APEX GT WORLD CHAMPIONSHIP', 512, 186);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createGroundTexture(baseHex: number, accentHex: number, maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const baseColor = new THREE.Color(baseHex);
  const accentColor = new THREE.Color(accentHex);

  ctx.fillStyle = `#${baseColor.getHexString()}`;
  ctx.fillRect(0, 0, 512, 512);

  const accentRgb = `${Math.round(accentColor.r * 255)},${Math.round(accentColor.g * 255)},${Math.round(accentColor.b * 255)}`;
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 6 + Math.random() * 26;
    ctx.fillStyle = `rgba(${accentRgb},${0.08 + Math.random() * 0.16})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(36, 36);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createBuildingWindowTexture(accentHex: number, maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const accent = new THREE.Color(accentHex);
  const accentStr = `#${accent.getHexString()}`;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 512);

  // Illuminated office & skyscraper window grids
  for (let row = 0; row < 28; row++) {
    for (let col = 0; col < 10; col++) {
      const r = Math.random();
      if (r < 0.34) continue;
      if (r > 0.84) {
        ctx.fillStyle = accentStr;
      } else if (r > 0.55) {
        ctx.fillStyle = '#e2e8f0';
      } else {
        ctx.fillStyle = '#fef08a';
      }
      ctx.fillRect(10 + col * 24, 10 + row * 18, 14, 9);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createSkyDomeTexture(
  top: string,
  mid: string,
  horizon: string,
  hasStars = false,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, top);
  grad.addColorStop(0.38, mid);
  grad.addColorStop(0.52, horizon);
  grad.addColorStop(1.0, horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (hasStars) {
    // Crisp starfield in upper sky hemisphere
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 210;
      const size = Math.random() > 0.85 ? 2.2 : 1.2;
      const alpha = 0.35 + Math.random() * 0.65;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.fillRect(x, y, size, size);
    }
  } else {
    // Soft sunlit clouds in upper dome
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 42; i++) {
      const x = Math.random() * 512;
      const y = 70 + Math.random() * 140;
      const w = 45 + Math.random() * 110;
      const h = 4 + Math.random() * 10;
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
