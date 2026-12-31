/* Chhāyā Yuddh — 4 Mythological Parallax Arenas */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  const ARENAS = [
    {
      id: 'kurukshetra',
      name: 'Kurukshetra',
      sub: 'Twilight Battlefield',
      c1: '#5c1f1a',
      c2: '#140c18',
      skyTop: '#160b1d',
      skyMid: '#591e22',
      skyLow: '#c95a2b',
      floorTop: '#241418',
      floorBot: '#0d070c',
      tileLine: 'rgba(255, 165, 92, 0.14)',
      rim: '#ffbe70',
      particleColor: '#ff9d4a',
      particleMode: 'ember'
    },
    {
      id: 'kishkindha',
      name: 'Kishkindha',
      sub: 'Moonlit Banyan Cliff',
      c1: '#14444a',
      c2: '#091522',
      skyTop: '#06121d',
      skyMid: '#0e2d3a',
      skyLow: '#1d585f',
      floorTop: '#132226',
      floorBot: '#070e12',
      tileLine: 'rgba(110, 232, 224, 0.13)',
      rim: '#8cf4ec',
      particleColor: '#c8ff8c',
      particleMode: 'firefly'
    },
    {
      id: 'swarga',
      name: 'Swarga Sabha',
      sub: 'Divine Sun Court',
      c1: '#5c4220',
      c2: '#181122',
      skyTop: '#140f24',
      skyMid: '#3a2730',
      skyLow: '#9c6e38',
      floorTop: '#2d201c',
      floorBot: '#120b0d',
      tileLine: 'rgba(255, 224, 148, 0.2)',
      rim: '#ffe49e',
      particleColor: '#ff99a8',
      particleMode: 'petal'
    },
    {
      id: 'kailash',
      name: 'Kailash Peak',
      sub: 'Storm of Shadows',
      c1: '#23324f',
      c2: '#0b0e1a',
      skyTop: '#070a14',
      skyMid: '#131d36',
      skyLow: '#2b4466',
      floorTop: '#182032',
      floorBot: '#090c14',
      tileLine: 'rgba(130, 200, 255, 0.15)',
      rim: '#9be0ff',
      particleColor: '#d9f0ff',
      particleMode: 'snow'
    }
  ];

  CY.ARENAS = ARENAS;
  CY.ARENA_MAP = Object.fromEntries(ARENAS.map((a) => [a.id, a]));

  /* Ambient particle seeds per arena */
  const ambientSeeds = [];
  for (let i = 0; i < 42; i++) {
    ambientSeeds.push({
      x: (Math.sin(i * 12.9898) * 43758.5453) % 1,
      y: (Math.sin(i * 78.233) * 43758.5453) % 1,
      s: 0.5 + (i % 5) * 0.28,
      p: i * 1.37
    });
  }

  function drawSkyAndBackdrop(ctx, arena, w, h, camX, time, eclipse) {
    // 1. Rich sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.85);
    sky.addColorStop(0, arena.skyTop);
    sky.addColorStop(0.54, arena.skyMid);
    sky.addColorStop(1, arena.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5 - camX * 0.08;
    const horizonY = h * CY.CFG.GROUND_SCREEN_RATIO - h * 0.05;

    if (arena.id === 'kurukshetra') {
      // Giant burning twilight sun
      const sunY = horizonY - h * 0.24;
      const sunR = Math.min(w, h) * 0.19;
      const halo = ctx.createRadialGradient(cx, sunY, sunR * 0.2, cx, sunY, sunR * 2.5);
      halo.addColorStop(0, 'rgba(255, 224, 150, 0.92)');
      halo.addColorStop(0.32, 'rgba(255, 130, 56, 0.48)');
      halo.addColorStop(1, 'rgba(120, 28, 18, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, sunY, sunR * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd58a';
      ctx.beginPath();
      ctx.arc(cx, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Distant mountain ridge
      drawMountainLayer(ctx, w, horizonY, camX * 0.12, '#2b0f18', h * 0.14, 1.4, 2);

      // Silhouetted broken war-chariot wheels & upright spears/banners
      const px = w * 0.5 - camX * 0.26;
      ctx.fillStyle = '#18090e';
      drawWheelSilhouette(ctx, px - w * 0.28, horizonY + 8, 56, 0.22);
      drawWheelSilhouette(ctx, px + w * 0.31, horizonY + 12, 48, -0.35);

      // Fluttering battle banners
      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        const bx = px + i * 165;
        const bh = 120 + (Math.abs(i) % 2) * 38;
        ctx.strokeStyle = '#17090e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx, horizonY + 12);
        ctx.lineTo(bx + i * 3, horizonY - bh);
        ctx.stroke();

        // Banner pennant wave
        const wave = Math.sin(time * 2.8 + i * 1.3) * 11;
        ctx.fillStyle = i % 2 === 0 ? '#5c1518' : '#2a1216';
        ctx.beginPath();
        ctx.moveTo(bx + i * 3, horizonY - bh + 4);
        ctx.quadraticCurveTo(bx + 36, horizonY - bh + 18 + wave, bx + 68, horizonY - bh + 28 + wave * 1.2);
        ctx.lineTo(bx + 54, horizonY - bh + 38 + wave * 0.8);
        ctx.lineTo(bx + i * 3, horizonY - bh + 42);
        ctx.closePath();
        ctx.fill();
      }
      // Midground ruined stone ridge
      drawMountainLayer(ctx, w, horizonY + 16, camX * 0.32, '#1a0a10', h * 0.055, 2.7, 5);
    } else if (arena.id === 'kishkindha') {
      // Luminous full moon with teal mist
      const moonX = w * 0.5 - camX * 0.06;
      const moonY = horizonY - h * 0.32;
      const moonR = Math.min(w, h) * 0.14;
      const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.3, moonX, moonY, moonR * 2.8);
      halo.addColorStop(0, 'rgba(218, 255, 252, 0.92)');
      halo.addColorStop(0.28, 'rgba(84, 210, 210, 0.35)');
      halo.addColorStop(1, 'rgba(10, 40, 50, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dffaf8';
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();

      drawMountainLayer(ctx, w, horizonY, camX * 0.1, '#0b252e', h * 0.22, 1.8, 3);
      drawMountainLayer(ctx, w, horizonY + 6, camX * 0.2, '#081b22', h * 0.12, 2.6, 7);

      // Ancient carved stone temple gateway (Torana) in center-back
      const tx = w * 0.5 - camX * 0.28;
      ctx.fillStyle = '#071419';
      const gw = 270;
      const gh = 250;
      ctx.fillRect(tx - gw * 0.5 - 24, horizonY - gh, 36, gh + 20);
      ctx.fillRect(tx + gw * 0.5 - 12, horizonY - gh, 36, gh + 20);
      // Stepped arch lintel
      ctx.fillRect(tx - gw * 0.62, horizonY - gh - 18, gw * 1.24, 26);
      ctx.fillRect(tx - gw * 0.52, horizonY - gh - 42, gw * 1.04, 24);
      ctx.fillRect(tx - gw * 0.32, horizonY - gh - 64, gw * 0.64, 22);
      // Glowing cyan runes along pillars
      ctx.strokeStyle = 'rgba(100, 245, 240, 0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx - gw * 0.5 - 14, horizonY - gh + 24, 16, gh - 50);
      ctx.strokeRect(tx + gw * 0.5 - 2, horizonY - gh + 24, 16, gh - 50);

      // Warm hanging temple lanterns
      [-1, 1].forEach((side) => {
        const lx = tx + side * (gw * 0.5 + 32);
        const ly = horizonY - gh + 68 + Math.sin(time * 2.1 + side) * 4;
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 58);
        lg.addColorStop(0, 'rgba(255, 196, 100, 0.9)');
        lg.addColorStop(0.4, 'rgba(255, 110, 42, 0.32)');
        lg.addColorStop(1, 'rgba(255, 90, 20, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffcf7a';
        ctx.fillRect(lx - 7, ly - 10, 14, 20);
      });

      // Draped banyan vines
      ctx.strokeStyle = '#040e12';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const vx = ((i * 193) % (w + 180)) - 90 - camX * 0.34;
        const sway = Math.sin(time * 1.4 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(vx, 0);
        ctx.quadraticCurveTo(vx + sway, h * 0.18, vx + sway * 1.5, h * (0.28 + (i % 3) * 0.08));
        ctx.stroke();
      }
    } else if (arena.id === 'swarga') {
      // Grand Throne Hall (volumetric god-rays + giant Surya wheel relief + colonnade)
      const hallX = w * 0.5 - camX * 0.22;
      const sunY = horizonY - h * 0.34;
      const wheelR = Math.min(w, h) * 0.26;
      const glow = ctx.createRadialGradient(hallX, sunY, 10, hallX, sunY, wheelR * 2.2);
      glow.addColorStop(0, 'rgba(255, 240, 185, 0.78)');
      glow.addColorStop(0.4, 'rgba(235, 165, 68, 0.28)');
      glow.addColorStop(1, 'rgba(40, 24, 34, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(hallX, sunY, wheelR * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Rotating faint sacred Surya mandala
      ctx.save();
      ctx.translate(hallX, sunY);
      ctx.rotate(time * 0.06);
      ctx.strokeStyle = 'rgba(255, 218, 128, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, wheelR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * wheelR * 0.35, Math.sin(a) * wheelR * 0.35);
        ctx.lineTo(Math.cos(a) * wheelR, Math.sin(a) * wheelR);
        ctx.stroke();
      }
      ctx.restore();

      // Volumetric sunbeams
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = -2; i <= 2; i++) {
        const bx = hallX + i * 185;
        const beam = ctx.createLinearGradient(bx - 60, 0, bx + 110, horizonY + 80);
        beam.addColorStop(0, 'rgba(255, 226, 150, 0.11)');
        beam.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(bx - 42, 0);
        ctx.lineTo(bx + 28, 0);
        ctx.lineTo(bx + 155, horizonY + 60);
        ctx.lineTo(bx + 45, horizonY + 60);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Carved sandstone pillars
      for (let i = -4; i <= 4; i++) {
        if (i === 0) continue;
        const px = hallX + i * 175 - camX * 0.08 * (Math.abs(i) > 2 ? 1.5 : 1);
        const pw = Math.abs(i) >= 3 ? 52 : 34;
        ctx.fillStyle = Math.abs(i) >= 3 ? '#1c1218' : '#26181f';
        ctx.fillRect(px - pw * 0.5, 0, pw, horizonY + 14);
        ctx.fillStyle = 'rgba(255, 210, 128, 0.18)';
        ctx.fillRect(px - pw * 0.5, 0, 3, horizonY + 14);
        ctx.fillRect(px + pw * 0.5 - 3, 0, 3, horizonY + 14);
        // Pillar capital band
        ctx.fillStyle = '#3d2820';
        ctx.fillRect(px - pw * 0.65, horizonY - 22, pw * 1.3, 18);
      }

      // Central dais silhouette
      ctx.fillStyle = '#1b1116';
      ctx.fillRect(hallX - 180, horizonY - 24, 360, 42);
      ctx.fillRect(hallX - 120, horizonY - 46, 240, 24);
    } else if (arena.id === 'kailash') {
      // Stormy moonlit clouds + Trishul monolith silhouette
      const peakX = w * 0.5 - camX * 0.15;
      const glow = ctx.createRadialGradient(peakX, horizonY - h * 0.28, 20, peakX, horizonY - h * 0.28, Math.min(w, h) * 0.55);
      const lightning = !CY.settings.reduceFlash && Math.sin(time * 0.65) > 0.965 ? 0.24 : 0;
      glow.addColorStop(0, `rgba(155, 224, 255, ${0.32 + lightning})`);
      glow.addColorStop(0.5, `rgba(48, 92, 148, ${0.18 + lightning * 0.5})`);
      glow.addColorStop(1, 'rgba(8, 12, 24, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h * 0.85);

      drawMountainLayer(ctx, w, horizonY + 6, camX * 0.1, '#101a2e', h * 0.34, 1.3, 1.1);
      drawMountainLayer(ctx, w, horizonY + 12, camX * 0.22, '#0a1120', h * 0.18, 2.3, 4.2);

      // Towering Shiva Trishul monolith in center mist
      const mx = w * 0.5 - camX * 0.26;
      ctx.save();
      ctx.strokeStyle = '#0c1626';
      ctx.fillStyle = '#0c1626';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(mx, horizonY + 10);
      ctx.lineTo(mx, horizonY - 290);
      ctx.stroke();
      // Left & right trident prongs
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(mx - 48, horizonY - 245);
      ctx.quadraticCurveTo(mx - 54, horizonY - 195, mx, horizonY - 195);
      ctx.quadraticCurveTo(mx + 54, horizonY - 195, mx + 48, horizonY - 245);
      ctx.stroke();
      // Center spear tip
      ctx.beginPath();
      ctx.moveTo(mx, horizonY - 325);
      ctx.lineTo(mx - 12, horizonY - 270);
      ctx.lineTo(mx + 12, horizonY - 270);
      ctx.closePath();
      ctx.fill();
      // Subtle cyan aura outline
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, horizonY - 325);
      ctx.lineTo(mx, horizonY - 195);
      ctx.stroke();
      ctx.restore();
    }

    // Soft atmospheric horizon mist separating fighters from background (key Shadow Fight readability trick!)
    const mist = ctx.createLinearGradient(0, horizonY - h * 0.28, 0, horizonY + 30);
    mist.addColorStop(0, 'rgba(0,0,0,0)');
    mist.addColorStop(0.65, arena.id === 'kurukshetra' ? 'rgba(235, 118, 60, 0.22)' : arena.id === 'kishkindha' ? 'rgba(54, 195, 192, 0.18)' : arena.id === 'swarga' ? 'rgba(245, 195, 108, 0.18)' : 'rgba(120, 192, 255, 0.18)');
    mist.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - h * 0.28, w, h * 0.28 + 30);

    // Chhāyā Eclipse darkening when a Shadow Astra triggers!
    if (eclipse > 0.01) {
      ctx.fillStyle = `rgba(4, 5, 18, ${eclipse * 0.68})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawFloor(ctx, arena, w, h, camX, scale, groundScreenY, eclipse) {
    const floorGrad = ctx.createLinearGradient(0, groundScreenY - 16, 0, h);
    floorGrad.addColorStop(0, arena.floorTop);
    floorGrad.addColorStop(1, arena.floorBot);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, groundScreenY - 16, w, h - groundScreenY + 20);

    // Subtle rim horizon line
    ctx.strokeStyle = arena.rim;
    ctx.globalAlpha = eclipse > 0.1 ? 0.55 : 0.34;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundScreenY - 16);
    ctx.lineTo(w, groundScreenY - 16);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Perspective stone tile grid
    ctx.strokeStyle = arena.tileLine;
    ctx.lineWidth = 1.4;
    const vanishX = w * 0.5 - camX * 0.15;
    const vanishY = groundScreenY - h * 0.42;
    const numCols = 18;
    for (let i = -numCols; i <= numCols; i++) {
      const worldX = i * 110;
      const sx = w * 0.5 + (worldX - camX) * scale;
      ctx.beginPath();
      ctx.moveTo(vanishX + (sx - vanishX) * 0.52, groundScreenY - 16);
      ctx.lineTo(sx, h + 12);
      ctx.stroke();
    }
    const rows = [0, 22, 50, 88, 138];
    rows.forEach((ry) => {
      const y = groundScreenY - 12 + ry;
      if (y < h) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    });

    // Soft full-height vertical boundary fade + carved stone corner markers
    const leftEdge = w * 0.5 + (CY.CFG.STAGE_LEFT - camX) * scale;
    const rightEdge = w * 0.5 + (CY.CFG.STAGE_RIGHT - camX) * scale;
    if (leftEdge > 0) {
      const lg = ctx.createLinearGradient(0, 0, leftEdge + 24, 0);
      lg.addColorStop(0, 'rgba(5, 3, 10, 0.62)');
      lg.addColorStop(1, 'rgba(5, 3, 10, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, leftEdge + 24, h);
    }
    if (rightEdge < w) {
      const rg = ctx.createLinearGradient(rightEdge - 24, 0, w, 0);
      rg.addColorStop(0, 'rgba(5, 3, 10, 0)');
      rg.addColorStop(1, 'rgba(5, 3, 10, 0.62)');
      ctx.fillStyle = rg;
      ctx.fillRect(rightEdge - 24, 0, w - rightEdge + 24, h);
    }
  }

  function drawAmbientParticles(ctx, arena, w, h, time) {
    if (CY.settings.reduceMotion) return;
    ctx.save();
    const count = 30;
    for (let i = 0; i < count; i++) {
      const sd = ambientSeeds[i];
      let px, py, r, a;
      if (arena.particleMode === 'ember') {
        px = (((sd.x + 1) * w + time * 26 * sd.s + Math.sin(time + sd.p) * 28) % (w + 40)) - 20;
        py = h - (((sd.y + 1) * h + time * 48 * sd.s) % (h * 0.92));
        r = 1.6 + sd.s * 1.9;
        a = 0.35 + 0.4 * Math.abs(Math.sin(time * 2.5 + sd.p));
      } else if (arena.particleMode === 'firefly') {
        px = ((sd.x + 1) * w + Math.sin(time * 0.7 + sd.p) * 70) % w;
        py = h * 0.25 + ((sd.y + 1) * h * 0.6 + Math.cos(time * 0.9 + sd.p) * 32) % (h * 0.62);
        r = 1.8 + sd.s * 1.4;
        a = 0.25 + 0.6 * Math.pow(Math.abs(Math.sin(time * 1.8 + sd.p)), 2);
      } else if (arena.particleMode === 'petal') {
        px = (((sd.x + 1) * w + time * 30 * sd.s + Math.sin(time * 1.2 + sd.p) * 34) % (w + 60)) - 30;
        py = (((sd.y + 1) * h + time * 38 * sd.s) % (h * 0.95));
        r = 3.2 + sd.s * 1.5;
        a = 0.42;
      } else {
        px = (((sd.x + 1) * w - time * 85 * sd.s) % (w + 60) + (w + 60)) % (w + 60) - 30;
        py = (((sd.y + 1) * h + time * 95 * sd.s) % h);
        r = 1.5 + sd.s * 1.3;
        a = 0.35;
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = arena.particleColor;
      ctx.beginPath();
      if (arena.particleMode === 'petal') {
        ctx.ellipse(px, py, r * 1.4, r * 0.65, time + sd.p, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMountainLayer(ctx, w, baseY, offset, color, amp, freq, seed) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY + 120);
    const step = 42;
    for (let x = -step; x <= w + step; x += step) {
      const n = (x + offset) * 0.004 * freq;
      const y = baseY - Math.abs(Math.sin(n + seed) * 0.65 + Math.sin(n * 2.3 + seed * 1.7) * 0.35) * amp - amp * 0.15;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, baseY + 120);
    ctx.closePath();
    ctx.fill();
  }

  function drawWheelSilhouette(ctx, cx, cy, r, tilt) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.strokeStyle = '#18090e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  CY.arenas = {
    drawSkyAndBackdrop,
    drawFloor,
    drawAmbientParticles
  };
})(window.CY);

