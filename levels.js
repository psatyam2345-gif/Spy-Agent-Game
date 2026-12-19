// 5 Handcrafted Escalating Spy Missions for Shadow Protocol
(function () {
  function outerWalls(w, h, t) {
    return [
      { x: 0, y: 0, w, h: t },
      { x: 0, y: h - t, w, h: t },
      { x: 0, y: 0, w: t, h },
      { x: w - t, y: 0, w: t, h },
    ];
  }

  window.LEVELS = [
    // =========================================================================
    // MISSION 01: GLASS ARCHIVE — Data Heist
    // =========================================================================
    {
      id: 1,
      code: 'OP-01',
      name: 'GLASS ARCHIVE',
      subtitle: 'Embassy Annex // Data Heist',
      theme: {
        floor: '#0f1722',
        grid: '#182436',
        wall: '#263447',
        wallTop: '#33465e',
        wallStroke: '#47617f',
        accent: '#38bdf8',
      },
      width: 1440,
      height: 920,
      spawn: { x: 130, y: 785 },
      briefing: 'Infiltrate the embassy annex, hack both Encrypted Terminals to pull the dossier, then reach the East Balcony extraction point.',
      tasks: [
        'Hack Terminal ALPHA & BETA [E]',
        'Reach Extraction Zone',
      ],
      walls: [
        ...outerWalls(1440, 920, 28),
        // West archive room
        { x: 420, y: 28, w: 28, h: 250 },
        { x: 420, y: 390, w: 28, h: 220 },
        { x: 28, y: 582, w: 230, h: 28 },
        // Center atrium cover pillars
        { x: 640, y: 230, w: 150, h: 36 },
        { x: 640, y: 540, w: 150, h: 36 },
        { x: 560, y: 380, w: 68, h: 68, cover: true },
        { x: 808, y: 380, w: 68, h: 68, cover: true },
        // East server wing
        { x: 990, y: 28, w: 28, h: 200 },
        { x: 990, y: 350, w: 28, h: 250 },
        { x: 1170, y: 572, w: 242, h: 28 },
        // Interior tactical crates
        { x: 170, y: 330, w: 80, h: 48, cover: true },
        { x: 1180, y: 150, w: 88, h: 48, cover: true },
        { x: 350, y: 720, w: 96, h: 54, cover: true },
        { x: 880, y: 730, w: 96, h: 54, cover: true },
      ],
      objectives: [
        { id: 'term_a', type: 'terminal', label: 'ALPHA', x: 185, y: 150, interactTime: 1.4 },
        { id: 'term_b', type: 'terminal', label: 'BETA', x: 1275, y: 350, interactTime: 1.4 },
      ],
      lasers: [],
      cameras: [
        { x: 715, y: 274, baseAngle: Math.PI / 2, sweep: 0.72, speed: 0.9, range: 265, fov: 0.42 },
      ],
      motionSensors: [
        { x: 715, y: 405, r: 95, alertRadius: 360, duration: 5.0 },
        { x: 1140, y: 635, r: 82, alertRadius: 340, duration: 5.0 },
      ],
      enemies: [
        {
          type: 'guard',
          x: 280,
          y: 260,
          angle: 0,
          patrol: [{ x: 280, y: 220 }, { x: 280, y: 470 }],
        },
        {
          type: 'guard',
          x: 690,
          y: 120,
          angle: 0,
          patrol: [{ x: 520, y: 125 }, { x: 910, y: 125 }],
        },
        {
          type: 'guard',
          x: 720,
          y: 690,
          angle: Math.PI,
          patrol: [{ x: 520, y: 660 }, { x: 910, y: 660 }],
        },
        {
          type: 'guard',
          x: 1140,
          y: 320,
          angle: Math.PI / 2,
          patrol: [{ x: 1120, y: 280 }, { x: 1120, y: 490 }, { x: 1320, y: 490 }],
        },
        {
          type: 'enforcer',
          x: 1140,
          y: 720,
          angle: Math.PI,
          patrol: [{ x: 1080, y: 710 }, { x: 1310, y: 710 }],
        },
      ],
      pickups: [
        { type: 'medkit', x: 715, y: 495 },
        { type: 'ammo', x: 520, y: 820 },
      ],
      extraction: { x: 1310, y: 790, r: 58 },
    },

    // =========================================================================
    // MISSION 02: CRIMSON KEY — Keycard & Vault Breach
    // =========================================================================
    {
      id: 2,
      code: 'OP-02',
      name: 'CRIMSON KEY',
      subtitle: 'Central Bank // Vault Infiltration',
      theme: {
        floor: '#12151f',
        grid: '#1e2436',
        wall: '#2e2b3d',
        wallTop: '#3e3a52',
        wallStroke: '#5b5375',
        accent: '#f59e0b',
      },
      width: 1600,
      height: 1000,
      spawn: { x: 120, y: 870 },
      briefing: 'Seize the Keycard from the Commander\'s office, disable the Vault Laser Grid via the Security Console (or EMP), steal the Biometric Drive, and extract.',
      tasks: [
        'Recover Vault Keycard [E]',
        'Disable Laser Grid or EMP Vault',
        'Hack Biometric Drive [E]',
        'Reach Extraction Zone',
      ],
      walls: [
        ...outerWalls(1600, 1000, 28),
        // Commander office (top-left)
        { x: 460, y: 28, w: 28, h: 240 },
        { x: 28, y: 420, w: 260, h: 28 },
        { x: 400, y: 420, w: 88, h: 28 },
        // Security hub (center)
        { x: 690, y: 310, w: 220, h: 28 },
        { x: 690, y: 630, w: 220, h: 28 },
        { x: 690, y: 310, w: 28, h: 110 },
        { x: 690, y: 530, w: 28, h: 128 },
        // Vault walls (top-right)
        { x: 1120, y: 28, w: 28, h: 185 },
        { x: 1120, y: 345, w: 28, h: 155 },
        { x: 1120, y: 472, w: 452, h: 28 },
        // Lower garage divider
        { x: 1120, y: 650, w: 28, h: 180 },
        // Cover blocks
        { x: 220, y: 620, w: 100, h: 52, cover: true },
        { x: 440, y: 740, w: 86, h: 56, cover: true },
        { x: 960, y: 180, w: 72, h: 54, cover: true },
        { x: 950, y: 760, w: 110, h: 48, cover: true },
        { x: 1320, y: 640, w: 96, h: 46, cover: true },
      ],
      objectives: [
        { id: 'keycard', type: 'keycard', label: 'KEYCARD', x: 170, y: 160, interactTime: 0.7 },
        { id: 'sec_console', type: 'switch', label: 'LASER CTRL', x: 810, y: 480, interactTime: 1.2, disablesLaser: 'vault_laser', optional: false },
        { id: 'vault_drive', type: 'terminal', label: 'VAULT DRIVE', x: 1410, y: 245, interactTime: 1.7, requires: 'keycard' },
      ],
      lasers: [
        { id: 'vault_laser', x1: 1134, y1: 213, x2: 1134, y2: 345, active: true },
      ],
      cameras: [
        { x: 496, y: 276, baseAngle: 0.25, sweep: 0.65, speed: 1.0, range: 270, fov: 0.42 },
        { x: 1112, y: 508, baseAngle: Math.PI * 0.72, sweep: 0.65, speed: 0.95, range: 280, fov: 0.44 },
      ],
      motionSensors: [
        { x: 345, y: 470, r: 92, alertRadius: 380, duration: 5.5 },
        { x: 960, y: 470, r: 96, alertRadius: 400, duration: 5.5 },
      ],
      enemies: [
        {
          type: 'guard',
          x: 310,
          y: 230,
          angle: Math.PI,
          patrol: [{ x: 180, y: 280 }, { x: 370, y: 280 }, { x: 370, y: 140 }],
        },
        {
          type: 'guard',
          x: 260,
          y: 540,
          angle: 0,
          patrol: [{ x: 150, y: 520 }, { x: 560, y: 520 }],
        },
        {
          type: 'enforcer',
          x: 560,
          y: 830,
          angle: Math.PI / 2,
          patrol: [{ x: 310, y: 860 }, { x: 880, y: 860 }],
        },
        {
          type: 'guard',
          x: 820,
          y: 160,
          angle: Math.PI,
          patrol: [{ x: 590, y: 130 }, { x: 1020, y: 130 }],
        },
        {
          type: 'guard',
          x: 980,
          y: 470,
          angle: Math.PI / 2,
          patrol: [{ x: 990, y: 310 }, { x: 990, y: 610 }],
        },
        {
          type: 'heavy',
          x: 1300,
          y: 260,
          angle: Math.PI,
          patrol: [{ x: 1240, y: 150 }, { x: 1240, y: 380 }],
        },
        {
          type: 'enforcer',
          x: 1300,
          y: 800,
          angle: Math.PI,
          patrol: [{ x: 1240, y: 760 }, { x: 1480, y: 760 }],
        },
      ],
      pickups: [
        { type: 'medkit', x: 580, y: 580 },
        { type: 'ammo', x: 820, y: 740 },
        { type: 'medkit', x: 1460, y: 390 },
      ],
      extraction: { x: 1460, y: 870, r: 60 },
    },

    // =========================================================================
    // MISSION 03: IRON HARBOR — Sabotage (Plant 3 C4 Charges)
    // =========================================================================
    {
      id: 3,
      code: 'OP-03',
      name: 'IRON HARBOR',
      subtitle: 'Dockyard 9 // Sabotage Ops',
      theme: {
        floor: '#101a1e',
        grid: '#182b30',
        wall: '#243a40',
        wallTop: '#314f57',
        wallStroke: '#487480',
        accent: '#fb7185',
      },
      width: 1760,
      height: 1080,
      spawn: { x: 120, y: 540 },
      briefing: 'Syndicate cargo ships are refueling at Dockyard 9. Plant C4 charges on all 3 marked Supply Depots and exfiltrate via the East Helipad.',
      tasks: [
        'Plant C4 on Depots A, B & C [E]',
        'Escape to East Helipad',
      ],
      walls: [
        ...outerWalls(1760, 1080, 28),
        // West shipping containers
        { x: 260, y: 200, w: 60, h: 170, cover: true },
        { x: 260, y: 710, w: 60, h: 170, cover: true },
        // North depot wall
        { x: 460, y: 340, w: 290, h: 28 },
        { x: 722, y: 150, w: 28, h: 218 },
        // Central warehouse
        { x: 840, y: 380, w: 28, h: 105 },
        { x: 840, y: 600, w: 28, h: 105 },
        { x: 840, y: 380, w: 260, h: 28 },
        { x: 840, y: 677, w: 260, h: 28 },
        { x: 1072, y: 380, w: 28, h: 105 },
        { x: 1072, y: 600, w: 28, h: 105 },
        // South container yard
        { x: 1120, y: 740, w: 28, h: 170 },
        { x: 1260, y: 730, w: 220, h: 28 },
        // East crane pillars / crates
        { x: 1250, y: 180, w: 110, h: 52, cover: true },
        { x: 1410, y: 340, w: 56, h: 120, cover: true },
        { x: 540, y: 620, w: 96, h: 54, cover: true },
        { x: 540, y: 830, w: 130, h: 54, cover: true },
        { x: 1410, y: 620, w: 56, h: 110, cover: true },
      ],
      objectives: [
        { id: 'c4_a', type: 'c4', label: 'DEPOT A', x: 560, y: 180, interactTime: 1.5 },
        { id: 'c4_b', type: 'c4', label: 'DEPOT B', x: 970, y: 540, interactTime: 1.5 },
        { id: 'c4_c', type: 'c4', label: 'DEPOT C', x: 1340, y: 900, interactTime: 1.5 },
      ],
      lasers: [
        { id: 'dock_laser', x1: 1120, y1: 910, x2: 1120, y2: 1052, active: true },
      ],
      cameras: [
        { x: 714, y: 142, baseAngle: Math.PI * 0.85, sweep: 0.55, speed: 1.0, range: 270, fov: 0.42 },
        { x: 1252, y: 722, baseAngle: -Math.PI * 0.7, sweep: 0.65, speed: 1.1, range: 260, fov: 0.42 },
      ],
      motionSensors: [
        { x: 560, y: 540, r: 95, alertRadius: 390, duration: 5.5 },
        { x: 1320, y: 540, r: 98, alertRadius: 420, duration: 5.5 },
      ],
      enemies: [
        {
          type: 'guard',
          x: 420,
          y: 480,
          angle: Math.PI,
          patrol: [{ x: 420, y: 440 }, { x: 420, y: 660 }],
        },
        {
          type: 'guard',
          x: 560,
          y: 260,
          angle: Math.PI / 2,
          patrol: [{ x: 440, y: 240 }, { x: 640, y: 240 }],
        },
        {
          type: 'enforcer',
          x: 920,
          y: 210,
          angle: 0,
          patrol: [{ x: 850, y: 190 }, { x: 1160, y: 190 }],
        },
        {
          type: 'heavy',
          x: 960,
          y: 460,
          angle: Math.PI / 2,
          patrol: [{ x: 960, y: 455 }, { x: 960, y: 625 }],
        },
        {
          type: 'guard',
          x: 480,
          y: 780,
          angle: 0,
          patrol: [{ x: 380, y: 760 }, { x: 760, y: 760 }],
        },
        {
          type: 'enforcer',
          x: 960,
          y: 880,
          angle: Math.PI,
          patrol: [{ x: 760, y: 920 }, { x: 1060, y: 920 }],
        },
        {
          type: 'guard',
          x: 1320,
          y: 480,
          angle: Math.PI,
          patrol: [{ x: 1220, y: 390 }, { x: 1220, y: 630 }],
        },
        {
          type: 'heavy',
          x: 1520,
          y: 880,
          angle: Math.PI,
          patrol: [{ x: 1470, y: 830 }, { x: 1620, y: 830 }, { x: 1620, y: 960 }],
        },
        {
          type: 'enforcer',
          x: 1580,
          y: 380,
          angle: Math.PI / 2,
          patrol: [{ x: 1560, y: 240 }, { x: 1560, y: 660 }],
        },
      ],
      pickups: [
        { type: 'medkit', x: 770, y: 540 },
        { type: 'ammo', x: 1180, y: 260 },
        { type: 'medkit', x: 1620, y: 180 },
        { type: 'ammo', x: 640, y: 960 },
      ],
      extraction: { x: 1625, y: 540, r: 62 },
    },

    // =========================================================================
    // MISSION 04: VIPER'S NEST — Double Assassination
    // =========================================================================
    {
      id: 4,
      code: 'OP-04',
      name: "VIPER'S NEST",
      subtitle: 'Kuro Manor // Elimination',
      theme: {
        floor: '#17131a',
        grid: '#261e2b',
        wall: '#382a3d',
        wallTop: '#4c3852',
        wallStroke: '#6d5075',
        accent: '#c084fc',
      },
      width: 1680,
      height: 1060,
      spawn: { x: 840, y: 955 },
      briefing: 'Two Syndicate lieutenants are meeting inside Kuro Manor. Eliminate both High-Value Targets, override the North Gate lasers, and extract on the rooftop pad.',
      tasks: [
        'Eliminate VIP ALPHA & BETA',
        'Override Gate Console [E]',
        'Reach North Extraction Pad',
      ],
      walls: [
        ...outerWalls(1680, 1060, 28),
        // West study (VIP Alpha)
        { x: 520, y: 28, w: 28, h: 250 },
        { x: 520, y: 390, w: 28, h: 120 },
        { x: 28, y: 482, w: 300, h: 28 },
        { x: 430, y: 482, w: 118, h: 28 },
        // East gallery (VIP Beta)
        { x: 1132, y: 28, w: 28, h: 250 },
        { x: 1132, y: 390, w: 28, h: 120 },
        { x: 1352, y: 482, w: 300, h: 28 },
        { x: 1132, y: 482, w: 118, h: 28 },
        // North extraction barricade
        { x: 520, y: 250, w: 210, h: 28 },
        { x: 950, y: 250, w: 210, h: 28 },
        // Grand hall pillars
        { x: 660, y: 450, w: 66, h: 66, cover: true },
        { x: 954, y: 450, w: 66, h: 66, cover: true },
        { x: 660, y: 690, w: 66, h: 66, cover: true },
        { x: 954, y: 690, w: 66, h: 66, cover: true },
        // South courtyard hedges
        { x: 220, y: 740, w: 180, h: 48, cover: true },
        { x: 1280, y: 740, w: 180, h: 48, cover: true },
        { x: 210, y: 240, w: 60, h: 110, cover: true },
        { x: 1410, y: 240, w: 60, h: 110, cover: true },
      ],
      objectives: [
        { id: 'gate_ctrl', type: 'switch', label: 'NORTH GATE', x: 840, y: 585, interactTime: 1.3, disablesLaser: 'north_gate' },
      ],
      lasers: [
        { id: 'north_gate', x1: 730, y1: 264, x2: 950, y2: 264, active: true },
      ],
      cameras: [
        { x: 556, y: 286, baseAngle: Math.PI * 0.35, sweep: 0.55, speed: 1.0, range: 265, fov: 0.42 },
        { x: 1124, y: 286, baseAngle: Math.PI * 0.65, sweep: 0.55, speed: 1.0, range: 265, fov: 0.42 },
        { x: 840, y: 286, baseAngle: Math.PI / 2, sweep: 0.9, speed: 1.15, range: 245, fov: 0.44 },
      ],
      motionSensors: [
        { x: 400, y: 615, r: 90, alertRadius: 400, duration: 6.0 },
        { x: 1280, y: 615, r: 90, alertRadius: 400, duration: 6.0 },
        { x: 840, y: 730, r: 98, alertRadius: 420, duration: 6.0 },
      ],
      enemies: [
        {
          type: 'vip',
          id: 'vip_alpha',
          label: 'VIP ALPHA',
          x: 155,
          y: 150,
          angle: 0.4,
          patrol: [{ x: 155, y: 150 }, { x: 380, y: 150 }],
        },
        {
          type: 'vip',
          id: 'vip_beta',
          label: 'VIP BETA',
          x: 1525,
          y: 150,
          angle: Math.PI - 0.4,
          patrol: [{ x: 1525, y: 150 }, { x: 1300, y: 150 }],
        },
        {
          type: 'heavy',
          x: 360,
          y: 350,
          angle: Math.PI / 2,
          patrol: [{ x: 330, y: 360 }, { x: 450, y: 360 }],
        },
        {
          type: 'heavy',
          x: 1320,
          y: 350,
          angle: Math.PI / 2,
          patrol: [{ x: 1230, y: 360 }, { x: 1350, y: 360 }],
        },
        {
          type: 'enforcer',
          x: 310,
          y: 620,
          angle: 0,
          patrol: [{ x: 160, y: 620 }, { x: 520, y: 620 }],
        },
        {
          type: 'enforcer',
          x: 1370,
          y: 620,
          angle: Math.PI,
          patrol: [{ x: 1160, y: 620 }, { x: 1520, y: 620 }],
        },
        {
          type: 'guard',
          x: 840,
          y: 780,
          angle: Math.PI / 2,
          patrol: [{ x: 580, y: 820 }, { x: 1100, y: 820 }],
        },
        {
          type: 'guard',
          x: 840,
          y: 360,
          angle: 0,
          patrol: [{ x: 640, y: 355 }, { x: 1040, y: 355 }],
        },
        {
          type: 'guard',
          x: 240,
          y: 900,
          angle: 0,
          patrol: [{ x: 140, y: 900 }, { x: 480, y: 900 }],
        },
        {
          type: 'guard',
          x: 1440,
          y: 900,
          angle: Math.PI,
          patrol: [{ x: 1200, y: 900 }, { x: 1540, y: 900 }],
        },
      ],
      pickups: [
        { type: 'medkit', x: 150, y: 620 },
        { type: 'medkit', x: 1530, y: 620 },
        { type: 'ammo', x: 840, y: 485 },
      ],
      extraction: { x: 840, y: 125, r: 62 },
    },

    // =========================================================================
    // MISSION 05: OMEGA CITADEL — Core Heist & Boss Finale
    // =========================================================================
    {
      id: 5,
      code: 'OP-05',
      name: 'OMEGA CITADEL',
      subtitle: 'Syndicate Spire // Final Protocol',
      theme: {
        floor: '#0d111a',
        grid: '#182033',
        wall: '#242e42',
        wallTop: '#33425e',
        wallStroke: '#50678f',
        accent: '#2dd4bf',
      },
      width: 1840,
      height: 1160,
      spawn: { x: 920, y: 1045 },
      briefing: 'Cut both Power Relays to drop the Core Shield, download the Omega Dossier, neutralize Director Kael, and escape via the Rooftop Helipad.',
      tasks: [
        'Disable West & East Relays [E]',
        'Download Omega Dossier [E]',
        'Neutralize Director Kael',
        'Reach Rooftop Extraction',
      ],
      walls: [
        ...outerWalls(1840, 1160, 28),
        // West relay wing
        { x: 470, y: 430, w: 28, h: 170 },
        { x: 470, y: 730, w: 28, h: 200 },
        { x: 28, y: 430, w: 300, h: 28 },
        // East relay wing
        { x: 1342, y: 430, w: 28, h: 170 },
        { x: 1342, y: 730, w: 28, h: 200 },
        { x: 1512, y: 430, w: 300, h: 28 },
        // Central mainframe shield room
        { x: 740, y: 480, w: 28, h: 220 },
        { x: 1072, y: 480, w: 28, h: 220 },
        { x: 740, y: 480, w: 120, h: 28 },
        { x: 980, y: 480, w: 120, h: 28 },
        // Boss chamber dividers
        { x: 470, y: 310, w: 300, h: 28 },
        { x: 1070, y: 310, w: 300, h: 28 },
        // Tactical cover
        { x: 640, y: 840, w: 96, h: 52, cover: true },
        { x: 1104, y: 840, w: 96, h: 52, cover: true },
        { x: 620, y: 170, w: 68, h: 68, cover: true },
        { x: 1152, y: 170, w: 68, h: 68, cover: true },
        { x: 190, y: 790, w: 80, h: 50, cover: true },
        { x: 1570, y: 790, w: 80, h: 50, cover: true },
      ],
      objectives: [
        { id: 'relay_w', type: 'switch', label: 'WEST RELAY', x: 210, y: 630, interactTime: 1.4, disablesLaser: 'core_w' },
        { id: 'relay_e', type: 'switch', label: 'EAST RELAY', x: 1630, y: 630, interactTime: 1.4, disablesLaser: 'core_e' },
        { id: 'omega_core', type: 'terminal', label: 'OMEGA CORE', x: 920, y: 615, interactTime: 1.8 },
      ],
      lasers: [
        { id: 'core_w', x1: 768, y1: 686, x2: 920, y2: 686, active: true },
        { id: 'core_e', x1: 920, y1: 686, x2: 1072, y2: 686, active: true },
      ],
      cameras: [
        { x: 732, y: 472, baseAngle: Math.PI * 0.85, sweep: 0.65, speed: 1.15, range: 265, fov: 0.42 },
        { x: 1108, y: 472, baseAngle: Math.PI * 0.15, sweep: 0.65, speed: 1.15, range: 265, fov: 0.42 },
        { x: 920, y: 472, baseAngle: -Math.PI / 2, sweep: 0.8, speed: 1.2, range: 240, fov: 0.44 },
      ],
      motionSensors: [
        { x: 580, y: 735, r: 95, alertRadius: 420, duration: 6.0 },
        { x: 1260, y: 735, r: 95, alertRadius: 420, duration: 6.0 },
        { x: 920, y: 380, r: 105, alertRadius: 460, duration: 6.5 },
      ],
      enemies: [
        {
          type: 'boss',
          id: 'director_kael',
          label: 'DIRECTOR KAEL',
          x: 920,
          y: 175,
          angle: Math.PI / 2,
          patrol: [{ x: 780, y: 185 }, { x: 1060, y: 185 }],
        },
        {
          type: 'heavy',
          x: 340,
          y: 620,
          angle: Math.PI,
          patrol: [{ x: 350, y: 540 }, { x: 350, y: 740 }],
        },
        {
          type: 'heavy',
          x: 1500,
          y: 620,
          angle: 0,
          patrol: [{ x: 1490, y: 540 }, { x: 1490, y: 740 }],
        },
        {
          type: 'enforcer',
          x: 610,
          y: 600,
          angle: Math.PI / 2,
          patrol: [{ x: 610, y: 440 }, { x: 610, y: 730 }],
        },
        {
          type: 'enforcer',
          x: 1230,
          y: 600,
          angle: Math.PI / 2,
          patrol: [{ x: 1230, y: 440 }, { x: 1230, y: 730 }],
        },
        {
          type: 'guard',
          x: 640,
          y: 960,
          angle: 0,
          patrol: [{ x: 520, y: 960 }, { x: 820, y: 960 }],
        },
        {
          type: 'guard',
          x: 1200,
          y: 960,
          angle: Math.PI,
          patrol: [{ x: 1020, y: 960 }, { x: 1320, y: 960 }],
        },
        {
          type: 'guard',
          x: 240,
          y: 260,
          angle: 0,
          patrol: [{ x: 140, y: 240 }, { x: 380, y: 240 }],
        },
        {
          type: 'guard',
          x: 1600,
          y: 260,
          angle: Math.PI,
          patrol: [{ x: 1460, y: 240 }, { x: 1700, y: 240 }],
        },
        {
          type: 'enforcer',
          x: 920,
          y: 395,
          angle: Math.PI / 2,
          patrol: [{ x: 660, y: 400 }, { x: 1180, y: 400 }],
        },
      ],
      pickups: [
        { type: 'medkit', x: 140, y: 980 },
        { type: 'medkit', x: 1700, y: 980 },
        { type: 'ammo', x: 920, y: 860 },
        { type: 'medkit', x: 520, y: 170 },
        { type: 'ammo', x: 1320, y: 170 },
      ],
      extraction: { x: 1690, y: 145, r: 64 },
    },
  ];
})();
