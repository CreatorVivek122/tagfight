/* Chhāyā Yuddh — Fixed-Timestep Combat Engine, Astra FX & Camera Rig */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  const C = CY.CFG;

  class Fighter {
    constructor(def, slot, x, facing) {
      this.def = def;
      this.slot = slot; // 0 = P1, 1 = P2
      this.maxHp = def.hp;
      this.rig = CY.createVisualRig ? CY.createVisualRig(def) : {
        pose: CY.clonePose(CY.POSES.idle), trail: [], afterimages: [],
        cape: { reset() {} }, tail: null, plumeA: null, plumeB: null
      };
      this.buffer = new CY.ActionBuffer(C.INPUT_BUFFER_WINDOW);
      this.prevInp = {};
      this.lastTap = { left: -9, right: -9 };
      this.reset(x, facing);
    }

    reset(x, facing) {
      this.x = x;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.facing = facing;
      this.hp = this.maxHp;
      this.hpTrail = this.maxHp;
      this.shadow = 24;
      this.shadowFormTimer = 0;
      this.rangedCd = 0;
      this.state = 'idle';
      this.stateTime = 0;
      this.move = null;
      this.moveTime = 0;
      this.moveHit = false;
      this.armorActive = false;
      this.crouching = false;
      this.grounded = true;
      this.invulnTimer = 0;
      this.parryTimer = 0;
      this.hitFlash = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.airHitsTaken = 0;
      this.roundsWon = this.roundsWon || 0;
      this.stats = this.stats || { damageDealt: 0, parries: 0, astrasUsed: 0, maxCombo: 0 };
      this.astraPhase = 0;
      this.astraTimer = 0;
      this.astraHitDone = false;
      this.lastMoveFrame = '--';
      this.buffer.clear();
      this.rig.pose = CY.clonePose(CY.POSES.idle);
      this.rig.trail = [];
      this.rig.afterimages = [];
      this.rig.cape.reset(x, -140);
      if (this.rig.tail) this.rig.tail.reset(x, -95);
      if (this.rig.plumeA) {
        this.rig.plumeA.reset(x, -165);
        this.rig.plumeB.reset(x, -162);
      }
    }

    isBusy() {
      return (
        this.state === 'attack' ||
        this.state === 'throw' ||
        this.state === 'hitstun' ||
        this.state === 'blockstun' ||
        this.state === 'launched' ||
        this.state === 'knockdown' ||
        this.state === 'wakeup' ||
        this.state === 'dash_f' ||
        this.state === 'dash_b' ||
        this.state === 'roll' ||
        this.state === 'shadow_cast' ||
        this.state === 'victory' ||
        this.state === 'defeat'
      );
    }
  }

  class GameEngine {
    constructor(canvas) {
      this.canvas = canvas || null;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.mode = 'demo'; // 'demo' | 'duel' | 'arcade' | 'versus' | 'training'
      this.phase = 'fighting'; // 'intro' | 'fighting' | 'round_end' | 'match_end'
      this.phaseTimer = 0;
      this.round = 1;
      this.roundClock = C.ROUND_TIME;
      this.arena = CY.ARENA_MAP.kurukshetra;
      this.p1 = new Fighter(CY.FIGHTER_MAP.arjun, 0, -220, 1);
      this.p2 = new Fighter(CY.FIGHTER_MAP.karna, 1, 220, -1);
      this.ai1 = new CY.FighterAI('warrior');
      this.ai2 = new CY.FighterAI('warrior');
      this.projectiles = [];
      this.effects = []; // beams, pillars, shockwaves, chakram storms
      this.particles = [];
      this.callouts = [];
      this.time = 0;       // real/visual time
      this.simTime = 0;    // gameplay simulation clock
      this.hitstopUntil = 0;
      this.slowMo = 1.0;
      this.slowMoTimer = 0;
      this.eclipse = 0;    // dramatic darkness during Chhāyā Astra
      this.flashAlpha = 0;
      this.flashColor = '#ffffff';
      this.showHitboxes = false;
      this.paused = false;

      // Arcade ladder state
      this.arcadeQueue = [];
      this.arcadeStage = 0;

      // Camera rig (midpoint follow + zoom + trauma shake)
      this.cam = { x: 0, y: 0, zoom: 1.0, trauma: 0, t: 0, offX: 0, offY: 0, roll: 0 };

      // Live input state
      this.held = { p1: new Set(), p2: new Set() };
      this.touchHeld = new Set();

      // Training telemetry
      this.lastDmg = 0;
      this.lastAdv = '--';
      this.lastMoveName = '--';

      this._startDemo();
    }

    _startDemo() {
      this.mode = 'demo';
      this.arena = CY.ARENA_MAP.kurukshetra;
      this.p1 = new Fighter(CY.FIGHTER_MAP.arjun, 0, -210, 1);
      this.p2 = new Fighter(CY.FIGHTER_MAP.karna, 1, 210, -1);
      this.p1.roundsWon = 0;
      this.p2.roundsWon = 0;
      this.ai1 = new CY.FighterAI('warrior');
      this.ai2 = new CY.FighterAI('warrior');
      this.phase = 'fighting';
      this.projectiles = [];
      this.effects = [];
      this.particles = [];
      this.callouts = [];
      this.roundClock = C.ROUND_TIME;
      CY.audio.setMusicState(false, 0);
    }

    startMatch(opts) {
      this.mode = opts.mode || 'duel';
      this.arena = CY.ARENA_MAP[opts.arenaId] || CY.ARENAS[0];
      const f1 = CY.FIGHTER_MAP[opts.p1Id] || CY.FIGHTERS[0];
      const f2 = CY.FIGHTER_MAP[opts.p2Id] || CY.FIGHTER_MAP.karna || CY.FIGHTERS[0];
      this.p1 = new Fighter(f1, 0, -220, 1);
      this.p2 = new Fighter(f2, 1, 220, -1);
      this.p1.roundsWon = 0;
      this.p2.roundsWon = 0;
      this.p1.stats = { damageDealt: 0, parries: 0, astrasUsed: 0, maxCombo: 0 };
      this.p2.stats = { damageDealt: 0, parries: 0, astrasUsed: 0, maxCombo: 0 };
      this.round = 1;
      this.paused = false;
      this.hitstopUntil = 0;
      this.slowMo = 1;
      this.slowMoTimer = 0;
      this.eclipse = 0;
      this.cam.trauma = 0;
      this.lastDmg = 0;
      this.lastMoveName = '--';
      this.lastAdv = '--';

      if (this.mode === 'arcade' && !opts.continueArcade) {
        const pool = CY.FIGHTERS.map((f) => f.id).filter((id) => id !== f1.id);
        // Shuffle 4 opponents ending with boss-tier rival
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        this.arcadeQueue = pool.slice(0, 4);
        this.arcadeStage = 0;
        const opp = CY.FIGHTER_MAP[this.arcadeQueue[0]];
        this.p2 = new Fighter(opp, 1, 220, -1);
        this.p2.roundsWon = 0;
      }

      if (this.mode === 'training') {
        this.ai2 = new CY.FighterAI('dummy');
      } else {
        this.ai2 = new CY.FighterAI(opts.difficulty || CY.settings.difficulty);
      }
      this.startRound();
      CY.audio.setMusicState(true, 1);
      CY.events.emit('match_started', this.getHudSnapshot());
    }

    startRound() {
      this.p1.reset(-210, 1);
      this.p2.reset(210, -1);
      this.projectiles = [];
      this.effects = [];
      this.particles = [];
      this.callouts = [];
      this.roundClock = C.ROUND_TIME;
      this.hitstopUntil = 0;
      this.slowMo = 1;
      this.slowMoTimer = 0;
      this.eclipse = 0;
      this.cam.x = 0;
      this.cam.zoom = 1.0;

      if (this.mode === 'training') {
        this.phase = 'fighting';
        CY.events.emit('banner', { show: false });
      } else {
        this.phase = 'intro';
        this.phaseTimer = 1.45;
        const label = this.mode === 'arcade'
          ? `STAGE ${this.arcadeStage + 1}/${this.arcadeQueue.length} · ${this.arena.name.toUpperCase()}`
          : this.arena.name.toUpperCase();
        CY.events.emit('banner', { show: true, sub: label, main: `ROUND ${this.round}` });
        CY.audio.play('shankh');
      }
      this._emitHud();
    }

    nextArcadeStage() {
      this.arcadeStage++;
      if (this.arcadeStage >= this.arcadeQueue.length) {
        this.startMatch({
          mode: 'arcade', p1Id: this.p1.def.id,
          arenaId: this.arena.id, difficulty: CY.settings.difficulty
        });
        return;
      }
      const opp = CY.FIGHTER_MAP[this.arcadeQueue[this.arcadeStage]];
      const nextArena = CY.ARENAS[this.arcadeStage % CY.ARENAS.length];
      this.arena = nextArena;
      this.p1.roundsWon = 0;
      this.p2 = new Fighter(opp, 1, 220, -1);
      this.p2.roundsWon = 0;
      this.round = 1;
      this.phase = 'intro';
      this.startRound();
      CY.events.emit('match_started', this.getHudSnapshot());
    }

    togglePause(force) {
      if (this.mode === 'demo') return;
      this.paused = force !== undefined ? force : !this.paused;
      if (this.paused) {
        this.held.p1.clear();
        this.held.p2.clear();
        this.touchHeld.clear();
        this.p1.buffer.clear();
        this.p2.buffer.clear();
      }
      CY.events.emit('pause_changed', { paused: this.paused });
    }

    /* Input entry from keyboard or touch */
    handleKey(code, isDown) {
      if (this.mode === 'demo' || this.paused) return;
      const maps = this.mode === 'versus' ? CY.KEY_MAPS.versus : CY.KEY_MAPS.solo;
      ['p1', 'p2'].forEach((slot) => {
        const map = maps[slot];
        if (!map || !map[code]) return;
        const act = map[code];
        const set = this.held[slot];
        const fighter = slot === 'p1' ? this.p1 : this.p2;
        if (isDown) {
          if (!set.has(act)) {
            set.add(act);
            this._onActionPressed(fighter, act);
          }
        } else {
          set.delete(act);
        }
      });
    }

    handleTouch(act, isDown) {
      if (this.mode === 'demo' || this.paused) return;
      if (isDown) {
        if (!this.touchHeld.has(act)) {
          this.touchHeld.add(act);
          this._onActionPressed(this.p1, act);
        }
      } else {
        this.touchHeld.delete(act);
      }
    }

    _onActionPressed(fighter, act) {
      const now = this.simTime;
      if (act === 'light' || act === 'heavy' || act === 'kick' || act === 'ranged' || act === 'shadow' || act === 'up' || act === 'dash') {
        fighter.buffer.press(act, now);
      }
      if (act === 'guard') {
        fighter.parryTimer = C.PARRY_WINDOW;
      }
      if (act === 'left' || act === 'right') {
        if (now - fighter.lastTap[act] < C.DOUBLE_TAP_WINDOW && !fighter.isBusy() && fighter.grounded) {
          const isFwd = (act === 'right' && fighter.facing === 1) || (act === 'left' && fighter.facing === -1);
          this._startDash(fighter, isFwd);
          fighter.lastTap[act] = -9;
        } else {
          fighter.lastTap[act] = now;
        }
      }
    }

    _readPlayerInput(slot) {
      const set = this.held[slot];
      const t = slot === 'p1' ? this.touchHeld : null;
      const has = (a) => set.has(a) || (t ? t.has(a) : false);
      return {
        left: has('left'), right: has('right'), up: has('up'), down: has('down'),
        guard: has('guard'),
        light: false, heavy: false, kick: false, ranged: false, shadow: false
      };
    }

    /* Main fixed-timestep simulation step (dt = 1/60s) */
    step(realDt) {
      if (this.paused) return;
      this.time += realDt;

      // Real-time decay of camera shake, flashes & eclipse even during hit-stop!
      this._updateCamera(realDt);
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - realDt * 4.5);
      if (this.eclipse > 0 && !this._hasActiveAstra()) {
        this.eclipse = Math.max(0, this.eclipse - realDt * 1.9);
      }

      // Single-owner hit-stop freeze
      if (this.time < this.hitstopUntil) return;

      // Slow-motion easing
      if (this.slowMoTimer > 0) {
        this.slowMoTimer -= realDt;
        if (this.slowMoTimer <= 0) this.slowMo = 1.0;
      }

      const dt = realDt * this.slowMo;
      this.simTime += dt;

      // Round intro / end timers
      if (this.phase === 'intro') {
        this.phaseTimer -= realDt;
        if (this.phaseTimer <= 0.45 && this.phaseTimer + realDt > 0.45) {
          CY.events.emit('banner', { show: true, sub: '', main: 'FIGHT!' });
        }
        if (this.phaseTimer <= 0) {
          this.phase = 'fighting';
          CY.events.emit('banner', { show: false });
        }
      } else if (this.phase === 'round_end') {
        this.phaseTimer -= realDt;
        if (this.phaseTimer <= 0) {
          this._advanceAfterRound();
        }
      }

      // Sample inputs
      let inp1, inp2;
      if (this.mode === 'demo') {
        inp1 = this.ai1.update(this.p1, this.p2, this.projectiles, dt, true);
        inp2 = this.ai2.update(this.p2, this.p1, this.projectiles, dt, true);
        if (this.p1.hp < 180) this.p1.hp = this.p1.maxHp;
        if (this.p2.hp < 180) this.p2.hp = this.p2.maxHp;
      } else if (this.mode === 'versus') {
        inp1 = this._readPlayerInput('p1');
        inp2 = this._readPlayerInput('p2');
      } else {
        inp1 = this._readPlayerInput('p1');
        inp2 = this.ai2.update(this.p2, this.p1, this.projectiles, dt, false);
        // Feed AI edge presses into buffer for parity with player rules
        ['light', 'heavy', 'kick', 'ranged', 'shadow', 'up'].forEach((a) => {
          if (inp2[a]) this.p2.buffer.press(a, this.simTime);
        });
        if (inp2.dashF) this._startDash(this.p2, true);
        if (inp2.dashB) this._startDash(this.p2, false);
        if (inp2.guard && !this.p2.prevInp.guard) this.p2.parryTimer = C.PARRY_WINDOW;
      }

      const canAct = this.phase === 'fighting';
      this._updateFighter(this.p1, this.p2, canAct ? inp1 : {}, dt);
      this._updateFighter(this.p2, this.p1, canAct ? inp2 : {}, dt);
      this.p1.prevInp = inp1;
      this.p2.prevInp = inp2;

      // Pushbox separation & auto-facing
      this._resolvePushboxes();
      this._updateFacing(this.p1, this.p2);
      this._updateFacing(this.p2, this.p1);

      // Combat hit detection + Weapon Clash check!
      if (canAct) {
        if (!this._checkWeaponClash(this.p1, this.p2)) {
          this._checkMeleeHit(this.p1, this.p2);
          this._checkMeleeHit(this.p2, this.p1);
        }
      }

      // Projectiles & Chhāyā Astra effects
      this._updateProjectiles(dt);
      this._updateEffects(dt);
      this._updateParticles(dt);
      this._updateCallouts(dt);

      // Update secondary cloth/tail physics & trailing HP bars
      if (CY.updateRigVisuals) {
        CY.updateRigVisuals(this.p1, dt, this.time);
        CY.updateRigVisuals(this.p2, dt, this.time);
      }

      [this.p1, this.p2].forEach((f) => {
        if (f.hpTrail > f.hp) f.hpTrail = Math.max(f.hp, f.hpTrail - dt * 290);
        else f.hpTrail = f.hp;
      });

      // Round timer & Training regen
      if (this.mode === 'training') {
        if (this.p2.state === 'idle' && this.p2.hp < this.p2.maxHp) {
          this.p2.hp = Math.min(this.p2.maxHp, this.p2.hp + dt * 260);
        }
        if (this.p1.hp < this.p1.maxHp * 0.4) this.p1.hp = this.p1.maxHp;
      } else if (this.phase === 'fighting' && this.mode !== 'demo') {
        this.roundClock = Math.max(0, this.roundClock - dt);
        if (this.roundClock <= 0) {
          const winner = this.p1.hp >= this.p2.hp ? this.p1 : this.p2;
          this._endRound(winner, 'TIME OVER');
        }
        // Adaptive music intensity boost when HP < 35% or Shadow Form active
        const climax = this.p1.hp < this.p1.maxHp * 0.35 || this.p2.hp < this.p2.maxHp * 0.35 || this.p1.shadowFormTimer > 0 || this.p2.shadowFormTimer > 0;
        CY.audio.setMusicState(true, climax ? 2 : 1);
      }

      if (this.mode !== 'demo') this._emitHud();
    }

    _updateFighter(f, foe, inp, dt) {
      f.stateTime += dt;
      if (f.invulnTimer > 0) f.invulnTimer -= dt;
      if (f.parryTimer > 0) f.parryTimer -= dt;
      if (f.hitFlash > 0) f.hitFlash -= dt;
      if (f.rangedCd > 0) f.rangedCd = Math.max(0, f.rangedCd - dt);
      if (f.shadowFormTimer > 0) f.shadowFormTimer = Math.max(0, f.shadowFormTimer - dt);
      if (f.comboTimer > 0) {
        f.comboTimer -= dt;
        if (f.comboTimer <= 0) f.comboCount = 0;
      }
      f.armorActive = false;

      const fwdHeld = (f.facing === 1 && inp.right) || (f.facing === -1 && inp.left);
      const backHeld = (f.facing === 1 && inp.left) || (f.facing === -1 && inp.right);

      // Update active attack / shadow cast
      if (f.state === 'shadow_cast') {
        this._updateShadowCast(f, foe, dt);
      } else if (f.state === 'attack') {
        f.moveTime += dt;
        const m = f.move;
        f.armorActive = !!(m.armor && f.moveTime >= m.startup * 0.3 && f.moveTime < m.startup + m.active);
        if (f.moveTime >= m.startup && f.moveTime < m.startup + m.active && !m.didLunge) {
          m.didLunge = true;
          if (m.lungeVel && f.grounded) f.vx = f.facing * m.lungeVel;
          if (m.isRanged) this._spawnProjectile(f);
          else if (this.mode !== 'demo') CY.audio.play(m.sfx || 'whoosh');
        }
        // Combo chain cancel OR snappy recovery-cancel into Dash/Guard!
        const inRecovery = f.moveTime >= m.startup + m.active;
        if (m.chainTo && f.moveHit && f.moveTime >= m.cancelFrom && f.buffer.consume('light', this.simTime)) {
          this._startMove(f, m.chainTo);
        } else if (m.key === 'lowPoke' && f.moveHit && f.moveTime >= m.cancelFrom && f.buffer.consume('heavy', this.simTime)) {
          this._startMove(f, 'sweep');
        } else if (inRecovery && f.grounded && f.buffer.consume('dash', this.simTime)) {
          this._startDash(f, !backHeld);
        } else if (f.moveTime >= m.startup + m.active + m.recovery) {
          f.move = null;
          f.state = f.grounded ? 'idle' : 'jump';
          f.stateTime = 0;
        }
      } else if (f.state === 'throw') {
        if (f.stateTime > 0.18 && !f.throwSlammed) {
          f.throwSlammed = true;
          const dmg = Math.round(115 * (f.shadowFormTimer > 0 ? 1.2 : 1));
          this._applyDamage(foe, f, dmg, false);
          foe.state = 'knockdown';
          foe.stateTime = 0;
          foe.vx = f.facing * 360;
          foe.vy = -340;
          foe.grounded = false;
          this._addTrauma(0.68);
          this._hitstop(0.11);
          this._spawnSparks(foe.x, foe.y - 40, '#ffe08a', 20);
          this._callout(foe.x, foe.y - 130, 'THROW!', '#ffe08a');
          if (this.mode !== 'demo') CY.audio.play('throw');
          this._gainShadow(f, 16);
        }
        if (f.stateTime >= 0.44) {
          f.state = 'idle';
          f.stateTime = 0;
          f.throwSlammed = false;
        }
      } else if (f.state === 'dash_f' || f.state === 'dash_b' || f.state === 'roll') {
        if (f.stateTime >= (f.state === 'roll' ? 0.34 : 0.22)) {
          f.state = 'idle';
          f.stateTime = 0;
          f.vx *= 0.25;
        }
      } else if (f.state === 'hitstun' || f.state === 'blockstun') {
        if (f.stateTime >= f.stunDur) {
          f.state = f.grounded ? 'idle' : 'jump';
          f.stateTime = 0;
        }
      } else if (f.state === 'launched') {
        if (f.grounded && f.stateTime > 0.14) {
          f.state = 'knockdown';
          f.stateTime = 0;
          this._spawnDust(f.x, 0, 12);
          if (this.mode !== 'demo') CY.audio.play('land');
          this._addTrauma(0.28);
        }
      } else if (f.state === 'knockdown') {
        if (f.stateTime >= 0.62) {
          f.state = 'wakeup';
          f.stateTime = 0;
          f.invulnTimer = 0.26;
        }
      } else if (f.state === 'wakeup') {
        if (f.stateTime >= 0.26) {
          f.state = 'idle';
          f.stateTime = 0;
          f.airHitsTaken = 0;
        }
      } else if (f.state !== 'victory' && f.state !== 'defeat') {
        // Free action states: idle, walk, crouch, block, jump
        if (!f.grounded) {
          f.state = 'jump';
          if (f.buffer.consume('light', this.simTime) || f.buffer.consume('heavy', this.simTime)) {
            this._startMove(f, 'airAttack');
          }
        } else {
          // Highest priority: Chhāyā Astra!
          if (f.shadow >= C.MAX_SHADOW && f.buffer.consume('shadow', this.simTime)) {
            this._startShadowAstra(f, foe);
          } else if (f.buffer.consume('dash', this.simTime)) {
            this._startDash(f, !backHeld);
          } else if (f.buffer.consume('ranged', this.simTime) && f.rangedCd <= 0) {
            this._startMove(f, 'ranged');
            f.rangedCd = f.def.ranged.cooldown || C.RANGED_COOLDOWN;
          } else if (f.buffer.consume('heavy', this.simTime)) {
            if (inp.down) this._startMove(f, 'sweep');
            else if (backHeld) this._startMove(f, 'launcher');
            else if (fwdHeld) this._startMove(f, 'lunge');
            else this._startMove(f, 'heavy');
          } else if (f.buffer.consume('light', this.simTime)) {
            if (inp.down) this._startMove(f, 'lowPoke');
            else if (fwdHeld) this._startMove(f, 'advJab');
            else this._startMove(f, 'light1');
          } else if (f.buffer.consume('kick', this.simTime)) {
            const d = Math.abs(foe.x - f.x);
            if (d <= C.THROW_DIST && foe.grounded && foe.state !== 'knockdown' && foe.state !== 'wakeup' && foe.invulnTimer <= 0) {
              this._startThrow(f, foe);
            } else {
              this._startMove(f, 'kick');
            }
          } else if (f.buffer.consume('up', this.simTime)) {
            f.vy = f.def.jumpVel;
            f.grounded = false;
            f.crouching = false;
            f.state = 'jump';
            f.stateTime = 0;
            f.vx = (inp.right ? 1 : inp.left ? -1 : 0) * f.def.speed * 0.92;
            this._spawnDust(f.x, 0, 7);
          } else if (inp.down) {
            f.crouching = true;
            f.vx = 0;
            f.state = inp.guard || backHeld ? 'block' : 'crouch';
          } else if (inp.guard) {
            f.crouching = false;
            f.vx = 0;
            f.state = 'block';
          } else if (fwdHeld) {
            f.crouching = false;
            f.vx = f.facing * f.def.speed * (f.shadowFormTimer > 0 ? 1.16 : 1);
            f.state = 'walk_f';
          } else if (backHeld) {
            f.crouching = false;
            // Walk back slowly AND auto-block when enemy attacks!
            f.vx = -f.facing * f.def.speed * 0.78;
            f.state = foe.state === 'attack' || foe.state === 'shadow_cast' ? 'block' : 'walk_b';
          } else {
            f.crouching = false;
            f.vx = 0;
            f.state = 'idle';
          }
        }
      }

      // Apply gravity, ground bounce, horizontal drag & stage clamping
      if (!f.grounded || f.vy < 0) {
        f.vy += C.GRAVITY * dt;
        f.y += f.vy * dt;
        if (f.y >= 0) {
          f.y = 0;
          if (f.state === 'launched' && f.vy > 480) {
            f.vy = -f.vy * 0.34;
            this._spawnDust(f.x, 0, 10);
          } else {
            f.vy = 0;
            f.grounded = true;
            if (f.state === 'jump' || f.state === 'attack') {
              f.state = 'idle';
              f.move = null;
              this._spawnDust(f.x, 0, 5);
              if (this.mode !== 'demo') CY.audio.play('land');
            }
          }
        }
      }

      // Horizontal friction during non-walking states
      if (f.state !== 'walk_f' && f.state !== 'walk_b' && f.state !== 'jump' && f.state !== 'dash_f' && f.state !== 'dash_b' && f.state !== 'roll') {
        f.vx *= Math.exp(-9.5 * dt);
      }

      f.x += f.vx * dt;
      if (f.x < C.STAGE_LEFT + 34) {
        f.x = C.STAGE_LEFT + 34;
        if (f.state === 'launched' && Math.abs(f.vx) > 280) {
          f.vx = Math.abs(f.vx) * 0.45; // corner wall bounce!
          this._spawnSparks(f.x, f.y - 80, '#ffd480', 10);
        } else {
          f.vx = 0;
        }
      } else if (f.x > C.STAGE_RIGHT - 34) {
        f.x = C.STAGE_RIGHT - 34;
        if (f.state === 'launched' && Math.abs(f.vx) > 280) {
          f.vx = -Math.abs(f.vx) * 0.45;
          this._spawnSparks(f.x, f.y - 80, '#ffd480', 10);
        } else {
          f.vx = 0;
        }
      }

      // Drive target skeletal pose smoothly
      const targetPose = this._selectPose(f);
      if (CY.lerpPose) {
        CY.lerpPose(f.rig.pose, targetPose, 1 - Math.exp(-22 * dt));
      } else {
        const k = Object.keys(CY.BASE_POSE);
        const sm = 1 - Math.exp(-22 * dt);
        for (let i = 0; i < k.length; i++) {
          const key = k[i];
          const tv = targetPose[key] !== undefined ? targetPose[key] : CY.BASE_POSE[key];
          f.rig.pose[key] = CY.lerp(f.rig.pose[key], tv, sm);
        }
      }
    }

    _startMove(f, key) {
      const base = f.def.moves[key];
      if (!base) return;
      f.state = 'attack';
      f.stateTime = 0;
      f.moveTime = 0;
      f.moveHit = false;
      f.crouching = key === 'sweep';
      f.move = Object.assign({ key, didLunge: false }, base);
      f.vx *= 0.25;
      f.lastMoveFrame = `${base.name} (${Math.round(base.startup * 60)}f)`;
    }

    _startDash(f, isFwd) {
      if (f.isBusy() || !f.grounded) return;
      f.state = isFwd ? 'dash_f' : 'roll';
      f.stateTime = 0;
      f.vx = f.facing * (isFwd ? 690 : -590);
      if (!isFwd) f.invulnTimer = 0.24; // evasive i-frames!
      this._spawnDust(f.x, 0, 8);
      if (this.mode !== 'demo') CY.audio.play('dash');
    }

    _startThrow(f, foe) {
      f.state = 'throw';
      f.stateTime = 0;
      f.throwSlammed = false;
      f.vx = 0;
      foe.state = 'hitstun';
      foe.stunDur = 0.52;
      foe.stateTime = 0;
      foe.x = f.x + f.facing * 52;
      foe.vx = 0;
    }

    _startShadowAstra(f, foe) {
      f.shadow = 0;
      f.shadowFormTimer = C.SHADOW_FORM_DURATION;
      f.state = 'shadow_cast';
      f.stateTime = 0;
      f.astraPhase = 0;
      f.astraTimer = 0;
      f.astraHitDone = false;
      f.invulnTimer = 0.72;
      f.vx = 0;
      f.stats.astrasUsed++;
      this.eclipse = 1.0;
      this.slowMo = 0.45;
      this.slowMoTimer = 0.34;
      this._addTrauma(0.55);
      this._spawnRing(f.x, f.y - 95, f.def.astra.color, 180);
      this._callout(f.x, f.y - 165, f.def.astra.name.toUpperCase() + '!', f.def.astra.color);
      if (this.mode !== 'demo') CY.audio.play('shadowStart');
    }

    _updateShadowCast(f, foe, dt) {
      const astra = f.def.astra;
      f.astraTimer += dt;
      this.eclipse = Math.max(this.eclipse, 0.86);

      if (f.astraPhase === 0 && f.astraTimer >= astra.windup) {
        f.astraPhase = 1;
        f.astraTimer = 0;
        if (this.mode !== 'demo') CY.audio.play('astraHit');
        this._addTrauma(0.85);
        this._flash(astra.color, 0.28);

        if (astra.type === 'beam') {
          this.effects.push({
            type: 'beam', owner: f.slot, x: f.x + f.facing * 30, y: f.y - 102,
            dir: f.facing, color: astra.color, core: astra.core, life: 0.45, maxLife: 0.45
          });
          CY.events.emit('vfx_astra', { type: 'beam', x: f.x + f.facing * 30, y: f.y - 102, dir: f.facing, color: astra.color });
          if (Math.sign(foe.x - f.x) === f.facing || Math.abs(foe.x - f.x) < 120) {
            this._hitByAstra(foe, f, astra.damage, 520, -430);
          }
        } else if (astra.type === 'pillar') {
          const px = foe.x;
          this.effects.push({
            type: 'pillar', owner: f.slot, x: px, y: 0, width: 130,
            color: astra.color, core: astra.core, life: 0.52, maxLife: 0.52
          });
          CY.events.emit('vfx_astra', { type: 'pillar', x: px, color: astra.color });
          this._spawnSparks(px, -80, astra.color, 34);
          if (Math.abs(foe.x - px) < 115 && foe.invulnTimer <= 0.15) {
            this._hitByAstra(foe, f, astra.damage, 260, -680);
          }
        } else if (astra.type === 'shockwave') {
          this.effects.push({
            type: 'shockwave', owner: f.slot, x: f.x + f.facing * 50, y: 0,
            dir: f.facing, color: astra.color, core: astra.core, life: 0.54, maxLife: 0.54, radius: 60
          });
          CY.events.emit('vfx_astra', { type: 'shockwave', x: f.x + f.facing * 50, color: astra.color });
          this._spawnDust(f.x + f.facing * 50, 0, 24);
          if (Math.abs(foe.x - f.x) < 420 && foe.y > -75) {
            this._hitByAstra(foe, f, astra.damage, 560, -520);
          }
        } else if (astra.type === 'chakramStorm') {
          this.slowMo = 0.52;
          this.slowMoTimer = 0.4;
          this.projectiles.push({
            owner: f.slot, x: f.x + f.facing * 50, y: f.y - 95,
            vx: f.facing * 720, type: 'chakram', radius: 52,
            damage: astra.damage, color: astra.color, spin: 0, isAstra: true, hit: false
          });
        } else if (astra.type === 'dashBarrage') {
          const startX = f.x;
          const targetX = CY.clamp(foe.x + f.facing * 120, C.STAGE_LEFT + 60, C.STAGE_RIGHT - 60);
          f.x = targetX;
          this.effects.push({
            type: 'slashLine', x1: startX, y1: -98, x2: targetX, y2: -98,
            color: astra.color, core: astra.core, life: 0.46, maxLife: 0.46
          });
          CY.events.emit('vfx_astra', { type: 'slashLine', x1: startX, y1: -98, x2: targetX, y2: -98, color: astra.color });
          this._hitByAstra(foe, f, astra.damage, 320, -480);
          f.facing = foe.x >= f.x ? 1 : -1;
        } else if (astra.type === 'meteorLeap') {
          const px = foe.x;
          f.x = CY.clamp(px - f.facing * 45, C.STAGE_LEFT + 60, C.STAGE_RIGHT - 60);
          this.effects.push({
            type: 'shockwave', owner: f.slot, x: px, y: 0,
            dir: f.facing, color: astra.color, core: astra.core, life: 0.50, maxLife: 0.50, radius: 90
          });
          CY.events.emit('vfx_astra', { type: 'shockwave', x: px, color: astra.color });
          this._spawnSparks(px, -30, astra.color, 34);
          this._hitByAstra(foe, f, astra.damage, 440, -610);
        }
      } else if (f.astraPhase === 1 && f.astraTimer >= astra.duration) {
        f.state = 'idle';
        f.stateTime = 0;
        f.invulnTimer = 0;
      }
    }

    _hitByAstra(defend, atk, damage, push, vy) {
      if (defend.invulnTimer > 0 && defend.state === 'roll') {
        this._callout(defend.x, defend.y - 140, 'EVADED!', '#80f0ff');
        return;
      }
      this._applyDamage(defend, atk, damage, false);
      defend.state = 'launched';
      defend.stateTime = 0;
      defend.grounded = false;
      defend.vx = atk.facing * push;
      defend.vy = vy;
      defend.hitFlash = 0.16;
      this._hitstop(0.13);
      this._spawnSparks(defend.x, defend.y - 95, atk.def.astra.color, 30);
    }

    _checkMeleeHit(atk, def) {
      if (atk.state !== 'attack' || !atk.move || atk.move.isRanged || atk.moveHit) return;
      const m = atk.move;
      if (atk.moveTime < m.startup || atk.moveTime > m.startup + m.active) return;
      if (def.invulnTimer > 0 || def.state === 'knockdown' || def.state === 'defeat') return;

      // Hitbox vs Hurtbox (scaled generously to feel crisp & rewarding!)
      const hx1 = atk.facing === 1 ? atk.x + 12 : atk.x - m.reach;
      const hx2 = atk.facing === 1 ? atk.x + m.reach : atk.x - 12;
      const hy1 = atk.y + m.yMin;
      const hy2 = atk.y + m.yMax;

      const dHalfW = def.def.bodyBuild === 'titan' ? 32 : 25;
      const dTop = def.y - (def.crouching ? 96 : 154);
      const dBot = def.y;

      const overlapX = hx1 <= def.x + dHalfW && hx2 >= def.x - dHalfW;
      const overlapY = hy1 <= dBot && hy2 >= dTop;
      if (!overlapX || !overlapY) return;

      atk.moveHit = true;
      const contactX = (atk.x + def.x) * 0.5 + atk.facing * 20;
      const contactY = CY.clamp((hy1 + hy2) * 0.5, dTop + 18, dBot - 20);

      // Determine block & parry
      const blocking = def.state === 'block' || def.state === 'blockstun';
      const guardValid = blocking && !(m.height === 'low' && !def.crouching) && !m.armorBreak;
      const isParry = guardValid && def.parryTimer > 0;

      if (isParry) {
        def.parryTimer = 0;
        def.stats.parries++;
        this._gainShadow(def, def.def.headgear === 'karna' ? 30 : 24);
        atk.state = 'hitstun';
        atk.stunDur = 0.42;
        atk.stateTime = 0;
        atk.move = null;
        atk.vx = -atk.facing * 210;
        this._hitstop(0.11);
        this._addTrauma(0.5);
        this._spawnRing(contactX, contactY, '#ffe98a', 95);
        this._spawnSparks(contactX, contactY, '#fff0ad', 24);
        CY.events.emit('vfx_parry', { x: contactX, y: contactY });
        this._callout(def.x, def.y - 165, 'PARRY!', '#ffe98a');
        if (this.mode !== 'demo') CY.audio.play('parry');
        this.lastAdv = '+16f';
        return;
      }

      if (guardValid) {
        const chip = Math.round(m.chip * (atk.shadowFormTimer > 0 ? 1.8 : 1));
        def.hp = Math.max(1, def.hp - chip);
        def.state = 'blockstun';
        def.stunDur = m.blockstun;
        def.stateTime = 0;
        def.vx = atk.facing * m.pushback * 0.65;
        this._gainShadow(atk, 7);
        this._gainShadow(def, 9);
        this._hitstop(m.hitstop * 0.7);
        this._addTrauma(0.24);
        this._spawnSparks(contactX, contactY, '#a8e8ff', 14);
        this._callout(contactX, contactY - 30, 'BLOCK', '#a8e8ff');
        if (this.mode !== 'demo') CY.audio.play('block');
        this.lastAdv = `-${Math.round((m.recovery - m.blockstun) * 60)}f`;
        return;
      }

      // Check Defender Super-Armor (Bheem / Duryodhan / Bali heavy swings!)
      if (def.armorActive && !m.armorBreak) {
        const reduced = Math.round(m.damage * 0.65);
        this._applyDamage(def, atk, reduced, false);
        def.hitFlash = 0.09;
        this._spawnSparks(contactX, contactY, '#ffc857', 12);
        this._callout(def.x, def.y - 150, 'ARMOR!', '#ffc857');
        if (this.mode !== 'demo') CY.audio.play('block');
        return;
      }

      // Clean Hit! Check Counter-Hit & Crit
      const isCounter = def.state === 'attack';
      const isCrit = Math.random() < (m.critChance || 0.1) + (atk.shadowFormTimer > 0 ? 0.1 : 0);
      const rageMult = atk.def.lowHpRage && atk.hp < atk.maxHp * 0.45 ? 1.18 : 1;
      const shadowMult = atk.shadowFormTimer > 0 ? 1.18 : 1;
      const comboMult = Math.max(C.COMBO_MIN_MULT, 1 - atk.comboCount * C.COMBO_SCALING_STEP);
      let dmg = Math.round(m.damage * rageMult * shadowMult * comboMult * (isCounter ? 1.24 : 1) * (isCrit ? 1.32 : 1));

      // Apply damage & combo
      atk.comboCount++;
      atk.comboTimer = 1.45;
      if (atk.comboCount > atk.stats.maxCombo) atk.stats.maxCombo = atk.comboCount;
      this._applyDamage(def, atk, dmg, false);

      // Bali's Trait: Half-Strength Drain (extra shadow energy!)
      const gain = atk.def.id === 'bali' ? 18 : 12;
      this._gainShadow(atk, gain);
      this._gainShadow(def, 10);

      // Hit reaction (launch / knockdown / hitstun)
      def.hitFlash = 0.1;
      def.rig.pose.scaleX = 0.92;
      def.rig.pose.scaleY = 1.07;
      if (m.launch || m.knockdown || !def.grounded) {
        def.state = 'launched';
        def.stateTime = 0;
        def.grounded = false;
        def.airHitsTaken++;
        def.vx = atk.facing * m.pushback * (m.launch ? 0.55 : 0.92);
        def.vy = (m.launchVy || -420) * Math.max(0.62, 1 - def.airHitsTaken * 0.08);
      } else {
        def.state = 'hitstun';
        def.stunDur = m.hitstun;
        def.stateTime = 0;
        def.vx = atk.facing * m.pushback;
      }

      // Juice & unmistakable attack hit visibility!
      this._hitstop(isCrit || isCounter ? m.hitstop + 0.035 : m.hitstop + 0.012);
      if (this.mode !== 'demo') {
        CY.audio.play('hitImpact');
        const label = isCrit ? `CRIT -${dmg}!` : isCounter ? `COUNTER -${dmg}!` : `-${dmg}`;
        const col = isCrit ? '#ffe86a' : isCounter ? '#ff8b5a' : '#fff4d4';
        this._callout(def.x, def.y - 148, label, col);
      }
      this._addTrauma(isCrit ? 0.65 : m.damage > 100 ? 0.5 : 0.3);
      this._spawnSparks(contactX, contactY, isCrit ? '#ffe98a' : m.spark || '#ffd080', isCrit ? 24 : 13, def.slot);
      if (isCrit) {
        this._callout(def.x, def.y - 165, 'CRITICAL!', '#ffe98a');
        if (this.mode !== 'demo') CY.audio.play('crit');
      } else if (isCounter) {
        this._callout(def.x, def.y - 165, 'COUNTER!', '#ff9157');
      } else if (m.height === 'low' && blocking) {
        this._callout(def.x, def.y - 155, 'LOW SWEEP!', '#7ee8ff');
      }
      if (this.mode !== 'demo') CY.audio.play(m.damage > 100 ? 'maceHeavy' : m.sfx || 'kick');

      // Training metrics
      this.lastDmg = dmg;
      this.lastMoveName = m.name;
      this.lastAdv = `+${Math.round((m.hitstun - m.recovery) * 60)}f`;
    }

    _spawnProjectile(f) {
      const r = f.def.ranged;
      this.projectiles.push({
        owner: f.slot,
        x: f.x + f.facing * 54,
        y: f.y - 98,
        vx: f.facing * r.speed,
        type: r.type,
        radius: r.radius,
        damage: r.damage,
        color: r.color,
        spin: 0,
        isAstra: false,
        hit: false
      });
      if (this.mode !== 'demo') CY.audio.play(r.sfx || 'bow');
    }

    _updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        p.spin += dt * 15;
        if (Math.abs(p.x) > C.STAGE_RIGHT + 140) {
          this.projectiles.splice(i, 1);
          continue;
        }
        const foe = p.owner === 0 ? this.p2 : this.p1;
        const atk = p.owner === 0 ? this.p1 : this.p2;
        if (foe.invulnTimer > 0 && foe.state === 'roll') continue;
        if (foe.state === 'knockdown') continue;

        const dTop = foe.y - (foe.crouching ? 88 : 150);
        if (Math.abs(p.x - foe.x) < p.radius + 26 && p.y >= dTop && p.y <= foe.y) {
          const blocking = (foe.state === 'block' || foe.state === 'blockstun') && !p.isAstra;
          if (blocking) {
            foe.hp = Math.max(1, foe.hp - Math.round(p.damage * 0.16));
            foe.state = 'blockstun';
            foe.stunDur = 0.16;
            foe.stateTime = 0;
            this._gainShadow(foe, 10);
            this._spawnSparks(p.x, p.y, '#9ef0ff', 10);
            if (this.mode !== 'demo') CY.audio.play('block');
          } else {
            this._applyDamage(foe, atk, p.damage, false);
            foe.state = p.isAstra ? 'launched' : 'hitstun';
            foe.stateTime = 0;
            if (p.isAstra) {
              foe.grounded = false;
              foe.vy = -520;
              foe.vx = Math.sign(p.vx) * 460;
              this._hitstop(0.11);
            } else {
              foe.stunDur = 0.28;
              foe.vx = Math.sign(p.vx) * 200;
              this._hitstop(0.055);
            }
            this._gainShadow(atk, 10);
            this._addTrauma(p.isAstra ? 0.72 : 0.34);
            this._spawnSparks(p.x, p.y, p.color, p.isAstra ? 28 : 14);
            if (this.mode !== 'demo') CY.audio.play(p.isAstra ? 'astraHit' : 'blade');
          }
          if (!p.isAstra) this.projectiles.splice(i, 1);
          else if (!p.hit) p.hit = true;
        }
      }
    }

    _applyDamage(victim, attacker, dmg) {
      if (this.mode === 'demo') {
        victim.hp = Math.max(120, victim.hp - Math.round(dmg * 0.45));
        return;
      }
      victim.hp = Math.max(0, victim.hp - dmg);
      attacker.stats.damageDealt += dmg;
      if (victim.hp <= 0 && this.mode !== 'training' && this.phase === 'fighting') {
        this._endRound(attacker, 'K.O.!');
      }
    }

    _gainShadow(f, amount) {
      f.shadow = Math.min(C.MAX_SHADOW, f.shadow + amount * (f.def.shadowGainMult || 1));
    }

    _endRound(winner, label) {
      this.phase = 'round_end';
      this.phaseTimer = 3.85; // Full live Victory Dance + Defeat scene before transitioning!
      winner.roundsWon++;
      const loser = winner === this.p1 ? this.p2 : this.p1;
      winner.state = 'victory';
      winner.stateTime = 0;
      loser.state = 'defeat';
      loser.stateTime = 0;
      loser.grounded = false;
      loser.vy = -310;
      loser.vx = -winner.facing * 235;
      this.slowMo = 0.36;
      this.slowMoTimer = 0.85;
      this._addTrauma(0.95);
      this._flash('#ffe8a8', 0.30);
      CY.audio.play('ko');
      setTimeout(() => {
        if (this.phase === 'round_end' || this.phase === 'match_end') CY.audio.play('crowdCheer');
      }, 650);
      const isPerfect = winner.hp === winner.maxHp;
      const quote = CY.QUOTES && CY.QUOTES[winner.def.id] ? CY.QUOTES[winner.def.id].win : '';
      this._roundWinner = winner;
      this._roundLoser = loser;
      CY.events.emit('banner', { show: true, sub: isPerfect ? 'PERFECT VICTORY' : winner.def.name, main: label, quote });
      // Speak winner's victory dialogue right as KO slow-mo resolves!
      setTimeout(() => {
        if ((this.phase === 'round_end' || this.phase === 'match_end') && this.mode !== 'demo') {
          CY.audio.speakLine(winner.def.id, 'win');
        }
      }, 900);
      this._emitHud();
    }

    _advanceAfterRound() {
      const winner = this.p1.roundsWon >= C.ROUNDS_TO_WIN ? this.p1 : this.p2.roundsWon >= C.ROUNDS_TO_WIN ? this.p2 : null;
      if (!winner) {
        this.round++;
        this.startRound();
        return;
      }

      // Match finished! Keep stage open so winner keeps dancing behind sleek top/bottom result frame!
      this.phase = 'match_end';
      CY.events.emit('banner', { show: false });
      const p1Won = winner === this.p1;
      const loser = winner === this.p1 ? this.p2 : this.p1;
      if (p1Won) {
        CY.settings.bestWins = (CY.settings.bestWins || 0) + 1;
        if (this.mode === 'arcade' && this.arcadeStage >= this.arcadeQueue.length - 1) {
          if (!CY.settings.arcadeCleared.includes(this.p1.def.id)) {
            CY.settings.arcadeCleared.push(this.p1.def.id);
          }
        }
        CY.saveSettings();
        CY.audio.play('shankh');
      } else {
        CY.audio.play('defeatBell');
      }
      const winQuote = CY.QUOTES && CY.QUOTES[winner.def.id] ? CY.QUOTES[winner.def.id].win : '';
      const loseQuote = CY.QUOTES && CY.QUOTES[loser.def.id] ? CY.QUOTES[loser.def.id].lose : '';
      // Speak defeat line for human player on loss
      if (!p1Won && this.mode !== 'versus' && this.mode !== 'demo') {
        CY.audio.speakLine(this.p1.def.id, 'lose');
      }
      CY.events.emit('match_ended', {
        winnerSlot: winner.slot,
        winnerId: winner.def.id,
        winnerName: winner.def.name,
        loserName: loser.def.name,
        winQuote,
        loseQuote,
        p1Won,
        mode: this.mode,
        arcadeMore: this.mode === 'arcade' && p1Won && this.arcadeStage < this.arcadeQueue.length - 1,
        arcadeComplete: this.mode === 'arcade' && p1Won && this.arcadeStage >= this.arcadeQueue.length - 1,
        stage: this.arcadeStage + 1,
        totalStages: this.arcadeQueue.length,
        damage: this.p1.stats.damageDealt,
        maxCombo: this.p1.stats.maxCombo,
        parries: this.p1.stats.parries
      });
    }

    _resolvePushboxes() {
      const dx = this.p2.x - this.p1.x;
      const dist = Math.abs(dx);
      const overlap = C.PUSH_DIST - dist;
      if (overlap > 0 && Math.abs(this.p1.y - this.p2.y) < 105) {
        const dir = dx >= 0 ? 1 : -1;
        this.p1.x = CY.clamp(this.p1.x - dir * overlap * 0.5, C.STAGE_LEFT + 34, C.STAGE_RIGHT - 34);
        this.p2.x = CY.clamp(this.p2.x + dir * overlap * 0.5, C.STAGE_LEFT + 34, C.STAGE_RIGHT - 34);
      }
    }

    _updateFacing(f, foe) {
      if (f.grounded && !f.isBusy() && Math.abs(foe.x - f.x) > 8) {
        f.facing = foe.x >= f.x ? 1 : -1;
      }
    }

    _checkWeaponClash(a, b) {
      if (a.state !== 'attack' || b.state !== 'attack') return false;
      if (!a.move || !b.move || a.move.isRanged || b.move.isRanged) return false;
      if (a.moveHit || b.moveHit) return false;
      const aAct = a.moveTime >= a.move.startup && a.moveTime <= a.move.startup + a.move.active;
      const bAct = b.moveTime >= b.move.startup && b.moveTime <= b.move.startup + b.move.active;
      if (!aAct || !bAct) return false;
      if (Math.abs(a.x - b.x) > Math.max(a.move.reach, b.move.reach) + 28) return false;

      a.moveHit = true;
      b.moveHit = true;
      a.vx = -a.facing * 320;
      b.vx = -b.facing * 320;
      a.state = 'blockstun'; a.stunDur = 0.22; a.stateTime = 0; a.move = null;
      b.state = 'blockstun'; b.stunDur = 0.22; b.stateTime = 0; b.move = null;
      this._gainShadow(a, 14);
      this._gainShadow(b, 14);
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5 - 102;
      this._hitstop(0.11);
      this._addTrauma(0.62);
      this._spawnRing(mx, my, '#fff0ad', 120);
      this._spawnSparks(mx, my, '#ffe88a', 26);
      this._callout(mx, my - 58, 'CLASH!', '#ffe88a');
      if (this.mode !== 'demo') CY.audio.play('parry');
      return true;
    }

    _selectPose(f) {
      const P = CY.POSES;
      if (f.state === 'victory') return P.victory;
      if (f.state === 'defeat') return f.grounded ? P.knockdown : P.launched;
      if (f.state === 'shadow_cast') return f.astraPhase === 0 ? P.shadowCast : P.shadowRelease;
      if (f.state === 'throw') return f.stateTime < 0.18 ? P.throwGrab : P.throwSlam;
      if (f.state === 'attack' && f.move) {
        const m = f.move;
        if (f.moveTime < m.startup) return m.windPose;
        if (f.moveTime < m.startup + m.active) return m.hitPose;
        return m.recPose || P.idle;
      }
      if (f.state === 'block' || f.state === 'blockstun') return f.crouching ? P.blockLow : P.block;
      if (f.state === 'crouch') return P.crouch;
      if (f.state === 'hitstun') return P.hitstun;
      if (f.state === 'launched') return P.launched;
      if (f.state === 'knockdown') return P.knockdown;
      if (f.state === 'wakeup') return P.wakeup;
      if (f.state === 'dash_f') return P.dashF;
      if (f.state === 'dash_b') return P.dashB;
      if (f.state === 'roll') return P.roll;
      if (!f.grounded) return P.jumpUp;
      if (f.state === 'walk_f' || f.state === 'walk_b') {
        // 4-phase martial-arts stride cycle driven smoothly by simulation time
        const dir = f.state === 'walk_f' ? 1 : -1;
        const idx = Math.floor(((this.simTime * 8.2 + f.slot * 1.1) % 4 + 4) % 4);
        const seq = dir === 1 ? [P.walk0, P.walk1, P.walk2, P.walk3] : [P.walk2, P.walk3, P.walk0, P.walk1];
        return seq[idx];
      }
      return Math.sin(this.time * 3.8 + f.slot * 1.4) > 0 ? P.idle : P.idleB;
    }

    /* Effects, particles & callouts */
    _updateEffects(dt) {
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const e = this.effects[i];
        e.life -= dt;
        if (e.type === 'shockwave') e.radius += dt * 760;
        if (e.life <= 0) this.effects.splice(i, 1);
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    _updateCallouts(dt) {
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.y -= dt * 42;
        if (c.life <= 0) this.callouts.splice(i, 1);
      }
    }

    _spawnSparks(x, y, color, count, slot) {
      CY.events.emit('vfx_hit', { x, y, color, crit: count >= 22, heavy: count >= 18, slot });
      if (CY.settings.reduceMotion) count = Math.min(6, count);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 140 + Math.random() * 440;
        this.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
          life: 0.22 + Math.random() * 0.26, maxLife: 0.48,
          r: 2.5 + Math.random() * 3.8, color, grav: 650, ring: false
        });
      }
    }

    _spawnDust(x, y, count) {
      CY.events.emit('vfx_dust', { x, y, count });
      if (CY.settings.reduceMotion) count = Math.min(4, count);
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 32, y: y - 4,
          vx: (Math.random() - 0.5) * 200, vy: -40 - Math.random() * 120,
          life: 0.34 + Math.random() * 0.25, maxLife: 0.55,
          r: 5 + Math.random() * 7, color: 'rgba(215,195,165,0.55)', grav: -30, ring: false
        });
      }
    }

    _spawnRing(x, y, color, maxR) {
      CY.events.emit('vfx_ring', { x, y, color, radius: maxR });
      this.particles.push({ x, y, vx: 0, vy: 0, life: 0.38, maxLife: 0.38, r: maxR, color, grav: 0, ring: true });
    }

    _callout(x, y, text, color) {
      CY.events.emit('vfx_callout', { x, y, text, color });
      this.callouts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
    }

    _hasActiveAstra() {
      return this.p1.state === 'shadow_cast' || this.p2.state === 'shadow_cast';
    }

    _hitstop(dur) {
      if (this.mode === 'demo') return;
      this.hitstopUntil = Math.max(this.hitstopUntil, this.time + dur);
    }

    _addTrauma(amt) {
      this.cam.trauma = Math.min(1, this.cam.trauma + amt);
    }

    _flash(color, alpha) {
      if (CY.settings.reduceFlash) return;
      CY.events.emit('vfx_flash', { color, alpha });
      this.flashColor = color;
      this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    _updateCamera(realDt) {
      const c = this.cam;
      const midX = (this.p1.x + this.p2.x) * 0.5;
      const sep = Math.abs(this.p1.x - this.p2.x);
      const targetZoom = CY.settings.reduceMotion
        ? 1.0
        : CY.clamp(1.26 - sep / 1180, 0.9, 1.24) + (this._hasActiveAstra() ? 0.08 : 0);

      const sm = 1 - Math.exp(-6.5 * realDt);
      c.x = CY.lerp(c.x, CY.clamp(midX, -280, 280), sm);
      c.zoom = CY.lerp(c.zoom, targetZoom, sm);

      // Trauma shake decayed in real time so it never freezes during hit-stop!
      if (c.trauma > 0) {
        c.trauma = Math.max(0, c.trauma - 2.2 * realDt);
        const s = c.trauma * c.trauma * (CY.settings.shake || 0);
        c.t += realDt * 34;
        c.offX = Math.sin(c.t * 1.7) * 18 * s;
        c.offY = Math.sin(c.t * 2.3) * 12 * s;
      } else {
        c.offX = 0;
        c.offY = 0;
      }
    }

    /* Full 2.5D Render Pipeline */
    render(w, h) {
      const ctx = this.ctx;
      const baseScale = Math.min(w / 1020, h / 565);
      const scale = baseScale * this.cam.zoom;
      const groundScreenY = h * C.GROUND_SCREEN_RATIO + this.cam.offY;

      ctx.clearRect(0, 0, w, h);

      // 1. Arena sky & parallax silhouettes
      CY.arenas.drawSkyAndBackdrop(ctx, this.arena, w, h, this.cam.x, this.time, this.eclipse);

      // 2. Floor perspective plane
      CY.arenas.drawFloor(ctx, this.arena, w, h, this.cam.x, scale, groundScreenY, this.eclipse);

      // 3. World-space transform for fighters, weapons, VFX
      ctx.save();
      ctx.translate(w * 0.5 - this.cam.x * scale + this.cam.offX, groundScreenY);
      ctx.scale(scale, scale);

      // Subtle mirror reflections on polished Swarga Sabha & Kailash floors
      if (this.arena.id === 'swarga' || this.arena.id === 'kailash') {
        ctx.save();
        ctx.scale(1, -0.34);
        CY.drawFighter(ctx, this.p1, this.time, this.arena.rim, 0.14);
        CY.drawFighter(ctx, this.p2, this.time, this.arena.rim, 0.14);
        ctx.restore();
      }

      // Render fighters
      CY.drawFighter(ctx, this.p1, this.time, this.arena.rim);
      CY.drawFighter(ctx, this.p2, this.time, this.arena.rim);

      // Windup energy convergence vortex when charging Chhāyā Astra
      [this.p1, this.p2].forEach((f) => {
        if (f.state === 'shadow_cast' && f.astraPhase === 0) {
          const p = CY.clamp(f.astraTimer / Math.max(0.1, f.def.astra.windup), 0, 1);
          const col = f.def.astra.color;
          const r = 135 * (1 - p * 0.55) + 18;
          ctx.save();
          ctx.translate(f.x, f.y - 96);
          ctx.rotate(this.time * 9);
          ctx.strokeStyle = col;
          ctx.lineWidth = 4 + p * 4;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 1.45);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.65, Math.PI, Math.PI * 2.2);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Render projectiles
      this.projectiles.forEach((p) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        const dir = Math.sign(p.vx) || 1;
        ctx.scale(dir, 1);
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.isAstra ? 28 : 16;
        if (p.type === 'arrow') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-34, 0); ctx.lineTo(20, 0);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(28, 0); ctx.lineTo(12, -7); ctx.lineTo(12, 7);
          ctx.closePath();
          ctx.fill();
        } else if (p.type === 'chakram') {
          ctx.rotate(p.spin);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.isAstra ? 10 : 5;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 0.6, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.4);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.45, p.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Render signature Chhāyā Astra cinematic effects
      this.effects.forEach((e) => {
        const t = e.life / e.maxLife;
        ctx.save();
        if (e.type === 'beam') {
          const len = 980;
          const beamH = (44 + Math.sin(t * 20) * 8) * t;
          ctx.globalAlpha = CY.clamp(t * 1.4, 0, 1);
          ctx.fillStyle = e.color;
          ctx.fillRect(e.dir === 1 ? e.x : e.x - len, e.y - beamH, len, beamH * 2);
          ctx.fillStyle = e.core;
          ctx.fillRect(e.dir === 1 ? e.x : e.x - len, e.y - beamH * 0.42, len, beamH * 0.84);
        } else if (e.type === 'pillar') {
          const pw = e.width * t;
          const g = ctx.createLinearGradient(e.x - pw, 0, e.x + pw, 0);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(0.3, e.color);
          g.addColorStop(0.5, e.core);
          g.addColorStop(0.7, e.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(e.x - pw, -820, pw * 2, 830);
        } else if (e.type === 'shockwave') {
          ctx.strokeStyle = e.color;
          ctx.lineWidth = 14 * t;
          ctx.globalAlpha = t;
          ctx.beginPath();
          ctx.ellipse(e.x, -10, e.radius, 34 + e.radius * 0.1, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (e.type === 'slashLine') {
          ctx.strokeStyle = e.color;
          ctx.lineWidth = 24 * t;
          ctx.globalAlpha = t;
          ctx.beginPath();
          ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2);
          ctx.stroke();
          ctx.strokeStyle = e.core;
          ctx.lineWidth = 8 * t;
          ctx.stroke();
        }
        ctx.restore();
      });

      // Render particles
      this.particles.forEach((p) => {
        const a = CY.clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        if (p.ring) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 5 * a;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 - a * 0.72), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Optional Training Dojo Hitboxes
      if (this.showHitboxes && this.mode === 'training') {
        [this.p1, this.p2].forEach((f) => {
          const isDown = f.state === 'knockdown';
          const hw = isDown ? 58 : (f.def.bodyBuild === 'titan' ? 32 : 25);
          const htop = isDown ? 30 : (f.crouching ? 96 : 154);
          ctx.strokeStyle = isDown || f.invulnTimer > 0 ? 'rgba(180,195,215,0.55)' : '#3ef2ff';
          ctx.lineWidth = 2;
          ctx.strokeRect(f.x - hw, f.y - htop, hw * 2, htop);
          if (f.state === 'attack' && f.move && !f.move.isRanged && f.moveTime >= f.move.startup && f.moveTime <= f.move.startup + f.move.active) {
            const x1 = f.facing === 1 ? f.x + 12 : f.x - f.move.reach;
            ctx.fillStyle = 'rgba(255, 65, 85, 0.35)';
            ctx.strokeStyle = '#ff4b5e';
            ctx.fillRect(x1, f.y + f.move.yMin, f.move.reach - 12, f.move.yMax - f.move.yMin);
            ctx.strokeRect(x1, f.y + f.move.yMin, f.move.reach - 12, f.move.yMax - f.move.yMin);
          }
        });
      }

      // Floating combat callouts (PARRY!, CRITICAL!, K.O.!)
      ctx.font = '800 26px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      this.callouts.forEach((c) => {
        const a = CY.clamp(c.life / (c.maxLife * 0.65), 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(0,0,0,0.88)';
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      });

      ctx.restore();

      // 4. Foreground ambient particles
      CY.arenas.drawAmbientParticles(ctx, this.arena, w, h, this.time);

      // 5. Screen tint flash (respects reduceFlash)
      if (this.flashAlpha > 0.01) {
        ctx.fillStyle = this.flashColor;
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
    }

    getHudSnapshot() {
      return {
        mode: this.mode,
        phase: this.phase,
        round: this.round,
        clock: Math.ceil(this.roundClock),
        arena: this.arena,
        p1: {
          id: this.p1.def.id, name: this.p1.def.name, epithet: this.p1.def.epithet,
          hp: Math.ceil(this.p1.hp), maxHp: this.p1.maxHp, trail: this.p1.hpTrail,
          shadow: this.p1.shadow, rangedCd: this.p1.rangedCd,
          rounds: this.p1.roundsWon, combo: this.p1.comboCount, state: this.p1.state,
          x: Math.round(this.p1.x)
        },
        p2: {
          id: this.p2.def.id, name: this.p2.def.name, epithet: this.p2.def.epithet,
          hp: Math.ceil(this.p2.hp), maxHp: this.p2.maxHp, trail: this.p2.hpTrail,
          shadow: this.p2.shadow, rangedCd: this.p2.rangedCd,
          rounds: this.p2.roundsWon, combo: this.p2.comboCount, state: this.p2.state,
          x: Math.round(this.p2.x)
        },
        training: { lastDmg: this.lastDmg, lastAdv: this.lastAdv, lastMove: this.lastMoveName }
      };
    }

    _emitHud() {
      CY.events.emit('hud_update', this.getHudSnapshot());
    }
  }

  CY.GameEngine = GameEngine;
})(window.CY);
