/* Chhāyā Yuddh 3D — Procedural PBR & VFX Textures (sRGB color + linear bump/roughness) */
import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTex(canvas, isColor, repeatX = 1, repeatY = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.MirroredRepeatWrapping;
  t.wrapT = THREE.MirroredRepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  return t;
}

function pseudoNoise(ctx, w, h, count, minA, maxA, col) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 1 + Math.random() * 5;
    ctx.fillStyle = col;
    ctx.globalAlpha = minA + Math.random() * (maxA - minA);
    ctx.fillRect(x, y, r, r);
  }
  ctx.globalAlpha = 1;
}

export function createMarbleTileSet() {
  const { c, ctx } = makeCanvas(512, 512);
  const { c: b, ctx: bctx } = makeCanvas(512, 512);
  const half = 256;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const dark = (row + col) % 2 === 0;
      ctx.fillStyle = dark ? '#181922' : '#2a2934';
      ctx.fillRect(col * half, row * half, half, half);
      // Soft aged marble veining
      ctx.strokeStyle = dark ? 'rgba(120,126,152,0.12)' : 'rgba(218,195,152,0.12)';
      ctx.lineWidth = 1.6;
      for (let v = 0; v < 6; v++) {
        ctx.beginPath();
        const sy = row * half + Math.random() * half;
        ctx.moveTo(col * half, sy);
        ctx.bezierCurveTo(
          col * half + 80, sy + (Math.random() - 0.5) * 60,
          col * half + 170, sy + (Math.random() - 0.5) * 60,
          col * half + half, sy + (Math.random() - 0.5) * 40
        );
        ctx.stroke();
      }
      // Subtle weathered antique-brass inlay seam (won't compete with fighters!)
      ctx.strokeStyle = 'rgba(148, 122, 74, 0.36)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(col * half + 1.5, row * half + 1.5, half - 3, half - 3);
      ctx.strokeStyle = 'rgba(6, 5, 10, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(col * half + 4, row * half + 4, half - 8, half - 8);

      bctx.fillStyle = '#cfcfcf';
      bctx.fillRect(col * half, row * half, half, half);
      bctx.strokeStyle = '#383838';
      bctx.lineWidth = 6;
      bctx.strokeRect(col * half + 2, row * half + 2, half - 4, half - 4);
    }
  }
  pseudoNoise(ctx, 512, 512, 1100, 0.02, 0.06, '#ffffff');
  return {
    map: finalizeTex(c, true, 6, 4),
    bumpMap: finalizeTex(b, false, 6, 4)
  };
}

export function createCarpetTexture() {
  const { c, ctx } = makeCanvas(512, 256);
  const { c: b, ctx: bctx } = makeCanvas(512, 256);
  ctx.fillStyle = '#581016';
  ctx.fillRect(0, 0, 512, 256);
  pseudoNoise(ctx, 512, 256, 2600, 0.04, 0.14, '#240407');
  pseudoNoise(ctx, 512, 256, 1200, 0.02, 0.07, '#9c2d28');
  // Aged gold royal runner trim
  ctx.fillStyle = '#b48a34';
  ctx.fillRect(0, 12, 512, 10);
  ctx.fillRect(0, 234, 512, 10);
  ctx.fillStyle = '#2a070b';
  ctx.fillRect(0, 26, 512, 5);
  ctx.fillRect(0, 225, 512, 5);
  ctx.strokeStyle = '#c8a04c';
  ctx.lineWidth = 2.5;
  for (let x = 0; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x + 32, 86); ctx.lineTo(x + 56, 128);
    ctx.lineTo(x + 32, 170); ctx.lineTo(x + 8, 128);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(208,164,78,0.16)'; ctx.fill();
  }
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 256);
  pseudoNoise(bctx, 512, 256, 2600, 0.05, 0.25, '#ffffff');
  return {
    map: finalizeTex(c, true, 5, 1),
    bumpMap: finalizeTex(b, false, 5, 1)
  };
}

