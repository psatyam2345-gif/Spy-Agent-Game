// Shadow Protocol — Core 2D Stealth-Action Game Engine & Renderer
(function () {
  const ENEMY_TYPES = {
    guard: {
      hp: 65,
      speed: 98,
      chaseSpeed: 138,
      visionRange: 255,
      fov: 0.62,
      fireRate: 0.95,
      damage: 11,
      bulletSpeed: 520,
      color: '#e2e8f0',
      coat: '#334155',
      accent: '#f87171',
      radius: 15,
      burst: 1,
      pellets: 1,
      spread: 0.08,
      score: 150,
    },
    enforcer: {
      hp: 105,
      speed: 104,
      chaseSpeed: 150,
      visionRange: 285,
      fov: 0.68,
      fireRate: 0.56,
      damage: 13,
      bulletSpeed: 580,
      color: '#fdba74',
      coat: '#431407',
      accent: '#fb923c',
      radius: 16,
      burst: 2,
      pellets: 1,
      spread: 0.11,
      score: 260,
    },
    heavy: {
      hp: 175,
      speed: 82,
      chaseSpeed: 115,
      visionRange: 250,
      fov: 0.64,
      fireRate: 1.25,
      damage: 10,
      bulletSpeed: 500,
      color: '#fca5a5',
      coat: '#3f1d2e',
      accent: '#ef4444',
      radius: 19,
      burst: 1,
      pellets: 4,
      spread: 0.25,
      score: 380,
      heavy: true,
    },
    vip: {
      hp: 140,
      speed: 92,
      chaseSpeed: 135,
      visionRange: 265,
      fov: 0.68,
      fireRate: 0.7,
      damage: 14,
      bulletSpeed: 600,
      color: '#fef08a',
      coat: '#422006',
      accent: '#facc15',
      radius: 17,
      burst: 2,
      pellets: 1,
      spread: 0.07,
      score: 600,
      vip: true,
    },
    boss: {
      hp: 560,
      speed: 118,
      chaseSpeed: 160,
      visionRange: 380,
      fov: 0.85,
      fireRate: 0.44,
      damage: 15,
      bulletSpeed: 640,
      color: '#fda4af',
      coat: '#1e0b16',
      accent: '#f43f5e',
      radius: 23,
      burst: 3,
      pellets: 2,
      spread: 0.16,
      score: 1500,
      boss: true,
      heavy: true,
    },
  };

  // --- Geometry & Collision Helpers ---
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function lerpAngle(a, b, t) {
    return a + angleDiff(a, b) * t;
  }

  function circleRectResolve(cx, cy, r, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.w);
    const closestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return null;
    if (d2 === 0) {
      const left = cx - rect.x;
      const right = rect.x + rect.w - cx;
      const top = cy - rect.y;
      const bottom = rect.y + rect.h - cy;
      const m = Math.min(left, right, top, bottom);
      if (m === left) return { x: rect.x - r, y: cy };
      if (m === right) return { x: rect.x + rect.w + r, y: cy };
      if (m === top) return { x: cx, y: rect.y - r };
      return { x: cx, y: rect.y + rect.h + r };
    }
    const d = Math.sqrt(d2);
    const overlap = r - d;
    return {
      x: cx + (dx / d) * overlap,
      y: cy + (dy / d) * overlap,
    };
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  // Ray-AABB intersection, returns distance t in [0, maxDist] or maxDist
  function rayRectIntersect(ox, oy, dx, dy, rect, maxDist) {
    let tmin = 0;
    let tmax = maxDist;
    if (Math.abs(dx) < 1e-8) {
      if (ox < rect.x || ox > rect.x + rect.w) return maxDist;
    } else {
      const inv = 1 / dx;
      let t1 = (rect.x - ox) * inv;
      let t2 = (rect.x + rect.w - ox) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }
    if (Math.abs(dy) < 1e-8) {
      if (oy < rect.y || oy > rect.y + rect.h) return maxDist;
    } else {
      const inv = 1 / dy;
      let t1 = (rect.y - oy) * inv;
      let t2 = (rect.y + rect.h - oy) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }
    return tmin >= 0 ? tmin : maxDist;
  }

  function rayCircleIntersect(ox, oy, dx, dy, cx, cy, cr, maxDist) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - cr * cr;
    let disc = b * b - 4 * c;
    if (disc < 0) return maxDist;
    disc = Math.sqrt(disc);
    const t1 = (-b - disc) / 2;
    if (t1 >= 0 && t1 < maxDist) return t1;
    if (c <= 0) return 0; // origin inside circle
    return maxDist;
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const c1 = vx * wx + vy * wy;
    if (c1 <= 0) return Math.hypot(px - x1, py - y1);
    const c2 = vx * vx + vy * vy;
    if (c2 <= c1) return Math.hypot(px - x2, py - y2);
    const b = c1 / c2;
    return Math.hypot(px - (x1 + b * vx), py - (y1 + b * vy));
  }

  function loadBestRanks() {
    try {
      return JSON.parse(localStorage.getItem('shadow_protocol_ranks') || '{}');
    } catch {
      return {};
    }
  }

  function saveBestRank(levelId, rank, score) {
    try {
      const order = { C: 1, B: 2, A: 3, S: 4 };
      const data = loadBestRanks();
      const prev = data[levelId];
      if (!prev || order[rank] > order[prev.rank] || (rank === prev.rank && score > prev.score)) {
        data[levelId] = { rank, score };
        localStorage.setItem('shadow_protocol_ranks', JSON.stringify(data));
      }
    } catch {
      // ignore storage errors
    }
  }

  // --- Main Game Controller ---
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const state = {
    mode: 'title', // title | playing | paused | complete | gameover
    selectedAgentIndex: 0,
    selectedLevelIndex: 0,
    level: null,
    agent: null,
    time: 0,
    missionTime: 0,
    hitstop: 0,
    shake: 0,
    alarmCount: 0,
    kills: 0,
    silentKills: 0,
    score: 0,
    motionAlertTimer: 0,
    motionAlertMax: 5.0,
    motionAlertOrigin: null,
    playerMotionState: 'still', // still | creep | moving | alert
    playerMotionRadius: 0,
    playerMotionCooldown: 0,
    playerMotionPulseTimer: 0,
    keycards: new Set(),
    extractionOpen: false,
    briefingBannerTimer: 0,
    toast: null,
    camera: { x: 0, y: 0 },
    player: null,
    enemies: [],
    cameras: [],
    motionSensors: [],
    objectives: [],
    lasers: [],
    pickups: [],
    bullets: [],
    particles: [],
    ripples: [],
    smokes: [],
    decoys: [],
    floatTexts: [],
    casings: [],
    decals: [],
    keys: {},
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0, down: false },
    dampingFrame: 0,
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function castRay(ox, oy, angle, maxDist, blockBySmoke) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let best = maxDist;
    const walls = state.level.walls;
    for (let i = 0; i < walls.length; i++) {
      const d = rayRectIntersect(ox, oy, dx, dy, walls[i], best);
      if (d < best) best = d;
    }
    if (blockBySmoke && state.smokes.length > 0) {
      for (let i = 0; i < state.smokes.length; i++) {
        const s = state.smokes[i];
        const d = rayCircleIntersect(ox, oy, dx, dy, s.x, s.y, s.r * 0.9, best);
        if (d < best) best = d;
      }
    }
    return best;
  }

  function hasLineOfSight(x1, y1, x2, y2, blockBySmoke) {
    const d = dist(x1, y1, x2, y2);
    if (d < 1) return true;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    return castRay(x1, y1, angle, d, blockBySmoke) >= d - 2;
  }

  function spawnFloat(x, y, text, color, size = 13) {
    state.floatTexts.push({ x, y, text, color, size, life: 1.05, maxLife: 1.05 });
  }

  function showToast(text, color = '#38bdf8') {
    state.toast = { text, color, timer: 2.8 };
  }

  function addRipple(x, y, maxR, color, alertsEnemies = true) {
    state.ripples.push({ x, y, r: 10, maxR, color, life: 0.45, maxLife: 0.45 });
    if (!alertsEnemies) return;
    for (const e of state.enemies) {
      if (e.dead || e.stunTimer > 0) continue;
      if (dist(x, y, e.x, e.y) <= maxR) {
        if (e.state === 'patrol' || e.state === 'suspicious') {
          e.state = 'investigate';
          e.targetPos = { x, y };
          e.investigateTimer = 5.0;
          e.suspicion = Math.max(e.suspicion, 0.55);
        } else if (e.state === 'alert') {
          e.lastKnown = { x, y };
        }
      }
    }
  }

  function spawnBurst(x, y, count, color, speedMin, speedMax, size = 3, life = 0.4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        life: life * (0.6 + Math.random() * 0.6),
        maxLife: life,
      });
    }
  }

  // --- Mission Setup ---
  function startMission(levelIndex, agentIndex) {
    window.Sound.init();
    state.selectedLevelIndex = clamp(levelIndex, 0, window.LEVELS.length - 1);
    state.selectedAgentIndex = clamp(agentIndex, 0, window.AGENTS.length - 1);

    const lvl = window.LEVELS[state.selectedLevelIndex];
    const ag = window.AGENTS[state.selectedAgentIndex];
    state.level = lvl;
    state.agent = ag;
    state.mode = 'playing';
    state.missionTime = 0;
    state.hitstop = 0;
    state.shake = 0;
    state.alarmCount = 0;
    state.kills = 0;
    state.silentKills = 0;
    state.score = 0;
    state.motionAlertTimer = 0;
    state.motionAlertMax = 5.0;
    state.motionAlertOrigin = null;
    state.playerMotionState = 'still';
    state.playerMotionRadius = 0;
    state.playerMotionCooldown = 0;
    state.playerMotionPulseTimer = 0;
    state.keycards = new Set();
    state.extractionOpen = false;
    state.briefingBannerTimer = 3.8;

    state.player = {
      x: lvl.spawn.x,
      y: lvl.spawn.y,
      r: 15,
      angle: 0,
      hp: ag.maxHp,
      maxHp: ag.maxHp,
      ammo: ag.weapon.magSize,
      maxAmmo: ag.weapon.magSize,
      fireCooldown: 0,
      reloadTimer: 0,
      gadgetCooldown: 0,
      cloakTimer: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
      hurtFlash: 0,
      laserCooldown: 0,
      interactTarget: null,
      interactProgress: 0,
      stepTimer: 0,
    };

    state.objectives = lvl.objectives.map((o) => ({
      ...o,
      completed: false,
      progress: 0,
    }));

    state.lasers = lvl.lasers.map((l) => ({
      ...l,
      disabledByEmp: 0,
    }));

    state.cameras = lvl.cameras.map((c) => ({
      ...c,
      angle: c.baseAngle,
      phase: Math.random() * Math.PI * 2,
      hp: 45,
      destroyed: false,
      empTimer: 0,
      suspicion: 0,
      alertTimer: 0,
    }));

    state.motionSensors = (lvl.motionSensors || []).map((ms) => ({
      ...ms,
      cooldown: 0,
      empTimer: 0,
      pulse: Math.random() * Math.PI * 2,
      triggeredFlash: 0,
    }));

    state.enemies = lvl.enemies.map((e, idx) => {
      const spec = ENEMY_TYPES[e.type] || ENEMY_TYPES.guard;
      return {
        id: e.id || `enemy_${idx}`,
        type: e.type,
        label: e.label || '',
        spec,
        x: e.x,
        y: e.y,
        r: spec.radius,
        angle: e.angle || 0,
        hp: spec.hp,
        maxHp: spec.hp,
        dead: false,
        state: 'patrol', // patrol | suspicious | investigate | alert
        patrol: e.patrol || [{ x: e.x, y: e.y }],
        patrolIndex: 0,
        waitTimer: 0,
        suspicion: 0,
        targetPos: null,
        lastKnown: null,
        investigateTimer: 0,
        motionAlertTimer: 0,
        fireCooldown: 0.4 + Math.random() * 0.4,
        burstRemaining: 0,
        burstTimer: 0,
        stunTimer: 0,
        hurtFlash: 0,
        radioCooldown: 0,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        strafeTimer: 1.5,
      };
    });

    state.pickups = lvl.pickups.map((p) => ({ ...p, taken: false, pulse: Math.random() * 6 }));
    state.bullets = [];
    state.particles = [];
    state.ripples = [];
    state.smokes = [];
    state.decoys = [];
    state.floatTexts = [];
    state.casings = [];
    state.decals = [];

    state.camera.x = state.player.x;
    state.camera.y = state.player.y;

    updateOverlayVisibility();
    showToast(`${lvl.code}: ${lvl.name} — ${ag.codename} DEPLOYED`, ag.color);
  }

  function isMissionTasksComplete() {
    const objDone = state.objectives.every((o) => o.completed || o.optional);
    const vipDone = state.enemies.every((e) => {
      if (e.spec.vip || e.spec.boss) return e.dead;
      return true;
    });
    return objDone && vipDone;
  }

  function getActiveTargets() {
    const list = [];
    for (const o of state.objectives) {
      if (o.completed) continue;
      if (o.requires && !state.keycards.has(o.requires)) continue;
      list.push({ x: o.x, y: o.y, label: o.label, color: '#38bdf8' });
    }
    for (const e of state.enemies) {
      if (!e.dead && (e.spec.vip || e.spec.boss)) {
        list.push({ x: e.x, y: e.y, label: e.label || (e.spec.boss ? 'BOSS' : 'VIP'), color: '#facc15' });
      }
    }
    if (list.length === 0) {
      const ex = state.level.extraction;
      list.push({ x: ex.x, y: ex.y, label: 'EXTRACT', color: '#4ade80' });
    }
    return list;
  }

  // --- Combat & Gadgets ---
  function playerFire() {
    const p = state.player;
    const w = state.agent.weapon;
    if (p.fireCooldown > 0 || p.reloadTimer > 0) return;
    if (p.ammo <= 0) {
      startReload();
      return;
    }

    p.ammo--;
    p.fireCooldown = w.fireRate;
    p.cloakTimer = Math.min(p.cloakTimer, 0.25); // firing breaks optic cloak shortly
    window.Sound.playWeapon(state.agent.id);

    const muzzleDist = p.r + w.length * 0.7;
    const mx = p.x + Math.cos(p.angle) * muzzleDist;
    const my = p.y + Math.sin(p.angle) * muzzleDist;

    for (let i = 0; i < w.pellets; i++) {
      const spreadOffset =
        w.pellets > 1 && w.blade
          ? (i - (w.pellets - 1) / 2) * (w.spread * 0.75) + (Math.random() - 0.5) * 0.03
          : (Math.random() - 0.5) * w.spread;
      const a = p.angle + spreadOffset;
      state.bullets.push({
        fromPlayer: true,
        x: mx,
        y: my,
        prevX: mx,
        prevY: my,
        vx: Math.cos(a) * w.bulletSpeed,
        vy: Math.sin(a) * w.bulletSpeed,
        damage: w.damage,
        stealthMultiplier: w.stealthMultiplier,
        pierceLeft: w.pierce,
        hitIds: new Set(),
        distLeft: w.range,
        color: w.color,
        blade: !!w.blade,
        knockback: w.knockback || 70,
        radius: w.blade ? 5 : state.agent.id === 'ghost' ? 4 : 3,
      });
    }

    // Muzzle flash & recoil feel
    if (!w.blade) {
      spawnBurst(mx, my, w.pellets > 2 ? 9 : 4, w.color, 60, 200, 3, 0.14);
      state.casings.push({
        x: p.x + Math.cos(p.angle + 1.4) * 10,
        y: p.y + Math.sin(p.angle + 1.4) * 10,
        vx: Math.cos(p.angle + 1.5 + (Math.random() - 0.5) * 0.5) * (60 + Math.random() * 50),
        vy: Math.sin(p.angle + 1.5 + (Math.random() - 0.5) * 0.5) * (60 + Math.random() * 50),
        rot: Math.random() * Math.PI,
        life: 1.6,
      });
      if (state.casings.length > 60) state.casings.shift();
    }

    state.shake = Math.max(state.shake, state.agent.id === 'breacher' ? 7.5 : state.agent.id === 'ghost' ? 5.5 : 2.3);
    addRipple(p.x, p.y, w.noiseRadius, w.noiseRadius < 60 ? 'rgba(167,139,250,0.45)' : 'rgba(251,191,36,0.45)', w.noiseRadius > 60);

    if (p.ammo === 0) {
      startReload();
    }
  }

  function startReload() {
    const p = state.player;
    if (p.reloadTimer > 0 || p.ammo === p.maxAmmo) return;
    p.reloadTimer = state.agent.weapon.reloadTime;
    window.Sound.playReload();
  }

  function useGadget() {
    const p = state.player;
    const g = state.agent.gadget;
    if (p.gadgetCooldown > 0) return;

    p.gadgetCooldown = g.cooldown;
    window.Sound.playGadget(g.id);

    if (g.id === 'smoke') {
      const tx = p.x + Math.cos(p.angle) * Math.min(180, dist(p.x, p.y, state.mouse.worldX, state.mouse.worldY));
      const ty = p.y + Math.sin(p.angle) * Math.min(180, dist(p.x, p.y, state.mouse.worldX, state.mouse.worldY));
      const maxD = castRay(p.x, p.y, p.angle, dist(p.x, p.y, tx, ty), false);
      const sx = p.x + Math.cos(p.angle) * Math.max(0, maxD - 14);
      const sy = p.y + Math.sin(p.angle) * Math.max(0, maxD - 14);
      state.smokes.push({ x: sx, y: sy, r: g.radius, life: g.duration, maxLife: g.duration });
      spawnBurst(sx, sy, 22, '#94a3b8', 30, 120, 12, 0.7);
      spawnFloat(sx, sy - 20, 'SMOKE OUT', '#cbd5e1', 12);
    } else if (g.id === 'dash') {
      let mx = (state.keys['KeyD'] || state.keys['ArrowRight'] ? 1 : 0) - (state.keys['KeyA'] || state.keys['ArrowLeft'] ? 1 : 0);
      let my = (state.keys['KeyS'] || state.keys['ArrowDown'] ? 1 : 0) - (state.keys['KeyW'] || state.keys['ArrowUp'] ? 1 : 0);
      if (mx === 0 && my === 0) {
        mx = Math.cos(p.angle);
        my = Math.sin(p.angle);
      }
      const len = Math.hypot(mx, my) || 1;
      p.dashVx = (mx / len) * 690;
      p.dashVy = (my / len) * 690;
      p.dashTimer = g.duration;
      spawnBurst(p.x, p.y, 12, '#fde68a', 40, 130, 4, 0.3);
      spawnFloat(p.x, p.y - 24, 'EVADE!', '#fbbf24', 12);
    } else if (g.id === 'cloak') {
      p.cloakTimer = g.duration;
      spawnBurst(p.x, p.y, 16, '#38bdf8', 30, 100, 4, 0.4);
      spawnFloat(p.x, p.y - 24, 'OPTIC CLOAK', '#38bdf8', 12);
    } else if (g.id === 'emp') {
      addRipple(p.x, p.y, g.radius, 'rgba(56,189,248,0.85)', false);
      spawnBurst(p.x, p.y, 26, '#38bdf8', 90, 260, 4, 0.45);
      let hitCount = 0;
      for (const e of state.enemies) {
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= g.radius) {
          e.stunTimer = Math.max(e.stunTimer, g.duration * 0.72);
          e.burstRemaining = 0;
          hitCount++;
          spawnFloat(e.x, e.y - 22, 'STUNNED', '#38bdf8', 11);
        }
      }
      for (const c of state.cameras) {
        if (!c.destroyed && dist(p.x, p.y, c.x, c.y) <= g.radius) {
          c.empTimer = g.duration;
          c.suspicion = 0;
          hitCount++;
        }
      }
      for (const l of state.lasers) {
        if (l.active && pointToSegmentDist(p.x, p.y, l.x1, l.y1, l.x2, l.y2) <= g.radius) {
          l.disabledByEmp = g.duration;
          hitCount++;
        }
      }
      for (const ms of state.motionSensors) {
        if (dist(p.x, p.y, ms.x, ms.y) <= g.radius + ms.r * 0.4) {
          ms.empTimer = g.duration;
          hitCount++;
        }
      }
      state.shake = Math.max(state.shake, 5.5);
      spawnFloat(p.x, p.y - 26, hitCount > 0 ? `EMP x${hitCount}` : 'EMP PULSE', '#38bdf8', 13);
    } else if (g.id === 'decoy') {
      const targetD = Math.min(240, dist(p.x, p.y, state.mouse.worldX, state.mouse.worldY));
      const maxD = castRay(p.x, p.y, p.angle, targetD, false);
      const dx = p.x + Math.cos(p.angle) * Math.max(0, maxD - 16);
      const dy = p.y + Math.sin(p.angle) * Math.max(0, maxD - 16);
      state.decoys.push({ x: dx, y: dy, radius: g.radius, life: g.duration, pingTimer: 0 });
      spawnFloat(dx, dy - 18, 'DECOY', '#c4b5fd', 12);
    }
  }

  function tryMeleeTakedown() {
    const p = state.player;
    let closest = null;
    let closestD = 58;
    for (const e of state.enemies) {
      if (e.dead) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < closestD && hasLineOfSight(p.x, p.y, e.x, e.y, false)) {
        closestD = d;
        closest = e;
      }
    }
    if (!closest) return false;

    const stealth = closest.state !== 'alert' || closest.stunTimer > 0;
    const dmg = closest.spec.boss ? 120 : stealth ? 999 : 85;
    window.Sound.playTakedown();
    state.hitstop = 0.055;
    state.shake = Math.max(state.shake, 6);
    damageEnemy(closest, dmg, stealth, true);
    if (stealth && closest.dead) {
      spawnFloat(closest.x, closest.y - 34, 'SILENT KO!', '#2dd4bf', 14);
    }
    return true;
  }

  function damageEnemy(e, amount, isStealth, isMelee) {
    if (e.dead) return;
    e.hp -= amount;
    e.hurtFlash = 0.14;
    spawnBurst(e.x, e.y, isMelee ? 10 : 6, e.spec.accent, 50, 180, 3.2, 0.28);

    if (e.hp <= 0) {
      e.dead = true;
      state.kills++;
      if (isStealth) state.silentKills++;
      state.score += e.spec.score + (isStealth ? 120 : 0);
      window.Sound.playHit(true);
      state.decals.push({ x: e.x, y: e.y, r: e.r * 1.15, color: 'rgba(127,29,29,0.55)' });
      spawnBurst(e.x, e.y, e.spec.boss ? 36 : 16, e.spec.accent, 70, 260, 4.5, 0.55);
      if (e.spec.boss) {
        state.shake = 12;
        state.hitstop = 0.12;
        window.Sound.playExplosion();
        showToast('DIRECTOR KAEL ELIMINATED!', '#4ade80');
      } else if (e.spec.vip) {
        state.shake = 8;
        state.hitstop = 0.07;
        window.Sound.playObjective();
        showToast(`${e.label} NEUTRALIZED`, '#facc15');
      } else if (!isMelee) {
        spawnFloat(e.x, e.y - 22, isStealth ? `STEALTH +${amount}` : `KO`, isStealth ? '#5eead4' : '#f8fafc', 12);
      }

      if (e.spec.vip || e.spec.boss) {
        checkAllTasksDoneToast();
      }
      // Small chance of ammo drop on kill
      if (!e.spec.boss && Math.random() < 0.24) {
        state.pickups.push({ type: 'medkit', x: e.x, y: e.y, taken: false, pulse: 0 });
      }
    } else {
      window.Sound.playHit(false);
      if (!e.spec.boss && e.stunTimer <= 0) {
        e.state = 'alert';
        e.lastKnown = { x: state.player.x, y: state.player.y };
        e.suspicion = 1;
      } else if (e.spec.boss) {
        e.state = 'alert';
        e.lastKnown = { x: state.player.x, y: state.player.y };
        e.suspicion = 1;
      }
      spawnFloat(e.x, e.y - 20, `-${Math.round(amount)}`, isStealth ? '#5eead4' : '#fca5a5', 12);
    }
  }

  function triggerMotionAlert(x, y, radius, duration, label) {
    window.Sound.playMotionAlert();
    state.ripples.push({
      x,
      y,
      r: 12,
      maxR: radius,
      color: 'rgba(244,63,94,0.88)',
      life: 0.72,
      maxLife: 0.72,
    });
    state.ripples.push({
      x,
      y,
      r: 6,
      maxR: radius * 0.65,
      color: 'rgba(251,191,36,0.72)',
      life: 0.52,
      maxLife: 0.52,
    });

    let alertedAny = 0;
    for (const e of state.enemies) {
      if (e.dead || e.stunTimer > 0) continue;
      if (dist(x, y, e.x, e.y) <= radius) {
        const wasAlert = e.state === 'alert';
        e.state = 'alert';
        e.suspicion = 1;
        e.lastKnown = { x, y };
        e.motionAlertTimer = Math.max(e.motionAlertTimer || 0, duration);
        e.investigateTimer = Math.max(e.investigateTimer, duration + 2.5);
        alertedAny++;
        if (!wasAlert) {
          spawnFloat(e.x, e.y - 28, 'MOTION!', '#fb7185', 12);
        }
      }
    }

    if (alertedAny > 0 || label === 'SENSOR TRIPPED') {
      state.motionAlertMax = duration;
      state.motionAlertTimer = Math.max(state.motionAlertTimer, duration);
      state.motionAlertOrigin = { x, y };
      state.alarmCount++;
      state.shake = Math.max(state.shake, 4.5);
      showToast(
        `${label} — ${alertedAny} GUARD${alertedAny === 1 ? '' : 'S'} ALERT (${duration.toFixed(0)}s)`,
        '#fb7185'
      );
    }
  }

  function alertEnemy(e, pos, radioSpread) {
    if (e.dead || e.stunTimer > 0) return;
    const wasAlert = e.state === 'alert';
    e.state = 'alert';
    e.suspicion = 1;
    e.lastKnown = { x: pos.x, y: pos.y };
    if (!wasAlert) {
      state.alarmCount++;
      window.Sound.playAlert();
      spawnFloat(e.x, e.y - 26, '!', '#ef4444', 18);
    }
    e.motionAlertTimer = Math.max(e.motionAlertTimer || 0, 5.5);
    if (radioSpread && e.radioCooldown <= 0) {
      e.radioCooldown = 4.5;
      addRipple(e.x, e.y, 260, 'rgba(239,68,68,0.55)', false);
      for (const other of state.enemies) {
        if (other !== e && !other.dead && other.stunTimer <= 0 && dist(e.x, e.y, other.x, other.y) <= 270) {
          if (other.state !== 'alert') {
            other.state = 'investigate';
            other.targetPos = { x: pos.x, y: pos.y };
            other.investigateTimer = 7.0;
            other.suspicion = Math.max(other.suspicion, 0.7);
          }
        }
      }
    }
  }

  function damagePlayer(amount, sourceX, sourceY) {
    const p = state.player;
    if (p.dashTimer > 0.04) return; // i-frames during combat roll
    p.hp -= amount;
    p.hurtFlash = 0.22;
    state.shake = Math.max(state.shake, 5.5);
    window.Sound.playPlayerHurt();
    spawnBurst(p.x, p.y, 7, '#ef4444', 50, 160, 3.2, 0.25);

    if (p.hp <= 0) {
      p.hp = 0;
      state.mode = 'gameover';
      window.Sound.playMissionFail();
      updateOverlayVisibility();
    }
  }

  function checkAllTasksDoneToast() {
    if (isMissionTasksComplete() && !state.extractionOpen) {
      state.extractionOpen = true;
      window.Sound.playObjective();
      showToast('ALL TASKS COMPLETE — REACH EXTRACTION ZONE!', '#4ade80');
    }
  }

  function completeObjective(o) {
    o.completed = true;
    state.score += 400;
    window.Sound.playObjective();
    spawnBurst(o.x, o.y, 18, '#4ade80', 40, 170, 3.5, 0.45);

    if (o.type === 'keycard') {
      state.keycards.add(o.id);
      spawnFloat(o.x, o.y - 26, 'KEYCARD ACQUIRED', '#facc15', 14);
      showToast('KEYCARD ACQUIRED — ACCESS GRANTED', '#facc15');
    } else if (o.type === 'switch') {
      if (o.disablesLaser) {
        const l = state.lasers.find((x) => x.id === o.disablesLaser);
        if (l) l.active = false;
      }
      spawnFloat(o.x, o.y - 26, 'GRID OFFLINE', '#38bdf8', 14);
      showToast(`${o.label} DISABLED`, '#38bdf8');
    } else if (o.type === 'c4') {
      spawnFloat(o.x, o.y - 26, 'C4 ARMED!', '#fb7185', 14);
      showToast(`${o.label} ARMED — DETONATING`, '#fb7185');
      state.shake = Math.max(state.shake, 9);
      window.Sound.playExplosion();
      addRipple(o.x, o.y, 340, 'rgba(251,113,133,0.7)', true);
      spawnBurst(o.x, o.y, 28, '#fb923c', 80, 260, 5, 0.6);
    } else {
      spawnFloat(o.x, o.y - 26, 'DATA EXTRACTED', '#4ade80', 14);
      showToast(`${o.label} HACKED`, '#4ade80');
    }

    checkAllTasksDoneToast();
  }

  function finishMission() {
    state.mode = 'complete';
    window.Sound.playMissionComplete();

    let stealthBonus = 0;
    let stealthTag = 'COMPROMISED';
    if (state.alarmCount === 0) {
      stealthBonus = 900;
      stealthTag = 'GHOST';
    } else if (state.alarmCount <= 2) {
      stealthBonus = 400;
      stealthTag = 'CLEAN';
    }
    const timeBonus = Math.max(0, Math.floor((140 - state.missionTime) * 10));
    const totalScore = state.score + stealthBonus + timeBonus;
    state.finalScore = totalScore;
    state.stealthTag = stealthTag;

    let rank = 'C';
    if (totalScore >= 2600 || (state.alarmCount === 0 && state.missionTime < 120)) rank = 'S';
    else if (totalScore >= 1900) rank = 'A';
    else if (totalScore >= 1300) rank = 'B';
    state.finalRank = rank;

    saveBestRank(state.level.id, rank, totalScore);
    updateOverlayVisibility();
  }

  // --- Update Loop ---
  function update(dt) {
    state.time += dt;
    if (state.mode !== 'playing') return;

    if (state.hitstop > 0) {
      state.hitstop = Math.max(0, state.hitstop - dt);
      return;
    }

    state.missionTime += dt;
    state.shake = Math.max(0, state.shake - dt * 24);
    state.motionAlertTimer = Math.max(0, state.motionAlertTimer - dt);
    state.playerMotionCooldown = Math.max(0, state.playerMotionCooldown - dt);
    if (state.briefingBannerTimer > 0) state.briefingBannerTimer -= dt;
    if (state.toast) {
      state.toast.timer -= dt;
      if (state.toast.timer <= 0) state.toast = null;
    }

    const p = state.player;
    const lvl = state.level;

    // Timers
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.gadgetCooldown = Math.max(0, p.gadgetCooldown - dt);
    p.cloakTimer = Math.max(0, p.cloakTimer - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.laserCooldown = Math.max(0, p.laserCooldown - dt);

    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        p.ammo = p.maxAmmo;
      }
    }

    // Player movement (+ Shift silent creep)
    const isCreeping = !!(state.keys['ShiftLeft'] || state.keys['ShiftRight']);
    let vx = 0;
    let vy = 0;
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      vx = p.dashVx;
      vy = p.dashVy;
      spawnBurst(p.x, p.y, 1, state.agent.color, 10, 40, 5, 0.16);
    } else {
      let ix = (state.keys['KeyD'] || state.keys['ArrowRight'] ? 1 : 0) - (state.keys['KeyA'] || state.keys['ArrowLeft'] ? 1 : 0);
      let iy = (state.keys['KeyS'] || state.keys['ArrowDown'] ? 1 : 0) - (state.keys['KeyW'] || state.keys['ArrowUp'] ? 1 : 0);
      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        const speedMul = isCreeping ? 0.52 : 1.0;
        vx = (ix / len) * state.agent.speed * speedMul;
        vy = (iy / len) * state.agent.speed * speedMul;
      }
    }

    const prevX = p.x;
    const prevY = p.y;
    p.x += vx * dt;
    p.y += vy * dt;

    // Resolve player vs walls
    for (const w of lvl.walls) {
      const res = circleRectResolve(p.x, p.y, p.r, w);
      if (res) {
        p.x = res.x;
        p.y = res.y;
      }
    }
    p.x = clamp(p.x, p.r + 28, lvl.width - p.r - 28);
    p.y = clamp(p.y, p.r + 28, lvl.height - p.r - 28);

    // Real-time Motion Detection: moving inside radius alerts nearby opponents for several seconds
    const movedDist = dist(prevX, prevY, p.x, p.y);
    const isMoving = movedDist > 0.35;
    const cloaked = p.cloakTimer > 0;
    const baseMotionR = state.agent.motionRadius || 250;
    const targetMotionR = !isMoving
      ? 0
      : cloaked
      ? 52
      : p.dashTimer > 0
      ? baseMotionR * 1.25
      : isCreeping
      ? 68
      : baseMotionR;
    state.playerMotionRadius += (targetMotionR - state.playerMotionRadius) * Math.min(1, dt * 10);

    if (state.motionAlertTimer > 0) {
      state.playerMotionState = 'alert';
    } else if (!isMoving) {
      state.playerMotionState = 'still';
    } else if (isCreeping || cloaked) {
      state.playerMotionState = 'creep';
    } else {
      state.playerMotionState = 'moving';
    }

    if (isMoving && !isCreeping && !cloaked) {
      state.playerMotionPulseTimer -= dt;
      if (state.playerMotionPulseTimer <= 0) {
        state.playerMotionPulseTimer = p.dashTimer > 0 ? 0.16 : 0.48;
        state.ripples.push({
          x: p.x,
          y: p.y,
          r: 12,
          maxR: targetMotionR,
          color: 'rgba(251,191,36,0.38)',
          life: 0.45,
          maxLife: 0.45,
        });
      }
      // Check if any guard is inside player's movement alert radius
      if (state.playerMotionCooldown <= 0) {
        const hasGuardInRadius = state.enemies.some(
          (e) => !e.dead && e.stunTimer <= 0 && dist(p.x, p.y, e.x, e.y) <= targetMotionR
        );
        if (hasGuardInRadius) {
          state.playerMotionCooldown = 3.2;
          triggerMotionAlert(p.x, p.y, targetMotionR, 4.5, 'MOTION DETECTED');
        }
      }
    }

    // Dedicated Floor Motion Sensors
    for (const ms of state.motionSensors) {
      ms.pulse += dt * 3.0;
      ms.cooldown = Math.max(0, ms.cooldown - dt);
      ms.empTimer = Math.max(0, ms.empTimer - dt);
      ms.triggeredFlash = Math.max(0, ms.triggeredFlash - dt);
      if (ms.empTimer <= 0 && ms.cooldown <= 0 && isMoving && !isCreeping && !cloaked) {
        if (dist(p.x, p.y, ms.x, ms.y) <= ms.r) {
          ms.cooldown = ms.duration + 1.5;
          ms.triggeredFlash = ms.duration;
          triggerMotionAlert(ms.x, ms.y, ms.alertRadius, ms.duration, 'SENSOR TRIPPED');
        }
      }
    }

    // Camera follow with mouse look-ahead
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const lookX = clamp((state.mouse.x - vw / 2) * 0.16, -90, 90);
    const lookY = clamp((state.mouse.y - vh / 2) * 0.16, -70, 70);
    const targetCamX = p.x + lookX;
    const targetCamY = p.y + lookY;
    state.camera.x += (targetCamX - state.camera.x) * Math.min(1, dt * 8.5);
    state.camera.y += (targetCamY - state.camera.y) * Math.min(1, dt * 8.5);

    // Clamp camera to level bounds if viewport smaller
    if (lvl.width > vw) {
      state.camera.x = clamp(state.camera.x, vw / 2, lvl.width - vw / 2);
    } else {
      state.camera.x = lvl.width / 2;
    }
    if (lvl.height > vh) {
      state.camera.y = clamp(state.camera.y, vh / 2, lvl.height - vh / 2);
    } else {
      state.camera.y = lvl.height / 2;
    }

    // Update mouse world pos & aim
    state.mouse.worldX = state.mouse.x - vw / 2 + state.camera.x;
    state.mouse.worldY = state.mouse.y - vh / 2 + state.camera.y;
    p.angle = Math.atan2(state.mouse.worldY - p.y, state.mouse.worldX - p.x);

    // Firing
    if (state.mouse.down) {
      playerFire();
    }

    // Laser grids check
    for (const l of state.lasers) {
      if (l.disabledByEmp > 0) l.disabledByEmp = Math.max(0, l.disabledByEmp - dt);
      if (l.active && l.disabledByEmp <= 0) {
        const d = pointToSegmentDist(p.x, p.y, l.x1, l.y1, l.x2, l.y2);
        if (d < p.r + 3 && p.laserCooldown <= 0) {
          p.laserCooldown = 0.65;
          damagePlayer(22, (l.x1 + l.x2) / 2, (l.y1 + l.y2) / 2);
          addRipple(p.x, p.y, 320, 'rgba(239,68,68,0.8)', true);
          spawnFloat(p.x, p.y - 24, 'LASER TRIPPED!', '#ef4444', 13);
        }
      }
    }

    // Pickups
    for (const pk of state.pickups) {
      if (pk.taken) continue;
      pk.pulse += dt * 4;
      if (dist(p.x, p.y, pk.x, pk.y) < p.r + 18) {
        if (pk.type === 'medkit' && p.hp < p.maxHp) {
          pk.taken = true;
          const heal = Math.min(p.maxHp - p.hp, 45);
          p.hp += heal;
          spawnFloat(pk.x, pk.y - 16, `+${heal} HP`, '#4ade80', 13);
          window.Sound.playObjective();
        } else if (pk.type === 'ammo') {
          pk.taken = true;
          p.ammo = p.maxAmmo;
          p.reloadTimer = 0;
          p.gadgetCooldown = Math.max(0, p.gadgetCooldown - 4.5);
          spawnFloat(pk.x, pk.y - 16, 'AMMO & GADGET+', '#fbbf24', 13);
          window.Sound.playReload();
        }
      }
    }

    // Objective interaction (hold E)
    p.interactTarget = null;
    for (const o of state.objectives) {
      if (o.completed) continue;
      const d = dist(p.x, p.y, o.x, o.y);
      if (d < 62) {
        if (o.requires && !state.keycards.has(o.requires)) {
          p.interactTarget = { obj: o, locked: true };
        } else {
          p.interactTarget = { obj: o, locked: false };
          if (state.keys['KeyE']) {
            o.progress += dt / (o.interactTime || 1.2);
            if (o.progress >= 1) {
              o.progress = 1;
              completeObjective(o);
            }
          } else {
            o.progress = Math.max(0, o.progress - dt * 1.1);
          }
        }
      } else {
        o.progress = Math.max(0, o.progress - dt * 1.1);
      }
    }

    // Extraction zone check
    if (isMissionTasksComplete()) {
      const ex = lvl.extraction;
      if (dist(p.x, p.y, ex.x, ex.y) < ex.r - 4) {
        finishMission();
        return;
      }
    }

    // Decoys
    for (let i = state.decoys.length - 1; i >= 0; i--) {
      const dc = state.decoys[i];
      dc.life -= dt;
      dc.pingTimer -= dt;
      if (dc.pingTimer <= 0) {
        dc.pingTimer = 0.85;
        addRipple(dc.x, dc.y, dc.radius, 'rgba(167,139,250,0.65)', true);
      }
      if (dc.life <= 0) state.decoys.splice(i, 1);
    }

    // Smoke clouds
    for (let i = state.smokes.length - 1; i >= 0; i--) {
      state.smokes[i].life -= dt;
      if (state.smokes[i].life <= 0) state.smokes.splice(i, 1);
    }

    // Security cameras
    const playerHidden = p.cloakTimer > 0;
    for (const c of state.cameras) {
      if (c.destroyed) continue;
      if (c.empTimer > 0) {
        c.empTimer = Math.max(0, c.empTimer - dt);
        continue;
      }
      c.phase += dt * c.speed;
      c.angle = c.baseAngle + Math.sin(c.phase) * c.sweep;
      const d = dist(c.x, c.y, p.x, p.y);
      const aToP = Math.atan2(p.y - c.y, p.x - c.x);
      const sees =
        !playerHidden &&
        d < c.range &&
        Math.abs(angleDiff(c.angle, aToP)) <= c.fov &&
        hasLineOfSight(c.x, c.y, p.x, p.y, true);
      if (sees) {
        c.suspicion = Math.min(1, c.suspicion + dt * 1.15);
        if (c.suspicion >= 1 && c.alertTimer <= 0) {
          c.alertTimer = 4.5;
          state.alarmCount++;
          window.Sound.playAlert();
          spawnFloat(c.x, c.y - 20, 'CAMERA ALARM!', '#ef4444', 13);
          addRipple(p.x, p.y, 440, 'rgba(239,68,68,0.85)', true);
          for (const e of state.enemies) {
            if (!e.dead && dist(c.x, c.y, e.x, e.y) < 520) {
              alertEnemy(e, { x: p.x, y: p.y }, false);
            }
          }
        }
      } else {
        c.suspicion = Math.max(0, c.suspicion - dt * 0.6);
      }
      if (c.alertTimer > 0) c.alertTimer -= dt;
    }

    // Enemies AI
    for (const e of state.enemies) {
      if (e.dead) continue;
      e.hurtFlash = Math.max(0, e.hurtFlash - dt);
      e.radioCooldown = Math.max(0, e.radioCooldown - dt);
      if (e.motionAlertTimer > 0) e.motionAlertTimer = Math.max(0, e.motionAlertTimer - dt);

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        if (Math.random() < 0.12) spawnBurst(e.x, e.y, 1, '#38bdf8', 20, 80, 2.2, 0.2);
        continue;
      }

      const dToP = dist(e.x, e.y, p.x, p.y);
      const aToP = Math.atan2(p.y - e.y, p.x - e.x);
      const inCone = Math.abs(angleDiff(e.angle, aToP)) <= e.spec.fov;
      const seesPlayer =
        !playerHidden &&
        dToP < e.spec.visionRange &&
        (inCone || dToP < 58) &&
        hasLineOfSight(e.x, e.y, p.x, p.y, true);

      if (seesPlayer) {
        const proximityFactor = 1 + (1 - dToP / e.spec.visionRange) * 1.4;
        const detectRate = 1.15 * proximityFactor * state.agent.stealthBonus;
        e.suspicion = Math.min(1, e.suspicion + dt * detectRate);
        e.lastKnown = { x: p.x, y: p.y };
        if (e.suspicion >= 1 && e.state !== 'alert') {
          alertEnemy(e, { x: p.x, y: p.y }, true);
        } else if (e.state === 'patrol' && e.suspicion > 0.25) {
          e.state = 'suspicious';
        }
      } else {
        e.suspicion = Math.max(0, e.suspicion - dt * 0.35);
      }

      let moveX = 0;
      let moveY = 0;

      if (e.state === 'patrol') {
        const wp = e.patrol[e.patrolIndex];
        if (wp) {
          const dWp = dist(e.x, e.y, wp.x, wp.y);
          if (dWp < 14) {
            e.waitTimer += dt;
            if (e.waitTimer > 1.0) {
              e.waitTimer = 0;
              e.patrolIndex = (e.patrolIndex + 1) % e.patrol.length;
            }
          } else {
            const ang = Math.atan2(wp.y - e.y, wp.x - e.x);
            e.angle = lerpAngle(e.angle, ang, Math.min(1, dt * 4.5));
            moveX = Math.cos(ang) * e.spec.speed;
            moveY = Math.sin(ang) * e.spec.speed;
          }
        }
      } else if (e.state === 'suspicious') {
        if (e.lastKnown) {
          e.angle = lerpAngle(e.angle, Math.atan2(e.lastKnown.y - e.y, e.lastKnown.x - e.x), Math.min(1, dt * 6));
        }
        if (e.suspicion <= 0.05) {
          e.state = 'patrol';
        }
      } else if (e.state === 'investigate') {
        e.investigateTimer -= dt;
        if (e.targetPos) {
          const dtg = dist(e.x, e.y, e.targetPos.x, e.targetPos.y);
          if (dtg > 28) {
            const ang = Math.atan2(e.targetPos.y - e.y, e.targetPos.x - e.x);
            e.angle = lerpAngle(e.angle, ang, Math.min(1, dt * 5.5));
            moveX = Math.cos(ang) * (e.spec.speed * 1.15);
            moveY = Math.sin(ang) * (e.spec.speed * 1.15);
          } else {
            e.angle += dt * 1.7;
          }
        }
        if (e.investigateTimer <= 0) {
          e.state = 'patrol';
        }
      } else if (e.state === 'alert') {
        const target = seesPlayer ? { x: p.x, y: p.y } : e.lastKnown;
        if (target) {
          const ang = Math.atan2(target.y - e.y, target.x - e.x);
          e.angle = lerpAngle(e.angle, ang, Math.min(1, dt * 9));
          const dtg = dist(e.x, e.y, target.x, target.y);

          if (seesPlayer) {
            e.strafeTimer -= dt;
            if (e.strafeTimer <= 0) {
              e.strafeTimer = 1.2 + Math.random() * 1.2;
              e.strafeDir *= -1;
            }
            const desiredDist = e.spec.heavy ? 175 : 225;
            let push = 0;
            if (dtg > desiredDist + 30) push = 1;
            else if (dtg < desiredDist - 55) push = -0.65;
            moveX = (Math.cos(ang) * push + Math.cos(ang + Math.PI / 2) * 0.5 * e.strafeDir) * e.spec.chaseSpeed;
            moveY = (Math.sin(ang) * push + Math.sin(ang + Math.PI / 2) * 0.5 * e.strafeDir) * e.spec.chaseSpeed;

            // Shoot bursts
            e.fireCooldown -= dt;
            if (e.burstRemaining > 0) {
              e.burstTimer -= dt;
              if (e.burstTimer <= 0) {
                enemyShoot(e);
                e.burstRemaining--;
                e.burstTimer = 0.12;
              }
            } else if (e.fireCooldown <= 0) {
              enemyShoot(e);
              e.burstRemaining = e.spec.burst - 1;
              e.burstTimer = 0.12;
              e.fireCooldown = e.spec.fireRate;
            }
          } else {
            if (e.motionAlertTimer <= 0 && !seesPlayer) {
              e.state = 'investigate';
              e.targetPos = target;
              e.investigateTimer = 3.5;
            } else if (dtg > 24) {
              moveX = Math.cos(ang) * e.spec.chaseSpeed;
              moveY = Math.sin(ang) * e.spec.chaseSpeed;
            } else {
              e.angle += dt * 2.2;
            }
          }
        }
      }

      e.x += moveX * dt;
      e.y += moveY * dt;
      for (const w of lvl.walls) {
        const res = circleRectResolve(e.x, e.y, e.r, w);
        if (res) {
          e.x = res.x;
          e.y = res.y;
        }
      }
      e.x = clamp(e.x, e.r + 28, lvl.width - e.r - 28);
      e.y = clamp(e.y, e.r + 28, lvl.height - e.r - 28);
    }

    // Bullets
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      const stepX = b.vx * dt;
      const stepY = b.vy * dt;
      b.x += stepX;
      b.y += stepY;
      b.distLeft -= Math.hypot(stepX, stepY);

      let remove = b.distLeft <= 0;
      let hitWall = false;

      // Swept ray check against walls to prevent high-velocity tunneling
      const segLen = Math.hypot(stepX, stepY);
      let wallHitDist = segLen;
      if (segLen > 0.001) {
        const dx = stepX / segLen;
        const dy = stepY / segLen;
        for (const w of lvl.walls) {
          const hitD = rayRectIntersect(b.prevX, b.prevY, dx, dy, w, wallHitDist);
          if (hitD < wallHitDist) {
            wallHitDist = hitD;
            hitWall = true;
            remove = true;
          }
        }
        if (hitWall && wallHitDist < segLen) {
          b.x = b.prevX + dx * wallHitDist;
          b.y = b.prevY + dy * wallHitDist;
          spawnBurst(b.x, b.y, 4, '#cbd5e1', 40, 140, 2.2, 0.2);
        }
      }

      if (b.fromPlayer) {
        // Cameras (swept segment distance)
        for (const c of state.cameras) {
          if (c.destroyed) continue;
          if (pointToSegmentDist(c.x, c.y, b.prevX, b.prevY, b.x, b.y) < 16) {
            c.hp -= b.damage;
            spawnBurst(c.x, c.y, 8, '#fbbf24', 50, 180, 2.5, 0.25);
            if (c.hp <= 0) {
              c.destroyed = true;
              state.score += 100;
              spawnFloat(c.x, c.y - 14, 'CAM DOWN', '#fbbf24', 11);
            }
            remove = true;
            hitWall = true;
            break;
          }
        }
      }

      if (b.fromPlayer) {
        // Enemies (swept segment distance so rail sniper never tunnels)
        for (const e of state.enemies) {
          if (e.dead || b.hitIds.has(e.id)) continue;
          if (pointToSegmentDist(e.x, e.y, b.prevX, b.prevY, b.x, b.y) <= e.r + b.radius) {
            b.hitIds.add(e.id);
            const stealth = e.state !== 'alert' || e.stunTimer > 0;
            const dmg = stealth ? b.damage * b.stealthMultiplier : b.damage;
            damageEnemy(e, dmg, stealth, false);
            // Knockback
            const bl = Math.hypot(b.vx, b.vy) || 1;
            const kbScale = e.spec.boss ? 0.15 : 1;
            e.x += (b.vx / bl) * (b.knockback * 0.08 * kbScale);
            e.y += (b.vy / bl) * (b.knockback * 0.08 * kbScale);
            if (b.pierceLeft > 0 && !hitWall) {
              b.pierceLeft--;
            } else {
              remove = true;
              break;
            }
          }
        }
      } else {
        if (pointToSegmentDist(p.x, p.y, b.prevX, b.prevY, b.x, b.y) <= p.r + b.radius) {
          damagePlayer(b.damage, b.prevX, b.prevY);
          remove = true;
        }
      }

      if (remove) state.bullets.splice(i, 1);
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.08, dt);
      pt.vy *= Math.pow(0.08, dt);
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Sound ripples
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.life -= dt;
      rp.r = rp.maxR * (1 - rp.life / rp.maxLife);
      if (rp.life <= 0) state.ripples.splice(i, 1);
    }

    // Float texts
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatTexts.splice(i, 1);
    }

    // Shell casings
    for (let i = state.casings.length - 1; i >= 0; i--) {
      const cs = state.casings[i];
      cs.x += cs.vx * dt;
      cs.y += cs.vy * dt;
      cs.vx *= Math.pow(0.03, dt);
      cs.vy *= Math.pow(0.03, dt);
      cs.rot += 8 * dt * Math.hypot(cs.vx, cs.vy) * 0.01;
      cs.life -= dt;
      if (cs.life <= 0) state.casings.splice(i, 1);
    }
  }

  function enemyShoot(e) {
    window.Sound.playEnemyShot(e.spec.heavy);
    const mx = e.x + Math.cos(e.angle) * (e.r + 12);
    const my = e.y + Math.sin(e.angle) * (e.r + 12);
    for (let i = 0; i < e.spec.pellets; i++) {
      const a = e.angle + (Math.random() - 0.5) * e.spec.spread;
      state.bullets.push({
        fromPlayer: false,
        x: mx,
        y: my,
        prevX: mx,
        prevY: my,
        vx: Math.cos(a) * e.spec.bulletSpeed,
        vy: Math.sin(a) * e.spec.bulletSpeed,
        damage: e.spec.damage,
        distLeft: e.spec.visionRange * 1.45,
        color: e.spec.boss ? '#fb7185' : '#f97316',
        radius: e.spec.boss ? 5 : 3.5,
      });
    }
    spawnBurst(mx, my, 4, '#fb923c', 50, 140, 2.5, 0.12);
  }

  // --- Rendering ---
  function render() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    ctx.clearRect(0, 0, vw, vh);

    if (state.mode === 'title') {
      renderMenuBackdrop(vw, vh);
      return;
    }

    const lvl = state.level;
    ctx.fillStyle = '#070b11';
    ctx.fillRect(0, 0, vw, vh);

    const shakeX = (Math.random() - 0.5) * 2 * state.shake;
    const shakeY = (Math.random() - 0.5) * 2 * state.shake;

    ctx.save();
    ctx.translate(Math.round(vw / 2 - state.camera.x + shakeX), Math.round(vh / 2 - state.camera.y + shakeY));

    // Floor & subtle blueprint grid
    ctx.fillStyle = lvl.theme.floor;
    ctx.fillRect(0, 0, lvl.width, lvl.height);

    ctx.strokeStyle = lvl.theme.grid;
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let x = 0; x <= lvl.width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, lvl.height);
    }
    for (let y = 0; y <= lvl.height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(lvl.width, y);
    }
    ctx.stroke();

    // Subtle decals (KO marks)
    for (const d of state.decals) {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shell casings
    ctx.fillStyle = '#fbbf24';
    for (const cs of state.casings) {
      ctx.save();
      ctx.translate(cs.x, cs.y);
      ctx.rotate(cs.rot);
      ctx.globalAlpha = clamp(cs.life, 0, 0.85);
      ctx.fillRect(-2.5, -1, 5, 2);
      ctx.restore();
    }

    // Extraction Zone
    renderExtraction(lvl.extraction);

    // Motion Sensor Zones (floor radar circles)
    for (const ms of state.motionSensors) {
      const disabled = ms.empTimer > 0;
      const triggered = ms.triggeredFlash > 0;
      const pulse = 0.5 + 0.5 * Math.sin(ms.pulse);
      ctx.save();
      ctx.translate(ms.x, ms.y);
      ctx.fillStyle = disabled
        ? 'rgba(56,189,248,0.06)'
        : triggered
        ? `rgba(244,63,94,${0.12 + pulse * 0.14})`
        : `rgba(251,191,36,${0.05 + pulse * 0.05})`;
      ctx.beginPath();
      ctx.arc(0, 0, ms.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = disabled ? '#38bdf8' : triggered ? '#fb7185' : 'rgba(251,191,36,0.48)';
      ctx.lineWidth = triggered ? 2.5 : 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, ms.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Sweeping inner ring
      if (!disabled) {
        const ringR = ((state.time * (triggered ? 1.8 : 0.7)) % 1) * ms.r;
        ctx.strokeStyle = triggered ? 'rgba(244,63,94,0.6)' : 'rgba(251,191,36,0.32)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Center sensor puck
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = disabled ? '#38bdf8' : triggered ? '#fb7185' : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = disabled ? '#38bdf8' : triggered ? '#f43f5e' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '700 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = disabled ? '#7dd3fc' : triggered ? '#fda4af' : 'rgba(253,224,71,0.8)';
      ctx.fillText(disabled ? 'EMP OFF' : triggered ? 'ALERT!' : 'MOTION', 0, -ms.r - 6);
      ctx.restore();
    }

    // Player live Motion Radius indicator
    if (state.playerMotionRadius > 16) {
      const mColor =
        state.playerMotionState === 'alert'
          ? 'rgba(244,63,94,0.55)'
          : state.playerMotionState === 'creep'
          ? 'rgba(45,212,191,0.38)'
          : 'rgba(251,191,36,0.28)';
      ctx.save();
      ctx.strokeStyle = mColor;
      ctx.lineWidth = state.playerMotionState === 'alert' ? 2 : 1.25;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(state.player.x, state.player.y, state.playerMotionRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Sound ripples
    for (const rp of state.ripples) {
      ctx.save();
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = clamp(rp.life / rp.maxLife, 0, 1);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Vision cones (under characters for crisp readability)
    for (const c of state.cameras) {
      if (!c.destroyed && c.empTimer <= 0) {
        const coneColor =
          c.suspicion > 0.25 ? 'rgba(239,68,68,0.28)' : 'rgba(250,204,21,0.16)';
        const strokeColor =
          c.suspicion > 0.25 ? 'rgba(239,68,68,0.65)' : 'rgba(250,204,21,0.38)';
        drawVisionCone(c.x, c.y, c.angle, c.fov, c.range, coneColor, strokeColor);
      }
    }
    for (const e of state.enemies) {
      if (e.dead || e.stunTimer > 0) continue;
      let fill = 'rgba(251,191,36,0.13)';
      let stroke = 'rgba(251,191,36,0.28)';
      if (e.state === 'alert') {
        fill = 'rgba(239,68,68,0.20)';
        stroke = 'rgba(239,68,68,0.45)';
      } else if (e.state === 'suspicious' || e.state === 'investigate') {
        fill = 'rgba(249,115,22,0.18)';
        stroke = 'rgba(249,115,22,0.40)';
      }
      drawVisionCone(e.x, e.y, e.angle, e.spec.fov, e.spec.visionRange, fill, stroke);
    }

    // Pickups
    for (const pk of state.pickups) {
      if (pk.taken) continue;
      const bob = Math.sin(pk.pulse) * 2.5;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.fillStyle = pk.type === 'medkit' ? 'rgba(74,222,128,0.18)' : 'rgba(251,191,36,0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pk.type === 'medkit' ? '#166534' : '#78350f';
      ctx.strokeStyle = pk.type === 'medkit' ? '#4ade80' : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.fillStyle = pk.type === 'medkit' ? '#bbf7d0' : '#fef08a';
      if (pk.type === 'medkit') {
        ctx.fillRect(-2, -6, 4, 12);
        ctx.fillRect(-6, -2, 12, 4);
      } else {
        ctx.fillRect(-5, -5, 3, 10);
        ctx.fillRect(-1, -5, 3, 10);
        ctx.fillRect(3, -5, 3, 10);
      }
      ctx.restore();
    }

    // Objectives
    for (const o of state.objectives) {
      renderObjective(o);
    }

    // Laser grids
    for (const l of state.lasers) {
      const on = l.active && l.disabledByEmp <= 0;
      ctx.save();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(l.x1, l.y1, 7, 0, Math.PI * 2);
      ctx.arc(l.x2, l.y2, 7, 0, Math.PI * 2);
      ctx.fill();
      if (on) {
        ctx.strokeStyle = 'rgba(239,68,68,0.35)';
        ctx.lineWidth = 10 + Math.sin(state.time * 24) * 2;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ff5a5f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
      } else if (l.disabledByEmp > 0) {
        ctx.setLineDash([6, 8]);
        ctx.strokeStyle = 'rgba(56,189,248,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Walls & Cover with crisp 2.5D top bevel
    for (const w of lvl.walls) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);
      ctx.fillStyle = w.cover ? '#2d3748' : lvl.theme.wall;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = w.cover ? '#3d4a5e' : lvl.theme.wallTop;
      ctx.fillRect(w.x + 2, w.y + 2, w.w - 4, Math.max(4, w.h - 10));
      ctx.strokeStyle = w.cover ? '#64748b' : lvl.theme.wallStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
      if (w.cover) {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.moveTo(w.x + 6, w.y + 6);
        ctx.lineTo(w.x + w.w - 6, w.y + w.h - 6);
        ctx.stroke();
      }
    }

    // Decoys
    for (const dc of state.decoys) {
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(dc.x, dc.y, 7 + Math.sin(state.time * 18) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Security Cameras (bodies on walls)
    for (const c of state.cameras) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.fillStyle = c.destroyed ? '#1e293b' : '#475569';
      ctx.strokeStyle = c.empTimer > 0 ? '#38bdf8' : c.destroyed ? '#64748b' : '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-6, -6, 16, 12);
      ctx.strokeRect(-6, -6, 16, 12);
      if (!c.destroyed) {
        ctx.fillStyle = c.empTimer > 0 ? '#38bdf8' : c.suspicion > 0.25 ? '#ef4444' : '#facc15';
        ctx.beginPath();
        ctx.arc(9, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Ghost laser sight
    if (state.agent.weapon.laserSight) {
      const p = state.player;
      const d = castRay(p.x, p.y, p.angle, state.agent.weapon.range, false);
      ctx.save();
      ctx.strokeStyle = 'rgba(56,189,248,0.45)';
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(p.angle) * d, p.y + Math.sin(p.angle) * d);
      ctx.stroke();
      ctx.restore();
    }

    // Enemies
    for (const e of state.enemies) {
      if (e.dead) continue;
      renderEnemy(e);
    }

    // Player
    renderPlayer();

    // Bullets
    for (const b of state.bullets) {
      ctx.save();
      if (b.blade) {
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx) + state.time * 18);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, 3.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, -3.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.radius * 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Smoke clouds (above units so they visually shroud)
    for (const s of state.smokes) {
      const alpha = clamp(s.life / 1.0, 0, 1) * 0.86;
      const grad = ctx.createRadialGradient(s.x, s.y, s.r * 0.15, s.x, s.y, s.r);
      grad.addColorStop(0, `rgba(148,163,184,${alpha})`);
      grad.addColorStop(0.65, `rgba(100,116,139,${alpha * 0.72})`);
      grad.addColorStop(1, 'rgba(71,85,105,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating tactical texts
    for (const ft of state.floatTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = `700 ${ft.size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Diegetic takedown prompt on nearest unalerted/stunned enemy
    let meleeTarget = null;
    let meleeD = 58;
    for (const e of state.enemies) {
      if (e.dead) continue;
      const d = dist(state.player.x, state.player.y, e.x, e.y);
      if (d < meleeD && hasLineOfSight(state.player.x, state.player.y, e.x, e.y, false)) {
        meleeD = d;
        meleeTarget = e;
      }
    }
    if (meleeTarget && !state.player.interactTarget) {
      ctx.save();
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      const label = meleeTarget.state !== 'alert' || meleeTarget.stunTimer > 0 ? '[E] SILENT KO' : '[E] STRIKE';
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.fillRect(meleeTarget.x - 48, meleeTarget.y - 44, 96, 20);
      ctx.strokeStyle = '#2dd4bf';
      ctx.strokeRect(meleeTarget.x - 48, meleeTarget.y - 44, 96, 20);
      ctx.fillStyle = '#5eead4';
      ctx.fillText(label, meleeTarget.x, meleeTarget.y - 30);
      ctx.restore();
    }

    // Active objective directional ring around player
    renderCompassArrow();

    ctx.restore();

    // Subtle cinematic vignette
    const vig = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.34, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(3,7,14,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, vw, vh);

    // Damage flash
    if (state.player.hurtFlash > 0) {
      ctx.fillStyle = `rgba(239,68,68,${state.player.hurtFlash * 1.15})`;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Motion Alert red edge pulse
    if (state.motionAlertTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 10);
      const a = 0.1 + pulse * 0.14;
      const mg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.7);
      mg.addColorStop(0, 'rgba(244,63,94,0)');
      mg.addColorStop(1, `rgba(244,63,94,${a})`);
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Custom tactical crosshair
    renderCrosshair(state.mouse.x, state.mouse.y);

    // In-game Canvas HUD (Minimap + Boss Bar + Toast + Reload Ring)
    renderHUD(vw, vh);
  }

  function renderMenuBackdrop(vw, vh) {
    const grad = ctx.createRadialGradient(vw * 0.5, vh * 0.42, 40, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.75);
    grad.addColorStop(0, '#102030');
    grad.addColorStop(1, '#05080d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);

    // Blueprint grid
    ctx.strokeStyle = 'rgba(56,189,248,0.06)';
    ctx.lineWidth = 1;
    const grid = 52;
    const off = (state.time * 12) % grid;
    ctx.beginPath();
    for (let x = -grid; x < vw + grid; x += grid) {
      ctx.moveTo(x + off, 0);
      ctx.lineTo(x + off, vh);
    }
    for (let y = -grid; y < vh + grid; y += grid) {
      ctx.moveTo(0, y + off * 0.5);
      ctx.lineTo(vw, y + off * 0.5);
    }
    ctx.stroke();

    // Sweeping radar
    const cx = vw * 0.5;
    const cy = vh * 0.48;
    const maxR = Math.min(vw, vh) * 0.42;
    ctx.strokeStyle = 'rgba(45,212,191,0.1)';
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (maxR * i) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    const sweep = state.time * 0.55;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sweep);
    const rg = ctx.createLinearGradient(0, 0, maxR, 0);
    rg.addColorStop(0, 'rgba(45,212,191,0.22)');
    rg.addColorStop(1, 'rgba(45,212,191,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, maxR, -0.35, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawVisionCone(ox, oy, angle, fov, range, fill, stroke) {
    const rays = 26;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    for (let i = 0; i <= rays; i++) {
      const a = angle - fov + (fov * 2 * i) / rays;
      const d = castRay(ox, oy, a, range, true);
      ctx.lineTo(ox + Math.cos(a) * d, oy + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function renderExtraction(ex) {
    const ready = isMissionTasksComplete();
    const pulse = 0.5 + 0.5 * Math.sin(state.time * (ready ? 6 : 2));
    ctx.save();
    ctx.translate(ex.x, ex.y);
    ctx.fillStyle = ready ? `rgba(74,222,128,${0.12 + pulse * 0.14})` : 'rgba(100,116,139,0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, ex.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ready ? '#4ade80' : '#64748b';
    ctx.lineWidth = ready ? 3 : 1.5;
    ctx.setLineDash([10, 8]);
    ctx.rotate(state.time * (ready ? 0.5 : 0.15));
    ctx.beginPath();
    ctx.arc(0, 0, ex.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = ready ? '#86efac' : '#94a3b8';
    ctx.fillText(ready ? 'EXTRACT' : 'EXFIL LOCKED', ex.x, ex.y + 4);
    ctx.restore();
  }

  function renderObjective(o) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 5);
    const locked = o.requires && !state.keycards.has(o.requires);
    const baseColor = o.completed
      ? '#4ade80'
      : locked
      ? '#94a3b8'
      : o.type === 'c4'
      ? '#fb7185'
      : o.type === 'keycard'
      ? '#facc15'
      : '#38bdf8';

    ctx.save();
    ctx.translate(o.x, o.y);

    if (!o.completed) {
      ctx.strokeStyle = baseColor;
      ctx.globalAlpha = 0.25 + pulse * 0.3;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Console / Icon base
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 2.5;
    if (o.type === 'keycard') {
      ctx.fillRect(-13, -9, 26, 18);
      ctx.strokeRect(-13, -9, 26, 18);
      ctx.fillStyle = baseColor;
      ctx.fillRect(-9, -4, 18, 3);
    } else if (o.type === 'c4') {
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(15, 0);
      ctx.lineTo(0, 15);
      ctx.lineTo(-15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(-14, -14, 28, 28);
      ctx.strokeRect(-14, -14, 28, 28);
      ctx.fillStyle = baseColor;
      ctx.fillRect(-8, -8, 16, 6);
    }

    // Hold progress ring
    if (o.progress > 0 && !o.completed) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.progress);
      ctx.stroke();
    }

    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = o.completed ? '#86efac' : baseColor;
    ctx.fillText(o.completed ? `${o.label} ✓` : locked ? `${o.label} [KEY]` : o.label, 0, -24);

    if (state.player.interactTarget && state.player.interactTarget.obj === o && !o.completed) {
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillStyle = locked ? '#fca5a5' : '#fef08a';
      ctx.fillText(locked ? 'NEEDS KEYCARD' : 'HOLD [E]', 0, 34);
    }
    ctx.restore();
  }

  function renderPlayer() {
    const p = state.player;
    const ag = state.agent;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.cloakTimer > 0) ctx.globalAlpha = 0.34;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(2, 5, p.r, p.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(p.angle);

    // Shoulders / trenchcoat
    ctx.fillStyle = ag.coat;
    ctx.strokeStyle = ag.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 0.86, p.r * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Weapon
    const w = ag.weapon;
    ctx.fillStyle = w.blade ? ag.accent : '#cbd5e1';
    if (w.blade) {
      ctx.beginPath();
      ctx.moveTo(p.r + 12, 7);
      ctx.lineTo(p.r - 2, 11);
      ctx.lineTo(p.r - 2, 3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(6, 5, w.length, 5);
      ctx.fillStyle = ag.color;
      ctx.fillRect(6 + w.length - 6, 5.5, 4, 4);
    }

    // Head & tactical visor
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(1, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ag.visor;
    ctx.fillRect(5, -5.5, 4.5, 11);

    ctx.restore();

    // Reload arc under player
    if (p.reloadTimer > 0) {
      const pct = 1 - p.reloadTimer / ag.weapon.reloadTime;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = ag.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // VIP / Boss halo
    if (e.spec.vip || e.spec.boss) {
      ctx.strokeStyle = e.spec.boss ? '#f43f5e' : '#facc15';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55 + Math.sin(state.time * 6) * 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(2, 5, e.r, e.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(e.angle);
    ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : e.spec.coat;
    ctx.strokeStyle = e.stunTimer > 0 ? '#38bdf8' : e.spec.accent;
    ctx.lineWidth = e.spec.boss ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.r * 0.85, e.r * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gun barrel
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 5, e.spec.boss ? 24 : 17, e.spec.heavy ? 6 : 4);

    // Head
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(1, 0, e.r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = e.state === 'alert' ? '#ef4444' : e.spec.color;
    ctx.fillRect(e.r * 0.3, -4.5, 4, 9);

    ctx.restore();

    // HP bar if damaged (non-boss)
    if (!e.spec.boss && e.hp < e.maxHp) {
      const bw = 34;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(e.x - bw / 2, e.y - e.r - 12, bw, 5);
      ctx.fillStyle = e.spec.vip ? '#facc15' : '#ef4444';
      ctx.fillRect(e.x - bw / 2 + 1, e.y - e.r - 11, (bw - 2) * clamp(e.hp / e.maxHp, 0, 1), 3);
    }

    // Alert / Suspicion icon
    if (e.stunTimer > 0) {
      ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('STUN', e.x, e.y - e.r - 16);
    } else if (e.state === 'alert') {
      ctx.font = '900 15px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('!', e.x, e.y - e.r - 16);
      if (e.motionAlertTimer > 0) {
        const pct = clamp(e.motionAlertTimer / 6.0, 0, 1);
        ctx.strokeStyle = 'rgba(244,63,94,0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }
    } else if (e.suspicion > 0.15 || e.state === 'investigate') {
      ctx.font = '800 14px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#facc15';
      ctx.fillText('?', e.x, e.y - e.r - 16);
    }
  }

  function renderCompassArrow() {
    const targets = getActiveTargets();
    if (!targets.length) return;
    const p = state.player;
    let best = targets[0];
    let bestD = dist(p.x, p.y, best.x, best.y);
    for (let i = 1; i < targets.length; i++) {
      const d = dist(p.x, p.y, targets[i].x, targets[i].y);
      if (d < bestD) {
        bestD = d;
        best = targets[i];
      }
    }
    if (bestD < 130) return;

    const a = Math.atan2(best.y - p.y, best.x - p.x);
    ctx.save();
    ctx.translate(p.x + Math.cos(a) * 44, p.y + Math.sin(a) * 44);
    ctx.rotate(a);
    ctx.fillStyle = best.color;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, 5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderCrosshair(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = state.agent ? state.agent.color : '#38bdf8';
    ctx.lineWidth = 1.6;
    const r = state.mouse.down ? 11 : 8;
    ctx.beginPath();
    ctx.moveTo(-r - 5, 0);
    ctx.lineTo(-r + 3, 0);
    ctx.moveTo(r - 3, 0);
    ctx.lineTo(r + 5, 0);
    ctx.moveTo(0, -r - 5);
    ctx.lineTo(0, -r + 3);
    ctx.moveTo(0, r - 3);
    ctx.lineTo(0, r + 5);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderHUD(vw, vh) {
    // Minimap (top-right)
    const mapW = 212;
    const lvl = state.level;
    const scale = mapW / lvl.width;
    const mapH = lvl.height * scale;
    const mx = vw - mapW - 18;
    const my = 18;

    ctx.save();
    ctx.fillStyle = 'rgba(7,12,20,0.86)';
    ctx.strokeStyle = state.motionAlertTimer > 0 ? 'rgba(244,63,94,0.8)' : 'rgba(45,212,191,0.45)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(mx, my, mapW, mapH);
    ctx.strokeRect(mx, my, mapW, mapH);

    // Subtle radar sweep band
    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, my, mapW, mapH);
    ctx.clip();
    const scanY = my + ((state.time * 42) % mapH);
    const sg = ctx.createLinearGradient(0, scanY - 18, 0, scanY);
    sg.addColorStop(0, 'rgba(45,212,191,0)');
    sg.addColorStop(1, 'rgba(45,212,191,0.16)');
    ctx.fillStyle = sg;
    ctx.fillRect(mx, scanY - 18, mapW, 18);

    // Walls
    ctx.fillStyle = 'rgba(100,116,139,0.58)';
    for (const w of lvl.walls) {
      ctx.fillRect(mx + w.x * scale, my + w.y * scale, Math.max(1, w.w * scale), Math.max(1, w.h * scale));
    }

    // Motion sensors on minimap
    for (const ms of state.motionSensors) {
      ctx.strokeStyle = ms.empTimer > 0 ? 'rgba(56,189,248,0.5)' : ms.triggeredFlash > 0 ? '#fb7185' : 'rgba(251,191,36,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mx + ms.x * scale, my + ms.y * scale, ms.r * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Lasers
    for (const l of state.lasers) {
      if (!l.active || l.disabledByEmp > 0) continue;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx + l.x1 * scale, my + l.y1 * scale);
      ctx.lineTo(mx + l.x2 * scale, my + l.y2 * scale);
      ctx.stroke();
    }

    // Extraction
    const ex = lvl.extraction;
    ctx.fillStyle = isMissionTasksComplete() ? '#4ade80' : '#64748b';
    ctx.beginPath();
    ctx.arc(mx + ex.x * scale, my + ex.y * scale, 5, 0, Math.PI * 2);
    ctx.fill();

    // Objectives
    for (const o of state.objectives) {
      if (o.completed) continue;
      ctx.fillStyle = o.type === 'keycard' ? '#facc15' : o.type === 'c4' ? '#fb7185' : '#38bdf8';
      ctx.fillRect(mx + o.x * scale - 3, my + o.y * scale - 3, 6, 6);
    }

    // Enemies
    for (const e of state.enemies) {
      if (e.dead) continue;
      ctx.fillStyle = e.spec.boss ? '#f43f5e' : e.spec.vip ? '#facc15' : e.state === 'alert' ? '#ef4444' : 'rgba(248,113,113,0.6)';
      ctx.beginPath();
      ctx.arc(mx + e.x * scale, my + e.y * scale, e.spec.boss ? 4 : e.spec.vip ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player
    ctx.fillStyle = state.agent.color;
    ctx.beginPath();
    ctx.arc(mx + state.player.x * scale, my + state.player.y * scale, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore(); // end clip

    // Corner brackets & satellite tag
    ctx.strokeStyle = state.motionAlertTimer > 0 ? '#fb7185' : '#2dd4bf';
    ctx.lineWidth = 2;
    const cl = 10;
    ctx.beginPath();
    ctx.moveTo(mx, my + cl); ctx.lineTo(mx, my); ctx.lineTo(mx + cl, my);
    ctx.moveTo(mx + mapW - cl, my); ctx.lineTo(mx + mapW, my); ctx.lineTo(mx + mapW, my + cl);
    ctx.moveTo(mx, my + mapH - cl); ctx.lineTo(mx, my + mapH); ctx.lineTo(mx + cl, my + mapH);
    ctx.moveTo(mx + mapW - cl, my + mapH); ctx.lineTo(mx + mapW, my + mapH); ctx.lineTo(mx + mapW, my + mapH - cl);
    ctx.stroke();

    ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.fillStyle = state.motionAlertTimer > 0 ? '#fda4af' : '#7dd3fc';
    ctx.textAlign = 'right';
    ctx.fillText(
      state.motionAlertTimer > 0 ? `ALERT ${state.motionAlertTimer.toFixed(1)}s` : `SAT-LINK // ${lvl.code}`,
      mx + mapW - 4,
      my + mapH + 13
    );
    ctx.restore();

    // Boss HP bar
    const boss = state.enemies.find((e) => e.spec.boss && !e.dead);
    if (boss && (boss.state === 'alert' || dist(state.player.x, state.player.y, boss.x, boss.y) < 520)) {
      const bw = Math.min(420, vw * 0.48);
      const bx = (vw - bw) / 2;
      const by = 22;
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, by, bw, 22);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(bx + 2, by + 2, (bw - 4) * clamp(boss.hp / boss.maxHp, 0, 1), 18);
      ctx.strokeRect(bx, by, bw, 22);
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText(`DIRECTOR KAEL  ${Math.ceil(boss.hp)} / ${boss.maxHp}`, vw / 2, by + 15);
    }

    // Toast notification
    if (state.toast) {
      const alpha = clamp(state.toast.timer / 0.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 13px ui-monospace, monospace';
      const tw = ctx.measureText(state.toast.text).width + 36;
      const tx = (vw - tw) / 2;
      const ty = boss ? 56 : 24;
      ctx.fillStyle = 'rgba(10,16,28,0.9)';
      ctx.strokeStyle = state.toast.color;
      ctx.lineWidth = 1.5;
      ctx.fillRect(tx, ty, tw, 32);
      ctx.strokeRect(tx, ty, tw, 32);
      ctx.textAlign = 'center';
      ctx.fillStyle = state.toast.color;
      ctx.fillText(state.toast.text, vw / 2, ty + 20);
      ctx.restore();
    }

    // Mission Intro Card (smooth fade at deploy)
    if (state.briefingBannerTimer > 0) {
      const t = state.briefingBannerTimer;
      const alpha = t < 0.7 ? t / 0.7 : t > 3.3 ? (3.8 - t) / 0.5 : 1;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      const bw = Math.min(500, vw - 40);
      const bx = (vw - bw) / 2;
      const by = vh * 0.16;
      ctx.fillStyle = 'rgba(7,12,22,0.92)';
      ctx.strokeStyle = state.agent.color;
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, by, bw, 66);
      ctx.strokeRect(bx, by, bw, 66);
      ctx.textAlign = 'center';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillStyle = state.agent.color;
      ctx.fillText(`${state.level.code} // ${state.level.subtitle.toUpperCase()}`, vw / 2, by + 20);
      ctx.font = '900 20px ui-monospace, monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(state.level.name, vw / 2, by + 44);
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('HOLD [SHIFT] TO CREEP PAST MOTION SENSORS', vw / 2, by + 58);
      ctx.restore();
    }

    // Update DOM HUD counters
    syncDomHUD();
  }

  // --- DOM UI Wiring ---
  const dom = {
    titleScreen: document.getElementById('titleScreen'),
    agentGrid: document.getElementById('agentGrid'),
    agentShowcase: document.getElementById('agentShowcase'),
    missionList: document.getElementById('missionList'),
    briefingText: document.getElementById('briefingText'),
    briefingTitle: document.getElementById('briefingTitle'),
    deployBtn: document.getElementById('deployBtn'),
    hud: document.getElementById('hud'),
    hudAgentAvatar: document.getElementById('hudAgentAvatar'),
    hudAgentName: document.getElementById('hudAgentName'),
    hudWeaponName: document.getElementById('hudWeaponName'),
    hudHpBar: document.getElementById('hudHpBar'),
    hudHpText: document.getElementById('hudHpText'),
    hudAmmoText: document.getElementById('hudAmmoText'),
    hudAmmoPips: document.getElementById('hudAmmoPips'),
    hudGadgetName: document.getElementById('hudGadgetName'),
    hudGadgetBar: document.getElementById('hudGadgetBar'),
    hudGadgetStatus: document.getElementById('hudGadgetStatus'),
    hudMissionCode: document.getElementById('hudMissionCode'),
    hudMissionTasks: document.getElementById('hudMissionTasks'),
    hudTimer: document.getElementById('hudTimer'),
    hudScore: document.getElementById('hudScore'),
    hudStealth: document.getElementById('hudStealth'),
    hudMotionPill: document.getElementById('hudMotionPill'),
    hudMotionLabel: document.getElementById('hudMotionLabel'),
    hudMotionBar: document.getElementById('hudMotionBar'),
    pauseScreen: document.getElementById('pauseScreen'),
    completeScreen: document.getElementById('completeScreen'),
    completeStats: document.getElementById('completeStats'),
    completeRank: document.getElementById('completeRank'),
    completeTitle: document.getElementById('completeTitle'),
    nextMissionBtn: document.getElementById('nextMissionBtn'),
    gameoverScreen: document.getElementById('gameoverScreen'),
    muteBtn: document.getElementById('muteBtn'),
  };

  function weaponSvg(id, color) {
    if (id === 'viper') {
      return `<svg viewBox="0 0 64 24" class="wpn-svg"><path d="M6 10h24l2-2h6v4h18v3H36v2h-6v4l-5 1-3-8H11l-2 7H5l1-11z" fill="${color}" opacity="0.9"/></svg>`;
    }
    if (id === 'jackal') {
      return `<svg viewBox="0 0 64 24" class="wpn-svg"><path d="M6 8h34l4 2h12v4H44v2h-8l-2 6h-5l1-6h-6l-2 5h-5l1-5h-7v-3H6V8z" fill="${color}" opacity="0.9"/></svg>`;
    }
    if (id === 'ghost') {
      return `<svg viewBox="0 0 64 24" class="wpn-svg"><path d="M3 12h14l4-4h10v2h30v2H32v2h-5l-3 5h-4l2-5H9l-3 3H3v-5zM24 5h12v2H24z" fill="${color}" opacity="0.92"/></svg>`;
    }
    if (id === 'breacher') {
      return `<svg viewBox="0 0 64 24" class="wpn-svg"><path d="M4 11h16l3-2h34v4H38v3H24l-4 5h-6l3-6H4v-4z" fill="${color}" opacity="0.9"/></svg>`;
    }
    return `<svg viewBox="0 0 64 24" class="wpn-svg"><path d="M8 12l16-5 24 5-24 5L8 12zm22-9l8 3-4 2-4-5zm0 18l4-5 4 2-8 3z" fill="${color}" opacity="0.92"/></svg>`;
  }

  function buildAgentCards() {
    dom.agentGrid.innerHTML = '';
    window.AGENTS.forEach((ag, idx) => {
      const card = document.createElement('button');
      card.className = 'agent-card' + (idx === state.selectedAgentIndex ? ' selected' : '');
      card.style.setProperty('--ag-color', ag.color);
      card.innerHTML = `
        <div class="ag-top">
          <div class="ag-avatar" style="background:${ag.coat};border-color:${ag.color}">
            <span class="ag-visor" style="background:${ag.visor};color:${ag.visor}"></span>
          </div>
          <div class="ag-title">
            <div class="ag-name">${ag.codename}</div>
            <div class="ag-role">${ag.role}</div>
          </div>
        </div>
        <div class="ag-wpn-icon">${weaponSvg(ag.id, ag.color)}</div>
        <div class="ag-wpn-name">${ag.weapon.name}</div>
      `;
      card.addEventListener('click', () => {
        state.selectedAgentIndex = idx;
        buildAgentCards();
      });
      dom.agentGrid.appendChild(card);
    });
    renderAgentShowcase();
  }

  function renderAgentShowcase() {
    const ag = window.AGENTS[state.selectedAgentIndex];
    dom.agentShowcase.style.setProperty('--ag-color', ag.color);
    dom.agentShowcase.innerHTML = `
      <div class="sc-header">
        <div class="sc-avatar" style="background:${ag.coat};border-color:${ag.color}">
          <span class="sc-visor" style="background:${ag.visor};color:${ag.visor}"></span>
        </div>
        <div class="sc-title-block">
          <div class="sc-kicker">OPERATIVE DOSSIER</div>
          <div class="sc-name">${ag.codename} <span>// ${ag.role}</span></div>
        </div>
        <div class="sc-motion-chip">MOTION R: <strong>${ag.motionRadius}px</strong></div>
      </div>
      <p class="sc-bio">${ag.bio}</p>
      <div class="sc-loadout">
        <div class="sc-item">
          <span class="tag">PRIMARY</span>
          <div class="sc-item-name">${ag.weapon.name}</div>
          <div class="sc-item-sub">${ag.weapon.type} · DMG ${ag.weapon.damage}${ag.weapon.pellets > 1 ? '×' + ag.weapon.pellets : ''}</div>
          ${weaponSvg(ag.id, ag.color)}
        </div>
        <div class="sc-item">
          <span class="tag gadget">GADGET [SPACE]</span>
          <div class="sc-item-name">${ag.gadget.name}</div>
          <div class="sc-item-sub">Cooldown ${ag.gadget.cooldown.toFixed(1)}s</div>
          <div class="sc-hp">HP ${ag.maxHp} · SPD ${ag.speed}</div>
        </div>
      </div>
      <div class="ag-stats">
        ${statRow('FIREPOWER', ag.stats.power, ag.color)}
        ${statRow('MOBILITY', ag.stats.mobility, ag.color)}
        ${statRow('STEALTH', ag.stats.stealth, ag.color)}
        ${statRow('ARMOR', ag.stats.armor, ag.color)}
      </div>
    `;
  }

  function statRow(label, val, color) {
    return `<div class="stat-row"><span>${label}</span><div class="stat-track"><div class="stat-fill" style="width:${val}%;background:${color}"></div></div></div>`;
  }

  function buildMissionList() {
    const ranks = loadBestRanks();
    dom.missionList.innerHTML = '';
    window.LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.className = 'mission-pill' + (idx === state.selectedLevelIndex ? ' selected' : '');
      const saved = ranks[lvl.id];
      btn.innerHTML = `
        <span class="mp-code">${lvl.code}</span>
        <span class="mp-name">${lvl.name}</span>
        ${saved ? `<span class="mp-rank rank-${saved.rank}">${saved.rank}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        state.selectedLevelIndex = idx;
        buildMissionList();
        updateBriefing();
      });
      dom.missionList.appendChild(btn);
    });
    updateBriefing();
  }

  function updateBriefing() {
    const lvl = window.LEVELS[state.selectedLevelIndex];
    dom.briefingTitle.textContent = `${lvl.code} // ${lvl.name} — ${lvl.subtitle}`;
    dom.briefingText.textContent = lvl.briefing;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function syncDomHUD() {
    if (!state.player || !state.agent) return;
    const p = state.player;
    const ag = state.agent;
    const hpPct = clamp((p.hp / p.maxHp) * 100, 0, 100);

    dom.hudAgentAvatar.style.background = ag.coat;
    dom.hudAgentAvatar.style.borderColor = ag.color;
    dom.hudAgentAvatar.innerHTML = `<span class="ag-visor" style="background:${ag.visor};color:${ag.visor}"></span>`;
    dom.hudAgentName.textContent = ag.codename;
    dom.hudAgentName.style.color = ag.color;
    dom.hudWeaponName.textContent = ag.weapon.name;
    dom.hudHpBar.style.width = hpPct + '%';
    dom.hudHpBar.style.background = hpPct > 45 ? ag.color : hpPct > 22 ? '#f59e0b' : '#ef4444';
    dom.hudHpText.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
    dom.hudAmmoText.textContent = p.reloadTimer > 0 ? 'RELOAD' : `${p.ammo}/${p.maxAmmo}`;

    // Ammo pips visualization
    const pipCount = Math.min(p.maxAmmo, 16);
    const filledPips = p.maxAmmo <= 16 ? p.ammo : Math.ceil((p.ammo / p.maxAmmo) * pipCount);
    let pipHtml = '';
    for (let i = 0; i < pipCount; i++) {
      pipHtml += `<i class="${i < filledPips ? 'on' : ''}" style="${i < filledPips ? 'background:' + ag.color : ''}"></i>`;
    }
    dom.hudAmmoPips.innerHTML = pipHtml;

    dom.hudGadgetName.textContent = ag.gadget.short;
    const cdPct = p.gadgetCooldown <= 0 ? 100 : clamp((1 - p.gadgetCooldown / ag.gadget.cooldown) * 100, 0, 100);
    dom.hudGadgetBar.style.width = cdPct + '%';
    dom.hudGadgetStatus.textContent = p.gadgetCooldown <= 0 ? 'READY' : `${p.gadgetCooldown.toFixed(1)}s`;

    dom.hudMissionCode.textContent = `${state.level.code}: ${state.level.name}`;
    dom.hudTimer.textContent = formatTime(state.missionTime);
    dom.hudScore.textContent = `${state.score} PTS`;

    if (state.motionAlertTimer > 0) {
      dom.hudStealth.textContent = `ALERT ${state.motionAlertTimer.toFixed(1)}s`;
      dom.hudStealth.className = 'hud-stealth alert';
    } else if (state.alarmCount === 0) {
      dom.hudStealth.textContent = 'GHOST';
      dom.hudStealth.className = 'hud-stealth ghost';
    } else {
      dom.hudStealth.textContent = `ALERTS: ${state.alarmCount}`;
      dom.hudStealth.className = 'hud-stealth warn';
    }

    // Motion status pill
    dom.hudMotionPill.className = `motion-pill state-${state.playerMotionState}`;
    if (state.motionAlertTimer > 0) {
      dom.hudMotionLabel.textContent = `MOTION ALERT ${state.motionAlertTimer.toFixed(1)}s`;
      dom.hudMotionBar.style.width = clamp((state.motionAlertTimer / state.motionAlertMax) * 100, 0, 100) + '%';
    } else if (state.playerMotionState === 'creep') {
      dom.hudMotionLabel.textContent = 'CREEPING [SILENT]';
      dom.hudMotionBar.style.width = '22%';
    } else if (state.playerMotionState === 'moving') {
      dom.hudMotionLabel.textContent = `MOVING (${Math.round(state.playerMotionRadius)}px)`;
      dom.hudMotionBar.style.width = '68%';
    } else {
      dom.hudMotionLabel.textContent = 'MOTION: STILL';
      dom.hudMotionBar.style.width = '6%';
    }

    // Dynamic task checklist
    const lines = [];
    for (const o of state.objectives) {
      const cls = o.completed ? 'done' : o.requires && !state.keycards.has(o.requires) ? 'locked' : '';
      const verb = o.type === 'keycard' ? 'Get' : o.type === 'c4' ? 'Plant C4:' : o.type === 'switch' ? 'Disable:' : 'Hack:';
      lines.push(`<li class="${cls}">${o.completed ? '✓' : '○'} ${verb} ${o.label}</li>`);
    }
    const vips = state.enemies.filter((e) => e.spec.vip || e.spec.boss);
    if (vips.length > 0) {
      const rem = vips.filter((v) => !v.dead).length;
      lines.push(`<li class="${rem === 0 ? 'done' : ''}">${rem === 0 ? '✓' : '○'} Eliminate Targets (${vips.length - rem}/${vips.length})</li>`);
    }
    const ready = isMissionTasksComplete();
    lines.push(`<li class="${ready ? 'active-exfil' : 'locked'}">${ready ? '▸' : '○'} Reach Extraction Zone</li>`);
    dom.hudMissionTasks.innerHTML = lines.join('');
  }

  function updateOverlayVisibility() {
    dom.titleScreen.classList.toggle('hidden', state.mode !== 'title');
    dom.hud.classList.toggle('hidden', state.mode !== 'playing');
    dom.pauseScreen.classList.toggle('hidden', state.mode !== 'paused');
    dom.completeScreen.classList.toggle('hidden', state.mode !== 'complete');
    dom.gameoverScreen.classList.toggle('hidden', state.mode !== 'gameover');

    document.body.classList.toggle('playing-cursor', state.mode === 'playing');

    if (state.mode === 'title') {
      buildAgentCards();
      buildMissionList();
    } else if (state.mode === 'complete') {
      dom.completeTitle.textContent = `${state.level.code}: ${state.level.name} CLEARED`;
      dom.completeRank.textContent = state.finalRank;
      dom.completeRank.className = `rank-badge rank-${state.finalRank}`;
      dom.completeStats.innerHTML = `
        <div><span>AGENT</span><strong>${state.agent.codename} (${state.agent.weapon.name})</strong></div>
        <div><span>TIME</span><strong>${formatTime(state.missionTime)}</strong></div>
        <div><span>STEALTH</span><strong>${state.stealthTag} (${state.alarmCount} alerts)</strong></div>
        <div><span>ELIMINATIONS</span><strong>${state.kills} (${state.silentKills} silent)</strong></div>
        <div><span>TOTAL SCORE</span><strong>${state.finalScore}</strong></div>
      `;
      const hasNext = state.selectedLevelIndex < window.LEVELS.length - 1;
      dom.nextMissionBtn.textContent = hasNext ? 'NEXT MISSION' : 'PLAY AGAIN';
    }
  }

  // Buttons
  dom.deployBtn.addEventListener('click', () => {
    startMission(state.selectedLevelIndex, state.selectedAgentIndex);
  });
  document.getElementById('resumeBtn').addEventListener('click', () => {
    if (state.mode === 'paused') {
      state.mode = 'playing';
      updateOverlayVisibility();
    }
  });
  document.getElementById('pauseRestartBtn').addEventListener('click', () => {
    startMission(state.selectedLevelIndex, state.selectedAgentIndex);
  });
  document.getElementById('pauseMenuBtn').addEventListener('click', () => {
    state.mode = 'title';
    updateOverlayVisibility();
  });
  document.getElementById('retryBtn').addEventListener('click', () => {
    startMission(state.selectedLevelIndex, state.selectedAgentIndex);
  });
  document.getElementById('failMenuBtn').addEventListener('click', () => {
    state.mode = 'title';
    updateOverlayVisibility();
  });
  dom.nextMissionBtn.addEventListener('click', () => {
    const nextIdx = (state.selectedLevelIndex + 1) % window.LEVELS.length;
    startMission(nextIdx, state.selectedAgentIndex);
  });
  document.getElementById('replayBtn').addEventListener('click', () => {
    startMission(state.selectedLevelIndex, state.selectedAgentIndex);
  });
  document.getElementById('completeMenuBtn').addEventListener('click', () => {
    state.mode = 'title';
    updateOverlayVisibility();
  });
  dom.muteBtn.addEventListener('click', () => {
    window.Sound.init();
    const muted = window.Sound.toggleMute();
    dom.muteBtn.textContent = muted ? 'AUDIO: OFF [M]' : 'AUDIO: ON [M]';
  });

  // Input listeners
  window.addEventListener('keydown', (e) => {
    state.keys[e.code] = true;

    if (e.code === 'KeyM') {
      window.Sound.init();
      const muted = window.Sound.toggleMute();
      dom.muteBtn.textContent = muted ? 'AUDIO: OFF [M]' : 'AUDIO: ON [M]';
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (state.mode === 'playing') {
        state.mode = 'paused';
        state.mouse.down = false;
        updateOverlayVisibility();
      } else if (state.mode === 'paused') {
        state.mode = 'playing';
        updateOverlayVisibility();
      }
      return;
    }

    if (state.mode !== 'playing') return;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'KeyR') startReload();
    if (e.code === 'Space' || e.code === 'KeyQ') useGadget();
    if (e.code === 'KeyE' && !e.repeat) {
      if (!state.player.interactTarget) {
        tryMeleeTakedown();
      }
    }
    if (e.code === 'KeyF' && !e.repeat) {
      tryMeleeTakedown();
    }
  });

  window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
  });
  canvas.addEventListener('mousedown', (e) => {
    window.Sound.init();
    if (state.mode !== 'playing') return;
    if (e.button === 0) state.mouse.down = true;
    if (e.button === 2) useGadget();
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) state.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Main animation loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateOverlayVisibility();
  requestAnimationFrame(loop);
})();
