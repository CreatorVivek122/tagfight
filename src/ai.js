/* Chhāyā Yuddh — Layered Fighting-Game AI (Perceive → Decide → Act) */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  const PROFILES = {
    novice: {
      reactDelay: 0.34, blockChance: 0.22, parryChance: 0.02,
      aggression: 0.42, comboFollow: 0.35, astraChance: 0.45,
      dodgeProj: 0.25, antiAir: 0.15, punish: 0.25, moveCommit: 0.42
    },
    warrior: {
      reactDelay: 0.20, blockChance: 0.50, parryChance: 0.10,
      aggression: 0.62, comboFollow: 0.65, astraChance: 0.78,
      dodgeProj: 0.55, antiAir: 0.42, punish: 0.58, moveCommit: 0.32
    },
    master: {
      reactDelay: 0.11, blockChance: 0.72, parryChance: 0.22,
      aggression: 0.78, comboFollow: 0.85, astraChance: 0.94,
      dodgeProj: 0.80, antiAir: 0.68, punish: 0.84, moveCommit: 0.24
    }
  };

  class FighterAI {
    constructor(difficulty) {
      this.setDifficulty(difficulty || 'warrior');
      this.intent = 'approach';
      this.intentTimer = 0.25;
      this.thinkTimer = 0;
      this.holdBlock = 0;
    }

    setDifficulty(diff) {
      this.difficulty = diff;
      this.cfg = PROFILES[diff] || PROFILES.warrior;
    }

    /* Produces a virtual input frame { left, right, up, down, light, heavy, kick, ranged, shadow, guard } */
    update(me, foe, projectiles, dt, isDemo) {
      const inp = {
        left: false, right: false, up: false, down: false,
        light: false, heavy: false, kick: false, ranged: false,
        shadow: false, guard: false, dashF: false, dashB: false
      };

      // In Training Dojo mode, let the opponent stand still and recover
      if (this.difficulty === 'dummy') return inp;

      const cfg = isDemo ? PROFILES.warrior : this.cfg;
      const dx = foe.x - me.x;
      const dist = Math.abs(dx);
      const fwd = dx >= 0 ? 'right' : 'left';
      const back = dx >= 0 ? 'left' : 'right';
      const idealRange = 112 + (me.def.reachBonus || 0) * 0.75;

      // 1. Perceive incoming threat (projectile or active/startup attack)
      let threatProj = false;
      for (let i = 0; i < projectiles.length; i++) {
        const p = projectiles[i];
        if (p.owner !== me.slot && Math.abs(p.x - me.x) < 230 && Math.abs(p.y - (me.y - 80)) < 90) {
          if ((p.vx > 0 && p.x < me.x) || (p.vx < 0 && p.x > me.x)) {
            threatProj = true;
            break;
          }
        }
      }

      const foeAttacking = foe.state === 'attack' || foe.state === 'shadow_cast';
      const foeCloseThreat = foeAttacking && dist < 195;
      const foeSweeping = foeAttacking && foe.move && foe.move.height === 'low';
      const foeAirborne = foe.y < -45;
      const foeWhiffing = foe.state === 'attack' && foe.move && foe.moveTime > foe.move.startup + foe.move.active;

      this.thinkTimer -= dt;
      this.intentTimer -= dt;
      if (this.holdBlock > 0) this.holdBlock -= dt;

      // React to incoming projectiles
      if (threatProj && this.thinkTimer <= 0) {
        this.thinkTimer = cfg.reactDelay;
        if (Math.random() < cfg.dodgeProj) {
          if (Math.random() < 0.55) inp.up = true;
          else inp.dashF = true;
          return inp;
        }
      }

      // Defensive reaction to enemy strikes
      if (foeCloseThreat && this.thinkTimer <= 0 && !this.holdBlock) {
        this.thinkTimer = cfg.reactDelay;
        if (Math.random() < cfg.blockChance) {
          this.holdBlock = 0.28 + Math.random() * 0.22;
          if (Math.random() < cfg.parryChance) inp.guard = true;
        }
      }

      if (this.holdBlock > 0 && foeCloseThreat) {
        inp[back] = true;
        inp.guard = true;
        if (foeSweeping) inp.down = true;
        return inp;
      }

      // Combo chaining when a light attack connects!
      if (me.state === 'attack' && me.move && me.move.chainTo && me.moveHit) {
        if (Math.random() < cfg.comboFollow) {
          inp.light = true;
        }
        return inp;
      }

      // Trigger dramatic Chhāyā Astra when charged and opponent is in range/vulnerable
      if (me.shadow >= CY.CFG.MAX_SHADOW && dist < 440 && !me.isBusy() && this.thinkTimer <= 0) {
        if (Math.random() < cfg.astraChance * (foeWhiffing ? 1.4 : 0.45)) {
          inp.shadow = true;
          this.thinkTimer = 0.6;
          return inp;
        }
      }

      // Decision hysteresis (prevents rapid oscillating between forward/back)
      if (this.intentTimer <= 0) {
        this.intentTimer = cfg.moveCommit + Math.random() * 0.28;
        if (dist > idealRange + 135) {
          this.intent = Math.random() < 0.28 && me.rangedCd <= 0 ? 'ranged' : 'approach';
        } else if (dist > idealRange + 28) {
          const r = Math.random();
          if (r < 0.56) this.intent = 'approach';
          else if (r < 0.78 && me.rangedCd <= 0) this.intent = 'ranged';
          else if (r < 0.9) this.intent = 'footsie_back';
          else this.intent = 'jump_in';
        } else {
          const r = Math.random();
          if (r < cfg.aggression) this.intent = 'strike';
          else if (r < cfg.aggression + 0.16) this.intent = 'footsie_back';
          else this.intent = 'guard_wait';
        }
      }

      // Punish whiffed moves instantly if close
      if (foeWhiffing && dist < idealRange + 65 && Math.random() < cfg.punish) {
        inp[fwd] = true;
        inp.heavy = dist > 110;
        inp.light = dist <= 110;
        return inp;
      }

      // Anti-air launcher
      if (foeAirborne && dist < 130 && Math.random() < cfg.antiAir * 0.12) {
        inp[back] = true;
        inp.heavy = true;
        return inp;
      }

      // Execute current intent
      if (this.intent === 'approach') {
        inp[fwd] = true;
        if (dist > 280 && Math.random() < 0.04) inp.dashF = true;
      } else if (this.intent === 'footsie_back') {
        inp[back] = true;
        if (dist < 110 && Math.random() < 0.03) inp.dashB = true;
      } else if (this.intent === 'guard_wait') {
        inp[back] = true;
        inp.guard = dist < 140;
      } else if (this.intent === 'ranged') {
        if (me.rangedCd <= 0) {
          inp.ranged = true;
          this.intent = 'approach';
          this.intentTimer = 0.4;
        } else {
          inp[fwd] = true;
        }
      } else if (this.intent === 'jump_in') {
        inp[fwd] = true;
        if (me.grounded) inp.up = true;
        else if (dist < 140) inp.light = true;
      } else if (this.intent === 'strike') {
        if (this.thinkTimer <= 0) {
          this.thinkTimer = cfg.reactDelay * 0.85;
          const r = Math.random();
          if (dist < 76 && r < 0.24) {
            inp.kick = true; // throw!
          } else if (r < 0.44) {
            inp.light = true;
          } else if (r < 0.62) {
            inp.down = true;
            inp.heavy = true; // low sweep
          } else if (r < 0.78) {
            inp[fwd] = true;
            inp.heavy = true; // lunge
          } else if (r < 0.89) {
            inp[back] = true;
            inp.heavy = true; // launcher
          } else {
            inp.heavy = true;
          }
          this.intent = Math.random() < 0.5 ? 'footsie_back' : 'approach';
        }
      }

      return inp;
    }
  }

  CY.FighterAI = FighterAI;
})(window.CY);