export function createBattlefieldEarth() {
  const { c, ctx } = makeCanvas(512, 512);
  const { c: b, ctx: bctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#2b1b15';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3c2519' : '#1f120e';
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(Math.random() * 512, Math.random() * 512, 28 + Math.random() * 72, 12 + Math.random() * 32, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Subtle worn flagstones & fissures matching backdrop courtyard
  ctx.strokeStyle = 'rgba(18, 10, 8, 0.45)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath(); ctx.moveTo(0, row * 128); ctx.lineTo(512, row * 128); ctx.stroke();
  }
  bctx.fillStyle = '#b4b4b4'; bctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#180d09'; bctx.strokeStyle = '#242424';
  ctx.lineWidth = 2.5; bctx.lineWidth = 6;
  for (let i = 0; i < 20; i++) {
    let x = Math.random() * 512, y = Math.random() * 512;
    ctx.beginPath(); bctx.beginPath(); ctx.moveTo(x, y); bctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.5) * 90;
      ctx.lineTo(x, y); bctx.lineTo(x, y);
    }
    ctx.stroke(); bctx.stroke();
  }
  pseudoNoise(ctx, 512, 512, 2600, 0.04, 0.14, '#7d4d2f');
  pseudoNoise(bctx, 512, 512, 2400, 0.05, 0.22, '#606060');
  return {
    map: finalizeTex(c, true, 7, 4),
    bumpMap: finalizeTex(b, false, 7, 4)
  };
}

