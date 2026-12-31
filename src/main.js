/* Chhāyā Yuddh — Phaser 4.3.0 WebGL Bootstrap & Input Wiring */
window.CY = window.CY || {};

(function () {
  'use strict';

  function boot() {
    CY.loadSettings();

    // Headless deterministic combat engine (zero Phaser coupling for clean rule testing!)
    const engine = new CY.GameEngine(null);
    const ui = new CY.GameUI(engine);
    CY.engine = engine;
    CY.ui = ui;

    // Launch Phaser 4.3.0 Game with WebGL renderer + Arcade Physics
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-mount',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0b0811',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false
        }
      },
      render: {
        antialias: true,
        powerPreference: 'high-performance'
      },
      scene: [CY.BootScene, CY.ArenaScene]
    });
    CY.game = game;

    // Read-only telemetry snapshot for automated verification
    window.CY_DEBUG = () => ({
      renderer: game.renderer ? (game.renderer.type === Phaser.WEBGL ? 'WEBGL' : 'CANVAS') : 'INIT',
      phaser: Phaser.VERSION,
      activeScenes: game.scene.getScenes(true).map((s) => s.scene.key),
      screen: ui.screen,
      mode: engine.mode,
      phase: engine.phase,
      paused: engine.paused,
      round: engine.round,
      clock: Math.ceil(engine.roundClock),
      arena: engine.arena.id,
      p1: { id: engine.p1.def.id, hasSprite: !!engine.p1.def.hasSprite, hp: Math.ceil(engine.p1.hp), shadow: Math.round(engine.p1.shadow), x: Math.round(engine.p1.x), y: Math.round(engine.p1.y), state: engine.p1.state, rounds: engine.p1.roundsWon },
      p2: { id: engine.p2.def.id, hasSprite: !!engine.p2.def.hasSprite, hp: Math.ceil(engine.p2.hp), shadow: Math.round(engine.p2.shadow), x: Math.round(engine.p2.x), y: Math.round(engine.p2.y), state: engine.p2.state, rounds: engine.p2.roundsWon },
      projectiles: engine.projectiles.length,
      effects: engine.effects.length
    });

    // Keyboard routing (never block Phaser internals outside active fight!)
    const preventScroll = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        const anySub = document.getElementById('dialog-settings').open || document.getElementById('dialog-controls').open;
        if (!anySub && ui.screen === 'fight') {
          e.preventDefault();
          engine.togglePause();
        }
        return;
      }
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      if (document.querySelector('dialog[open]')) return;
      if (ui.screen === 'fight' && preventScroll.has(e.code)) e.preventDefault();
      if (!e.repeat) engine.handleKey(e.code, true);
    });

    window.addEventListener('keyup', (e) => {
      engine.handleKey(e.code, false);
    });

    window.addEventListener('resize', () => {
      ui._updateTouchVisibility();
    });

    window.addEventListener('blur', () => {
      engine.held.p1.clear();
      engine.held.p2.clear();
      engine.touchHeld.clear();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        engine.held.p1.clear();
        engine.held.p2.clear();
        CY.audio.suspend(true);
      } else {
        CY.audio.suspend(false);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
