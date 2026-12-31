/* Chhāyā Yuddh — Shared Config, Input Buffer & Event Bus */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  CY.CFG = {
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,
    STAGE_LEFT: -560,
    STAGE_RIGHT: 560,
    STAGE_WIDTH: 1120,
    GROUND_Y: 0,
    GRAVITY: 2380,
    ROUND_TIME: 99,
    ROUNDS_TO_WIN: 2,
    MAX_SHADOW: 100,
    SHADOW_FORM_DURATION: 6.5,
    PARRY_WINDOW: 0.15,
    INPUT_BUFFER_WINDOW: 0.17,
    DOUBLE_TAP_WINDOW: 0.25,
    RANGED_COOLDOWN: 3.1,
    PUSH_DIST: 64,
    THROW_DIST: 88,
    COMBO_SCALING_STEP: 0.085,
    COMBO_MIN_MULT: 0.42,
    CHIP_MULT: 0.14,
    SHADOW_CHIP_MULT: 0.28,
    MAX_HP_BASE: 1000,
    WORLD_HEIGHT: 720,
    GROUND_SCREEN_RATIO: 0.835
  };

  CY.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  CY.lerp = (a, b, t) => a + (b - a) * t;
  CY.easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  CY.easeInCubic = (t) => t * t * t;
  CY.easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  CY.easeOutBack = (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  /* Minimal pub/sub event bus for decoupled HUD, VFX & audio */
  class EventBus {
    constructor() {
      this._listeners = new Map();
    }
    on(event, fn) {
      if (!this._listeners.has(event)) this._listeners.set(event, []);
      this._listeners.get(event).push(fn);
      return () => this.off(event, fn);
    }
    off(event, fn) {
      const list = this._listeners.get(event);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    }
    emit(event, payload) {
      const list = this._listeners.get(event);
      if (!list) return;
      for (let i = 0; i < list.length; i++) {
        list[i](payload);
      }
    }
  }
  CY.events = new EventBus();

  /* Game-time action buffer so presses during hitstop or late recovery still fire */
  class ActionBuffer {
    constructor(windowSec) {
      this.window = windowSec || CY.CFG.INPUT_BUFFER_WINDOW;
      this._pressed = new Map();
    }
    press(action, now) {
      this._pressed.set(action, now);
    }
    peek(action, now) {
      const t = this._pressed.get(action);
      return t !== undefined && now - t <= this.window;
    }
    consume(action, now) {
      if (!this.peek(action, now)) return false;
      this._pressed.delete(action);
      return true;
    }
    clear() {
      this._pressed.clear();
    }
  }
  CY.ActionBuffer = ActionBuffer;

  /* Persistent settings */
  const STORAGE_KEY = 'chhaya_yuddh_settings_v2';
  const defaultPrefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  CY.settings = {
    master: 0.8,
    music: 0.55,
    sfx: 0.9,
    muted: false,
    shake: defaultPrefersReduced ? 0.2 : 0.8,
    reduceFlash: false,
    reduceMotion: defaultPrefersReduced,
    forceTouch: false,
    difficulty: 'warrior',
    bestWins: 0,
    arcadeCleared: []
  };

  CY.loadSettings = function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        Object.assign(CY.settings, parsed);
        if (!Array.isArray(CY.settings.arcadeCleared)) CY.settings.arcadeCleared = [];
      }
    } catch (_) {}
  };

  CY.saveSettings = function () {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(CY.settings));
    } catch (_) {}
  };

  /* Key-to-action maps for Solo (1P) and Local 2P Versus */
  CY.KEY_MAPS = {
    solo: {
      p1: {
        KeyA: 'left', ArrowLeft: 'left',
        KeyD: 'right', ArrowRight: 'right',
        KeyW: 'up', ArrowUp: 'up',
        KeyS: 'down', ArrowDown: 'down',
        KeyJ: 'light',
        KeyK: 'heavy',
        KeyL: 'kick',
        KeyU: 'ranged',
        KeyI: 'shadow', Space: 'shadow',
        KeyE: 'dash', KeyC: 'dash',
        ShiftLeft: 'guard', ShiftRight: 'guard'
      }
    },
    versus: {
      p1: {
        KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
        KeyF: 'light', KeyG: 'heavy', KeyH: 'kick',
        KeyR: 'ranged', KeyT: 'shadow', KeyE: 'dash', KeyQ: 'guard'
      },
      p2: {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
        KeyJ: 'light', KeyK: 'heavy', KeyL: 'kick',
        KeyU: 'ranged', KeyI: 'shadow', KeyO: 'dash', Slash: 'guard'
      }
    }
  };

  /* Base skeletal kinematic pose (local facing +X, +Y is DOWN).
     shF/shB: arm shoulder angle (0 = forward +X, +PI/2 = down, -PI/2 = up)
     elF/elB: elbow offset angle (- bends forearm UP/forward)
     thF/thB: leg hip angle (0 = down, + forward, - backward)
     knF/knB: knee bend angle (+ always bends shin backward like human knee)
     twoHand: 0..1 blends back hand onto weapon grip!
     bowDraw: 0..1 pulls bowstring back! */
  CY.BASE_POSE = {
    hipY: -86,
    hipX: 0,
    torsoLean: 0.14,
    headTilt: -0.06,
    shF: 0.68, elF: -1.22,
    shB: 1.02, elB: -1.36,
    thF: 0.36, knF: 0.42,
    thB: -0.34, knB: 0.30,
    weapAng: -0.45,
    weapReach: 0,
    twoHand: 0,
    bowDraw: 0,
    ragdollRot: 0,
    scaleX: 1, scaleY: 1
  };

  CY.clonePose = (p) => Object.assign({}, CY.BASE_POSE, p);
})(window.CY);
