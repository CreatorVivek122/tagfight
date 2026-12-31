/* Chhāyā Yuddh — Event-Driven UI, Live Fighter Previews & Modals */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  const $ = (id) => document.getElementById(id);

  class GameUI {
    constructor(engine) {
      this.engine = engine;
      this.selectedMode = 'duel';
      this.p1Id = 'arjun';
      this.p2Id = 'karna';
      this.arenaId = 'kurukshetra';
      this.pickTarget = 'p1'; // 'p1' | 'p2'
      this.screen = 'title';
      this.lastHudKey = '';
      this.previewP1Rig = CY.createVisualRig ? CY.createVisualRig(CY.FIGHTER_MAP[this.p1Id]) : { pose: CY.clonePose(CY.POSES.idle) };
      this.previewP2Rig = CY.createVisualRig ? CY.createVisualRig(CY.FIGHTER_MAP[this.p2Id]) : { pose: CY.clonePose(CY.POSES.idle) };
      this.previewTime = 0;

      this._bindDOM();
      this._buildRosterAndArenas();
      this._syncSettingsUI();
      this._bindEngineEvents();
      this._updateRecordNote();
      this.showScreen('title');
    }

    _bindDOM() {
      const unlockAudio = () => { CY.audio.init(); };
      window.addEventListener('pointerdown', unlockAudio, { once: true });
      window.addEventListener('keydown', unlockAudio, { once: true });

      // Title mode buttons
      $('btn-mode-duel').addEventListener('click', () => this._openSelect('duel'));
      $('btn-mode-arcade').addEventListener('click', () => this._openSelect('arcade'));
      $('btn-mode-versus').addEventListener('click', () => this._openSelect('versus'));
      $('btn-mode-training').addEventListener('click', () => this._openSelect('training'));
      $('btn-open-controls').addEventListener('click', () => this._openDialog('dialog-controls'));
      $('btn-open-settings').addEventListener('click', () => this._openDialog('dialog-settings'));

      // Select screen controls
      $('btn-select-back').addEventListener('click', () => {
        CY.audio.play('ui');
        this.engine._startDemo();
        this.showScreen('title');
      });
      $('btn-pick-p1').addEventListener('click', () => this._setPickTarget('p1'));
      $('btn-pick-p2').addEventListener('click', () => this._setPickTarget('p2'));
      $('btn-pick-random').addEventListener('click', () => {
        const list = CY.FIGHTERS;
        const r = list[Math.floor(Math.random() * list.length)].id;
        if (this.pickTarget === 'p1') this.p1Id = r;
        else this.p2Id = r;
        this._refreshPreviews();
        CY.audio.play('ui');
      });
      $('select-difficulty').value = CY.settings.difficulty || 'warrior';
      $('select-difficulty').addEventListener('change', (e) => {
        CY.settings.difficulty = e.target.value;
        CY.saveSettings();
      });
      $('btn-start-match').addEventListener('click', () => {
        CY.audio.play('ui');
        this._launchSelectedMatch();
      });

      // HUD buttons
      $('btn-pause-hud').addEventListener('click', () => this.engine.togglePause(true));
      $('btn-mute-hud').addEventListener('click', () => {
        CY.settings.muted = !CY.settings.muted;
        CY.saveSettings();
        CY.audio.applyVolumes();
        this._syncMuteIcon();
      });

      // Training buttons
      $('btn-toggle-boxes').addEventListener('click', (e) => {
        this.engine.showHitboxes = !this.engine.showHitboxes;
        e.currentTarget.setAttribute('aria-pressed', String(this.engine.showHitboxes));
      });
      $('btn-fill-shadow').addEventListener('click', () => {
        this.engine.p1.shadow = CY.CFG.MAX_SHADOW;
        this.engine.p2.shadow = CY.CFG.MAX_SHADOW;
        CY.audio.play('ui');
      });
      $('btn-reset-pos').addEventListener('click', () => {
        this.engine.p1.reset(-210, 1);
        this.engine.p2.reset(210, -1);
      });

      // Result buttons
      $('btn-result-primary').addEventListener('click', () => {
        if (this._lastResult && this._lastResult.arcadeMore) {
          this.engine.nextArcadeStage();
        } else {
          this._launchSelectedMatch();
        }
        this.showScreen('fight');
      });
      $('btn-result-select').addEventListener('click', () => {
        this.engine._startDemo();
        this._openSelect(this.selectedMode);
      });
      $('btn-result-title').addEventListener('click', () => {
        this.engine._startDemo();
        this._updateRecordNote();
        this.showScreen('title');
      });

      // Pause dialog buttons
      $('btn-pause-resume').addEventListener('click', () => this.engine.togglePause(false));
      $('btn-pause-restart').addEventListener('click', () => {
        $('dialog-pause').close();
        this.engine.paused = false;
        this._launchSelectedMatch();
      });
      $('btn-pause-controls').addEventListener('click', () => this._openDialog('dialog-controls'));
      $('btn-pause-settings').addEventListener('click', () => this._openDialog('dialog-settings'));
      $('btn-pause-select').addEventListener('click', () => {
        $('dialog-pause').close();
        this.engine.paused = false;
        this.engine._startDemo();
        this._openSelect(this.selectedMode);
      });
      $('btn-pause-title').addEventListener('click', () => {
        $('dialog-pause').close();
        this.engine.paused = false;
        this.engine._startDemo();
        this._updateRecordNote();
        this.showScreen('title');
      });
      $('dialog-pause').addEventListener('cancel', (e) => {
        e.preventDefault();
        this.engine.togglePause(false);
      });

      // Settings & Controls dialogs
      $('btn-close-settings').addEventListener('click', () => $('dialog-settings').close());
      $('btn-settings-done').addEventListener('click', () => $('dialog-settings').close());
      $('btn-close-controls').addEventListener('click', () => $('dialog-controls').close());
      $('btn-controls-done').addEventListener('click', () => $('dialog-controls').close());

      const bindRange = (id, key, apply) => {
        $(id).addEventListener('input', (e) => {
          CY.settings[key] = parseFloat(e.target.value);
          CY.saveSettings();
          if (apply) apply();
        });
      };
      bindRange('opt-master', 'master', () => CY.audio.applyVolumes());
      bindRange('opt-music', 'music', () => CY.audio.applyVolumes());
      bindRange('opt-sfx', 'sfx', () => CY.audio.applyVolumes());
      bindRange('opt-shake', 'shake');

      const bindCheck = (id, key, onChg) => {
        $(id).addEventListener('change', (e) => {
          CY.settings[key] = e.target.checked;
          CY.saveSettings();
          if (onChg) onChg();
        });
      };
      bindCheck('opt-reduce-flash', 'reduceFlash');
      bindCheck('opt-reduce-motion', 'reduceMotion');
      bindCheck('opt-touch-force', 'forceTouch', () => this._updateTouchVisibility());

      // Touch controls binding (multitouch-safe pointer events)
      const tBtns = document.querySelectorAll('.t-btn');
      tBtns.forEach((btn) => {
        const act = btn.dataset.act;
        const down = (e) => {
          e.preventDefault();
          btn.classList.add('pressed');
          this.engine.handleTouch(act, true);
        };
        const up = (e) => {
          e.preventDefault();
          btn.classList.remove('pressed');
          this.engine.handleTouch(act, false);
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
      });
    }

    _buildRosterAndArenas() {
      const grid = $('roster-grid');
      grid.innerHTML = '';
      CY.FIGHTERS.forEach((f) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'roster-card';
        btn.dataset.id = f.id;
        btn.style.setProperty('--card-accent', f.accent);
        btn.setAttribute('aria-label', `${f.name}, ${f.epithet}, ${f.faction}`);
        const avatar = f.portraitPath
          ? `<img class="roster-portrait" src="${f.portraitPath}" alt="">`
          : `<span class="roster-glyph" aria-hidden="true">${f.glyph}</span>`;
        btn.innerHTML = `
          ${avatar}
          <span class="roster-name">${f.name}</span>
          <span class="roster-arch">${f.faction}</span>
        `;
        btn.addEventListener('click', () => {
          CY.audio.init();
          CY.audio.play('ui');
          if (this.pickTarget === 'p1') this.p1Id = f.id;
          else this.p2Id = f.id;
          this._refreshPreviews();
        });
        grid.appendChild(btn);
      });

      const strip = $('arena-strip');
      strip.innerHTML = '';
      CY.ARENAS.forEach((a) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'arena-chip';
        chip.dataset.id = a.id;
        chip.style.setProperty('--arena-c1', a.c1);
        chip.style.setProperty('--arena-c2', a.c2);
        chip.textContent = a.name;
        chip.addEventListener('click', () => {
          CY.audio.init();
          CY.audio.play('ui');
          this.arenaId = a.id;
          this._refreshArenaChips();
        });
        strip.appendChild(chip);
      });
      this._refreshArenaChips();
      this._refreshPreviews();
    }

    _openSelect(mode) {
      CY.audio.init();
      CY.audio.play('ui');
      this.selectedMode = mode;
      const titles = {
        duel: ['Quick Duel', 'Choose your hero and rival'],
        arcade: ['Arcade Tournament', 'Defeat 4 mythic champions across the realms'],
        versus: ['2P Local Versus', 'P1: WASD + F/G/H/R/T/Q · P2: Arrows + J/K/L/U/I//'],
        training: ['Training Dojo', 'Master combos, parries & frame advantage']
      };
      const [h, sub] = titles[mode] || titles.duel;
      $('select-heading').textContent = h;
      $('select-subtitle').textContent = sub;
      $('p2-role-label').textContent = mode === 'versus' ? 'PLAYER 2' : mode === 'training' ? 'DOJO DUMMY' : mode === 'arcade' ? 'LADDER RIVAL' : 'RIVAL (AI)';
      $('btn-pick-p2').hidden = mode === 'arcade';
      this._setPickTarget('p1');
      this._refreshPreviews();
      this.showScreen('select');
    }

    _setPickTarget(t) {
      this.pickTarget = t;
      $('btn-pick-p1').classList.toggle('active', t === 'p1');
      $('btn-pick-p1').setAttribute('aria-pressed', String(t === 'p1'));
      $('btn-pick-p2').classList.toggle('active', t === 'p2');
      $('btn-pick-p2').setAttribute('aria-pressed', String(t === 'p2'));
    }

    _refreshArenaChips() {
      document.querySelectorAll('.arena-chip').forEach((el) => {
        el.classList.toggle('active', el.dataset.id === this.arenaId);
      });
    }

    _refreshPreviews() {
      const f1 = CY.FIGHTER_MAP[this.p1Id];
      const f2 = CY.FIGHTER_MAP[this.p2Id];
      if (CY.createVisualRig) {
        this.previewP1Rig = CY.createVisualRig(f1);
        this.previewP2Rig = CY.createVisualRig(f2);
      }

      document.querySelectorAll('.roster-card').forEach((card) => {
        const id = card.dataset.id;
        card.classList.toggle('selected-p1', id === this.p1Id);
        card.classList.toggle('selected-p2', id === this.p2Id);
        card.querySelectorAll('.roster-badge').forEach((b) => b.remove());
        if (id === this.p1Id) {
          const b = document.createElement('span');
          b.className = 'roster-badge';
          b.textContent = 'P1';
          card.appendChild(b);
        }
        if (id === this.p2Id) {
          const b = document.createElement('span');
          b.className = 'roster-badge p2';
          b.textContent = this.selectedMode === 'versus' ? 'P2' : 'CPU';
          card.appendChild(b);
        }
      });

      this._fillCard('sel-p1', f1);
      this._fillCard('sel-p2', f2);
    }

    _fillCard(prefix, f) {
      $(prefix + '-name').textContent = f.name;
      $(prefix + '-faction').textContent = f.faction;
      $(prefix + '-weapon').textContent = f.weaponName;
      $(prefix + '-astra').textContent = `Chhāyā Astra: ${f.astra.name}`;
      $(prefix + '-trait').textContent = f.trait;
      $(prefix + '-stats').innerHTML = [
        ['PWR', f.stats.power],
        ['SPD', f.stats.speed],
        ['RCH', f.stats.reach],
        ['AST', f.stats.astra]
      ].map(([lbl, val]) => `
        <div class="stat-row">
          <span>${lbl}</span>
          <div class="stat-track"><div class="stat-fill" style="--stat-pct:${val}%"></div></div>
        </div>
      `).join('');
    }

    _launchSelectedMatch() {
      CY.audio.init();
      this.showScreen('fight');
      this.engine.startMatch({
        mode: this.selectedMode,
        p1Id: this.p1Id,
        p2Id: this.p2Id,
        arenaId: this.arenaId,
        difficulty: CY.settings.difficulty
      });
      $('training-bar').hidden = this.selectedMode !== 'training';
      $('key-ribbon-text').textContent = this.selectedMode === 'versus'
        ? 'P1: WASD · F/G/H · E Dash · R Astra · T Chhāyā · Q Parry  ||  P2: Arrows · J/K/L · O Dash · U/I · / Parry'
        : 'A/D Move · W Jump · S Crouch · E/C Dash · J Light (→/↓) · K Heavy (→/↓/←) · L Kick/Throw · U Astra · I/Space Chhāyā · Shift Parry';
      $('p1-ranged-key').textContent = this.selectedMode === 'versus' ? 'R' : 'U';
      $('p2-ranged-key').textContent = 'U';
      this._updateTouchVisibility();
    }

    _bindEngineEvents() {
      CY.events.on('hud_update', (snap) => this._updateHud(snap));
      CY.events.on('match_started', (snap) => {
        this.lastHudKey = '';
        $('training-bar').hidden = snap.mode !== 'training';
        this._updateHud(snap);
        this._announce(`${snap.p1.name} versus ${snap.p2.name} at ${snap.arena.name}`);
      });
      CY.events.on('banner', (b) => {
        const el = $('banner');
        el.hidden = !b.show;
        if (b.show) {
          $('banner-sub').textContent = b.sub || '';
          $('banner-main').textContent = b.main || '';
          const qEl = $('banner-quote');
          if (qEl) {
            qEl.hidden = !b.quote;
            qEl.textContent = b.quote ? `"${b.quote}"` : '';
          }
          this._announce(`${b.sub ? b.sub + ' ' : ''}${b.main}`);
        }
      });
      CY.events.on('pause_changed', ({ paused }) => {
        const d = $('dialog-pause');
        if (paused && !d.open) d.showModal();
        else if (!paused && d.open) d.close();
      });
      CY.events.on('match_ended', (res) => this._showResult(res));
    }

    _updateHud(snap) {
      if (this.screen !== 'fight') return;
      const key = `${snap.round}|${snap.clock}|${snap.p1.hp}|${snap.p2.hp}|${Math.round(snap.p1.shadow)}|${Math.round(snap.p2.shadow)}|${snap.p1.rounds}|${snap.p2.rounds}|${snap.p1.combo}|${snap.p2.combo}|${snap.p1.rangedCd > 0}|${snap.p2.rangedCd > 0}|${snap.training.lastDmg}|${snap.training.lastAdv}`;
      if (key === this.lastHudKey) return;
      this.lastHudKey = key;

      $('round-label').textContent = snap.mode === 'training' ? 'DOJO' : `ROUND ${snap.round}`;
      $('round-timer').textContent = snap.mode === 'training' ? '∞' : String(snap.clock).padStart(2, '0');

      this._updateFighterHud('p1', snap.p1);
      this._updateFighterHud('p2', snap.p2);

      if (snap.mode === 'training') {
        $('training-info').textContent = `Last: ${snap.training.lastMove} · Dmg: ${snap.training.lastDmg} · Adv: ${snap.training.lastAdv}`;
      }
    }

    _updateFighterHud(prefix, f) {
      $(prefix + '-name').textContent = f.name;
      $(prefix + '-epithet').textContent = f.epithet;
      const def = CY.FIGHTER_MAP[f.id];
      const pImg = $(prefix + '-portrait');
      if (pImg) {
        if (def && def.portraitPath) {
          pImg.classList.remove('hidden-img');
          if (pImg.getAttribute('src') !== def.portraitPath) pImg.src = def.portraitPath;
        } else {
          pImg.classList.add('hidden-img');
        }
      }
      const hpPct = CY.clamp((f.hp / f.maxHp) * 100, 0, 100);
      const trailPct = CY.clamp((f.trail / f.maxHp) * 100, 0, 100);
      $(prefix + '-hp').style.width = `${hpPct}%`;
      $(prefix + '-hp-trail').style.width = `${trailPct}%`;
      $(prefix + '-hp-text').textContent = f.hp;

      const sPct = CY.clamp((f.shadow / CY.CFG.MAX_SHADOW) * 100, 0, 100);
      const sBar = $(prefix + '-shadow');
      sBar.style.width = `${sPct}%`;
      sBar.parentElement.classList.toggle('ready', f.shadow >= CY.CFG.MAX_SHADOW);
      $(prefix + '-shadow-label').textContent = f.shadow >= CY.CFG.MAX_SHADOW ? 'READY · CHHĀYĀ [I]' : 'CHHĀYĀ';

      $(prefix + '-ranged-pip').classList.toggle('cooldown', f.rangedCd > 0);

      const gems = $(prefix + '-rounds');
      if (gems.childElementCount !== CY.CFG.ROUNDS_TO_WIN) {
        gems.innerHTML = '';
        for (let i = 0; i < CY.CFG.ROUNDS_TO_WIN; i++) {
          const g = document.createElement('span');
          g.className = 'round-gem';
          gems.appendChild(g);
        }
      }
      Array.from(gems.children).forEach((el, idx) => el.classList.toggle('won', idx < f.rounds));

      const comboEl = $(prefix + '-combo');
      comboEl.hidden = f.combo < 2;
      if (f.combo >= 2) {
        comboEl.querySelector('.combo-num').textContent = f.combo;
      }
    }

    _showResult(res) {
      this._lastResult = res;
      $('result-kicker').textContent = res.arcadeComplete
        ? 'TOURNAMENT CHAMPION'
        : res.p1Won ? 'VICTORY' : (res.mode === 'versus' ? 'PLAYER 2 WINS' : 'DEFEAT');
      $('result-title').textContent = `${res.winnerName} TRIUMPHS`;
      const qEl = $('result-quote');
      if (qEl) {
        const activeQuote = res.p1Won || res.mode === 'versus' ? res.winQuote : res.loseQuote;
        const speaker = res.p1Won || res.mode === 'versus' ? res.winnerName : res.loserName;
        qEl.textContent = activeQuote ? `${speaker}: "${activeQuote}"` : '';
      }
      $('result-subtitle').textContent = res.arcadeMore
        ? `Stage ${res.stage} of ${res.totalStages} cleared — next challenger awaits`
        : res.arcadeComplete
          ? 'All mythic champions bowed before your blade.'
          : (res.p1Won ? 'Celebrate! Press V or click Dance to switch victory emotes.' : 'Rise again beneath the twilight.');

      $('result-stats').innerHTML = `
        <div class="result-stat"><strong>${res.damage}</strong><span>Damage</span></div>
        <div class="result-stat"><strong>${res.maxCombo}</strong><span>Max Combo</span></div>
        <div class="result-stat"><strong>${res.parries}</strong><span>Parries</span></div>
      `;

      $('btn-result-primary').textContent = res.arcadeMore ? 'Next Stage →' : 'Rematch';
      this.showScreen('result');
    }

    showScreen(name) {
      this.screen = name;
      $('app').dataset.screen = name;
      $('screen-title').hidden = name !== 'title';
      $('screen-select').hidden = name !== 'select';
      $('screen-result').hidden = name !== 'result';
      $('hud').hidden = name !== 'fight';
      if (name !== 'fight') $('banner').hidden = true;
      this._updateTouchVisibility();

      if (name === 'title') $('btn-mode-duel').focus();
      else if (name === 'select') $('btn-start-match').focus();
      else if (name === 'result') $('btn-result-primary').focus();
    }

    _openDialog(id) {
      const d = $(id);
      if (!d.open) d.showModal();
    }

    _syncSettingsUI() {
      const s = CY.settings;
      $('opt-master').value = s.master;
      $('opt-music').value = s.music;
      $('opt-sfx').value = s.sfx;
      $('opt-shake').value = s.shake;
      $('opt-reduce-flash').checked = !!s.reduceFlash;
      $('opt-reduce-motion').checked = !!s.reduceMotion;
      $('opt-touch-force').checked = !!s.forceTouch;
      this._syncMuteIcon();
    }

    _syncMuteIcon() {
      $('btn-mute-hud').setAttribute('aria-pressed', String(!!CY.settings.muted));
    }

    _updateTouchVisibility() {
      const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const show = this.screen === 'fight' && (isCoarse || CY.settings.forceTouch);
      $('touch-controls').hidden = !show;
    }

    _updateRecordNote() {
      const w = CY.settings.bestWins || 0;
      const cleared = (CY.settings.arcadeCleared || []).length;
      $('arcade-record').textContent = w > 0 || cleared > 0
        ? `Wins: ${w} · Arcade Crowns: ${cleared} / ${CY.FIGHTERS.length}`
        : '';
    }

    _announce(text) {
      const el = $('sr-announcer');
      if (el) el.textContent = text;
    }

    /* Live mini-canvas animation for selected warriors */
    renderPreviews(dt) {
      if (this.screen !== 'select') return;
      this.previewTime += dt;
      if (CY.drawFighter && this.previewP1Rig && this.previewP2Rig) {
        this._drawPreview('preview-p1', CY.FIGHTER_MAP[this.p1Id], this.previewP1Rig, 1, dt);
        this._drawPreview('preview-p2', CY.FIGHTER_MAP[this.p2Id], this.previewP2Rig, -1, dt);
      }
    }

    _drawPreview(canvasId, def, rig, facing, dt) {
      const c = $(canvasId);
      if (!c) return;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);

      // Subtle atmospheric backdrop circle
      const g = ctx.createRadialGradient(c.width * 0.5, c.height * 0.55, 10, c.width * 0.5, c.height * 0.55, 140);
      g.addColorStop(0, def.accent + '44');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);

      const dummy = {
        def, rig, x: 0, y: 0, vx: 0, vy: 0, facing, slot: facing > 0 ? 0 : 1,
        state: 'idle', shadowFormTimer: 0, armorActive: false, hitFlash: 0,
        crouching: false, parryTimer: 0
      };
      const targetPose = Math.sin(this.previewTime * 2.8 + dummy.slot) > 0 ? CY.POSES.idle : CY.POSES.idleB;
      CY.lerpPose(rig.pose, targetPose, 1 - Math.exp(-8 * dt));
      CY.updateRigVisuals(dummy, dt, this.previewTime);

      ctx.save();
      ctx.translate(c.width * 0.5, c.height * 0.88);
      // Glowing brass pedestal ellipse beneath fighter
      const ped = ctx.createRadialGradient(0, -2, 8, 0, -2, 92);
      ped.addColorStop(0, def.accent + '88');
      ped.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ped;
      ctx.beginPath(); ctx.ellipse(0, -2, 92, 16, 0, 0, Math.PI * 2); ctx.fill();
      // Live articulated shaded warrior preview (matches EXACT in-game fighter!)
      ctx.scale(1.12, 1.12);
      CY.drawFighter(ctx, dummy, this.previewTime, def.rim);
      ctx.restore();
    }
  }

  CY.GameUI = GameUI;
})(window.CY);