export function createWoodPlankSet() {
  const { c, ctx } = makeCanvas(512, 512);
  const { c: b, ctx: bctx } = makeCanvas(512, 512);
  const rows = 8;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const shade = 40 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgb(${shade + 18}, ${shade - 4}, ${shade - 14})`;
    ctx.fillRect(0, r * rh, 512, rh);
    ctx.strokeStyle = 'rgba(18, 7, 4, 0.30)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 14; g++) {
      const gy = r * rh + Math.random() * rh;
      ctx.beginPath(); ctx.moveTo(0, gy);
      ctx.bezierCurveTo(180, gy + (Math.random() - 0.5) * 10, 340, gy + (Math.random() - 0.5) * 10, 512, gy);
      ctx.stroke();
    }
    ctx.fillStyle = '#0d0605'; ctx.fillRect(0, r * rh, 512, 4);
    bctx.fillStyle = '#c8c8c8'; bctx.fillRect(0, r * rh, 512, rh);
    bctx.fillStyle = '#181818'; bctx.fillRect(0, r * rh, 512, 6);
    const jx = Math.floor(((r * 173 + 90) % 440) + 32);
    ctx.fillRect(jx, r * rh, 4, rh);
    bctx.fillRect(jx, r * rh, 5, rh);
  }
  pseudoNoise(ctx, 512, 512, 1200, 0.03, 0.08, '#7a452d');
  return {
    map: finalizeTex(c, true, 5, 4),
    bumpMap: finalizeTex(b, false, 5, 4)
  };
}

export function createSnowSlateSet() {
  const { c, ctx } = makeCanvas(512, 512);
  const { c: b, ctx: bctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#253143';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle dark slate joints underneath wind-blown snow drifts
  ctx.strokeStyle = 'rgba(12, 18, 28, 0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, i * 128); ctx.lineTo(512, i * 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, 512); ctx.stroke();
  }
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 512; const y = Math.random() * 512;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 60 + Math.random() * 75);
    g.addColorStop(0, 'rgba(195, 214, 236, 0.56)');
    g.addColorStop(0.6, 'rgba(140, 166, 198, 0.24)');
    g.addColorStop(1, 'rgba(38, 52, 72, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 120, 0, Math.PI * 2); ctx.fill();
  }
  bctx.fillStyle = '#a0a0a0'; bctx.fillRect(0, 0, 512, 512);
  pseudoNoise(ctx, 512, 512, 2200, 0.03, 0.10, '#e8f4ff');
  pseudoNoise(bctx, 512, 512, 2400, 0.06, 0.26, '#ffffff');
  return {
    map: finalizeTex(c, true, 6, 4),
    bumpMap: finalizeTex(b, false, 6, 4)
  };
}

export function createMetalBump() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#888888'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const y = Math.random() * 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1 + Math.random() * 1.6;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  pseudoNoise(ctx, 256, 256, 700, 0.04, 0.15, '#b0b0b0');
  return finalizeTex(c, false, 2, 2);
}

/* Additive radiant starburst flare texture for exact Shadow Fight 4 hit sparks! */
export function createStarFlareTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.translate(128, 128);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 120);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,232,165,0.92)');
  g.addColorStop(0.45, 'rgba(255,168,62,0.34)');
  g.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 6);
    const len = i % 2 === 0 ? 118 : 68;
    const w = i % 2 === 0 ? 5.0 : 2.6;
    const sg = ctx.createLinearGradient(0, 0, len, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0.95)');
    sg.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, -w); ctx.lineTo(len, 0); ctx.lineTo(0, w);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftGlowTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Feathered curved weapon slash ribbon texture (replaces chunky flat RingGeometry!) */
export function createSlashArcTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  const cx = 256, cy = 256;
  // Draw tapered multi-streak crescent fading cleanly from sharp bright tip to wispy tail
  const steps = 90;
  const startA = -1.18;
  const endA = 0.85;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1); // 0 = faint tail, 1 = blazing sharp leading edge
    const a0 = startA + (endA - startA) * (i / steps);
    const a1 = startA + (endA - startA) * ((i + 1.35) / steps);
    const thick = (Math.sin(t * Math.PI * 0.92) * 0.78 + t * 0.22) * 44;
    const outerR = 216;
    const innerR = outerR - thick;
    const alpha = Math.pow(t, 1.8) * (1 - Math.max(0, (t - 0.92) / 0.08) * 0.55);

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, a0, a1);
    ctx.arc(cx, cy, innerR, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(3)})`;
    ctx.fill();

    // Crisp luminous outer blade edge streak
    ctx.beginPath();
    ctx.arc(cx, cy, outerR + 3, a0, a1);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(Math.pow(t, 1.35) * 0.98).toFixed(3)})`;
    ctx.lineWidth = 4 + t * 5;
    ctx.stroke();

    // Trailing wispy speed lines
    if (i % 2 === 0 && t > 0.15) {
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - thick * 0.55, a0, a1);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Soft feathered radial shockwave ring texture (replaces thick macaroni TorusGeometry!) */
export function createShockRingTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 56, 128, 128, 126);
  g.addColorStop(0.0, 'rgba(255,255,255,0)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(0.70, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.84, 'rgba(255,255,255,0.96)');
  g.addColorStop(0.92, 'rgba(255,255,255,0.38)');
  g.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Soft feathered vertical energy pillar fade (top & edges blend smoothly) */
export function createPillarTexture() {
  const { c, ctx } = makeCanvas(128, 256);
  const h = ctx.createLinearGradient(0, 0, 128, 0);
  h.addColorStop(0.0, 'rgba(255,255,255,0)');
  h.addColorStop(0.25, 'rgba(255,255,255,0.42)');
  h.addColorStop(0.5, 'rgba(255,255,255,0.98)');
  h.addColorStop(0.75, 'rgba(255,255,255,0.42)');
  h.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = h;
  ctx.fillRect(0, 0, 128, 256);
  // Subtle vertical streaks
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(24 + Math.random() * 80, 0, 2 + Math.random() * 4, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Grounded radial contact shadow blob directly beneath warriors' feet */
export function createContactShadowTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.80, 'rgba(0,0,0,0.10)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
