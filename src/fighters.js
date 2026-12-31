/* Chhāyā Yuddh — 8 Mythological Warriors, Multi-Phase Martial-Arts Poses & Movesets */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  /* Heroic grounded martial-arts pose library (facing +X, +Y down).
     4-phase walk cycle (contact/down/pass/lift) + anticipation/strike/follow-through attack phases! */
  const P = {
    idle: {
      hipY: -88, torsoLean: 0.15, headTilt: -0.08,
      shF: 0.64, elF: -1.22, shB: 1.08, elB: -1.42,
      thF: 0.38, knF: 0.38, thB: -0.36, knB: 0.28, weapAng: -0.46, twoHand: 0.35
    },
    idleB: {
      hipY: -83, torsoLean: 0.20, headTilt: -0.11,
      shF: 0.76, elF: -1.30, shB: 1.18, elB: -1.48,
      thF: 0.44, knF: 0.54, thB: -0.40, knB: 0.42, weapAng: -0.36, twoHand: 0.4
    },
    /* 4-phase martial-arts stride cycle */
    walk0: {
      hipY: -87, torsoLean: 0.22, headTilt: -0.10,
      shF: 0.85, elF: -1.20, shB: 1.32, elB: -1.16,
      thF: 0.62, knF: 0.18, thB: -0.46, knB: 0.24, weapAng: -0.42
    },
    walk1: {
      hipY: -82, torsoLean: 0.24, headTilt: -0.11,
      shF: 0.74, elF: -1.24, shB: 1.10, elB: -1.28,
      thF: 0.34, knF: 0.56, thB: -0.16, knB: 0.58, weapAng: -0.38
    },
    walk2: {
      hipY: -88, torsoLean: 0.18, headTilt: -0.09,
      shF: 0.50, elF: -1.16, shB: 0.84, elB: -1.38,
      thF: -0.40, knF: 0.26, thB: 0.60, knB: 0.20, weapAng: -0.46
    },
    walk3: {
      hipY: -83, torsoLean: 0.20, headTilt: -0.10,
      shF: 0.62, elF: -1.22, shB: 0.98, elB: -1.34,
      thF: -0.12, knF: 0.54, thB: 0.32, knB: 0.58, weapAng: -0.40
    },
    crouch: {
      hipY: -54, torsoLean: 0.34, headTilt: -0.24,
      shF: 0.88, elF: -1.38, shB: 1.24, elB: -1.52,
      thF: 0.94, knF: 1.50, thB: -0.30, knB: 1.46, weapAng: -0.22
    },
    block: {
      hipY: -82, torsoLean: -0.08, headTilt: 0.08,
      shF: 0.18, elF: -1.78, shB: 0.58, elB: -1.82,
      thF: 0.42, knF: 0.58, thB: -0.36, knB: 0.42, weapAng: -0.92, twoHand: 0.6
    },
    blockLow: {
      hipY: -52, torsoLean: 0.16, headTilt: -0.10,
      shF: 0.44, elF: -1.56, shB: 0.82, elB: -1.58,
      thF: 0.98, knF: 1.58, thB: -0.32, knB: 1.52, weapAng: -0.68, twoHand: 0.5
    },
    jumpUp: {
      hipY: -96, torsoLean: 0.24, headTilt: -0.14,
      shF: -0.58, elF: -0.96, shB: 1.48, elB: -1.08,
      thF: 0.96, knF: 1.26, thB: -0.42, knB: 0.92, weapAng: -0.62
    },
    dashF: {
      hipY: -78, torsoLean: 0.58, headTilt: -0.34,
      shF: 1.98, elF: -0.40, shB: 0.16, elB: -1.12,
      thF: 0.78, knF: 0.66, thB: -0.86, knB: 0.34, weapAng: -1.15
    },
    dashB: {
      hipY: -82, torsoLean: -0.32, headTilt: 0.20,
      shF: 0.38, elF: -1.24, shB: 1.78, elB: -0.52,
      thF: -0.36, knF: 0.52, thB: 0.60, knB: 0.58, weapAng: -0.68
    },
    roll: {
      hipY: -46, torsoLean: 1.44, headTilt: 0.42,
      shF: 0.9, elF: -1.65, shB: 1.5, elB: -1.65,
      thF: 1.45, knF: 1.85, thB: 1.05, knB: 1.75, weapAng: -1.0
    },
    hitstun: {
      hipY: -82, torsoLean: -0.44, headTilt: -0.28,
      shF: -0.46, elF: -0.52, shB: 2.08, elB: -0.55,
      thF: 0.28, knF: 0.44, thB: -0.54, knB: 0.48, weapAng: -0.98
    },
    launched: {
      hipY: -88, torsoLean: -0.96, headTilt: -0.36,
      shF: -1.18, elF: -0.32, shB: -0.78, elB: -0.42,
      thF: 0.52, knF: 0.88, thB: -0.26, knB: 0.68, weapAng: -1.32
    },
    knockdown: {
      hipY: -17, torsoLean: -1.48, headTilt: -0.10,
      shF: 1.85, elF: -0.30, shB: 0.78, elB: -0.32,
      thF: 1.38, knF: 0.14, thB: 1.18, knB: 0.24, weapAng: -0.18
    },
    wakeup: {
      hipY: -52, torsoLean: 0.54, headTilt: -0.34,
      shF: 0.96, elF: -0.68, shB: 1.88, elB: -0.46,
      thF: 0.96, knF: 1.42, thB: -0.52, knB: 1.18, weapAng: -0.52
    },
    /* Attack poses with strong anticipation → extended whip → follow-through! */
    light1Wind: {
      hipY: -84, torsoLean: -0.24, headTilt: 0.12,
      shF: -0.96, elF: -1.04, shB: 0.92, elB: -1.26,
      thF: 0.36, knF: 0.46, thB: -0.48, knB: 0.36, weapAng: -0.92, twoHand: 0.3
    },
    light1Hit: {
      hipY: -80, torsoLean: 0.42, headTilt: -0.24,
      shF: 0.02, elF: -0.06, shB: 1.80, elB: -0.96,
      thF: 0.62, knF: 0.52, thB: -0.62, knB: 0.24, weapAng: 0.06, twoHand: 0.1
    },
    light1Follow: {
      hipY: -81, torsoLean: 0.30, headTilt: -0.16,
      shF: 0.45, elF: -0.35, shB: 1.45, elB: -1.12,
      thF: 0.52, knF: 0.48, thB: -0.52, knB: 0.28, weapAng: 0.22
    },
    light2Wind: {
      hipY: -82, torsoLean: 0.12, headTilt: -0.04,
      shF: 1.56, elF: -0.78, shB: -0.88, elB: -0.86,
      thF: 0.50, knF: 0.50, thB: -0.48, knB: 0.34, weapAng: 0.62
    },
    light2Hit: {
      hipY: -79, torsoLean: 0.48, headTilt: -0.26,
      shF: -0.24, elF: -0.04, shB: 0.68, elB: -0.54,
      thF: 0.68, knF: 0.56, thB: -0.66, knB: 0.20, weapAng: -0.26
    },
    light3Wind: {
      hipY: -80, torsoLean: -0.34, headTilt: 0.16,
      shF: -1.58, elF: -0.48, shB: -1.32, elB: -0.56,
      thF: 0.54, knF: 0.64, thB: -0.58, knB: 0.32, weapAng: -0.52, twoHand: 0.85
    },
    light3Hit: {
      hipY: -75, torsoLean: 0.62, headTilt: -0.30,
      shF: 0.42, elF: -0.04, shB: 0.54, elB: -0.18,
      thF: 0.80, knF: 0.72, thB: -0.76, knB: 0.18, weapAng: 0.16, twoHand: 0.85
    },
    heavyWind: {
      hipY: -78, torsoLean: -0.48, headTilt: 0.24,
      shF: -1.82, elF: -0.38, shB: -1.54, elB: -0.46,
      thF: 0.52, knF: 0.66, thB: -0.68, knB: 0.38, weapAng: -0.74, twoHand: 0.95
    },
    heavyHit: {
      hipY: -72, torsoLean: 0.68, headTilt: -0.34,
      shF: 0.38, elF: -0.02, shB: 0.50, elB: -0.16,
      thF: 0.84, knF: 0.78, thB: -0.82, knB: 0.16, weapAng: 0.18, twoHand: 0.95
    },
    lungeWind: {
      hipY: -78, torsoLean: -0.24, headTilt: 0.10,
      shF: 1.92, elF: -1.08, shB: 0.92, elB: -1.26,
      thF: 0.64, knF: 0.74, thB: -0.60, knB: 0.32, weapAng: -0.38, twoHand: 0.7
    },
    lungeHit: {
      hipY: -72, torsoLean: 0.66, headTilt: -0.38,
      shF: 0.00, elF: -0.02, shB: 2.02, elB: -0.68,
      thF: 0.96, knF: 0.66, thB: -0.96, knB: 0.10, weapAng: 0.02, weapReach: 28, twoHand: 0.4
    },
    sweepWind: {
      hipY: -48, torsoLean: 0.28, headTilt: -0.16,
      shF: 1.90, elF: -0.56, shB: 1.12, elB: -1.12,
      thF: 1.08, knF: 1.56, thB: -0.36, knB: 1.46, weapAng: 0.32
    },
    sweepHit: {
      hipY: -38, torsoLean: 0.40, headTilt: -0.22,
      shF: 0.52, elF: -0.04, shB: 1.98, elB: -0.48,
      thF: 1.48, knF: 0.12, thB: -0.52, knB: 1.54, weapAng: 0.14
    },
    lowPokeWind: {
      hipY: -62, torsoLean: 0.24, headTilt: -0.14,
      shF: 0.72, elF: -1.28, shB: 1.18, elB: -1.36,
      thF: 0.92, knF: 1.38, thB: -0.36, knB: 1.24, weapAng: -0.2
    },
    lowPokeHit: {
      hipY: -56, torsoLean: 0.34, headTilt: -0.20,
      shF: 0.44, elF: -0.18, shB: 1.48, elB: -1.12,
      thF: 1.32, knF: 0.22, thB: -0.48, knB: 1.34, weapAng: 0.08
    },
    launchWind: {
      hipY: -64, torsoLean: 0.46, headTilt: -0.22,
      shF: 1.36, elF: -0.50, shB: 1.76, elB: -0.80,
      thF: 0.74, knF: 0.98, thB: -0.54, knB: 0.58, weapAng: 0.48, twoHand: 0.8
    },
    launchHit: {
      hipY: -98, torsoLean: -0.28, headTilt: -0.12,
      shF: -1.12, elF: -0.08, shB: -0.68, elB: -0.28,
      thF: 0.52, knF: 0.32, thB: -0.60, knB: 0.28, weapAng: -0.22, twoHand: 0.6
    },
    kickWind: {
      hipY: -86, torsoLean: -0.20, headTilt: 0.10,
      shF: 0.64, elF: -1.26, shB: 1.12, elB: -1.30,
      thF: 1.28, knF: 1.54, thB: -0.22, knB: 0.22, weapAng: -0.56
    },
    kickHit: {
      hipY: -86, torsoLean: -0.36, headTilt: 0.22,
      shF: 0.86, elF: -1.16, shB: 1.92, elB: -0.60,
      thF: 1.62, knF: 0.06, thB: -0.32, knB: 0.16, weapAng: -0.64
    },
    airHit: {
      hipY: -86, torsoLean: 0.46, headTilt: -0.24,
      shF: 0.45, elF: -0.04, shB: 1.68, elB: -0.78,
      thF: 1.14, knF: 0.36, thB: -0.74, knB: 0.96, weapAng: 0.24
    },
    rangedCast: {
      hipY: -86, torsoLean: 0.14, headTilt: -0.08,
      shF: 0.02, elF: -0.04, shB: 0.08, elB: -1.52,
      thF: 0.46, knF: 0.50, thB: -0.46, knB: 0.36, weapAng: 0.02, bowDraw: 1.0
    },
    throwGrab: {
      hipY: -80, torsoLean: 0.44, headTilt: -0.22,
      shF: 0.06, elF: -0.30, shB: 0.22, elB: -0.46,
      thF: 0.70, knF: 0.62, thB: -0.54, knB: 0.32, weapAng: -0.95
    },
    throwSlam: {
      hipY: -72, torsoLean: -0.66, headTilt: 0.32,
      shF: -1.12, elF: -0.40, shB: -0.82, elB: -0.50,
      thF: 0.56, knF: 0.78, thB: -0.72, knB: 0.40, weapAng: -1.05
    },
    shadowCast: {
      hipY: -102, torsoLean: -0.18, headTilt: -0.22,
      shF: -0.86, elF: -0.24, shB: -0.52, elB: -0.32,
      thF: 0.58, knF: 0.60, thB: -0.46, knB: 0.46, weapAng: -0.46, bowDraw: 0.6
    },
    shadowRelease: {
      hipY: -84, torsoLean: 0.50, headTilt: -0.26,
      shF: -0.02, elF: -0.02, shB: 1.78, elB: -0.42,
      thF: 0.80, knF: 0.66, thB: -0.76, knB: 0.16, weapAng: 0.0, weapReach: 30, bowDraw: 0
    },
    victory: {
      hipY: -90, torsoLean: -0.08, headTilt: -0.14,
      shF: -0.98, elF: -0.34, shB: 1.24, elB: -1.18,
      thF: 0.28, knF: 0.20, thB: -0.34, knB: 0.18, weapAng: -0.34
    }
  };
  CY.POSES = P;

  function buildMoves(spec) {
    const spd = spec.speedMult || 1;
    const dmg = spec.dmgMult || 1;
    const rch = spec.reachBonus || 0;
    const arm = !!spec.heavyArmor;
    const s = (v) => Math.max(0.06, +(v / spd).toFixed(3));
    const d = (v) => Math.round(v * dmg);
    const crit = spec.critChance || 0.1;

    return {
      light1: {
        name: 'Swift Strike',
        startup: s(0.105), active: 0.10, recovery: s(0.18),
        damage: d(58), chip: d(8), blockstun: 0.14, hitstun: 0.29,
        hitstop: 0.055, reach: 114 + rch, yMin: -132, yMax: -42,
        pushback: 185, height: 'mid', armor: false, critChance: crit,
        chainTo: 'light2', cancelFrom: 0.13, lungeVel: 235,
        windPose: P.light1Wind, hitPose: P.light1Hit, recPose: P.light1Follow,
        sfx: spec.sfxLight, spark: spec.accent
      },
      advJab: {
        name: 'Advancing Slash',
        startup: s(0.115), active: 0.11, recovery: s(0.19),
        damage: d(64), chip: d(9), blockstun: 0.15, hitstun: 0.31,
        hitstop: 0.06, reach: 126 + rch, yMin: -132, yMax: -42,
        pushback: 215, height: 'mid', armor: false, critChance: crit + 0.02,
        chainTo: 'light2', cancelFrom: 0.15, lungeVel: 420,
        windPose: P.lungeWind, hitPose: P.light1Hit, recPose: P.light1Follow,
        sfx: spec.sfxLight, spark: spec.accent
      },
      lowPoke: {
        name: 'Low Shin Poke',
        startup: s(0.10), active: 0.10, recovery: s(0.18),
        damage: d(48), chip: d(6), blockstun: 0.12, hitstun: 0.27,
        hitstop: 0.05, reach: 112 + rch, yMin: -54, yMax: 6,
        pushback: 170, height: 'low', armor: false, critChance: crit,
        chainTo: 'sweep', cancelFrom: 0.14, lungeVel: 180,
        windPose: P.lowPokeWind, hitPose: P.lowPokeHit, recPose: P.crouch,
        sfx: 'kick', spark: spec.accent
      },
      light2: {
        name: 'Reverse Cleave',
        startup: s(0.125), active: 0.11, recovery: s(0.21),
        damage: d(68), chip: d(10), blockstun: 0.16, hitstun: 0.32,
        hitstop: 0.062, reach: 124 + rch, yMin: -140, yMax: -38,
        pushback: 220, height: 'mid', armor: false, critChance: crit,
        chainTo: 'light3', cancelFrom: 0.14, lungeVel: 265,
        windPose: P.light2Wind, hitPose: P.light2Hit, recPose: P.idle,
        sfx: spec.sfxLight, spark: spec.accent
      },
      light3: {
        name: spec.finisherName || 'Finisher',
        startup: s(0.165), active: 0.13, recovery: s(0.30),
        damage: d(96), chip: d(16), blockstun: 0.22, hitstun: 0.44,
        hitstop: 0.09, reach: 138 + rch, yMin: -154, yMax: -30,
        pushback: 400, height: 'high', armor: arm, critChance: crit + 0.06,
        knockdown: true, launchVy: -380, lungeVel: 330,
        windPose: P.light3Wind, hitPose: P.light3Hit, recPose: P.idle,
        sfx: spec.sfxHeavy, spark: spec.glow
      },
      heavy: {
        name: spec.heavyName || 'Heavy Strike',
        startup: s(0.25), active: 0.14, recovery: s(0.36),
        damage: d(132), chip: d(24), blockstun: 0.26, hitstun: 0.48,
        hitstop: 0.115, reach: 148 + rch, yMin: -162, yMax: -22,
        pushback: 470, height: 'high', armor: arm, armorBreak: spec.armorBreak || false,
        critChance: crit + 0.12, knockdown: true, launchVy: -435, lungeVel: 295,
        windPose: P.heavyWind, hitPose: P.heavyHit, recPose: P.idle,
        sfx: spec.sfxHeavy, spark: spec.glow
      },
      lunge: {
        name: spec.lungeName || 'Piercing Lunge',
        startup: s(0.20), active: 0.16, recovery: s(0.31),
        damage: d(110), chip: d(18), blockstun: 0.22, hitstun: 0.39,
        hitstop: 0.095, reach: 168 + rch, yMin: -132, yMax: -44,
        pushback: 370, height: 'mid', armor: arm, armorBreak: true,
        critChance: crit + 0.08, lungeVel: 650,
        windPose: P.lungeWind, hitPose: P.lungeHit, recPose: P.idle,
        sfx: spec.sfxHeavy, spark: spec.accent
      },
      sweep: {
        name: 'Low Sweep',
        startup: s(0.17), active: 0.13, recovery: s(0.29),
        damage: d(86), chip: d(12), blockstun: 0.18, hitstun: 0.52,
        hitstop: 0.085, reach: 138 + rch, yMin: -48, yMax: 8,
        pushback: 235, height: 'low', armor: false, critChance: crit,
        knockdown: true, launchVy: -290, lungeVel: 240,
        windPose: P.sweepWind, hitPose: P.sweepHit, recPose: P.crouch,
        sfx: spec.sfxLight, spark: spec.accent
      },
      launcher: {
        name: 'Rising Launcher',
        startup: s(0.18), active: 0.14, recovery: s(0.32),
        damage: d(94), chip: d(14), blockstun: 0.19, hitstun: 0.65,
        hitstop: 0.095, reach: 118 + rch, yMin: -200, yMax: -36,
        pushback: 140, height: 'mid', armor: false, critChance: crit + 0.05,
        launch: true, launchVy: -800, lungeVel: 200,
        windPose: P.launchWind, hitPose: P.launchHit, recPose: P.idle,
        sfx: spec.sfxHeavy, spark: spec.glow
      },
      kick: {
        name: 'Chakra Kick',
        startup: s(0.10), active: 0.11, recovery: s(0.19),
        damage: d(56), chip: d(7), blockstun: 0.13, hitstun: 0.28,
        hitstop: 0.055, reach: 102, yMin: -120, yMax: -42,
        pushback: 260, height: 'mid', armor: false, critChance: crit,
        lungeVel: 185,
        windPose: P.kickWind, hitPose: P.kickHit, recPose: P.idle,
        sfx: 'kick', spark: '#fff0c4'
      },
      airAttack: {
        name: 'Skystrike',
        startup: 0.09, active: 0.24, recovery: 0.16,
        damage: d(86), chip: d(12), blockstun: 0.18, hitstun: 0.36,
        hitstop: 0.075, reach: 126 + rch, yMin: -115, yMax: 28,
        pushback: 235, height: 'high', armor: false, critChance: crit + 0.04,
        windPose: P.heavyWind, hitPose: P.airHit, recPose: P.jumpUp,
        sfx: spec.sfxLight, spark: spec.glow
      },
      ranged: {
        name: spec.ranged.name,
        startup: s(0.20), active: 0.08, recovery: s(0.22),
        isRanged: true, lungeVel: -40,
        windPose: P.light1Wind, hitPose: P.rangedCast, recPose: P.idle,
        sfx: spec.ranged.sfx || 'bow'
      }
    };
  }

  /* Complete Warrior Visual DNA: skin tone, hair, beard, armor metals, silk robes, trims, dual-wield */
  const ROSTER = [
    {
      id: 'arjun',
      name: 'ARJUN',
      epithet: 'Gandivadhari',
      faction: 'DHANUR',
      glyph: '🏹',
      portraitPath: 'assets/portraits/arjun.png',
      weaponType: 'bow',
      weaponName: 'Gandiva Bow-Blade',
      headgear: 'arjun',
      skin: '#c98a5b', skinDark: '#8c5534', hair: '#1a1418', beard: false,
      armor: '#d8ab4c', armorDark: '#805c1c', armorHi: '#ffe89c',
      primary: '#1f2c58', primaryDark: '#101835',
      cloth: '#1d6699', clothDark: '#0f3959',
      trim: '#f0c862', accent: '#48dcff', glow: '#a6f4ff', rim: '#8ceaff',
      boot: '#6b4726',
      quiver: true, tail: false, cape: 'sash', bodyBuild: 'athletic',
      hp: 960, speed: 355, jumpVel: -860, reachBonus: 10,
      speedMult: 1.07, dmgMult: 0.98, critChance: 0.16, heavyArmor: false, armorBreak: true,
      finisherName: 'Indra Arc', heavyName: 'Gandiva Cleave', lungeName: 'Piercing Horn',
      sfxLight: 'blade', sfxHeavy: 'bladeHeavy', shadowGainMult: 1.08,
      trait: 'Twin-range archer: fast Gandiva arrows & high critical strikes.',
      stats: { power: 72, speed: 84, reach: 90, astra: 95 },
      ranged: { name: 'Gandiva Arrow', type: 'arrow', speed: 880, damage: 76, radius: 14, color: '#6ae8ff', sfx: 'bow', cooldown: 2.2 },
      astra: { name: 'Pashupata Beam', type: 'beam', damage: 225, color: '#6beeff', core: '#ffffff', windup: 0.40, duration: 0.48, desc: 'Divine cyan-gold arrow beam that pierces the entire arena.' }
    },
    {
      id: 'bheem',
      name: 'BHEEM',
      epithet: 'Vayu Putra',
      faction: 'VĪRA',
      glyph: '🔨',
      portraitPath: 'assets/portraits/bheem.png',
      weaponType: 'gada',
      weaponName: 'Vayu Golden Gada',
      headgear: 'bheem',
      skin: '#b06d42', skinDark: '#734124', hair: '#181212', beard: true,
      armor: '#d89f3c', armorDark: '#7e5316', armorHi: '#ffe08a',
      primary: '#c95c1c', primaryDark: '#7a2f0e',
      cloth: '#a3231d', clothDark: '#5d110e',
      trim: '#f4bc4c', accent: '#ff8e3c', glow: '#ffd884', rim: '#ffbe6c',
      boot: '#5a351e', bareChest: true,
      tail: false, cape: 'stole', bodyBuild: 'titan',
      hp: 1140, speed: 285, jumpVel: -780, reachBonus: 16,
      speedMult: 0.88, dmgMult: 1.22, critChance: 0.08, heavyArmor: true, armorBreak: true,
      finisherName: 'Mountain Breaker', heavyName: 'Gada Earthquake', lungeName: 'Bull Charge',
      sfxLight: 'mace', sfxHeavy: 'maceHeavy', shadowGainMult: 1.0,
      trait: 'Super-Armor absorbs light strikes during Heavy mace swings.',
      stats: { power: 98, speed: 56, reach: 76, astra: 80 },
      ranged: { name: 'Vayu Boulder Wave', type: 'wave', speed: 550, damage: 84, radius: 26, color: '#ff9d42', sfx: 'maceHeavy', cooldown: 3.3 },
      astra: { name: 'Vayu Bhanjan', type: 'shockwave', damage: 250, color: '#ff9436', core: '#fff1c4', windup: 0.44, duration: 0.50, desc: 'Seismic mace slam unleashing a cyclone shockwave across the earth.' }
    },
    {
      id: 'duryodhan',
      name: 'DURYODHAN',
      epithet: 'Kaurava Sovereign',
      faction: 'VĪRA',
      glyph: '👑',
      portraitPath: 'assets/portraits/duryodhan.png',
      weaponType: 'ironGada',
      weaponName: 'Spiked Iron Gada',
      headgear: 'duryodhan',
      skin: '#b8764c', skinDark: '#7a492b', hair: '#120d10', beard: true,
      armor: '#3e333c', armorDark: '#1c151c', armorHi: '#d49a3f',
      primary: '#24141d', primaryDark: '#12080d',
      cloth: '#8e1426', clothDark: '#4d0814',
      trim: '#e2a842', accent: '#ff4252', glow: '#ff9585', rim: '#ff7070',
      boot: '#2c1e22',
      tail: false, cape: 'royal', bodyBuild: 'titan',
      hp: 1120, speed: 292, jumpVel: -785, reachBonus: 18,
      speedMult: 0.90, dmgMult: 1.19, critChance: 0.11, heavyArmor: true, armorBreak: true,
      finisherName: 'Iron Verdict', heavyName: 'Throne Shatter', lungeName: 'Kaurava Crush',
      sfxLight: 'mace', sfxHeavy: 'maceHeavy', shadowGainMult: 1.05, lowHpRage: true,
      trait: 'Armored tyrant: breaks guards and hits harder below 45% HP.',
      stats: { power: 95, speed: 58, reach: 82, astra: 82 },
      ranged: { name: 'Crimson Shard', type: 'orb', speed: 630, damage: 82, radius: 20, color: '#ff4c5c', sfx: 'bladeHeavy', cooldown: 3.1 },
      astra: { name: 'Kurukshetra Pralaya', type: 'pillar', damage: 245, color: '#ff3b4f', core: '#ffd9c2', windup: 0.42, duration: 0.50, desc: 'Erupts an obsidian-crimson pillar of wrath directly beneath the foe.' }
    },
    /* Temporarily disabled until Nakul's 3D rigged GLB is generated (uncomment to restore):
    {
      id: 'nakul',
      name: 'NAKUL',
      epithet: 'Ashwini Blade',
      faction: 'VEGA',
      glyph: '⚔️',
      portraitPath: 'assets/portraits/nakul.png',
      weaponType: 'talwar',
      dualWield: true,
      weaponName: 'Twin Talwar Sabers',
      headgear: 'nakul',
      skin: '#cf9568', skinDark: '#925f3d', hair: '#1d181a', beard: false,
      armor: '#c9d1dc', armorDark: '#6b7585', armorHi: '#ffffff',
      primary: '#162742', primaryDark: '#0b1426',
      cloth: '#265392', clothDark: '#12294d',
      trim: '#e7c66a', accent: '#48e5ff', glow: '#b8f6ff', rim: '#78e0ff',
      boot: '#2b2421',
      tail: false, cape: 'sash', bodyBuild: 'lithe',
      hp: 930, speed: 405, jumpVel: -895, reachBonus: 4,
      speedMult: 1.24, dmgMult: 0.88, critChance: 0.14, heavyArmor: false,
      finisherName: 'Twin Gale', heavyName: 'Crescent Flurry', lungeName: 'Phantom Step',
      sfxLight: 'blade', sfxHeavy: 'bladeHeavy', shadowGainMult: 1.12,
      trait: 'Fastest warrior: dual Talwar combos & long evasive dash.',
      stats: { power: 68, speed: 98, reach: 70, astra: 78 },
      ranged: { name: 'Ashwini Dagger', type: 'dagger', speed: 800, damage: 64, radius: 13, color: '#58eaff', sfx: 'blade', cooldown: 2.3 },
      astra: { name: 'Ashwini Tempest', type: 'dashBarrage', damage: 220, color: '#48e5ff', core: '#e9fff7', windup: 0.34, duration: 0.56, desc: 'Blinding three-pass phantom blade dash slicing through the opponent.' }
    },
    */
    {
      id: 'sahadev',
      name: 'SAHADEV',
      epithet: 'Trikaldarshi',
      faction: 'DHANUR',
      glyph: '🌀',
      portraitPath: 'assets/portraits/sahadev.png',
      weaponType: 'khanda',
      weaponName: 'Khanda & Chakram',
      headgear: 'sahadev',
      skin: '#ca9163', skinDark: '#8c5a37', hair: '#18141a', beard: false,
      armor: '#c8c4dc', armorDark: '#67607d', armorHi: '#f5f2ff',
      primary: '#2d234a', primaryDark: '#17112a',
      cloth: '#6c42a8', clothDark: '#3c2164',
      trim: '#e4dcf5', accent: '#b882ff', glow: '#ead2ff', rim: '#cca8ff',
      boot: '#2a2433',
      tail: false, cape: 'stole', bodyBuild: 'athletic',
      hp: 970, speed: 344, jumpVel: -845, reachBonus: 8,
      speedMult: 1.06, dmgMult: 0.96, critChance: 0.18, heavyArmor: false,
      finisherName: 'Fate Sever', heavyName: 'Astral Arc', lungeName: 'Prophet Thrust',
      sfxLight: 'blade', sfxHeavy: 'bladeHeavy', shadowGainMult: 1.25,
      trait: 'The Seer: earns +25% Chhāyā energy & devastating parry counters.',
      stats: { power: 74, speed: 80, reach: 78, astra: 92 },
      ranged: { name: 'Orbit Chakram', type: 'chakram', speed: 720, damage: 74, radius: 20, color: '#c48fff', sfx: 'chakram', cooldown: 2.6 },
      astra: { name: 'Kaal Chakra', type: 'chakramStorm', damage: 225, color: '#bb80ff', core: '#f6edff', windup: 0.36, duration: 0.56, desc: 'Slows time briefly and hurls a colossal spinning astral wheel.' }
    },
    {
      id: 'bali',
      name: 'BALI',
      epithet: 'King of Kishkindha',
      faction: 'VEGA',
      glyph: '🐒',
      portraitPath: 'assets/portraits/bali.png',
      weaponType: 'vajraFists',
      dualWield: true,
      weaponName: 'Vajra Knuckle-Guards',
      headgear: 'bali',
      skin: '#9c5f34', skinDark: '#5e3418', hair: '#2c180c', beard: true, furBody: true,
      armor: '#ebb446', armorDark: '#8c5f14', armorHi: '#fff0ad',
      primary: '#783c1c', primaryDark: '#47210d',
      cloth: '#b83c14', clothDark: '#691e08',
      trim: '#f7c858', accent: '#ffba42', glow: '#ffe69e', rim: '#ffd169',
      boot: '#472814', bareChest: true,
      tail: true, cape: 'sash', bodyBuild: 'muscular',
      hp: 1060, speed: 386, jumpVel: -935, reachBonus: 6,
      speedMult: 1.15, dmgMult: 1.08, critChance: 0.12, heavyArmor: true, armorBreak: false,
      finisherName: 'Simha Slam', heavyName: 'Rakshasa Crush', lungeName: 'Vanara Leap',
      sfxLight: 'kick', sfxHeavy: 'maceHeavy', shadowGainMult: 1.32,
      trait: 'Boon of Half-Strength: drains extra Chhāyā energy on every clash!',
      stats: { power: 90, speed: 88, reach: 66, astra: 86 },
      ranged: { name: 'Kishkindha Roar', type: 'wave', speed: 660, damage: 72, radius: 22, color: '#ffc247', sfx: 'roar', cooldown: 2.9 },
      astra: { name: 'Kishkindha Garjan', type: 'meteorLeap', damage: 242, color: '#ffb938', core: '#fff7d6', windup: 0.34, duration: 0.56, desc: 'Shattering aerial vault slamming a golden shock crater onto the foe.' }
    },
    {
      id: 'karna',
      name: 'KARNA',
      epithet: 'Surya Putra',
      faction: 'DHANUR',
      glyph: '☀️',
      portraitPath: 'assets/portraits/karna.png',
      weaponType: 'spear',
      weaponName: 'Vasavi Shakti Spear',
      headgear: 'karna',
      skin: '#c98856', skinDark: '#8b542f', hair: '#181111', beard: true,
      armor: '#efe3c6', armorDark: '#a08754', armorHi: '#ffffff',
      primary: '#724628', primaryDark: '#422614',
      cloth: '#a82224', clothDark: '#5e1012',
      trim: '#ffd978', accent: '#ffb336', glow: '#fff3b8', rim: '#ffe48f',
      boot: '#7a5a2b',
      halo: true, tail: false, cape: 'royal', bodyBuild: 'athletic',
      hp: 1020, speed: 338, jumpVel: -840, reachBonus: 26,
      speedMult: 0.99, dmgMult: 1.07, critChance: 0.14, heavyArmor: false, armorBreak: true,
      finisherName: 'Dawn Impale', heavyName: 'Solar Judgment', lungeName: 'Shakti Thrust',
      sfxLight: 'blade', sfxHeavy: 'bladeHeavy', shadowGainMult: 1.1,
      trait: 'Radiant Kavacha: solar halo amplifies parry & ranged spear power.',
      stats: { power: 86, speed: 74, reach: 92, astra: 94 },
      ranged: { name: 'Surya Javelin', type: 'arrow', speed: 840, damage: 84, radius: 16, color: '#ffd166', sfx: 'bow', cooldown: 2.9 },
      astra: { name: 'Surya Stambha', type: 'pillar', damage: 248, color: '#ffcf4d', core: '#ffffff', windup: 0.40, duration: 0.52, desc: 'Calls down a blinding vertical pillar of celestial sunlight.' }
    },
    {
      id: 'wukong',
      name: 'WUKONG',
      epithet: 'Great Sage (Wulong)',
      faction: 'VEGA',
      glyph: '🔥',
      portraitPath: 'assets/portraits/wukong.png',
      weaponType: 'staff',
      weaponName: 'Ruyi Jingu Bang',
      headgear: 'wukong',
      skin: '#c4864b', skinDark: '#855326', hair: '#d87a24', beard: false, furBody: true,
      armor: '#e8b642', armorDark: '#8c6114', armorHi: '#fff1ad',
      primary: '#9e261b', primaryDark: '#5a120d',
      cloth: '#d45a1c', clothDark: '#7a2c0c',
      trim: '#f7c848', accent: '#ff5f38', glow: '#ffe07d', rim: '#ff964f',
      boot: '#3b2416',
      tail: true, plumes: true, cape: 'sash', bodyBuild: 'lithe',
      hp: 990, speed: 396, jumpVel: -925, reachBonus: 34,
      speedMult: 1.16, dmgMult: 0.94, critChance: 0.13, heavyArmor: false,
      finisherName: 'Heaven Sweep', heavyName: 'Extending Bang', lungeName: 'Cloud Vault',
      sfxLight: 'staff', sfxHeavy: 'staffHeavy', shadowGainMult: 1.15,
      trait: 'Telescoping staff gives supreme reach & agile clone barrage.',
      stats: { power: 78, speed: 94, reach: 100, astra: 90 },
      ranged: { name: 'Gale Staff-Wave', type: 'chakram', speed: 750, damage: 70, radius: 22, color: '#ff8e38', sfx: 'staff', cooldown: 2.7 },
      astra: { name: 'Somersault Clone', type: 'dashBarrage', damage: 230, color: '#ff9938', core: '#fff5cc', windup: 0.34, duration: 0.58, desc: 'Summons golden afterimage clones to batter the foe with the Jingu Bang.' }
    }
  ];

  ROSTER.forEach((f) => { f.moves = buildMoves(f); });

  CY.FIGHTERS = ROSTER;
  CY.FIGHTER_MAP = Object.fromEntries(ROSTER.map((f) => [f.id, f]));
})(window.CY);
