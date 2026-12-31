/* Chhāyā Yuddh — Cinematic 2.5D Shadow-Realism Articulated Rig (2-Bone IK + Verlet Silk + Forged Weapons) */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  /* Analytical 2-Bone IK Solver (two-handed weapon grip & Gandiva bowstring draw) */
  function solve2BoneIK(sx, sy, tx, ty, l1, l2, bendDir) {
    const dx = tx - sx;
    const dy = ty - sy;
    const maxR = Math.max(1, l1 + l2 - 0.5);
    const minR = Math.max(1, Math.abs(l1 - l2) + 0.5);
    const dist = CY.clamp(Math.hypot(dx, dy) || 0.001, minR, maxR);
    const base = Math.atan2(dy, dx);
    const cosA = CY.clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
    const th1 = base + bendDir * Math.acos(cosA);
    const ex = sx + Math.cos(th1) * l1;
    const ey = sy + Math.sin(th1) * l1;
    const hx = ex + Math.cos(Math.atan2(ty - ey, tx - ex)) * l2;
    const hy = ey + Math.sin(Math.atan2(ty - ey, tx - ex)) * l2;
    return { ex, ey, hx, hy, fa: Math.atan2(hy - ey, hx - ex) };
  }

  /* Weighted Verlet cloth chain for natural silk drape */
  class ClothChain {
    constructor(count, segLen, gravity, drag) {
      this.count = count;
      this.segLen = segLen;
      this.gravity = gravity;
      this.drag = drag;
      this.pts = [];
      for (let i = 0; i < count; i++) this.pts.push({ x: 0, y: 0, ox: 0, oy: 0 });
      this.initialized = false;
    }

    reset(ax, ay) {
      for (let i = 0; i < this.count; i++) {
        this.pts[i].x = this.pts[i].ox = ax - i * 3;
        this.pts[i].y = this.pts[i].oy = ay + i * this.segLen;
      }
      this.initialized = true;
    }

    update(ax, ay, windX, windY, dt) {
      if (!this.initialized) { this.reset(ax, ay); return; }
      const d = this.drag;
      const dt2 = dt * dt;
      this.pts[0].x = ax; this.pts[0].y = ay;
      for (let i = 1; i < this.count; i++) {
        const p = this.pts[i];
        const vx = (p.x - p.ox) * d;
        const vy = (p.y - p.oy) * d;
        p.ox = p.x; p.oy = p.y;
        p.x += vx + windX * dt2;
        p.y += vy + (this.gravity + windY) * dt2;
      }
      for (let iter = 0; iter < 5; iter++) {
        this.pts[0].x = ax; this.pts[0].y = ay;
        for (let i = 0; i < this.count - 1; i++) {
          const a = this.pts[i]; const b = this.pts[i + 1];
          const dx = b.x - a.x; const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.0001;
          const diff = (dist - this.segLen) / dist;
          if (i === 0) { b.x -= dx * diff; b.y -= dy * diff; }
          else {
            a.x += dx * diff * 0.4; a.y += dy * diff * 0.4;
            b.x -= dx * diff * 0.6; b.y -= dy * diff * 0.6;
          }
        }
      }
    }
  }

  CY.createVisualRig = function (def) {
    return {
      cape: new ClothChain(8, def.cape === 'royal' ? 15.5 : 13, 980, 0.87),
      dhotiL: new ClothChain(5, 11, 1100, 0.86),
      hair: new ClothChain(4, 6.5, 1600, 0.80),
      tail: def.tail ? new ClothChain(7, 11, 120, 0.87) : null,
      plumeA: def.plumes ? new ClothChain(7, 12.5, -140, 0.88) : null,
      plumeB: def.plumes ? new ClothChain(6, 11, -90, 0.88) : null,
      pose: CY.clonePose(CY.POSES.idle),
      trail: [],
      afterimages: []
    };
  };

  function getDims(build) {
    if (build === 'titan') {
      return { torso: 57, hipW: 16.5, chestW: 27, waistW: 15, uArm: 34, fArm: 31, armW: 15, thigh: 45, calf: 44, legW: 18, headR: 13, scale: 1.09 };
    }
    if (build === 'muscular') {
      return { torso: 55, hipW: 14.5, chestW: 24, waistW: 13.5, uArm: 33, fArm: 30, armW: 13.5, thigh: 44, calf: 43, legW: 16, headR: 12.6, scale: 1.04 };
    }
    if (build === 'lithe') {
      return { torso: 51, hipW: 11.5, chestW: 18.5, waistW: 10.5, uArm: 30, fArm: 27.5, armW: 10.4, thigh: 43, calf: 42, legW: 12.4, headR: 12, scale: 0.98 };
    }
    return { torso: 53, hipW: 13, chestW: 21, waistW: 11.5, uArm: 32, fArm: 29, armW: 11.8, thigh: 44, calf: 43, legW: 14.2, headR: 12.4, scale: 1.02 };
  }

  function getWeaponLength(type) {
    switch (type) {
      case 'staff': return 132;
      case 'spear': return 126;
      case 'ironGada': return 96;
      case 'gada': return 92;
      case 'bow': return 62;
      case 'khanda': return 84;
      case 'talwar': return 82;
      case 'vajraFists': return 24;
      default: return 78;
    }
  }

  function computeJoints(fx, fy, facing, pose, def, snapGround) {
    const d = getDims(def.bodyBuild);
    const s = d.scale;

    const legSolve = (hipX, hipY, thA, knA, hipOff) => {
      const hx0 = hipX + hipOff * facing;
      const kx = hx0 + Math.sin(thA) * d.thigh * s * facing;
      const ky = hipY + Math.cos(thA) * d.thigh * s;
      const shinA = thA - knA;
      const ax = kx + Math.sin(shinA) * d.calf * s * facing;
      const ay = ky + Math.cos(shinA) * d.calf * s;
      return { hx0, kx, ky, ax, ay, shinA, thA };
    };

    const px = fx + (pose.hipX || 0) * facing;
    let hipY = fy + pose.hipY * s;
    let fLeg = legSolve(px, hipY, pose.thF, pose.knF, 5.5);
    let bLeg = legSolve(px, hipY, pose.thB, pose.knB, -5.5);

    if (snapGround) {
      const lowestFoot = Math.max(fLeg.ay, bLeg.ay);
      hipY += (fy - 5 - lowestFoot);
      fLeg = legSolve(px, hipY, pose.thF, pose.knF, 5.5);
      bLeg = legSolve(px, hipY, pose.thB, pose.knB, -5.5);
    }

    const torsoAng = -Math.PI * 0.5 + pose.torsoLean;
    const shX = px + Math.cos(torsoAng) * d.torso * s * facing;
    const shY = hipY + Math.sin(torsoAng) * d.torso * s;
    const neckX = shX + Math.cos(torsoAng) * 9 * s * facing;
    const neckY = shY + Math.sin(torsoAng) * 9 * s;
    const headAng = torsoAng + pose.headTilt;
    const headX = shX + Math.cos(headAng) * 23 * s * facing;
    const headY = shY + Math.sin(headAng) * 23 * s;

    const armFK = (shA, elA, off) => {
      const sx = shX + off * facing;
      const ex = sx + Math.cos(shA) * d.uArm * s * facing;
      const ey = shY + Math.sin(shA) * d.uArm * s;
      const fa = shA + elA;
      const hx = ex + Math.cos(fa) * d.fArm * s * facing;
      const hy = ey + Math.sin(fa) * d.fArm * s;
      return { sx, sy: shY, ex, ey, hx, hy, fa };
    };

    const fArm = armFK(pose.shF, pose.elF, 4);
    let bArm = armFK(pose.shB, pose.elB, -6);

    const wAng = fArm.fa + pose.weapAng;
    const wReach = getWeaponLength(def.weaponType) + (pose.weapReach || 0);
    const wtX = fArm.hx + Math.cos(wAng) * wReach * facing;
    const wtY = fArm.hy + Math.sin(wAng) * wReach;

    const twoHand = pose.twoHand || 0;
    const supportsTwoHand = def.weaponType === 'gada' || def.weaponType === 'ironGada' || def.weaponType === 'spear' || def.weaponType === 'staff';
    if (supportsTwoHand && twoHand > 0.25 && !def.dualWield) {
      const gripDist = def.weaponType === 'spear' ? -24 : (def.weaponType === 'staff' ? -26 : -14);
      const gx = fArm.hx + Math.cos(wAng) * gripDist * facing;
      const gy = fArm.hy + Math.sin(wAng) * gripDist;
      const ik = solve2BoneIK(bArm.sx, bArm.sy, gx, gy, d.uArm * s, d.fArm * s, -facing);
      bArm = {
        sx: bArm.sx, sy: bArm.sy,
        ex: CY.lerp(bArm.ex, ik.ex, twoHand), ey: CY.lerp(bArm.ey, ik.ey, twoHand),
        hx: CY.lerp(bArm.hx, ik.hx, twoHand), hy: CY.lerp(bArm.hy, ik.hy, twoHand),
        fa: ik.fa
      };
    } else if (def.weaponType === 'bow' && (pose.bowDraw || 0) > 0.15) {
      const pull = pose.bowDraw * 34;
      const gx = fArm.hx - facing * (12 + pull);
      const gy = fArm.hy - 2;
      const ik = solve2BoneIK(bArm.sx, bArm.sy, gx, gy, d.uArm * s, d.fArm * s, -facing);
      bArm = { sx: bArm.sx, sy: bArm.sy, ex: ik.ex, ey: ik.ey, hx: ik.hx, hy: ik.hy, fa: ik.fa };
    }

    return { d, s, hipX: px, hipY, shX, shY, neckX, neckY, headX, headY, torsoAng, headAng, fArm, bArm, fLeg, bLeg, wAng, wtX, wtY };
  }

  CY.updateRigVisuals = function (fighter, dt, time) {
    const rig = fighter.rig;
    const isGrounded = fighter.y >= -2 && fighter.state !== 'launched' && fighter.state !== 'knockdown' && fighter.state !== 'defeat';
    const j = computeJoints(fighter.x, fighter.y, fighter.facing, rig.pose, fighter.def, isGrounded);
    // Natural heavy silk wind (drapes downward during idle, billows dynamically on motion!)
    const windX = -fighter.vx * 1.9 - fighter.facing * (48 + Math.sin(time * 2.5 + fighter.slot) * 32);
    const windY = Math.cos(time * 2.1 + fighter.slot) * 28 - fighter.vy * 0.3;

    rig.cape.update(j.shX - fighter.facing * 9, j.shY + 4, windX, windY, dt);
    rig.dhotiL.update(j.hipX - fighter.facing * 5, j.hipY + 8, windX * 0.55, 65, dt);
    rig.hair.update(j.headX - fighter.facing * 8, j.headY - 2, windX * 0.22, 160, dt);
    if (rig.tail) {
      rig.tail.update(j.hipX - fighter.facing * 12, j.hipY + 2, -fighter.facing * 185 - fighter.vx * 1.7, -90 + Math.sin(time * 4.8) * 110, dt);
    }
    if (rig.plumeA) {
      rig.plumeA.update(j.headX - fighter.facing * 4, j.headY - 12, windX * 1.25 - fighter.facing * 60, -135, dt);
      rig.plumeB.update(j.headX - fighter.facing * 6, j.headY - 10, windX * 1.0 - fighter.facing * 40, -105, dt);
    }

    const isSwinging = fighter.state === 'attack' || fighter.state === 'shadow_cast';
    if (isSwinging && !CY.settings.reduceMotion) {
      rig.trail.push({ bx: j.fArm.hx, by: j.fArm.hy, tx: j.wtX, ty: j.wtY, life: 0.19 });
      if (rig.trail.length > 10) rig.trail.shift();
    }
    for (let i = rig.trail.length - 1; i >= 0; i--) {
      rig.trail[i].life -= dt;
      if (rig.trail[i].life <= 0) rig.trail.splice(i, 1);
    }

    if ((fighter.shadowFormTimer > 0 || fighter.state === 'dash_f' || fighter.state === 'roll' || fighter.state === 'shadow_cast' || (fighter.state === 'attack' && fighter.move && fighter.move.key === 'lunge')) && !CY.settings.reduceMotion) {
      rig._ghostAcc = (rig._ghostAcc || 0) + dt;
      if (rig._ghostAcc >= 0.044) {
        rig._ghostAcc = 0;
        rig.afterimages.push({ x: fighter.x, y: fighter.y, facing: fighter.facing, pose: CY.clonePose(rig.pose), life: 0.24 });
        if (rig.afterimages.length > 5) rig.afterimages.shift();
      }
    }
    for (let i = rig.afterimages.length - 1; i >= 0; i--) {
      rig.afterimages[i].life -= dt;
      if (rig.afterimages[i].life <= 0) rig.afterimages.splice(i, 1);
    }
  };

  /* Seamless muscular tapered segment (zero internal joint seams!) */
  function fillMuscle(ctx, x1, y1, x2, y2, w1, w2, fill, pad) {
    const dx = x2 - x1; const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len; const ny = dx / len;
    const r1 = w1 * 0.5 + pad; const r2 = w2 * 0.5 + pad;
    const midX = (x1 + x2) * 0.5; const midY = (y1 + y2) * 0.5;
    const bulge = Math.max(r1, r2) * 1.1;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x1, y1, r1, 0, Math.PI * 2);
    ctx.arc(x2, y2, r2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.quadraticCurveTo(midX + nx * bulge, midY + ny * bulge, x2 + nx * r2, y2 + ny * r2);
    ctx.lineTo(x2 - nx * r2, y2 - ny * r2);
    ctx.quadraticCurveTo(midX - nx * bulge, midY - ny * bulge, x1 - nx * r1, y1 - ny * r1);
    ctx.closePath();
    ctx.fill();
  }

  function fillTorsoShape(ctx, j, facing, fill, pad) {
    const d = j.d;
    const tx = -Math.sin(j.torsoAng) * facing;
    const midX = (j.hipX + j.shX) * 0.5;
    const midY = (j.hipY + j.shY) * 0.5;
    ctx.fillStyle = fill;
    // Neck + sculpted V-taper torso
    ctx.beginPath();
    ctx.moveTo(j.shX - tx * 6 - pad, j.shY);
    ctx.lineTo(j.neckX - tx * 5 - pad, j.neckY - 6 - pad);
    ctx.lineTo(j.neckX + tx * 5 + pad, j.neckY - 6 - pad);
    ctx.lineTo(j.shX + tx * 6 + pad, j.shY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(j.hipX - tx * (d.hipW + pad), j.hipY + 8 + pad);
    ctx.quadraticCurveTo(midX - tx * (d.waistW + pad), midY + 4, j.shX - tx * (d.chestW + pad), j.shY - 2 - pad);
    ctx.quadraticCurveTo(j.shX, j.shY - 12 - pad, j.shX + tx * (d.chestW + pad), j.shY - 2 - pad);
    ctx.quadraticCurveTo(midX + tx * (d.waistW + pad), midY + 4, j.hipX + tx * (d.hipW + pad), j.hipY + 8 + pad);
    ctx.closePath();
    ctx.fill();
    // Pleated warrior dhoti / hip armor silhouette
    ctx.beginPath();
    ctx.moveTo(j.hipX - tx * (d.hipW + 2 + pad), j.hipY - 2);
    ctx.lineTo(j.hipX - tx * (d.hipW + 9 + pad), j.hipY + 26 + pad);
    ctx.lineTo(j.hipX, j.hipY + 37 + pad);
    ctx.lineTo(j.hipX + tx * (d.hipW + 9 + pad), j.hipY + 25 + pad);
    ctx.lineTo(j.hipX + tx * (d.hipW + 2 + pad), j.hipY - 2);
    ctx.closePath();
    ctx.fill();
  }

  function fillFoot(ctx, ax, ay, facing, fill, pad) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(ax - facing * (6 + pad), ay - 4 - pad * 0.6);
    ctx.lineTo(ax + facing * (9 + pad), ay - 4 - pad * 0.6);
    ctx.quadraticCurveTo(ax + facing * (19 + pad), ay - 2, ax + facing * (18 + pad), ay + 4 + pad * 0.6);
    ctx.lineTo(ax - facing * (6 + pad), ay + 4 + pad * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  function fillHeadProfile(ctx, j, facing, fill, pad) {
    ctx.save();
    ctx.translate(j.headX, j.headY);
    ctx.scale(facing, 1);
    ctx.rotate(j.headAng + Math.PI * 0.5);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-10 - pad, -10 - pad);
    ctx.quadraticCurveTo(5, -15 - pad, 11 + pad, -5);
    ctx.lineTo(13 + pad, 1);     // subtle sculpted brow/nose bridge
    ctx.lineTo(11.5 + pad, 3.5);
    ctx.lineTo(11.5 + pad, 8 + pad); // strong jawline
    ctx.quadraticCurveTo(4, 13 + pad, -8 - pad, 10 + pad);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* Merged body pass (Pass 1 = thin atmospheric rim halo, Pass 2 = deep obsidian-shaded ink body!) */
  function paintUnifiedBody(ctx, j, facing, fill, pad) {
    const d = j.d;
    fillMuscle(ctx, j.bLeg.hx0, j.hipY, j.bLeg.kx, j.bLeg.ky, d.legW * 1.18, d.legW * 0.88, fill, pad);
    fillMuscle(ctx, j.bLeg.kx, j.bLeg.ky, j.bLeg.ax, j.bLeg.ay, d.legW * 0.86, d.legW * 0.54, fill, pad);
    fillFoot(ctx, j.bLeg.ax, j.bLeg.ay, facing, fill, pad);

    fillMuscle(ctx, j.bArm.sx, j.bArm.sy, j.bArm.ex, j.bArm.ey, d.armW * 1.1, d.armW * 0.84, fill, pad);
    fillMuscle(ctx, j.bArm.ex, j.bArm.ey, j.bArm.hx, j.bArm.hy, d.armW * 0.82, d.armW * 0.60, fill, pad);
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(j.bArm.hx, j.bArm.hy, 6 + pad, 0, Math.PI * 2); ctx.fill();

    fillTorsoShape(ctx, j, facing, fill, pad);

    fillMuscle(ctx, j.fLeg.hx0, j.hipY, j.fLeg.kx, j.fLeg.ky, d.legW * 1.2, d.legW * 0.9, fill, pad);
    fillMuscle(ctx, j.fLeg.kx, j.fLeg.ky, j.fLeg.ax, j.fLeg.ay, d.legW * 0.88, d.legW * 0.55, fill, pad);
    fillFoot(ctx, j.fLeg.ax, j.fLeg.ay, facing, fill, pad);

    fillHeadProfile(ctx, j, facing, fill, pad);

    fillMuscle(ctx, j.fArm.sx, j.fArm.sy, j.fArm.ex, j.fArm.ey, d.armW * 1.12, d.armW * 0.86, fill, pad);
    fillMuscle(ctx, j.fArm.ex, j.fArm.ey, j.fArm.hx, j.fArm.hy, d.armW * 0.84, d.armW * 0.62, fill, pad);
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(j.fArm.hx, j.fArm.hy, 6.2 + pad, 0, Math.PI * 2); ctx.fill();
  }

  /* Soft natural silk cloth ribbon (no harsh outlines!) */
  function drawSilkRibbon(ctx, chain, wStart, wEnd, cBase, cDark, edgeGlow) {
    if (!chain || !chain.initialized) return;
    const pts = chain.pts;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      const w = CY.lerp(wStart, wEnd, t);
      const nx = i < pts.length - 1 ? -(pts[i + 1].y - pts[i].y) : -(pts[i].y - pts[i - 1].y);
      const ny = i < pts.length - 1 ? (pts[i + 1].x - pts[i].x) : (pts[i].x - pts[i - 1].x);
      const len = Math.hypot(nx, ny) || 1;
      const px = pts[i].x + (nx / len) * w * 0.5;
      const py = pts[i].y + (ny / len) * w * 0.5;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const t = i / (pts.length - 1);
      const w = CY.lerp(wStart, wEnd, t);
      const nx = i < pts.length - 1 ? -(pts[i + 1].y - pts[i].y) : -(pts[i].y - pts[i - 1].y);
      const ny = i < pts.length - 1 ? (pts[i + 1].x - pts[i].x) : (pts[i].x - pts[i - 1].x);
      const len = Math.hypot(nx, ny) || 1;
      ctx.lineTo(pts[i].x - (nx / len) * w * 0.5, pts[i].y - (ny / len) * w * 0.5);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
    g.addColorStop(0, cBase);
    g.addColorStop(1, cDark);
    ctx.fillStyle = g;
    ctx.fill();
    if (edgeGlow) {
      ctx.strokeStyle = edgeGlow;
      ctx.globalAlpha *= 0.45;
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ctx.globalAlpha /= 0.45;
    }
  }

  /* Subtle burnished armor & silk accents inside the dark warrior silhouette */
  function drawTastefulArmorDetails(ctx, j, facing, def, isShadow, time) {
    const d = j.d;
    const tx = -Math.sin(j.torsoAng) * facing;
    const goldHi = isShadow ? '#9ce0ff' : '#e6be6c';
    const goldDk = isShadow ? '#154e9c' : '#6b4c1c';
    const silkCol = isShadow ? 'rgba(28, 120, 232, 0.72)' : shadeHex(def.cloth, 0.72);

    // Subtle chest kavacha plate or harness
    const cg = ctx.createLinearGradient(j.shX - facing * 18, j.shY, j.hipX + facing * 16, j.hipY);
    cg.addColorStop(0, goldHi);
    cg.addColorStop(0.5, goldDk);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = cg;

    if (def.bareChest) {
      // Leather-and-bronze cross straps (Bheem / Bali)
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(j.shX - facing * 15, j.shY + 3);
      ctx.lineTo(j.hipX + facing * 10, j.hipY - 5);
      ctx.moveTo(j.shX + facing * 15, j.shY + 3);
      ctx.lineTo(j.hipX - facing * 10, j.hipY - 5);
      ctx.stroke();
    } else {
      // Subtle engraved armor chest arc & medallion crest
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(j.shX - facing * 14, j.shY + 10);
      ctx.quadraticCurveTo(j.shX + facing * 4, j.shY + 22, j.shX + facing * 15, j.shY + 9);
      ctx.stroke();
      ctx.fillStyle = isShadow ? '#94e4ff' : def.accent;
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(j.shX + facing * 4, j.shY + 14, def.halo ? 5.2 : 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Diagonal silk angavastram sash
    ctx.strokeStyle = silkCol;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(j.shX - tx * 10, j.shY + 4);
    ctx.lineTo(j.hipX + tx * 8, j.hipY - 3);
    ctx.stroke();

    // Richly shaded kamarbandh waist belt
    const bg = ctx.createLinearGradient(j.hipX - tx * d.hipW, j.hipY, j.hipX + tx * d.hipW, j.hipY);
    bg.addColorStop(0, goldDk);
    bg.addColorStop(0.55, goldHi);
    bg.addColorStop(1, goldDk);
    ctx.strokeStyle = bg;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(j.hipX - tx * (d.hipW + 1), j.hipY);
    ctx.lineTo(j.hipX + tx * (d.hipW + 1), j.hipY);
    ctx.stroke();

    // Subtle shoulder pauldron highlight crescent
    const pg = ctx.createRadialGradient(j.shX, j.shY - 2, 2, j.shX, j.shY, d.armW * 0.9);
    pg.addColorStop(0, goldHi);
    pg.addColorStop(0.65, goldDk);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(j.shX + facing * 2, j.shY + 2, d.armW * 0.85, d.armW * 0.62, -0.2 * facing, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();

    // Forearm bracer glint stripe (NO full circles!)
    ctx.strokeStyle = goldHi;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(CY.lerp(j.fArm.ex, j.fArm.hx, 0.25), CY.lerp(j.fArm.ey, j.fArm.hy, 0.25));
    ctx.lineTo(CY.lerp(j.fArm.ex, j.fArm.hx, 0.85), CY.lerp(j.fArm.ey, j.fArm.hy, 0.85));
    ctx.stroke();
    // Shin greave subtle ridge highlight
    ctx.beginPath();
    ctx.moveTo(CY.lerp(j.fLeg.kx, j.fLeg.ax, 0.22), CY.lerp(j.fLeg.ky, j.fLeg.ay, 0.22));
    ctx.lineTo(CY.lerp(j.fLeg.kx, j.fLeg.ax, 0.82), CY.lerp(j.fLeg.ky, j.fLeg.ay, 0.82));
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Electric inner energy veins during Chhāyā Form!
    if (isShadow) {
      ctx.save();
      ctx.strokeStyle = '#c8f4ff';
      ctx.shadowColor = '#3296ff';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(j.hipX, j.hipY - 4);
      ctx.lineTo(j.shX - facing * 5, j.shY + 10);
      ctx.lineTo(j.shX + facing * 13, j.shY + 13);
      ctx.moveTo(j.shX - facing * 4, j.shY + 10);
      ctx.lineTo(j.fArm.ex, j.fArm.ey);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* Menacing Iconic Shadow-Fight Eyes + Burnished Metallic Mythic Crowns */
  function drawCrownAndEyes(ctx, def, j, facing, isShadow) {
    ctx.save();
    ctx.translate(j.headX, j.headY);
    ctx.scale(facing, 1);
    ctx.rotate(j.headAng + Math.PI * 0.5);

    // Sleek narrow glowing mythic eye-slit (NO cartoon dots or hoops!)
    ctx.save();
    ctx.fillStyle = isShadow ? '#e4faff' : def.glow;
    ctx.shadowColor = isShadow ? '#40a8ff' : def.accent;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(3.5, -2.5); ctx.lineTo(10.5, -4.6); ctx.lineTo(9.2, -0.8); ctx.lineTo(3.5, -0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Dark-bronze → burnished-gold shaded crowns
    const cg = ctx.createLinearGradient(-10, -34, 10, -6);
    if (isShadow) {
      cg.addColorStop(0, '#9ce2ff'); cg.addColorStop(0.55, '#1d68c7'); cg.addColorStop(1, '#081d3f');
    } else {
      cg.addColorStop(0, '#ffe39a'); cg.addColorStop(0.55, '#b8832c'); cg.addColorStop(1, '#4a2f0e');
    }
    ctx.fillStyle = cg;

    if (def.headgear === 'arjun') {
      ctx.beginPath();
      ctx.moveTo(-10.5, -7); ctx.lineTo(-5, -28); ctx.lineTo(3, -36); ctx.lineTo(9.5, -20); ctx.lineTo(10.5, -7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = isShadow ? '#7ccaff' : '#1fa89e';
      ctx.beginPath(); ctx.ellipse(-7, -33, 8.5, 4.5, -0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isShadow ? '#e4faff' : '#ffd24d';
      ctx.beginPath(); ctx.arc(-8.5, -34, 2.1, 0, Math.PI * 2); ctx.fill();
    } else if (def.headgear === 'bheem') {
      ctx.beginPath();
      ctx.moveTo(-11.5, -7); ctx.lineTo(-10, -24); ctx.lineTo(-2, -33); ctx.lineTo(3, -25); ctx.lineTo(8.5, -31); ctx.lineTo(11.5, -16); ctx.lineTo(11, -7);
      ctx.closePath(); ctx.fill();
    } else if (def.headgear === 'duryodhan') {
      ctx.beginPath();
      ctx.moveTo(-12, -7); ctx.lineTo(-18, -28); ctx.lineTo(-5, -18); ctx.lineTo(0, -39); ctx.lineTo(6, -18); ctx.lineTo(16, -26); ctx.lineTo(11, -7);
      ctx.closePath(); ctx.fill();
    } else if (def.headgear === 'karna') {
      ctx.beginPath();
      ctx.moveTo(-10.5, -7); ctx.lineTo(-4, -27); ctx.lineTo(4, -34); ctx.lineTo(9.5, -18); ctx.lineTo(10.5, -7);
      ctx.closePath(); ctx.fill();
    } else if (def.headgear === 'sahadev') {
      ctx.beginPath();
      ctx.arc(0, -14, 12, Math.PI * 0.12, Math.PI * 0.88, true);
      ctx.lineTo(-6, -29); ctx.lineTo(3, -15);
      ctx.closePath(); ctx.fill();
    } else if (def.headgear === 'nakul') {
      ctx.beginPath();
      ctx.moveTo(-11, -6); ctx.lineTo(12, -8); ctx.lineTo(10, -13); ctx.lineTo(-18, -24); ctx.lineTo(-11, -12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = isShadow ? '#bce8ff' : '#d8e4f0';
      ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-22, -26); ctx.lineTo(-10, -19); ctx.closePath(); ctx.fill();
    } else if (def.headgear === 'bali') {
      ctx.beginPath();
      ctx.moveTo(-11.5, -7); ctx.lineTo(-14.5, -26); ctx.lineTo(-4, -18); ctx.lineTo(2, -32); ctx.lineTo(8, -16); ctx.lineTo(13, -22); ctx.lineTo(11, -7);
      ctx.closePath(); ctx.fill();
    } else if (def.headgear === 'wukong') {
      ctx.strokeStyle = isShadow ? '#9ce0ff' : '#e8be58'; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(-11, -6); ctx.quadraticCurveTo(0, -14, 12, -6); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -13, 4.5, 0, Math.PI * 1.45); ctx.stroke();
    }

    ctx.restore();
  }

  /* Sleek Forged Metallic Weapons with directional steel/gold sheen */
  function drawWeaponAtHand(ctx, def, arm, ang, reachExtra, facing, isShadow, bowDraw) {
    const mHi = isShadow ? '#b4eeff' : '#ffe49e';
    const mMid = isShadow ? '#2578db' : '#b8832d';
    const mDk = isShadow ? '#0c2c5e' : '#3a2410';
    const steelHi = isShadow ? '#e0f8ff' : '#eef5ff';
    const steelDk = isShadow ? '#1c4d94' : '#424a59';

    ctx.save();
    ctx.translate(arm.hx, arm.hy);
    ctx.scale(facing, 1);
    ctx.rotate(ang);

    const wt = def.weaponType;
    if (wt === 'gada' || wt === 'ironGada') {
      ctx.fillStyle = mDk; ctx.fillRect(-26, -3.5, 96, 7);
      ctx.fillStyle = mHi; ctx.fillRect(-24, -1.6, 92, 2);
      const mg = ctx.createRadialGradient(74, -6, 4, 78, 0, 26);
      if (wt === 'ironGada' && !isShadow) {
        mg.addColorStop(0, '#7c6570'); mg.addColorStop(0.55, '#2b1920'); mg.addColorStop(1, '#0e070a');
      } else {
        mg.addColorStop(0, mHi); mg.addColorStop(0.55, mMid); mg.addColorStop(1, mDk);
      }
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.ellipse(78, 0, wt === 'ironGada' ? 22 : 20, wt === 'ironGada' ? 18 : 17, 0, 0, Math.PI * 2); ctx.fill();
      if (wt === 'ironGada') {
        ctx.fillStyle = mHi;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(78 + Math.cos(a - 0.14) * 16, Math.sin(a - 0.14) * 14);
          ctx.lineTo(78 + Math.cos(a) * 29, Math.sin(a) * 25);
          ctx.lineTo(78 + Math.cos(a + 0.14) * 16, Math.sin(a + 0.14) * 14);
          ctx.closePath(); ctx.fill();
        }
      } else {
        ctx.strokeStyle = mDk; ctx.lineWidth = 1.6;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(78, -16); ctx.quadraticCurveTo(78 + i * 11, 0, 78, 16); ctx.stroke();
        }
      }
      ctx.fillStyle = mHi;
      ctx.beginPath(); ctx.moveTo(103, 0); ctx.lineTo(93, -5); ctx.lineTo(93, 5); ctx.closePath(); ctx.fill();
    } else if (wt === 'bow') {
      ctx.strokeStyle = mMid; ctx.lineWidth = 5.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-8, -62); ctx.quadraticCurveTo(42, -26, 20, 0); ctx.quadraticCurveTo(42, 26, -8, 62); ctx.stroke();
      ctx.strokeStyle = mHi; ctx.lineWidth = 2; ctx.stroke();
      const pull = (bowDraw || 0) * 36;
      ctx.strokeStyle = steelHi; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-8, -62); ctx.lineTo(-14 - pull, 0); ctx.lineTo(-8, 62); ctx.stroke();
      if ((bowDraw || 0) > 0.15) {
        ctx.strokeStyle = steelHi; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(-14 - pull, 0); ctx.lineTo(54, 0); ctx.stroke();
        ctx.fillStyle = isShadow ? '#9ce6ff' : def.glow;
        ctx.beginPath(); ctx.moveTo(68, 0); ctx.lineTo(48, -5.5); ctx.lineTo(48, 5.5); ctx.closePath(); ctx.fill();
      }
    } else if (wt === 'spear') {
      // Sleek shaft + tapered barbed leaf-blade spearhead (realistic Vasavi Shakti!)
      ctx.fillStyle = mDk; ctx.fillRect(-46, -2.8, 134, 5.6);
      ctx.fillStyle = mHi; ctx.fillRect(-46, -1.2, 134, 1.8);
      const bg = ctx.createLinearGradient(82, -10, 134, 10);
      bg.addColorStop(0, mMid); bg.addColorStop(0.55, mHi); bg.addColorStop(1, steelHi);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(136, 0);
      ctx.quadraticCurveTo(106, -9, 86, -10);
      ctx.lineTo(94, -3);
      ctx.lineTo(86, 0);
      ctx.lineTo(94, 3);
      ctx.lineTo(86, 10);
      ctx.quadraticCurveTo(106, 9, 136, 0);
      ctx.closePath();
      ctx.fill();
    } else if (wt === 'talwar') {
      ctx.fillStyle = mMid; ctx.fillRect(-11, -3.5, 17, 7);
      const bg = ctx.createLinearGradient(6, -13, 86, 5);
      bg.addColorStop(0, steelDk); bg.addColorStop(0.65, steelHi); bg.addColorStop(1, steelDk);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(6, -2.5); ctx.quadraticCurveTo(50, -15, 86, -4); ctx.quadraticCurveTo(52, 8, 6, 3.5); ctx.closePath(); ctx.fill();
    } else if (wt === 'khanda') {
      ctx.fillStyle = mMid; ctx.fillRect(-12, -4, 17, 8);
      const bg = ctx.createLinearGradient(4, -9, 88, 9);
      bg.addColorStop(0, steelDk); bg.addColorStop(0.55, steelHi); bg.addColorStop(1, isShadow ? '#8ed4ff' : def.glow);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(5, -4); ctx.lineTo(74, -9.5); ctx.lineTo(88, 0); ctx.lineTo(74, 9.5); ctx.lineTo(5, 4); ctx.closePath(); ctx.fill();
    } else if (wt === 'staff') {
      const len = 128 + (reachExtra || 0);
      const sg = ctx.createLinearGradient(0, -4.5, 0, 4.5);
      sg.addColorStop(0, isShadow ? '#4fa8ff' : '#c92e22'); sg.addColorStop(1, isShadow ? '#0c2c5e' : '#520c08');
      ctx.fillStyle = sg; ctx.fillRect(-48, -4.5, len + 48, 9);
      ctx.fillStyle = mHi; ctx.fillRect(-52, -6.5, 17, 13); ctx.fillRect(len - 18, -6.5, 19, 13);
    } else if (wt === 'vajraFists') {
      ctx.fillStyle = mMid;
      ctx.beginPath(); ctx.arc(8, 0, 11.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mHi;
      ctx.beginPath(); ctx.moveTo(18, -5.5); ctx.lineTo(31, 0); ctx.lineTo(18, 5.5); ctx.closePath(); ctx.fill();
    }

    ctx.restore();
  }

  function drawSingleBody(ctx, def, fx, fy, facing, pose, rig, time, arenaRim, isShadow, flashHit, isGhost, snapGround) {
    const j = computeJoints(fx, fy, facing, pose, def, snapGround);
    // Deep velvety tinted obsidian body — integrates seamlessly into dark painted arenas!
    const inkColor = flashHit ? '#fff3d6' : isGhost ? '#3588ff' : isShadow ? '#05142d' : mixDark(def.primary, '#0c0810', 0.42);
    const rimColor = isGhost ? null : isShadow ? '#5cc4ff' : (arenaRim || def.rim);
    const clothBase = isShadow ? 'rgba(20, 108, 224, 0.72)' : shadeHex(def.cloth, 0.76);
    const clothDk = isShadow ? 'rgba(6, 28, 72, 0.88)' : shadeHex(def.clothDark, 0.56);
    const rimThin = isShadow ? 'rgba(130, 215, 255, 0.65)' : 'rgba(255, 214, 130, 0.35)';

    // Karna's glowing metallic Surya Mandala Halo behind shoulders & crown!
    if (!isGhost && def.halo) {
      ctx.save();
      ctx.translate(j.headX - facing * 4, j.headY - 4);
      ctx.rotate(time * 0.8);
      const hg = ctx.createRadialGradient(0, 0, 10, 0, 0, 62);
      hg.addColorStop(0, isShadow ? 'rgba(72, 175, 255, 0.75)' : 'rgba(255, 228, 148, 0.82)');
      hg.addColorStop(0.45, isShadow ? 'rgba(22, 92, 230, 0.25)' : 'rgba(235, 152, 34, 0.28)');
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isShadow ? '#9ce0ff' : '#ffd978';
      ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r2 = i % 2 === 0 ? 39 : 29;
        ctx.fillStyle = isShadow ? '#7cc8ff' : '#e8b546';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.13) * 22, Math.sin(a - 0.13) * 22);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.lineTo(Math.cos(a + 0.13) * 22, Math.sin(a + 0.13) * 22);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // Back quiver (Arjun)
    if (!isGhost && def.quiver) {
      ctx.save();
      ctx.translate(j.shX - facing * 12, j.shY + 8);
      ctx.rotate(-0.42 * facing);
      ctx.fillStyle = isShadow ? '#0f3062' : '#2f1d10';
      ctx.fillRect(-6.5, -28, 13, 42);
      ctx.fillStyle = isShadow ? '#9cd8ff' : '#d8c390';
      for (let i = -4; i <= 4; i += 4) ctx.fillRect(i - 1, -37, 2.2, 10);
      ctx.restore();
    }

    // Gravity-draped silk capes, hair, dhoti tail, Wukong plumes, tails
    if (!isGhost && rig) {
      drawSilkRibbon(ctx, rig.tail, 9.5, 3, isShadow ? '#2576db' : '#24140e', isShadow ? '#082046' : '#0f0706', null);
      drawSilkRibbon(ctx, rig.cape, 22, 10, clothBase, clothDk, rimThin);
      drawSilkRibbon(ctx, rig.dhotiL, 14, 6.5, clothBase, clothDk, null);
      drawSilkRibbon(ctx, rig.hair, 8.5, 2.5, isShadow ? '#091f44' : '#120d0e', '#080506', null);
      if (rig.plumeA) {
        drawSilkRibbon(ctx, rig.plumeA, 5.5, 1.8, isShadow ? '#9ce0ff' : '#d44820', '#5e1406', '#ffd26b');
        drawSilkRibbon(ctx, rig.plumeB, 4.5, 1.6, isShadow ? '#65b4ff' : '#d98826', '#6e2e06', '#ffd26b');
      }
    }

    // PASS 1: Unified atmospheric backlight rim halo (clean thin 2.0px!)
    if (!isGhost && rimColor) {
      ctx.save();
      ctx.globalAlpha = isShadow ? 0.92 : 0.65;
      paintUnifiedBody(ctx, j, facing, rimColor, isShadow ? 2.6 : 1.9);
      ctx.restore();
    }

    // PASS 2: Seamless deep obsidian-tinted fighter body (ZERO inner joint lines!)
    paintUnifiedBody(ctx, j, facing, inkColor, 0);

    if (isGhost) return;

    // Back-hand dual-wield weapon (Nakul twin Talwar, Bali twin Vajra)
    if (def.dualWield) {
      drawWeaponAtHand(ctx, def, j.bArm, j.bArm.fa + pose.weapAng * 0.6 - 0.15, 0, facing, isShadow, 0);
    }

    // Tasteful burnished-gold armor accents, eyes, crowns & primary forged weapon!
    drawTastefulArmorDetails(ctx, j, facing, def, isShadow, time);
    drawCrownAndEyes(ctx, def, j, facing, isShadow);
    drawWeaponAtHand(ctx, def, j.fArm, j.wAng, pose.weapReach || 0, facing, isShadow, pose.bowDraw || 0);

    // Sahadev's hovering Astral Chakram
    if (def.headgear === 'sahadev') {
      const cx = j.shX - facing * 34;
      const cy = j.shY - 26 + Math.sin(time * 3.6) * 5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 4.8);
      ctx.strokeStyle = isShadow ? '#a4ecff' : def.accent;
      ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = isShadow ? '#fff' : def.glow;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  CY.drawFighter = function (ctx, fighter, time, arenaRim, alphaOverride) {
    const def = fighter.def;
    const rig = fighter.rig;
    const isShadow = fighter.shadowFormTimer > 0 || fighter.state === 'shadow_cast';
    const flashHit = fighter.hitFlash > 0 && !CY.settings.reduceFlash;
    const snapGround = fighter.y >= -2 && fighter.state !== 'launched' && fighter.state !== 'knockdown' && fighter.state !== 'defeat';

    if (!alphaOverride) {
      const airH = Math.max(0, -fighter.y);
      const sFactor = CY.clamp(1 - airH / 340, 0.34, 1);
      ctx.save();
      ctx.fillStyle = isShadow ? 'rgba(32, 130, 255, 0.38)' : 'rgba(0, 0, 0, 0.50)';
      ctx.beginPath(); ctx.ellipse(fighter.x, 1, 56 * sFactor, 12 * sFactor, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (!alphaOverride && rig.afterimages.length > 0) {
      rig.afterimages.forEach((g) => {
        ctx.save();
        ctx.globalAlpha = (g.life / 0.24) * 0.26;
        drawSingleBody(ctx, def, g.x, g.y, g.facing, g.pose, null, time, arenaRim, true, false, true, false);
        ctx.restore();
      });
    }

    if (!alphaOverride && rig.trail.length >= 2) {
      ctx.save();
      for (let i = 1; i < rig.trail.length; i++) {
        const p0 = rig.trail[i - 1]; const p1 = rig.trail[i];
        const a = (p1.life / 0.19) * (isShadow ? 0.65 : 0.44);
        ctx.fillStyle = isShadow ? `rgba(110, 200, 255, ${a})` : hexAlpha(def.glow, a);
        ctx.beginPath();
        ctx.moveTo(p0.bx, p0.by); ctx.lineTo(p0.tx, p0.ty);
        ctx.lineTo(p1.tx, p1.ty); ctx.lineTo(p1.bx, p1.by);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    if (isShadow && !alphaOverride) {
      const j = computeJoints(fighter.x, fighter.y, fighter.facing, rig.pose, def, snapGround);
      ctx.save();
      const ag = ctx.createRadialGradient(j.shX, j.shY + 18, 12, j.shX, j.shY + 18, 138);
      ag.addColorStop(0, 'rgba(55, 165, 255, 0.42)');
      ag.addColorStop(0.55, 'rgba(20, 88, 220, 0.16)');
      ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(j.shX, j.shY + 18, 138, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (fighter.armorActive && !alphaOverride) {
      const j = computeJoints(fighter.x, fighter.y, fighter.facing, rig.pose, def, snapGround);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 208, 82, 0.72)';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(j.shX, j.shY + 18, 56, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (alphaOverride !== undefined) ctx.globalAlpha = alphaOverride;
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(rig.pose.scaleX || 1, rig.pose.scaleY || 1);
    ctx.translate(-fighter.x, -fighter.y);
    drawSingleBody(ctx, def, fighter.x, fighter.y, fighter.facing, rig.pose, rig, time, arenaRim, isShadow, flashHit, false, snapGround);
    ctx.restore();

    if (fighter.state === 'block' || fighter.state === 'blockstun') {
      const sx = fighter.x + fighter.facing * 44;
      const sy = fighter.y - (fighter.crouching ? 56 : 98);
      ctx.save();
      ctx.strokeStyle = fighter.parryTimer > 0 ? '#ffe88a' : (isShadow ? '#7ccaff' : def.accent);
      ctx.lineWidth = fighter.parryTimer > 0 ? 5.5 : 3.0;
      ctx.beginPath();
      ctx.arc(sx - fighter.facing * 18, sy, 50, fighter.facing > 0 ? -0.9 : Math.PI - 0.9, fighter.facing > 0 ? 0.9 : Math.PI + 0.9);
      ctx.stroke();
      ctx.restore();
    }
  };

  function shadeHex(hex, factor) {
    if (!hex || hex[0] !== '#') return hex;
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
    const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
    const b = Math.min(255, Math.round((n & 255) * factor));
    return `rgb(${r},${g},${b})`;
  }

  function mixDark(hexA, hexB, t) {
    if (!hexA || hexA[0] !== '#') return hexB;
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) * t + ((b >> 16) & 255) * (1 - t));
    const g = Math.round(((a >> 8) & 255) * t + ((b >> 8) & 255) * (1 - t));
    const bl = Math.round((a & 255) * t + (b & 255) * (1 - t));
    return `rgb(${r},${g},${bl})`;
  }

  function hexAlpha(hex, a) {
    if (!hex || hex[0] !== '#') return `rgba(255,220,130,${a})`;
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  CY.lerpPose = function (cur, target, t) {
    const k = Object.keys(CY.BASE_POSE);
    for (let i = 0; i < k.length; i++) {
      const key = k[i];
      const tv = target[key] !== undefined ? target[key] : CY.BASE_POSE[key];
      cur[key] = CY.lerp(cur[key], tv, t);
    }
  };
})(window.CY);
