/* Chhāyā Yuddh — Phaser 4.3 WebGL Arena Scene (AAA Painted Arenas + Living Articulated 2.5D Fighters + VFX) */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  const C = CY.CFG;

  function hexToInt(hex, fallback) {
    if (!hex || hex[0] !== '#') return fallback !== undefined ? fallback : 0xffffff;
    return parseInt(hex.slice(1), 16);
  }

  class BootScene extends Phaser.Scene {
    constructor() { super('boot'); }

    preload() {
      CY.ARENAS.forEach((a) => {
        this.load.image(`arena_${a.id}`, `assets/arenas/${a.id}.jpg`);
      });
    }

    create() {
      this._generateVfxTextures();
      this.scene.start('arena');
    }

    _generateVfxTextures() {
      const g = this.make.graphics({ x: 0, y: 0, add: false });

      const glowCanvas = this.textures.createCanvas('fx_glow', 128, 128);
      const gc = glowCanvas.context;
      const grd = gc.createRadialGradient(64, 64, 2, 64, 64, 62);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.28, 'rgba(255,255,255,0.72)');
      grd.addColorStop(0.62, 'rgba(255,255,255,0.18)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      gc.fillStyle = grd; gc.fillRect(0, 0, 128, 128);
      glowCanvas.refresh();

      g.clear();
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(0, 8, 28, 2, 42, 8);
      g.fillTriangle(0, 8, 28, 14, 42, 8);
      g.generateTexture('fx_spark', 44, 16);

      const dCanvas = this.textures.createCanvas('fx_dust', 64, 64);
      const dc = dCanvas.context;
      const dg = dc.createRadialGradient(32, 32, 4, 32, 32, 30);
      dg.addColorStop(0, 'rgba(235,215,185,0.75)');
      dg.addColorStop(0.6, 'rgba(205,185,155,0.25)');
      dg.addColorStop(1, 'rgba(200,180,150,0)');
      dc.fillStyle = dg; dc.fillRect(0, 0, 64, 64);
      dCanvas.refresh();

      const slCanvas = this.textures.createCanvas('fx_slash', 240, 240);
      const sl = slCanvas.context;
      sl.save(); sl.translate(106, 120);
      sl.strokeStyle = 'rgba(255,255,255,0.95)';
      sl.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        sl.lineWidth = (22 - i * 3.1);
        sl.globalAlpha = 0.25 + (5 - i) * 0.14;
        sl.beginPath(); sl.arc(0, 0, 92 - i * 2.2, -1.05, 0.92); sl.stroke();
      }
      sl.restore();
      slCanvas.refresh();

      const arCanvas = this.textures.createCanvas('fx_arrow', 120, 28);
      const ac = arCanvas.context;
      ac.fillStyle = 'rgba(255,255,255,0.96)';
      ac.fillRect(8, 12, 82, 4);
      ac.beginPath();
      ac.moveTo(116, 14); ac.lineTo(84, 3); ac.lineTo(92, 14); ac.lineTo(84, 25);
      ac.closePath(); ac.fill();
      ac.beginPath();
      ac.moveTo(8, 14); ac.lineTo(0, 6); ac.lineTo(18, 14); ac.lineTo(0, 22);
      ac.closePath(); ac.fill();
      arCanvas.refresh();

      const chCanvas = this.textures.createCanvas('fx_chakram', 128, 128);
      const cc = chCanvas.context;
      cc.translate(64, 64);
      cc.strokeStyle = '#ffffff'; cc.lineWidth = 10;
      cc.beginPath(); cc.arc(0, 0, 44, 0, Math.PI * 2); cc.stroke();
      cc.lineWidth = 3;
      cc.beginPath(); cc.arc(0, 0, 31, 0, Math.PI * 2); cc.stroke();
      cc.fillStyle = '#ffffff';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        cc.beginPath();
        cc.moveTo(Math.cos(a - 0.14) * 44, Math.sin(a - 0.14) * 44);
        cc.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
        cc.lineTo(Math.cos(a + 0.14) * 44, Math.sin(a + 0.14) * 44);
        cc.closePath(); cc.fill();
      }
      chCanvas.refresh();

      const rgCanvas = this.textures.createCanvas('fx_ring', 256, 256);
      const rc = rgCanvas.context;
      rc.strokeStyle = '#ffffff'; rc.lineWidth = 14;
      rc.beginPath(); rc.arc(128, 128, 108, 0, Math.PI * 2); rc.stroke();
      rc.lineWidth = 4; rc.globalAlpha = 0.65;
      rc.beginPath(); rc.arc(128, 128, 88, 0, Math.PI * 2); rc.stroke();
      rgCanvas.refresh();

      const plCanvas = this.textures.createCanvas('fx_pillar', 192, 640);
      const pc = plCanvas.context;
      const pg = pc.createLinearGradient(0, 0, 192, 0);
      pg.addColorStop(0, 'rgba(255,255,255,0)');
      pg.addColorStop(0.28, 'rgba(255,255,255,0.45)');
      pg.addColorStop(0.5, 'rgba(255,255,255,1)');
      pg.addColorStop(0.72, 'rgba(255,255,255,0.45)');
      pg.addColorStop(1, 'rgba(255,255,255,0)');
      pc.fillStyle = pg; pc.fillRect(0, 0, 192, 640);
      plCanvas.refresh();

      g.destroy();
    }
  }

  class ArenaScene extends Phaser.Scene {
    constructor() {
      super('arena');
      this.viewW = 1280;
      this.viewH = 720;
    }

    create() {
      this.engine = CY.engine;
      this.viewW = this.scale.width;
      this.viewH = this.scale.height;

      // 1. Painted 16:9 mythological arena background
      this.bgImg = this.add.image(this.viewW * 0.5, this.viewH * 0.5, `arena_${this.engine.arena.id}`).setDepth(0);

      // 2. Eclipse darkening overlay for Chhāyā Form / Shadow Astras
      this.eclipseRect = this.add.rectangle(0, 0, this.viewW, this.viewH, 0x050819, 0)
        .setOrigin(0, 0).setDepth(5);

      // 3. Dedicated high-DPI CanvasTexture rendering ALL articulated shaded fighters + live mirrored floor reflections!
      this.fighterTex = this.textures.createCanvas('articulated_fighters', Math.round(this.viewW), Math.round(this.viewH));
      this.fighterImg = this.add.image(0, 0, 'articulated_fighters').setOrigin(0, 0).setDepth(12);

      // 4. World container synced to camera zoom + shake for WebGL VFX, projectiles, particles & callouts
      this.world = this.add.container(this.viewW * 0.5, this.viewH * C.GROUND_SCREEN_RATIO).setDepth(20);

      // Phaser Arcade Physics proxies (floor collision & velocity sync)
      this.physics.world.setBounds(-C.STAGE_RIGHT, -620, C.STAGE_WIDTH, 620);
      this.groundBody = this.physics.add.staticImage(0, 14, 'fx_glow').setVisible(false);
      this.groundBody.setDisplaySize(1400, 28);
      this.groundBody.refreshBody();
      this.p1Proxy = this.physics.add.sprite(-210, -80, 'fx_glow').setVisible(false);
      this.p1Proxy.body.setAllowGravity(false).setSize(58, 165);
      this.p2Proxy = this.physics.add.sprite(210, -80, 'fx_glow').setVisible(false);
      this.p2Proxy.body.setAllowGravity(false).setSize(58, 165);
      this.physics.add.collider(this.p1Proxy, this.groundBody);
      this.physics.add.collider(this.p2Proxy, this.groundBody);

      this.vfxGfx = this.add.graphics();
      this.world.add(this.vfxGfx);

      // Projectile pool
      this.projPool = [];

      // Particle emitters (sparks, dust, shadow energy, ambient arena particles)
      this.sparkEmitter = this.add.particles(0, 0, 'fx_spark', {
        lifespan: { min: 180, max: 360 },
        speed: { min: 180, max: 560 },
        scale: { start: 0.78, end: 0 },
        alpha: { start: 1, end: 0 },
        gravityY: 680,
        rotate: { onEmit: (p) => Math.atan2(p.velocityY, p.velocityX) * (180 / Math.PI) },
        blendMode: 'ADD',
        emitting: false
      });
      this.world.add(this.sparkEmitter);

      this.dustEmitter = this.add.particles(0, 0, 'fx_dust', {
        lifespan: { min: 320, max: 560 },
        speedX: { min: -140, max: 140 },
        speedY: { min: -120, max: -25 },
        scale: { start: 0.45, end: 1.3 },
        alpha: { start: 0.52, end: 0 },
        emitting: false
      });
      this.world.add(this.dustEmitter);

      this.shadowEmitter = this.add.particles(0, 0, 'fx_glow', {
        lifespan: { min: 340, max: 620 },
        speedX: { min: -75, max: 75 },
        speedY: { min: -240, max: -80 },
        scale: { start: 0.34, end: 0 },
        alpha: { start: 0.78, end: 0 },
        blendMode: 'ADD',
        tint: [0x3d8eff, 0x8fd6ff, 0x2264e8],
        emitting: false
      });
      this.world.add(this.shadowEmitter);

      this.ambientEmitter = this.add.particles(0, 0, 'fx_glow', {
        x: { min: 0, max: this.viewW },
        y: { min: 0, max: this.viewH },
        lifespan: 4200,
        speedX: { min: -24, max: 28 },
        speedY: { min: -42, max: -14 },
        scale: { start: 0.14, end: 0.04 },
        alpha: { start: 0.0, end: 0.55 },
        blendMode: 'ADD',
        quantity: 1,
        frequency: 170
      }).setDepth(24);

      this.flashRect = this.add.rectangle(0, 0, this.viewW, this.viewH, 0xffffff, 0)
        .setOrigin(0, 0).setDepth(40).setBlendMode(Phaser.BlendModes.ADD);

      this._bindEngineVfxEvents();
      this._applyArenaVisuals(this.engine.arena.id);
      this.scale.on('resize', (sz) => this._onResize(sz));
      this._onResize({ width: this.viewW, height: this.viewH });

      CY.phaserScene = this;
      this._fixedAcc = 0;
      this._lastArenaId = this.engine.arena.id;
      this._lastSwingObj = [null, null];
      this._lastStepDust = [0, 0];
    }

    _onResize(sz) {
      this.viewW = Math.max(1, sz.width);
      this.viewH = Math.max(1, sz.height);
      this._fitBg();
      this.eclipseRect.setSize(this.viewW, this.viewH);
      this.flashRect.setSize(this.viewW, this.viewH);
      this.ambientEmitter.setEmitZone({ source: new Phaser.Geom.Rectangle(0, 0, this.viewW, this.viewH * 0.88) });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(this.viewW * dpr));
      const ch = Math.max(1, Math.round(this.viewH * dpr));
      if (this.fighterTex.canvas.width !== cw || this.fighterTex.canvas.height !== ch) {
        this.fighterTex.setSize(cw, ch);
        this.fighterImg.setDisplaySize(this.viewW, this.viewH);
      }
      this._dpr = dpr;
    }

    _fitBg() {
      const key = `arena_${this.engine.arena.id}`;
      if (!this.textures.exists(key)) return;
      this.bgImg.setTexture(key);
      const tex = this.textures.get(key).getSourceImage();
      const s = Math.max((this.viewW * 1.12) / tex.width, (this.viewH * 1.08) / tex.height);
      this.bgImg.setScale(s);
    }

    _applyArenaVisuals(id) {
      this._lastArenaId = id;
      this._fitBg();
      const tintMap = { kurukshetra: 0xffaa4d, kishkindha: 0x9ef78a, swarga: 0xffc0b8, kailash: 0xc2eaff };
      this.ambientEmitter.setParticleTint(tintMap[id] || 0xffcc88);
      if (id === 'kailash') {
        this.ambientEmitter.speedY = { min: 40, max: 110 };
        this.ambientEmitter.speedX = { min: -70, max: -25 };
      } else if (id === 'swarga') {
        this.ambientEmitter.speedY = { min: 14, max: 38 };
        this.ambientEmitter.speedX = { min: 14, max: 34 };
      } else {
        this.ambientEmitter.speedY = { min: -44, max: -12 };
        this.ambientEmitter.speedX = { min: -20, max: 24 };
      }
    }

    _bindEngineVfxEvents() {
      const off = [];
      off.push(CY.events.on('vfx_hit', (ev) => {
        const count = CY.settings.reduceMotion ? 6 : (ev.crit ? 26 : 14);
        this.sparkEmitter.setParticleTint(hexToInt(ev.color, 0xffd577));
        this.sparkEmitter.explode(count, ev.x, ev.y);
        if (ev.crit || ev.heavy) {
          this._spawnRing(ev.x, ev.y, hexToInt(ev.color, 0xffe88a), ev.crit ? 145 : 95, 0.34);
        }
      }));
      off.push(CY.events.on('vfx_parry', (ev) => {
        this.sparkEmitter.setParticleTint(0xffe88a);
        this.sparkEmitter.explode(30, ev.x, ev.y);
        this._spawnRing(ev.x, ev.y, 0xffe88a, 150, 0.42);
      }));
      off.push(CY.events.on('vfx_dust', (ev) => {
        if (!CY.settings.reduceMotion) this.dustEmitter.explode(ev.count || 7, ev.x, ev.y);
      }));
      off.push(CY.events.on('vfx_ring', (ev) => {
        this._spawnRing(ev.x, ev.y, hexToInt(ev.color, 0x4da8ff), ev.radius || 140, 0.42);
      }));
      off.push(CY.events.on('vfx_flash', (ev) => {
        if (CY.settings.reduceFlash) return;
        this.flashRect.setFillStyle(hexToInt(ev.color, 0xffffff), 1);
        this.flashRect.setAlpha(Math.min(0.28, ev.alpha || 0.22));
      }));
      off.push(CY.events.on('vfx_callout', (ev) => {
        this._spawnCallout(ev.x, ev.y, ev.text, ev.color || '#ffe88a');
      }));
      off.push(CY.events.on('vfx_astra', (ev) => this._spawnAstraEffect(ev)));
      this.events.once('shutdown', () => off.forEach((u) => u()));
    }

    _spawnRing(x, y, colorInt, maxR, dur) {
      const r = this.add.image(x, y, 'fx_ring')
        .setTint(colorInt).setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.18).setAlpha(0.95);
      this.world.add(r);
      this.tweens.add({ targets: r, scale: maxR / 108, alpha: 0, duration: dur * 1000, ease: 'Cubic.easeOut', onComplete: () => r.destroy() });
    }

    _spawnSlash(x, y, facing, colorHex, scale, angleDeg) {
      if (CY.settings.reduceMotion) return;
      const s = this.add.image(x, y, 'fx_slash')
        .setTint(hexToInt(colorHex, 0xffe49e))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setFlipX(facing < 0)
        .setScale(scale * 0.8)
        .setRotation(Phaser.Math.DegToRad((angleDeg || 0) * facing))
        .setAlpha(0.9);
      this.world.add(s);
      this.tweens.add({
        targets: s, scale: scale * 1.15, alpha: 0, rotation: s.rotation + facing * 0.42,
        duration: 190, ease: 'Cubic.easeOut', onComplete: () => s.destroy()
      });
    }

    _spawnCallout(x, y, text, color) {
      const t = this.add.text(x, y, text, {
        fontFamily: '"Cinzel", Georgia, serif', fontSize: '26px', fontStyle: 'bold',
        color, stroke: '#000000', strokeThickness: 6
      }).setOrigin(0.5);
      this.world.add(t);
      this.tweens.add({
        targets: t, y: y - 54, alpha: 0, scale: { from: 0.78, to: 1.14 },
        duration: 850, ease: 'Back.easeOut', onComplete: () => t.destroy()
      });
    }

    _spawnAstraEffect(ev) {
      const col = hexToInt(ev.color, 0x4da8ff);
      if (ev.type === 'beam') {
        const b = this.add.image(ev.x + ev.dir * 460, ev.y, 'fx_pillar').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setRotation(Math.PI * 0.5).setDisplaySize(130, 960).setAlpha(0.96);
        const core = this.add.image(ev.x + ev.dir * 460, ev.y, 'fx_pillar').setTint(0xffffff).setBlendMode(Phaser.BlendModes.ADD).setRotation(Math.PI * 0.5).setDisplaySize(52, 960).setAlpha(1);
        this.world.add([b, core]);
        this.tweens.add({ targets: [b, core], scaleX: 0.08, alpha: 0, duration: 500, ease: 'Cubic.easeOut', onComplete: () => { b.destroy(); core.destroy(); } });
      } else if (ev.type === 'pillar') {
        const p = this.add.image(ev.x, -330, 'fx_pillar').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(220, 760).setAlpha(0.96);
        const core = this.add.image(ev.x, -330, 'fx_pillar').setTint(0xffffff).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(86, 760).setAlpha(1);
        this.world.add([p, core]);
        this.tweens.add({ targets: [p, core], scaleX: 0.1, alpha: 0, duration: 540, ease: 'Cubic.easeOut', onComplete: () => { p.destroy(); core.destroy(); } });
        this._spawnRing(ev.x, -8, col, 190, 0.48);
      } else if (ev.type === 'shockwave') {
        this._spawnRing(ev.x, -12, col, 340, 0.54);
        this.dustEmitter.explode(22, ev.x, -4);
      } else if (ev.type === 'slashLine') {
        const len = Math.hypot(ev.x2 - ev.x1, ev.y2 - ev.y1);
        const sl = this.add.image((ev.x1 + ev.x2) * 0.5, (ev.y1 + ev.y2) * 0.5, 'fx_pillar')
          .setTint(col).setBlendMode(Phaser.BlendModes.ADD)
          .setRotation(Math.atan2(ev.y2 - ev.y1, ev.x2 - ev.x1) + Math.PI * 0.5)
          .setDisplaySize(54, len + 120).setAlpha(1);
        this.world.add(sl);
        this.tweens.add({ targets: sl, scaleX: 0.05, alpha: 0, duration: 460, ease: 'Cubic.easeOut', onComplete: () => sl.destroy() });
      }
    }

    update(_time, deltaMs) {
      const rawDt = Math.min(C.MAX_FRAME_DT, Math.max(0, deltaMs / 1000));
      const eng = this.engine;

      this._fixedAcc += rawDt;
      let steps = 0;
      while (this._fixedAcc >= C.FIXED_DT && steps < 4) {
        eng.step(C.FIXED_DT);
        this._fixedAcc -= C.FIXED_DT;
        steps++;
      }

      if (this._lastArenaId !== eng.arena.id) this._applyArenaVisuals(eng.arena.id);

      // Sync Arcade Physics proxies
      this.p1Proxy.setPosition(eng.p1.x, eng.p1.y - 80);
      this.p1Proxy.body.setVelocity(eng.p1.vx, eng.p1.vy);
      this.p2Proxy.setPosition(eng.p2.x, eng.p2.y - 80);
      this.p2Proxy.body.setVelocity(eng.p2.vx, eng.p2.vy);

      // Dynamic camera transform (zoom + smooth follow + title offset + real-time trauma shake)
      const baseScale = Math.min(this.viewW / 1000, this.viewH / 540);
      const scale = baseScale * eng.cam.zoom;
      const groundScreenY = this.viewH * C.GROUND_SCREEN_RATIO + eng.cam.offY;
      const titleOffsetX = (CY.ui && CY.ui.screen === 'title' && this.viewW > 760) ? this.viewW * 0.165 : 0;
      const worldX = this.viewW * 0.5 + titleOffsetX - eng.cam.x * scale + eng.cam.offX;

      this.world.setPosition(worldX, groundScreenY);
      this.world.setScale(scale);
      this.bgImg.setPosition(this.viewW * 0.5 - eng.cam.x * 0.14 + eng.cam.offX * 0.35, this.viewH * 0.5 + eng.cam.offY * 0.22);

      this.eclipseRect.setAlpha(eng.eclipse * 0.66);
      if (this.flashRect.alpha > 0) this.flashRect.setAlpha(Math.max(0, this.flashRect.alpha - rawDt * 2.4));

      // Render BOTH living articulated 3D-shaded fighters + mirrored marble/wet floor reflections!
      const dpr = this._dpr || 1;
      const cv = this.fighterTex.canvas;
      const ctx = this.fighterTex.context;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.viewW, this.viewH);

      ctx.save();
      ctx.translate(worldX, groundScreenY);
      ctx.scale(scale * 1.18, scale * 1.18);

      // Live mirrored floor reflections of the actual MOVING limbs, capes & weapons!
      if (eng.arena.id === 'swarga' || eng.arena.id === 'kailash') {
        ctx.save();
        ctx.scale(1, -0.34);
        CY.drawFighter(ctx, eng.p1, eng.time, eng.arena.rim, 0.20);
        CY.drawFighter(ctx, eng.p2, eng.time, eng.arena.rim, 0.20);
        ctx.restore();
      }

      // Draw fighters (attacker on top during attacks for clean impact overlap!)
      const drawOrder = eng.p1.state === 'attack' && eng.p2.state !== 'attack' ? [eng.p2, eng.p1] : [eng.p1, eng.p2];
      drawOrder.forEach((f) => CY.drawFighter(ctx, f, eng.time, eng.arena.rim));
      ctx.restore();
      this.fighterTex.refresh();

      // WebGL VFX triggers synced to combat frames (slash arcs, dust steps, shadow motes, hitboxes)
      const gfx = this.vfxGfx;
      gfx.clear();
      [eng.p1, eng.p2].forEach((f, idx) => {
        if (f.state === 'attack' && f.move && !f.move.isRanged && f.moveTime >= f.move.startup && this._lastSwingObj[idx] !== f.move) {
          this._lastSwingObj[idx] = f.move;
          const angMap = { light1: -10, advJab: -6, lowPoke: 48, light2: 24, light3: 8, heavy: 18, lunge: 0, sweep: 54, launcher: -58, kick: -6, airAttack: 28 };
          this._spawnSlash(
            f.x + f.facing * (f.move.reach * 0.56),
            f.y + (f.move.height === 'low' ? -40 : -118),
            f.facing, f.move.spark || f.def.glow,
            f.move.key === 'heavy' || f.move.key === 'light3' ? 1.12 : 0.85,
            angMap[f.move.key] || 0
          );
        } else if (f.state !== 'attack') {
          this._lastSwingObj[idx] = null;
        }

        if ((f.state === 'walk_f' || f.state === 'walk_b') && eng.time - this._lastStepDust[idx] > 0.24) {
          this._lastStepDust[idx] = eng.time;
          if (!CY.settings.reduceMotion) this.dustEmitter.explode(2, f.x, 0);
        }

        if ((f.shadowFormTimer > 0 || f.state === 'shadow_cast') && !CY.settings.reduceMotion && Math.random() < 0.45) {
          this.shadowEmitter.explode(1, f.x + (Math.random() - 0.5) * 90, f.y - 30 - Math.random() * 170);
        }

        // Chhāyā Astra windup energy vortex
        if (f.state === 'shadow_cast' && f.astraPhase === 0) {
          const pr = CY.clamp(f.astraTimer / Math.max(0.1, f.def.astra.windup), 0, 1);
          const r = 148 * (1 - pr * 0.5) + 24;
          gfx.lineStyle(5 + pr * 4, hexToInt(f.def.astra.color, 0x4da8ff), 0.85);
          gfx.beginPath(); gfx.arc(f.x, f.y - 120, r, eng.time * 9, eng.time * 9 + Math.PI * 1.45); gfx.strokePath();
        }

        // Training Dojo hitboxes / hurtboxes
        if (eng.showHitboxes && eng.mode === 'training') {
          const isDown = f.state === 'knockdown';
          const hw = isDown ? 72 : (f.def.bodyBuild === 'titan' ? 42 : 34);
          const htop = isDown ? 40 : (f.crouching ? 120 : 196);
          gfx.lineStyle(2.5, isDown || f.invulnTimer > 0 ? 0x99aabb : 0x3ef2ff, 0.9);
          gfx.strokeRect(f.x - hw, f.y - htop, hw * 2, htop);
          if (f.state === 'attack' && f.move && !f.move.isRanged && f.moveTime >= f.move.startup && f.moveTime <= f.move.startup + f.move.active) {
            const x1 = f.facing === 1 ? f.x + 12 : f.x - f.move.reach;
            gfx.fillStyle(0xff4155, 0.28); gfx.lineStyle(2, 0xff4b5e, 0.95);
            gfx.fillRect(x1, f.y + f.move.yMin - 24, f.move.reach - 12, f.move.yMax - f.move.yMin + 24);
            gfx.strokeRect(x1, f.y + f.move.yMin - 24, f.move.reach - 12, f.move.yMax - f.move.yMin + 24);
          }
        }
      });

      this._syncProjectiles(eng.projectiles);
      if (CY.ui) CY.ui.renderPreviews(rawDt);
    }

    _syncProjectiles(list) {
      while (this.projPool.length < list.length) {
        const s = this.add.image(0, 0, 'fx_arrow').setBlendMode(Phaser.BlendModes.ADD);
        this.world.add(s);
        this.projPool.push(s);
      }
      for (let i = 0; i < this.projPool.length; i++) {
        const s = this.projPool[i];
        if (i >= list.length) { s.setVisible(false); continue; }
        const p = list[i];
        const key = p.type === 'chakram' ? 'fx_chakram' : (p.type === 'arrow' ? 'fx_arrow' : 'fx_glow');
        if (s.texture.key !== key) s.setTexture(key);
        const dir = Math.sign(p.vx) || 1;
        s.setVisible(true)
          .setPosition(p.x, p.y - 26)
          .setFlipX(dir < 0 && p.type === 'arrow')
          .setTint(hexToInt(p.color, 0xffd080))
          .setRotation(p.type === 'chakram' ? p.spin : 0);
        if (p.type === 'chakram') s.setDisplaySize(p.radius * 2.3, p.radius * 2.3);
        else if (p.type === 'arrow') s.setDisplaySize(108, 28);
        else s.setDisplaySize(p.radius * 3.1, p.radius * 3.1);
      }
    }
  }

  CY.BootScene = BootScene;
  CY.ArenaScene = ArenaScene;
})(window.CY);
