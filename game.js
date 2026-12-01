(() => {
  const canvas = document.getElementById("garden");
  let ctx = canvas.getContext("2d");
  const workshopCanvas = document.createElement("canvas");
  const workshopContext = workshopCanvas.getContext("2d");
  const slider = document.getElementById("wind-speed");
  const windDirectionButton = document.getElementById("wind-direction");
  const windDirectionLabel = document.getElementById("wind-direction-label");
  const windDirectionArrow = document.getElementById("wind-direction-arrow");
  const crankButton = document.getElementById("crank-button");
  const crankMeter = document.getElementById("crank-meter");
  const crankMeterFill = document.getElementById("crank-meter-fill");
  const crankMomentumLabel = document.getElementById("crank-momentum-label");
  const gravityArrow = document.getElementById("gravity-arrow");
  const gravityLabel = document.getElementById("gravity-label");
  const windValue = document.getElementById("wind-value");
  const windState = document.getElementById("wind-state");
  const energyValue = document.getElementById("energy-value");
  const energyMeter = document.getElementById("energy-meter");
  const energyStatusLabel = document.getElementById("energy-status");
  const energyDrawLabel = document.getElementById("energy-draw");
  const energyMonitor = document.getElementById("energy-monitor");
  const collectorEnergyMeters = [
    document.getElementById("collector-energy-0"),
    document.getElementById("collector-energy-1"),
  ];
  const collectorEnergyLabels = [
    document.getElementById("collector-energy-value-0"),
    document.getElementById("collector-energy-value-1"),
  ];
  const puzzleStepLabel = document.getElementById("puzzle-step");
  const puzzleTitle = document.getElementById("puzzle-title");
  const puzzleInstruction = document.getElementById("puzzle-instruction");
  const puzzleProgressBar = document.getElementById("puzzle-progress");
  const scoreTotal = document.getElementById("score-total");
  const scoreFinalLabel = document.getElementById("score-final-label");
  const scoreBreakdownElements = {
    illumination: document.getElementById("score-illumination"),
    dualTarget: document.getElementById("score-dual-target"),
    puzzle: document.getElementById("score-puzzle"),
    mechanical: document.getElementById("score-mechanical"),
    timeBonus: document.getElementById("score-time-bonus"),
    efficiencyBonus: document.getElementById("score-efficiency-bonus"),
    achievementBonus: document.getElementById("score-achievement-bonus"),
  };
  const achievementCountLabel = document.getElementById("achievement-count");
  const achievementList = document.getElementById("achievement-list");
  const currentPhaseLabel = document.getElementById("current-phase");
  const countdownTimer = document.getElementById("countdown-timer");
  const windPanel = document.querySelector(".wind-panel");
  const motionToggle = document.getElementById("motion-toggle");
  const motionLabel = document.getElementById("motion-label");
  const motionIcon = motionToggle.querySelector(".motion-icon");
  const restartButton = document.getElementById("restart-button");
  const gameEndScreen = document.getElementById("game-end-screen");
  const gameEndEyebrow = document.getElementById("game-end-eyebrow");
  const gameEndTitle = document.getElementById("game-end-title");
  const gameEndMessage = document.getElementById("game-end-message");
  const gameEndScore = document.getElementById("game-end-score");
  const gameEndRestart = document.getElementById("game-end-restart");
  const soundToggle = document.getElementById("sound-toggle");
  const soundToggleLabel = document.getElementById("sound-toggle-label");
  const soundStatus = document.getElementById("sound-status");
  const operatorStatus = document.getElementById("operator-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let previousTime = 0;
  let lastFrameTime = 0;
  let simulationAccumulator = 0;
  let animationFrameId = null;
  let elapsed = 0;
  let particles = [];
  let feedbackParticles = [];
  let audioContext = null;
  let masterSoundGain = null;
  let windNoiseBuffer = null;
  let windFilter = null;
  let windSoundGain = null;
  let nextGearSoundAt = 0;
  let lastCollisionFeedbackAt = -Infinity;
  let lastMirrorSoundAt = -Infinity;
  const frameInterval = 15;
  const simulationStep = 1000 / 60;
  const randomInRange = (min, max) => min + Math.random() * (max - min);
  const level3Difficulty = Object.freeze({
    level: 3,
    name: "Advanced",
    dayDuration: 62000,
    daylightBeamThreshold: 0.14,
    daylightIlluminationThreshold: 0.24,
    beamAlignmentTolerance: 2,
    collectorSpeedMultiplier: 1.65,
    windIntervalMin: 2,
    windIntervalMax: 4,
    gustDurationMin: 1.1,
    gustDurationMax: 2.2,
    lullDurationMin: 1.4,
    lullDurationMax: 2.7,
    gustStrengthMin: 11,
    gustStrengthMax: 18,
    lullStrengthMin: 0.03,
    lullStrengthMax: 0.16,
    gustChance: 0.55,
    gravityActionsPerShift: 5,
    requiredWindBase: 20,
    requiredLiveWind: 15,
    requiredEnergy: 25,
    requiredCollectorCharge: 40,
    finalLightHoldSeconds: 2.5,
  });
  const dayDuration = level3Difficulty.dayDuration;
  const scoringRules = Object.freeze({
    illuminationPointsPerCollectorSecond: 3,
    dualTargetBonus: 25,
    timeBonusPerRemainingSecond: 8,
    efficientActionPar: 40,
    efficientActionPointsPerActionSaved: 10,
    sustainedLightCollectorSeconds: 20,
  });
  const achievementDefinitions = [
    { id: "first-light", name: "First Light", description: "Illuminate a collector.", points: 25 },
    { id: "sustained-light", name: "Sun Keeper", description: "Collect 20 illuminated collector-seconds.", points: 50 },
    { id: "dual-target", name: "Twin Focus", description: "Illuminate both collectors together.", points: 75 },
    { id: "efficient-operator", name: "Efficient Operator", description: "Complete the puzzle in 40 actions or fewer.", points: 100 },
    { id: "no-stalls", name: "Steady Engineer", description: "Complete the puzzle without a mechanical stall.", points: 75 },
    { id: "puzzle-master", name: "Puzzle Master", description: "Complete all four puzzle stages.", points: 100 },
  ];
  const initialDayProgress = 0.15;
  const puzzleStages = [
    { title: "Harness the east wind", hint: `Set wind to ${level3Difficulty.requiredWindBase}+ km/h, point it East, then turn the crank.` },
    { title: "Rotate gravity left", hint: `Gravity turns clockwise every ${level3Difficulty.gravityActionsPerShift} successful actions.` },
    { title: "Drive both collectors right", hint: "Set gravity Right and move both collectors along their tracks." },
    { title: "Synchronize the mirror array", hint: "Align all three mirrors and satisfy every live objective together." },
  ];
  const phaseLabels = {
    garden: "Garden exploration",
    "puzzle-gravity": "Gravity alignment",
    "puzzle-collector-movement": "Collector movement",
    "puzzle-light-alignment": "Mirror synchronization",
    "puzzle-complete": "Puzzle complete",
    "day-ended": "Day ended — puzzle incomplete",
    "aligning-mirrors": "Mirror alignment",
    "operating-sculptures": "Sculpture operation",
    "operating-switches": "Switch operation",
    "rotating-platforms": "Platform rotation",
    "operating-gears": "Gear operation",
    "operating-crank": "Crank operation",
  };
  const gravityDirections = [
    { x: 0, y: 1, label: "Down", arrow: "↓" },
    { x: -1, y: 0, label: "Left", arrow: "←" },
    { x: 0, y: -1, label: "Up", arrow: "↑" },
    { x: 1, y: 0, label: "Right", arrow: "→" },
  ];

  const sculptures = [
    { x: 0.28, y: 0.80, size: 0.76, kind: "pinwheel", color: "#cc876f", accent: "#ecd0a3", visible: true, frame: 0, frameCount: 8, frameDuration: 90, collisionRadius: 25, rotation: 0 },
    { x: 0.53, y: 0.79, size: 1, kind: "petal", color: "#718f84", accent: "#c5cfad", visible: true, frame: 0, frameCount: 8, frameDuration: 90, collisionRadius: 25, rotation: 0 },
    { x: 0.76, y: 0.81, size: 0.69, kind: "orb", color: "#d1a96b", accent: "#e5d7b6", visible: true, frame: 0, frameCount: 8, frameDuration: 90, collisionRadius: 25, rotation: 0 },
  ];

  const gameState = {
    playerAction: null,
    gravityDirection: { x: 0, y: 1, label: "Down" },
    gravityDirectionIndex: 0,
    gravityAcceleration: 420,
    windBaseStrength: Number(slider.value),
    windStrength: Number(slider.value),
    windDirection: { degrees: 225, label: "SW", x: -Math.SQRT1_2, y: Math.SQRT1_2 },
    mechanicalPower: Number(slider.value) / Number(slider.max),
    windEvent: "calm",
    windEventCountdown: randomInRange(level3Difficulty.windIntervalMin, level3Difficulty.windIntervalMax),
    windEventRemaining: 0,
    windEventDuration: 0,
    windEventIntensity: 0,
    windEventStrengthModifier: 0,
    crankMomentum: 0,
    energyReserve: 60,
    energyCapacity: 100,
    energyGeneration: 0,
    energyConsumption: 0,
    energyStatus: "stable",
    mechanicalStalled: false,
    stallReason: null,
    actionCount: 0,
    scoreBreakdown: {
      illumination: 0,
      dualTarget: 0,
      puzzle: 0,
      mechanical: 0,
      timeBonus: 0,
      efficiencyBonus: 0,
      achievementBonus: 0,
    },
    achievements: achievementDefinitions.map((achievement) => ({ ...achievement, unlocked: false })),
    illuminationPointRemainders: [0, 0],
    illuminatedCollectorSeconds: 0,
    mechanicalStallCount: 0,
    dualTargetBonusAwarded: false,
    scoringFinalized: false,
    finalScore: null,
    difficultyLevel: level3Difficulty.level,
    difficultyName: level3Difficulty.name,
    difficultyConfig: level3Difficulty,
    collectorHealth: 100,
    mirrorAngle: 0,
    dayProgress: initialDayProgress,
    dayPhase: "dawn",
    daylight: Math.sin(Math.PI * initialDayProgress),
    sunPosition: { x: 0.094, y: 0.48 },
    lightDirection: { x: 0, y: 1 },
    lightBeams: [],
    illuminatedCollectors: [],
    dualTargetsLit: false,
    dualTargetCount: 0,
    switchStates: [true, true],
    platformAngles: [0],
    componentStates: {
      gears: [false],
      crankActive: false,
      stalled: { turbines: false, gears: false, mechanisms: false, platforms: false, collectors: false },
    },
    puzzleStep: 0,
    puzzleCollectorStart: null,
    puzzleLightHold: 0,
    puzzleCompleted: false,
    mirrors: [
      { x: 0.14, y: 0.79, angle: -22, targetAngle: -22, tracking: false, visible: true, frame: 0, frameCount: 4, frameDuration: 170, collisionRect: { width: 34, height: 14, offsetY: -34 } },
      { x: 0.39, y: 0.74, angle: 18, targetAngle: 18, tracking: false, visible: true, frame: 0, frameCount: 4, frameDuration: 170, collisionRect: { width: 34, height: 14, offsetY: -34 } },
      { x: 0.52, y: 0.73, angle: -38, targetAngle: -38, tracking: false, collectorIndex: 1, visible: true, frame: 0, frameCount: 4, frameDuration: 170, collisionRect: { width: 34, height: 14, offsetY: -34 } },
    ],
    operator: {
      x: 0.08,
      y: 0.89,
      vx: 0,
      vy: 0,
      gravityVx: 0,
      gravityVy: 0,
      gravityFriction: 0.3,
      target: null,
      visible: true,
      frame: 0,
      frameCount: 4,
      frameDuration: 110,
      collisionRect: { width: 22, height: 26, offsetY: -13 },
    },
    selectedTarget: null,
    mechanismActive: sculptures.map(() => false),
    collectorPositions: [
      { x: 0.34, y: 0.87, visible: true, frame: 0, frameCount: 4, frameDuration: 220, collisionRadius: 9, energy: 0, track: { axis: "horizontal", min: 0.30, max: 0.38, fixed: 0.87, speed: 0.065, direction: 1, velocity: 0, friction: 0.985, restitution: 0.35 } },
      { x: 0.61, y: 0.93, visible: true, frame: 0, frameCount: 4, frameDuration: 220, collisionRadius: 9, energy: 0, track: { axis: "horizontal", min: 0.57, max: 0.65, fixed: 0.93, speed: 0.06, direction: -1, velocity: 0, friction: 0.985, restitution: 0.35 } },
    ],
    score: 0,
    currentPhase: "garden",
    gameOver: false,
    isPaused: reducedMotion.matches,
    isMuted: false,
    failureSoundPlayed: false,
  };

  const sprites = {
    player: gameState.operator,
    sun: { x: 0.094, y: 0.48, visible: true, frame: 0, frameCount: 4, frameDuration: 240 },
    mirrors: gameState.mirrors,
    turbines: [
      { x: 0.10, y: 0.69, visible: true, frame: 0, frameCount: 8, frameDuration: 90, collisionRadius: 12, collisionOffsetY: -25, rotation: 0 },
      { x: 0.65, y: 0.63, visible: true, frame: 0, frameCount: 8, frameDuration: 90, collisionRadius: 12, collisionOffsetY: -25, rotation: 0 },
      { x: 0.93, y: 0.68, visible: true, frame: 0, frameCount: 8, frameDuration: 90, collisionRadius: 12, collisionOffsetY: -25, rotation: 0 },
    ],
    mechanisms: sculptures,
    gears: [{ x: 0.345, y: 0.66, visible: true, frame: 0, frameCount: 8, frameDuration: 90, collisionRadius: 17, rotation: 0, physics: { vx: 0, vy: 0, friction: 0.985, restitution: 0.28, maxVelocity: 240 } }],
    crank: { x: 0.47, y: 0.66, visible: true, collisionRadius: 12, rotation: 0, physics: { vx: 0, vy: 0, friction: 0.985, restitution: 0.28, maxVelocity: 240 } },
    obstacles: [
      { kind: "gear", group: "lightGears", x: 0.22, y: 0.60, homeX: 0.22, homeY: 0.60, amplitudeX: 0.02, amplitudeY: 0.025, phase: 0, motionSpeed: 1.05, direction: 1, rotation: 0, rotationSpeed: 1.4, visible: true, frame: 0, frameCount: 4, frameDuration: 130, collisionRadius: 8 },
      { kind: "gear", group: "lightGears", x: 0.14, y: 0.515, homeX: 0.14, homeY: 0.515, amplitudeX: 0.015, amplitudeY: 0.018, phase: 2, motionSpeed: 1.25, direction: 1, rotation: 0, rotationSpeed: -1.1, visible: true, frame: 0, frameCount: 4, frameDuration: 150, collisionRadius: 7 },
      { kind: "barrier", group: "trackBarriers", x: 0.48, y: 0.85, minX: 0.48, maxX: 0.58, speed: 0.045, direction: 1, visible: true, frame: 0, frameCount: 4, frameDuration: 180, collisionRect: { width: 18, height: 6 } },
      { kind: "barrier", group: "trackBarriers", x: 0.20, y: 0.87, minX: 0.20, maxX: 0.40, speed: 0.075, direction: 1, visible: true, frame: 0, frameCount: 4, frameDuration: 160, collisionRect: { width: 20, height: 8 } },
      { kind: "barrier", group: "trackBarriers", x: 0.49, y: 0.93, minX: 0.49, maxX: 0.70, speed: 0.06, direction: 1, visible: true, frame: 0, frameCount: 4, frameDuration: 160, collisionRect: { width: 24, height: 8 } },
    ],
    switches: [
      { x: 0.18, y: 0.93, group: "lightGears", active: true, visible: true, frame: 0, frameCount: 2, frameDuration: 220, collisionRect: { width: 14, height: 18 } },
      { x: 0.32, y: 0.94, group: "trackBarriers", active: true, visible: true, frame: 0, frameCount: 2, frameDuration: 220, collisionRect: { width: 14, height: 18 } },
    ],
    platforms: [
      { x: 0.60, y: 0.66, angle: 0, targetAngle: 0, rotationSpeed: 150, visible: true, collisionRect: { width: 42, height: 12 } },
    ],
    collectors: gameState.collectorPositions,
    structures: [{ kind: "workshop", x: 0.5, y: 0.66, visible: true }],
  };
  gameState.sprites = sprites;
  const collisionSprites = [
    sprites.player,
    ...sprites.mirrors,
    ...sprites.turbines,
    ...sprites.mechanisms,
    ...sprites.gears,
    sprites.crank,
    ...sprites.obstacles,
    ...sprites.switches,
    ...sprites.platforms,
    ...sprites.collectors,
  ];
  const animatedSprites = [
    sprites.player,
    sprites.sun,
    ...sprites.mirrors,
    ...sprites.turbines,
    ...sprites.mechanisms,
    ...sprites.gears,
    ...sprites.obstacles,
    ...sprites.switches,
    ...sprites.platforms,
    ...sprites.collectors,
  ];
  const physicsBodies = [...sprites.gears, sprites.crank];

  const keysDown = new Set();
  const operatorSpeed = 155;
  let mirrorDrag = null;

  window.gameState = gameState;
  window.gameSprites = sprites;
  window.gameControls = Object.freeze({
    performAction(action) {
      if (gameState.gameOver || gameState.isPaused) {
        throw new Error("Cannot perform an action while the game is paused or over.");
      }
      if (typeof action !== "string" || !action.trim()) {
        throw new TypeError("Action must be a non-empty string.");
      }
      gameState.playerAction = action;
      gameState.actionCount += 1;
      if (gameState.actionCount % level3Difficulty.gravityActionsPerShift === 0) rotateGravityClockwise();
    },
    setGravityDirection(x, y) {
      if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) {
        throw new TypeError("Gravity direction must be a non-zero finite vector.");
      }
      const directionIndex = Math.abs(x) > Math.abs(y)
        ? x > 0 ? 3 : 1
        : y > 0 ? 0 : 2;
      applyGravityDirection(directionIndex);
    },
    setGravityAcceleration(acceleration) {
      if (!Number.isFinite(acceleration) || acceleration < 0 || acceleration > 2000) {
        throw new RangeError("Gravity acceleration must be between 0 and 2000 pixels per second squared.");
      }
      gameState.gravityAcceleration = acceleration;
    },
    setWindStrength(strength) {
      if (!Number.isFinite(strength) || strength < Number(slider.min) || strength > Number(slider.max)) {
        throw new RangeError(`Wind strength must be between ${slider.min} and ${slider.max}.`);
      }
      slider.value = String(strength);
      updateWind();
    },
    setWindDirection(degrees) {
      if (!Number.isFinite(degrees)) throw new TypeError("Wind direction must be a finite angle.");
      const normalizedDegrees = ((degrees % 360) + 360) % 360;
      const radians = normalizedDegrees * Math.PI / 180;
      const directionNames = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
      const nearestDirection = Math.round(normalizedDegrees / 45) % directionNames.length;
      gameState.windDirection = {
        degrees: normalizedDegrees,
        label: directionNames[nearestDirection],
        x: Math.sin(radians),
        y: -Math.cos(radians),
      };
      updateWindDirectionDisplay();
      draw();
    },
    turnCrank() {
      if (gameState.gameOver || gameState.isPaused) {
        throw new Error("Cannot turn the crank while the game is paused or over.");
      }
      window.gameControls.performAction("turn-crank");
      gameState.crankMomentum = Math.min(100, gameState.crankMomentum + 24);
      gameState.energyReserve = Math.min(gameState.energyCapacity, gameState.energyReserve + 12);
      gameState.componentStates.crankActive = true;
      playGearSound();
      spawnFeedbackParticles(width * sprites.crank.x, height * sprites.crank.y, "#e1bc70", 5, 28);
      updateCrankDisplay();
      updateEnergyDisplay();
      draw();
    },
    setCollectorHealth(health) {
      if (!Number.isFinite(health) || health < 0 || health > 100) {
        throw new RangeError("Collector health must be between 0 and 100.");
      }
      gameState.collectorHealth = health;
    },
    setMirrorAngle(angle) {
      if (!Number.isFinite(angle)) throw new TypeError("Mirror angle must be a finite number.");
      const normalizedAngle = normalizeMirrorAngle(angle);
      const affectedMirrors = gameState.selectedTarget && gameState.selectedTarget.type === "mirror"
        ? [gameState.mirrors[gameState.selectedTarget.index]]
        : gameState.mirrors;
      if (affectedMirrors.some((mirror) => !canPlaceSpriteAt(mirror, mirror.x, mirror.y, normalizedAngle))) {
        throw new RangeError("Mirror angle would overlap another sprite.");
      }
      gameState.mirrorAngle = normalizedAngle;
      if (affectedMirrors.length === 1 && gameState.selectedTarget && gameState.selectedTarget.type === "mirror") {
        const mirror = affectedMirrors[0];
        mirror.targetAngle = normalizedAngle;
        mirror.tracking = false;
      } else {
        affectedMirrors.forEach((mirror) => {
          mirror.targetAngle = normalizedAngle;
          mirror.tracking = false;
        });
      }
      updateSunlight(0);
      updateOperatorStatus();
      draw();
    },
    setMirrorTracking(index, tracking) {
      if (!Number.isInteger(index) || index < 0 || index >= gameState.mirrors.length) {
        throw new RangeError("Mirror index is out of range.");
      }
      if (typeof tracking !== "boolean") throw new TypeError("Tracking state must be a boolean.");
      gameState.mirrors[index].tracking = tracking;
      playMirrorSound();
      spawnFeedbackParticles(
        width * gameState.mirrors[index].x,
        height * gameState.mirrors[index].y - 34,
        "#e6f4e3",
        5,
        24,
      );
      updateSunlight(0);
      updateOperatorStatus();
      draw();
    },
    setDayProgress(progress) {
      if (!Number.isFinite(progress) || progress < 0 || progress > 1) {
        throw new RangeError("Day progress must be between 0 and 1.");
      }
      gameState.dayProgress = progress;
      updateSunlight(0);
      draw();
    },
    setCollectorPosition(index, x, y) {
      if (!Number.isInteger(index) || index < 0 || index >= gameState.collectorPositions.length) {
        throw new RangeError("Collector index is out of range.");
      }
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
        throw new RangeError("Collector coordinates must be between 0 and 1.");
      }
      const collector = gameState.collectorPositions[index];
      if (!isCollectorPositionOnTrack(collector, x, y)) {
        throw new RangeError("Collector position must remain within its mechanical track.");
      }
      if (!canPlaceSpriteAt(collector, x, y)) {
        throw new RangeError("Collector position is outside the canvas or overlaps another sprite.");
      }
      collector.x = x;
      collector.y = y;
      updateSunlight(0);
      draw();
    },
    setSpritePosition(group, index, x, y) {
      if (!Object.prototype.hasOwnProperty.call(sprites, group)) {
        throw new RangeError("Sprite group or index is invalid.");
      }
      const collection = sprites[group];
      const sprite = Array.isArray(collection) ? collection[index] : collection;
      if (!sprite || (Array.isArray(collection) && !Number.isInteger(index))) {
        throw new RangeError("Sprite group or index is invalid.");
      }
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
        throw new RangeError("Sprite coordinates must be between 0 and 1.");
      }
      if ((sprite === sprites.player && (x < 0.04 || x > 0.96 || y < 0.08 || y > 0.96))
        || (group === "collectors" && !isCollectorPositionOnTrack(sprite, x, y))
        || !canPlaceSpriteAt(sprite, x, y)) {
        throw new RangeError("Sprite position is outside its bounds or overlaps another sprite.");
      }
      sprite.x = x;
      sprite.y = y;
      if (group === "collectors") {
        gameState.collectorPositions[index].x = x;
        gameState.collectorPositions[index].y = y;
      }
      updateSunlight(0);
      draw();
    },
    setSpriteVisibility(group, index, visible) {
      if (!Object.prototype.hasOwnProperty.call(sprites, group)) {
        throw new RangeError("Sprite group or index is invalid.");
      }
      const collection = sprites[group];
      const sprite = Array.isArray(collection) ? collection[index] : collection;
      if (!sprite || (Array.isArray(collection) && !Number.isInteger(index))) {
        throw new RangeError("Sprite group or index is invalid.");
      }
      if (typeof visible !== "boolean") throw new TypeError("Sprite visibility must be a boolean.");
      if (visible && !sprite.visible && !canPlaceSpriteAt(sprite, sprite.x, sprite.y)) {
        throw new RangeError("Cannot show a sprite outside the canvas or overlapping another sprite.");
      }
      sprite.visible = visible;
      if (!visible && gameState.selectedTarget
        && ((group === "mirrors" && gameState.selectedTarget.type === "mirror")
          || (group === "mechanisms" && gameState.selectedTarget.type === "sculpture")
          || (group === "switches" && gameState.selectedTarget.type === "switch")
          || (group === "platforms" && gameState.selectedTarget.type === "platform")
          || (group === "gears" && gameState.selectedTarget.type === "gear")
          || (group === "crank" && gameState.selectedTarget.type === "crank"))
        && gameState.selectedTarget.index === index) {
        gameState.selectedTarget = null;
        gameState.operator.target = null;
        updateOperatorStatus();
      }
      updateSunlight(0);
      draw();
    },
    setScore(score) {
      if (!Number.isFinite(score) || score < 0) throw new RangeError("Score must be a non-negative number.");
      gameState.score = score;
      if (gameState.scoringFinalized) gameState.finalScore = score;
      updateScoreDisplay();
      updateOperatorStatus();
    },
    setMuted(muted) {
      setMuted(muted);
    },
    setCurrentPhase(phase) {
      if (typeof phase !== "string" || !phase.trim()) throw new TypeError("Phase must be a non-empty string.");
      gameState.currentPhase = phase;
    },
    setGameOver(gameOver) {
      if (typeof gameOver !== "boolean") throw new TypeError("Game over must be a boolean.");
      gameState.gameOver = gameOver;
      if (gameOver) {
        finalizeScore(gameState.puzzleCompleted);
        if (!gameState.puzzleCompleted && !gameState.failureSoundPlayed) {
          gameState.failureSoundPlayed = true;
          playFailureSound();
          spawnFeedbackParticles(width * 0.5, height * 0.5, "#bb8b7b", 18, 52);
        }
        showGameEndScreen();
      }
      updateMotionButton();
      updateOperatorStatus();
    },
    setPaused(isPaused) {
      if (typeof isPaused !== "boolean") throw new TypeError("Paused state must be a boolean.");
      gameState.isPaused = isPaused;
      previousTime = 0;
      lastFrameTime = 0;
      simulationAccumulator = 0;
      updateMasterSoundGain();
      updateAmbientWindSound();
      if (isPaused) {
        keysDown.clear();
        gameState.operator.vx = 0;
        gameState.operator.vy = 0;
      }
      updateMotionButton();
      if (!isPaused) scheduleAnimation();
    },
  });

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (bounds.width === width && bounds.height === height && nextPixelRatio === pixelRatio) return;
    pixelRatio = nextPixelRatio;
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    workshopCanvas.width = canvas.width;
    workshopCanvas.height = canvas.height;
    if (!width || !height) return;
    const visibleContext = ctx;
    ctx = workshopContext;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    try {
      drawWorkshop();
    } finally {
      ctx = visibleContext;
    }
    particles = Array.from({ length: Math.max(12, Math.round(width / 48)) }, (_, index) => ({
      x: (index * 137.5) % width,
      y: height * (0.25 + ((index * 0.618) % 0.58)),
      phase: (index * 2.37) % (Math.PI * 2),
      length: 10 + (index % 4) * 4,
    }));
    updateSunlight(0);
    draw();
  }

  function path(points, fill, stroke, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
  }

  function drawCloud(x, y, scale, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#f8fbf6";
    ctx.beginPath();
    ctx.ellipse(x, y + 9 * scale, 48 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 21 * scale, y + 4 * scale, 20 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 2 * scale, y - 2 * scale, 22 * scale, 17 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 25 * scale, y + 4 * scale, 19 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function getCollectorPosition(collector) {
    return { x: width * collector.x, y: height * collector.y };
  }

  function isCollectorPositionOnTrack(collector, x, y) {
    const track = collector.track;
    if (!track) return true;
    if (track.axis === "horizontal") {
      return x >= track.min && x <= track.max && Math.abs(y - track.fixed) < 0.000001;
    }
    return y >= track.min && y <= track.max && Math.abs(x - track.fixed) < 0.000001;
  }

  function updateCollectorTracks(delta) {
    if (delta <= 0 || gameState.isPaused || gameState.gameOver || gameState.mechanicalStalled) return;
    const power = getDrivePower();
    const seconds = delta / 1000;

    gameState.collectorPositions.forEach((collector) => {
      const track = collector.track;
      if (!collector.visible || !track) return;

      const horizontal = track.axis === "horizontal";
      const gravityComponent = horizontal ? gameState.gravityDirection.x : gameState.gravityDirection.y;
      const dimension = horizontal ? width : height;
      track.velocity = Math.max(-70, Math.min(70,
        (track.velocity + gravityComponent * gameState.gravityAcceleration * seconds)
          * Math.pow(track.friction, seconds * 60)));
      const coordinate = horizontal ? collector.x : collector.y;
      let next = coordinate + track.direction * track.speed * level3Difficulty.collectorSpeedMultiplier * power * seconds
        + track.velocity * seconds / dimension;
      if (next < track.min) {
        next = track.min;
        track.velocity = Math.abs(track.velocity) * track.restitution;
        track.direction = 1;
        triggerCollisionFeedback(
          width * (horizontal ? next : track.fixed),
          height * (horizontal ? track.fixed : next),
        );
      } else if (next > track.max) {
        next = track.max;
        track.velocity = -Math.abs(track.velocity) * track.restitution;
        track.direction = -1;
        triggerCollisionFeedback(
          width * (horizontal ? next : track.fixed),
          height * (horizontal ? track.fixed : next),
        );
      }

      const nextX = horizontal ? next : track.fixed;
      const nextY = horizontal ? track.fixed : next;
      if (canPlaceSpriteAt(collector, nextX, nextY)) {
        collector.x = nextX;
        collector.y = nextY;
      } else {
        track.velocity *= -track.restitution;
        track.direction *= -1;
        const position = getCollectorPosition(collector);
        triggerCollisionFeedback(position.x, position.y);
      }
    });
  }

  function updateMechanicalObstacles(delta) {
    if (delta <= 0 || gameState.isPaused || gameState.gameOver || gameState.componentStates.stalled.mechanisms) return;
    const seconds = delta / 1000;

    sprites.obstacles.forEach((obstacle) => {
      if (!obstacle.visible) return;

      if (obstacle.kind === "gear") {
        const nextPhase = obstacle.phase + obstacle.motionSpeed * obstacle.direction * seconds;
        const nextX = obstacle.homeX + Math.cos(nextPhase) * obstacle.amplitudeX;
        const nextY = obstacle.homeY + Math.sin(nextPhase) * obstacle.amplitudeY;
        if (canPlaceSpriteAt(obstacle, nextX, nextY)) {
          obstacle.phase = nextPhase;
          obstacle.x = nextX;
          obstacle.y = nextY;
        } else {
          obstacle.direction *= -1;
          triggerCollisionFeedback(width * obstacle.x, height * obstacle.y);
        }
        obstacle.rotation += obstacle.rotationSpeed * (0.35 + gameState.mechanicalPower) * seconds;
        return;
      }

      let nextX = obstacle.x + obstacle.direction * obstacle.speed * seconds;
      if (nextX < obstacle.minX || nextX > obstacle.maxX) {
        obstacle.direction *= -1;
        nextX = obstacle.x + obstacle.direction * obstacle.speed * seconds;
      }
      if (canPlaceSpriteAt(obstacle, nextX, obstacle.y)) {
        obstacle.x = Math.max(obstacle.minX, Math.min(obstacle.maxX, nextX));
      } else {
        obstacle.direction *= -1;
        triggerCollisionFeedback(width * obstacle.x, height * obstacle.y);
      }
    });
  }

  function updateInteractivePlatforms(delta) {
    if (delta <= 0 || gameState.isPaused || gameState.gameOver || gameState.mechanicalStalled) return;
    const seconds = delta / 1000;

    sprites.platforms.forEach((platform, index) => {
      if (!platform.visible) return;
      let difference = ((platform.targetAngle - platform.angle + 540) % 360) - 180;
      if (Math.abs(difference) < 0.1) return;

      const step = Math.sign(difference) * Math.min(Math.abs(difference), platform.rotationSpeed * seconds);
      const nextAngle = platform.angle + step;
      if (canPlaceSpriteAt(platform, platform.x, platform.y, nextAngle)) {
        platform.angle = nextAngle;
        gameState.platformAngles[index] = ((nextAngle % 360) + 360) % 360;
      } else {
        platform.targetAngle = platform.angle;
        triggerCollisionFeedback(width * platform.x, height * platform.y);
        if (gameState.selectedTarget
          && gameState.selectedTarget.type === "platform"
          && gameState.selectedTarget.index === index) {
          operatorStatus.textContent = "Platform rotation blocked by another object.";
        }
      }
    });
  }

  function getDrivePower() {
    if (gameState.mechanicalStalled) return 0;
    return Math.min(1, gameState.mechanicalPower + gameState.crankMomentum / 100);
  }

  function updateDynamicPhysics(delta) {
    if (delta <= 0 || gameState.isPaused || gameState.gameOver) return;
    const seconds = delta / 1000;

    physicsBodies.forEach((body) => {
      const physics = body.physics;
      if (!body.visible || !physics) return;

      physics.vx += gameState.gravityDirection.x * gameState.gravityAcceleration * seconds;
      physics.vy += gameState.gravityDirection.y * gameState.gravityAcceleration * seconds;
      const friction = Math.pow(physics.friction, seconds * 60);
      physics.vx *= friction;
      physics.vy *= friction;
      const speed = Math.hypot(physics.vx, physics.vy);
      if (speed > physics.maxVelocity) {
        const scale = physics.maxVelocity / speed;
        physics.vx *= scale;
        physics.vy *= scale;
      }

      const nextX = body.x + physics.vx * seconds / width;
      if (canPlaceSpriteAt(body, nextX, body.y)) {
        body.x = nextX;
      } else {
        physics.vx *= -physics.restitution;
        physics.vy *= friction;
        triggerCollisionFeedback(width * body.x, height * body.y);
      }

      const nextY = body.y + physics.vy * seconds / height;
      if (canPlaceSpriteAt(body, body.x, nextY)) {
        body.y = nextY;
      } else {
        physics.vy *= -physics.restitution;
        physics.vx *= friction;
        triggerCollisionFeedback(width * body.x, height * body.y);
      }
    });
  }

  function normalizeMirrorAngle(angle) {
    return ((angle % 180) + 180) % 180;
  }

  function ensureAudioContext() {
    if (gameState.isMuted) return null;
    if (!audioContext) {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        soundStatus.textContent = "Sound is unavailable in this browser.";
        soundToggleLabel.textContent = "Unavailable";
        soundToggle.disabled = true;
        return null;
      }

      audioContext = new AudioContextConstructor();
      masterSoundGain = audioContext.createGain();
      masterSoundGain.gain.value = gameState.isMuted || gameState.isPaused ? 0 : 1;
      masterSoundGain.connect(audioContext.destination);
      const bufferLength = audioContext.sampleRate * 2;
      windNoiseBuffer = audioContext.createBuffer(1, bufferLength, audioContext.sampleRate);
      const noise = windNoiseBuffer.getChannelData(0);
      for (let index = 0; index < noise.length; index++) noise[index] = Math.random() * 2 - 1;

      const windSource = audioContext.createBufferSource();
      windFilter = audioContext.createBiquadFilter();
      windSoundGain = audioContext.createGain();
      windSource.buffer = windNoiseBuffer;
      windSource.loop = true;
      windFilter.type = "lowpass";
      windFilter.frequency.value = 500;
      windFilter.Q.value = 0.7;
      windSoundGain.gain.value = 0.0001;
      windSource.connect(windFilter);
      windFilter.connect(windSoundGain);
      windSoundGain.connect(masterSoundGain);
      windSource.start();
      updateAmbientWindSound();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {
        soundStatus.textContent = "Sound could not start. Check browser audio permissions.";
      });
    }
    return audioContext;
  }

  function updateAmbientWindSound() {
    if (!audioContext || !windFilter || !windSoundGain) return;
    const now = audioContext.currentTime;
    const strength = gameState.windStrength / Number(slider.max);
    const gust = gameState.windEvent === "gust" ? gameState.windEventIntensity : 0;
    const targetGain = gameState.isMuted || gameState.isPaused
      ? 0.0001
      : Math.max(0.0001, Math.min(0.075, strength * 0.045 + gust * 0.025));
    const filterFrequency = 240 + strength * 760 + gust * 360;
    windSoundGain.gain.setTargetAtTime(targetGain, now, 0.32);
    windFilter.frequency.setTargetAtTime(filterFrequency, now, 0.28);
  }

  function updateMasterSoundGain() {
    if (!audioContext || !masterSoundGain) return;
    const targetGain = gameState.isMuted || gameState.isPaused ? 0 : 1;
    masterSoundGain.gain.setTargetAtTime(targetGain, audioContext.currentTime, 0.05);
  }

  function playTone(frequency, duration, volume, waveform, delay, endFrequency) {
    const context = audioContext;
    if (!context || gameState.isMuted) return;
    const startTime = context.currentTime + (delay || 0);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = waveform || "sine";
    oscillator.frequency.setValueAtTime(frequency, startTime);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(gain);
    gain.connect(masterSoundGain || context.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.02);
  }

  function playWindBurst(event) {
    const context = audioContext;
    if (!context || gameState.isMuted || !windNoiseBuffer) return;
    const now = context.currentTime;
    const duration = event === "gust" ? 0.95 : 0.55;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = windNoiseBuffer;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(event === "gust" ? 420 : 230, now);
    filter.frequency.exponentialRampToValueAtTime(event === "gust" ? 1500 : 120, now + duration);
    filter.Q.value = 0.45;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(event === "gust" ? 0.045 : 0.024, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterSoundGain || context.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  function playGearSound() {
    if (elapsed < nextGearSoundAt) return;
    nextGearSoundAt = elapsed + 260;
    playTone(118, 0.09, 0.032, "triangle", 0, 76);
  }

  function playMirrorSound() {
    if (elapsed - lastMirrorSoundAt < 120) return;
    lastMirrorSoundAt = elapsed;
    playTone(680, 0.13, 0.035, "sine", 0, 960);
  }

  function playCollisionSound() {
    playTone(185, 0.11, 0.045, "triangle", 0, 78);
  }

  function playIlluminationSound() {
    playTone(740, 0.24, 0.045, "sine", 0, 1120);
  }

  function playVictorySound() {
    [523, 659, 784, 1047].forEach((frequency, index) => {
      playTone(frequency, 0.34, 0.052, "sine", index * 0.12);
    });
  }

  function playFailureSound() {
    [392, 294, 220].forEach((frequency, index) => {
      playTone(frequency, 0.38, 0.05, "triangle", index * 0.16);
    });
  }

  function updateSoundButton() {
    const muted = gameState.isMuted;
    soundToggle.setAttribute("aria-pressed", String(muted));
    soundToggle.setAttribute("aria-label", muted ? "Unmute sounds" : "Mute sounds");
    soundToggleLabel.textContent = muted ? "Muted" : "Mute";
  }

  function setMuted(muted) {
    if (typeof muted !== "boolean") throw new TypeError("Mute state must be a boolean.");
    gameState.isMuted = muted;
    updateSoundButton();
    updateMasterSoundGain();
    updateAmbientWindSound();
    if (muted) {
      soundStatus.textContent = "Sound muted.";
      return;
    }
    if (ensureAudioContext()) {
      updateMasterSoundGain();
      updateAmbientWindSound();
      soundStatus.textContent = "Sound enabled.";
      playTone(660, 0.1, 0.03, "sine");
    }
  }

  function spawnFeedbackParticles(x, y, color, count, speed) {
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      const lifetime = 300 + Math.random() * 420;
      feedbackParticles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        radius: 1.5 + Math.random() * 2.5,
        color,
        lifetime,
        remaining: lifetime,
      });
    }
  }

  function triggerCollisionFeedback(x, y) {
    if (elapsed - lastCollisionFeedbackAt < 180) return;
    lastCollisionFeedbackAt = elapsed;
    spawnFeedbackParticles(x, y, "#f1d59a", 9, 54);
    playCollisionSound();
  }

  function updateFeedbackParticles(delta) {
    if (delta <= 0 || gameState.isPaused) return;
    const seconds = delta / 1000;
    let remainingParticles = 0;
    for (let index = 0; index < feedbackParticles.length; index++) {
      const particle = feedbackParticles[index];
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      particle.vx *= 0.96;
      particle.vy *= 0.96;
      particle.remaining -= delta;
      if (particle.remaining > 0) {
        feedbackParticles[remainingParticles] = particle;
        remainingParticles += 1;
      }
    }
    feedbackParticles.length = remainingParticles;
  }

  function drawFeedbackParticles() {
    feedbackParticles.forEach((particle) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, particle.remaining / particle.lifetime);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function updateSunlight(delta) {
    if (delta > 0) {
      gameState.dayProgress = Math.min(1, gameState.dayProgress + delta / dayDuration);
    }

    const progress = gameState.dayProgress;
    const previousPhase = gameState.dayPhase;
    const sun = sprites.sun;
    sun.x = -0.08 + 1.16 * progress;
    sun.y = 0.68 - 0.44 * Math.sin(Math.PI * progress);
    sun.visible = progress < 1;
    gameState.sunPosition = { x: sun.x, y: sun.y };
    gameState.daylight = Math.max(0, Math.sin(Math.PI * progress));
    if (progress >= 1 && !gameState.puzzleCompleted && !gameState.gameOver) {
      gameState.currentPhase = "day-ended";
      window.gameControls.setGameOver(true);
    }
    gameState.dayPhase = progress < 0.22 ? "dawn"
      : progress < 0.45 ? "morning"
        : progress < 0.62 ? "midday"
          : progress < 0.84 ? "afternoon"
            : "dusk";
    if (gameState.dayPhase !== previousPhase) updateOperatorStatus();

    const lightX = (0.5 - sun.x) * width;
    const lightY = (0.88 - sun.y) * height;
    const lightLength = Math.hypot(lightX, lightY) || 1;
    gameState.lightDirection = { x: lightX / lightLength, y: lightY / lightLength };

    const previousIlluminated = gameState.illuminatedCollectors.join(",");
    const previouslyLitCollectors = new Set(gameState.illuminatedCollectors);
    const beams = [];
    const illuminatedCollectors = new Set();
    gameState.collectorPositions.forEach((collector) => { collector.illuminated = false; });
    gameState.mirrors.forEach((mirror) => { mirror.illuminated = false; });

    if (sun.visible && gameState.daylight > level3Difficulty.daylightBeamThreshold) {
      gameState.mirrors.forEach((mirror, index) => {
        const collectorIndex = Number.isInteger(mirror.collectorIndex) ? mirror.collectorIndex : index;
        const collector = gameState.collectorPositions[collectorIndex];
        if (!mirror.visible || !collector || !collector.visible) return;

        const mirrorX = width * mirror.x;
        const mirrorY = height * mirror.y - 34;
        const collectorPoint = getCollectorPosition(collector);
        const sourceX = width * sun.x;
        const sourceY = height * sun.y;
        const toSourceX = sourceX - mirrorX;
        const toSourceY = sourceY - mirrorY;
        const toCollectorX = collectorPoint.x - mirrorX;
        const toCollectorY = collectorPoint.y - mirrorY;
        const sourceLength = Math.hypot(toSourceX, toSourceY) || 1;
        const collectorLength = Math.hypot(toCollectorX, toCollectorY) || 1;
        const sourceDirectionX = toSourceX / sourceLength;
        const sourceDirectionY = toSourceY / sourceLength;
        const targetDirectionX = toCollectorX / collectorLength;
        const targetDirectionY = toCollectorY / collectorLength;

        if (mirror.tracking) {
          const normalX = sourceDirectionX + targetDirectionX;
          const normalY = sourceDirectionY + targetDirectionY;
          const desiredAngle = Math.hypot(normalX, normalY) > 0.0001
            ? Math.atan2(normalY, normalX) - Math.PI / 2
            : Math.atan2(targetDirectionY, targetDirectionX);
          mirror.targetAngle = normalizeMirrorAngle(desiredAngle * 180 / Math.PI);
        }

        const currentDegrees = normalizeMirrorAngle(mirror.angle);
        const targetDegrees = normalizeMirrorAngle(mirror.targetAngle);
        let difference = targetDegrees - currentDegrees;
        if (difference > 90) difference -= 180;
        if (difference < -90) difference += 180;
        const blend = Math.min(1, delta * 0.008);
        const nextAngle = normalizeMirrorAngle(currentDegrees + difference * blend);
        if (canPlaceSpriteAt(mirror, mirror.x, mirror.y, nextAngle)) mirror.angle = nextAngle;

        const incomingX = -sourceDirectionX;
        const incomingY = -sourceDirectionY;
        const angle = mirror.angle * Math.PI / 180;
        const normalX = -Math.sin(angle);
        const normalY = Math.cos(angle);
        const incidence = incomingX * normalX + incomingY * normalY;
        const reflectedX = incomingX - 2 * incidence * normalX;
        const reflectedY = incomingY - 2 * incidence * normalY;
        const targetDistance = toCollectorX * reflectedX + toCollectorY * reflectedY;
        const crossTrack = Math.abs(toCollectorX * reflectedY - toCollectorY * reflectedX);
        const incomingBlock = findFirstObstacleOnSegment(sourceX, sourceY, mirrorX, mirrorY);
        const beamLength = Math.min(700, Math.max(120, targetDistance + 24));
        const rayEndX = mirrorX + reflectedX * beamLength;
        const rayEndY = mirrorY + reflectedY * beamLength;
        const reflectedBlock = findFirstObstacleOnSegment(mirrorX, mirrorY, rayEndX, rayEndY);
        const reflectedBlockBeforeCollector = reflectedBlock && reflectedBlock.distance <= targetDistance;
        const illuminated = gameState.daylight > level3Difficulty.daylightIlluminationThreshold
          && targetDistance > 0
          && targetDistance < 650
          && crossTrack <= collector.collisionRadius + level3Difficulty.beamAlignmentTolerance
          && !incomingBlock
          && !reflectedBlockBeforeCollector;
        if (illuminated) {
          collector.illuminated = true;
          mirror.illuminated = true;
          illuminatedCollectors.add(collectorIndex);
        }

        beams.push({
          mirrorIndex: index,
          collectorIndex,
          sourceX,
          sourceY,
          mirrorX,
          mirrorY,
          incomingEndX: incomingBlock ? incomingBlock.x : mirrorX,
          incomingEndY: incomingBlock ? incomingBlock.y : mirrorY,
          endX: reflectedBlock ? reflectedBlock.x : rayEndX,
          endY: reflectedBlock ? reflectedBlock.y : rayEndY,
          reflectedVisible: !incomingBlock,
          blocked: Boolean(incomingBlock || reflectedBlockBeforeCollector),
          blockedX: incomingBlock ? incomingBlock.x : reflectedBlockBeforeCollector ? reflectedBlock.x : null,
          blockedY: incomingBlock ? incomingBlock.y : reflectedBlockBeforeCollector ? reflectedBlock.y : null,
          collectorX: collectorPoint.x,
          collectorY: collectorPoint.y,
          intensity: gameState.daylight,
          illuminated,
        });
      });
    }

    gameState.lightBeams = beams;
    gameState.illuminatedCollectors = Array.from(illuminatedCollectors);
    illuminatedCollectors.forEach((collectorIndex) => {
      if (previouslyLitCollectors.has(collectorIndex)) return;
      const collector = gameState.collectorPositions[collectorIndex];
      if (!collector) return;
      const position = getCollectorPosition(collector);
      spawnFeedbackParticles(position.x, position.y, "#fff0b0", 8, 42);
      playIlluminationSound();
    });
    const bothTargetsLit = gameState.collectorPositions.length === 2
      && illuminatedCollectors.size === 2;
    if (bothTargetsLit && !gameState.dualTargetBonusAwarded) {
      awardPoints("dualTarget", scoringRules.dualTargetBonus);
      gameState.dualTargetBonusAwarded = true;
      unlockAchievement("dual-target");
      spawnFeedbackParticles(width * 0.5, height * 0.65, "#fff3c2", 16, 68);
    }
    if (bothTargetsLit && !gameState.dualTargetsLit) {
      gameState.dualTargetCount += 1;
    }
    const dualTargetStateChanged = bothTargetsLit !== gameState.dualTargetsLit;
    gameState.dualTargetsLit = bothTargetsLit;
    if (delta > 0) {
      const seconds = delta / 1000;
      gameState.collectorPositions.forEach((collector, index) => {
        const rate = collector.illuminated ? 14 : -8;
        collector.energy = Math.max(0, Math.min(100, collector.energy + rate * seconds));
        if (collector.illuminated) {
          gameState.illuminationPointRemainders[index] += delta;
          const wholeSeconds = Math.floor(gameState.illuminationPointRemainders[index] / 1000);
          if (wholeSeconds > 0) {
            awardPoints(
              "illumination",
              wholeSeconds * scoringRules.illuminationPointsPerCollectorSecond,
            );
            gameState.illuminationPointRemainders[index] %= 1000;
          }
        }
      });
      if (illuminatedCollectors.size > 0) {
        gameState.illuminatedCollectorSeconds += seconds * illuminatedCollectors.size;
        unlockAchievement("first-light");
        if (gameState.illuminatedCollectorSeconds >= scoringRules.sustainedLightCollectorSeconds) {
          unlockAchievement("sustained-light");
        }
      }
    }
    if (gameState.illuminatedCollectors.join(",") !== previousIlluminated || dualTargetStateChanged) {
      updateOperatorStatus();
    }
    if (gameState.selectedTarget && gameState.selectedTarget.type === "mirror") {
      gameState.mirrorAngle = gameState.mirrors[gameState.selectedTarget.index].angle;
    }
  }

  function updateEnergyManagement(delta) {
    if (delta <= 0 || gameState.isPaused || gameState.gameOver) {
      gameState.energyGeneration = 0;
      gameState.energyConsumption = 0;
      updateEnergyDisplay();
      return;
    }

    const wasStalled = gameState.mechanicalStalled;
    const seconds = delta / 1000;
    const collectorOutput = gameState.collectorPositions.reduce((output, collector) => {
      if (!collector.visible || !collector.illuminated) return output;
      return output + Math.max(1.5, collector.energy / 100 * 5.5);
    }, 0);
    const activeGears = gameState.componentStates.gears.filter(Boolean).length;
    const activeMechanisms = gameState.mechanismActive.filter(Boolean).length;
    const load = 1.5 + activeGears * 0.45 + activeMechanisms * 0.35;
    const hasWind = gameState.windStrength >= 3.5;
    const hasCrankPower = gameState.crankMomentum >= 5;
    const isOperating = !gameState.mechanicalStalled
      && gameState.energyReserve > 0.5
      && (hasWind || hasCrankPower);

    gameState.energyGeneration = collectorOutput + (hasWind ? gameState.mechanicalPower * 0.6 : 0);
    gameState.energyConsumption = isOperating
      ? load * (0.7 + 0.3 * gameState.mechanicalPower)
      : 0;
    if (seconds > 0) {
      gameState.energyReserve = Math.max(0, Math.min(
        gameState.energyCapacity,
        gameState.energyReserve
          + (gameState.energyGeneration - gameState.energyConsumption) * seconds,
      ));
    }

    const canRecover = gameState.energyReserve >= 10
      && (gameState.windStrength >= 6 || gameState.crankMomentum >= 15);
    if (gameState.mechanicalStalled) {
      if (canRecover) {
        gameState.mechanicalStalled = false;
        gameState.stallReason = null;
      }
    } else if (gameState.energyReserve <= 0.5) {
      gameState.mechanicalStalled = true;
      gameState.stallReason = "energy";
    } else if (!hasWind && !hasCrankPower) {
      gameState.mechanicalStalled = true;
      gameState.stallReason = "wind";
    }

    if (gameState.mechanicalStalled && gameState.energyReserve <= 0.5) {
      gameState.stallReason = "energy";
    } else if (gameState.mechanicalStalled && !hasWind && !hasCrankPower) {
      gameState.stallReason = "wind";
    }
    if (!wasStalled && gameState.mechanicalStalled) gameState.mechanicalStallCount += 1;

    const stalled = gameState.componentStates.stalled;
    stalled.turbines = gameState.windStrength < 3.5;
    stalled.gears = gameState.mechanicalStalled;
    stalled.mechanisms = gameState.mechanicalStalled;
    stalled.platforms = gameState.mechanicalStalled;
    stalled.collectors = gameState.mechanicalStalled;
    gameState.energyStatus = gameState.mechanicalStalled
      ? "stalled"
      : gameState.energyReserve <= 20
        ? "low"
        : gameState.energyGeneration > gameState.energyConsumption
          ? "charging"
          : "stable";
    updateEnergyDisplay();
  }

  function updateEnergyDisplay() {
    const reserve = Math.round(gameState.energyReserve);
    if (energyValue && energyValue.textContent !== `${reserve}%`) {
      energyValue.textContent = `${reserve}%`;
    }
    if (energyMeter) {
      if (energyMeter.value !== gameState.energyReserve) energyMeter.value = gameState.energyReserve;
      if (energyMeter.getAttribute("aria-valuenow") !== String(reserve)) {
        energyMeter.setAttribute("aria-valuenow", String(reserve));
      }
    }
    if (energyDrawLabel) {
      const draw = `${gameState.energyConsumption.toFixed(1)} units/s`;
      if (energyDrawLabel.textContent !== draw) energyDrawLabel.textContent = draw;
    }
    gameState.collectorPositions.forEach((collector, index) => {
      const meter = collectorEnergyMeters[index];
      const label = collectorEnergyLabels[index];
      const value = Math.round(collector.energy);
      if (meter && meter.value !== collector.energy) meter.value = collector.energy;
      if (meter && meter.getAttribute("aria-valuenow") !== String(value)) {
        meter.setAttribute("aria-valuenow", String(value));
      }
      if (label && label.textContent !== `${value}%`) label.textContent = `${value}%`;
    });

    if (energyMonitor) {
      energyMonitor.classList.toggle("is-stalled", gameState.mechanicalStalled);
      energyMonitor.classList.toggle("is-low", gameState.energyStatus === "low");
      energyMonitor.classList.toggle("is-charging", gameState.energyStatus === "charging");
    }
    if (!energyStatusLabel) return;
    const hasIlluminatedCollector = gameState.collectorPositions.some(
      (collector) => collector.visible && collector.illuminated,
    );
    const message = gameState.mechanicalStalled
      ? gameState.stallReason === "energy"
        ? "STALLED · Illuminate a collector or turn the crank to recover."
        : "STALLED · Increase wind or turn the crank to restart."
      : gameState.energyStatus === "low"
        ? "LOW ENERGY · Keep collectors illuminated or crank to recharge."
        : gameState.energyStatus === "charging"
          ? hasIlluminatedCollector
            ? "CHARGING · Collector light is replenishing the reserve."
            : "CHARGING · Wind power is replenishing the reserve."
          : "SYSTEMS RUNNING · Collector charge falls without light.";
    if (energyStatusLabel.textContent !== message) energyStatusLabel.textContent = message;
  }

  function drawSky() {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#dcebed");
    sky.addColorStop(0.52, "#eef2e8");
    sky.addColorStop(1, "#e1eadc");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = `rgba(37, 49, 68, ${(1 - gameState.daylight) * 0.25})`;
    ctx.fillRect(0, 0, width, height * 0.76);

    const sun = sprites.sun;
    if (sun.visible) {
      const sunX = width * sun.x;
      const sunY = height * sun.y;
      const sunRadius = Math.max(19, height * 0.034);
      const pulse = 1 + sun.frame * 0.015;
      const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.min(width, height) * 0.29);
      glow.addColorStop(0, `rgba(255, 241, 197, ${0.49 * gameState.daylight})`);
      glow.addColorStop(1, "rgba(255, 241, 197, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height * 0.7);
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(sun.frame * Math.PI / 8);
      ctx.strokeStyle = `rgba(244, 211, 140, ${0.42 * gameState.daylight})`;
      ctx.lineWidth = 2;
      for (let ray = 0; ray < 8; ray++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, sunRadius * pulse + 4);
        ctx.lineTo(0, sunRadius * pulse + 9);
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius * pulse, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 239, 191, ${0.58 * gameState.daylight})`;
      ctx.fill();
    }

    drawCloud(width * 0.67 + Math.sin(elapsed * 0.018) * 13, height * 0.16, 0.8, 0.39);
    drawCloud(width * 0.9 - Math.sin(elapsed * 0.012) * 10, height * 0.35, 0.62, 0.32);
    drawCloud(width * 0.46 + Math.sin(elapsed * 0.014) * 8, height * 0.28, 0.54, 0.25);
  }

  function drawWorkshop() {
    path([
      [0, height * 0.63], [width * 0.14, height * 0.58], [width * 0.27, height * 0.64],
      [width * 0.42, height * 0.55], [width * 0.59, height * 0.62], [width * 0.77, height * 0.54],
      [width, height * 0.6], [width, height], [0, height],
    ], "#c2d0bd");

    const wallTop = height * 0.59;
    const roofTop = height * 0.50;
    const wallBottom = height * 0.83;
    const building = ctx.createLinearGradient(0, wallTop, 0, wallBottom);
    building.addColorStop(0, "#b8c5b4");
    building.addColorStop(1, "#91aa99");
    path([
      [0, wallTop + 16], [width * 0.14, roofTop], [width * 0.25, wallTop + 16],
      [width * 0.25, wallTop + 3], [width * 0.39, roofTop - 8], [width * 0.53, wallTop + 3],
      [width * 0.53, wallTop + 18], [width * 0.68, roofTop - 3], [width * 0.83, wallTop + 18],
      [width, wallTop + 7], [width, wallBottom], [0, wallBottom],
    ], building);

    ctx.strokeStyle = "rgba(77, 104, 91, .23)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, wallTop + 16);
    ctx.lineTo(width, wallTop + 16);
    ctx.moveTo(width * 0.25, wallTop + 16);
    ctx.lineTo(width * 0.25, wallBottom);
    ctx.moveTo(width * 0.53, wallTop + 18);
    ctx.lineTo(width * 0.53, wallBottom);
    ctx.moveTo(width * 0.83, wallTop + 18);
    ctx.lineTo(width * 0.83, wallBottom);
    ctx.stroke();

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 11; col++) {
        const x = width * (0.035 + col * 0.091);
        const y = height * (0.64 + row * 0.105);
        if (x > width * 0.42 && x < width * 0.61 && row === 1) continue;
        ctx.fillStyle = row ? "rgba(220, 228, 202, .72)" : "rgba(225, 233, 208, .76)";
        ctx.fillRect(x, y, Math.max(12, width * 0.031), height * 0.045);
        ctx.fillStyle = "rgba(87, 116, 105, .2)";
        ctx.fillRect(x, y + height * 0.043, Math.max(12, width * 0.031), height * 0.004);
      }
    }

    const doorX = width * 0.425;
    const doorY = height * 0.665;
    const doorWidth = width * 0.165;
    const doorHeight = height * 0.17;
    ctx.fillStyle = "#778f84";
    ctx.fillRect(doorX, doorY, doorWidth, doorHeight);
    ctx.fillStyle = "rgba(219, 225, 200, .55)";
    for (let slat = 0; slat < 6; slat++) {
      ctx.fillRect(doorX + 4, doorY + 5 + slat * doorHeight / 7, doorWidth - 8, 2);
    }

    ctx.fillStyle = "#8b9e8d";
    ctx.fillRect(width * 0.75, height * 0.40, width * 0.035, height * 0.15);
    ctx.fillRect(width * 0.74, height * 0.395, width * 0.055, height * 0.015);
    ctx.fillStyle = "rgba(247, 241, 218, .35)";
    ctx.beginPath();
    ctx.arc(width * 0.75, height * 0.38, Math.max(7, width * 0.009), 0, Math.PI * 2);
    ctx.fill();

    const floor = ctx.createLinearGradient(0, wallBottom, 0, height);
    floor.addColorStop(0, "#8eaa8d");
    floor.addColorStop(1, "#718f78");
    ctx.fillStyle = floor;
    ctx.fillRect(0, wallBottom, width, height - wallBottom);

    ctx.strokeStyle = "rgba(239, 235, 207, .35)";
    ctx.lineWidth = 1;
    for (let seam = 0; seam < 7; seam++) {
      const x = width * (0.28 + seam * 0.07);
      ctx.beginPath();
      ctx.moveTo(x, wallBottom);
      ctx.lineTo(x + (x - width * 0.52) * 0.42, height);
      ctx.stroke();
    }
  }

  function drawWind() {
    if (gameState.windStrength < 2) return;
    ctx.save();
    const gustIntensity = gameState.windEvent === "gust" ? gameState.windEventIntensity : 0;
    ctx.lineWidth = 1 + gustIntensity * 0.6;
    const direction = gameState.windDirection;
    for (const particle of particles) {
      const speed = 16 + gameState.windStrength * 2.8;
      const travel = elapsed * speed / 1000;
      const sway = Math.sin(elapsed * 0.0007 + particle.phase) * 8;
      const x = ((particle.x + direction.x * travel - direction.y * sway) % width + width) % width;
      const y = ((particle.y + direction.y * travel + direction.x * sway) % height + height) % height;
      const alpha = 0.12 + Math.min(gameState.windStrength / 90, 0.13) + gustIntensity * 0.08;
      const length = particle.length * (1 + gustIntensity * 0.9);
      ctx.strokeStyle = `rgba(255,255,245,${alpha})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + direction.x * length * 0.45 - direction.y * 2,
        y + direction.y * length * 0.45 + direction.x * 2,
        x + direction.x * length,
        y + direction.y * length,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLightBeams() {
    gameState.lightBeams.forEach((beam) => {
      const alpha = Math.min(1, 0.18 + beam.intensity * 0.62);
      ctx.save();
      const incoming = ctx.createLinearGradient(beam.sourceX, beam.sourceY, beam.mirrorX, beam.mirrorY);
      incoming.addColorStop(0, `rgba(255, 238, 177, ${alpha * 0.12})`);
      incoming.addColorStop(1, `rgba(255, 238, 177, ${alpha * 0.65})`);
      ctx.strokeStyle = incoming;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(beam.sourceX, beam.sourceY);
      ctx.lineTo(beam.incomingEndX, beam.incomingEndY);
      ctx.stroke();

      if (beam.reflectedVisible) {
        const reflected = ctx.createLinearGradient(beam.mirrorX, beam.mirrorY, beam.endX, beam.endY);
        reflected.addColorStop(0, `rgba(255, 235, 163, ${alpha})`);
        reflected.addColorStop(1, "rgba(255, 235, 163, 0)");
        ctx.strokeStyle = reflected;
        ctx.lineWidth = beam.illuminated ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(beam.mirrorX, beam.mirrorY);
        ctx.lineTo(beam.endX, beam.endY);
        ctx.stroke();
      }

      if (beam.illuminated) {
          const mirrorGlow = ctx.createRadialGradient(
            beam.mirrorX, beam.mirrorY, 1,
            beam.mirrorX, beam.mirrorY, 22,
          );
          mirrorGlow.addColorStop(0, `rgba(255, 248, 208, ${alpha * 0.72})`);
          mirrorGlow.addColorStop(1, "rgba(255, 235, 163, 0)");
          ctx.fillStyle = mirrorGlow;
          ctx.beginPath();
          ctx.arc(beam.mirrorX, beam.mirrorY, 22, 0, Math.PI * 2);
          ctx.fill();

        const glow = ctx.createRadialGradient(
          beam.collectorX, beam.collectorY, 2,
          beam.collectorX, beam.collectorY, 24,
        );
        glow.addColorStop(0, `rgba(255, 247, 203, ${alpha * 0.8})`);
        glow.addColorStop(1, "rgba(255, 235, 163, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(beam.collectorX, beam.collectorY, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawSculpture(item, index) {
    const baseX = width * item.x;
    const groundY = height * item.y;
    const scale = Math.min(width / 900, height / 620) * item.size;
    const rotation = item.rotation;
    const sway = Math.sin(item.rotation + index * 2) * gameState.mechanicalPower * 0.06;
    const stemHeight = 155 * scale;

    ctx.save();
    ctx.translate(baseX, groundY);

    ctx.fillStyle = "rgba(49, 87, 67, .13)";
    ctx.beginPath();
    ctx.ellipse(0, 5 * scale, 34 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#5f7c68";
    ctx.lineWidth = 3.3 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8 * scale, -stemHeight * 0.53, sway * 20 * scale, -stemHeight);
    ctx.stroke();
    ctx.fillStyle = "#d9e1c4";
    ctx.beginPath();
    ctx.ellipse(-6 * scale, -stemHeight * 0.5, 6 * scale, 13 * scale, -0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(sway * 20 * scale, -stemHeight);
    ctx.rotate(rotation);
    ctx.globalAlpha = 0.94 + Math.sin(item.frame * Math.PI / 4) * 0.06;
    if (gameState.selectedTarget
      && gameState.selectedTarget.type === "sculpture"
      && gameState.selectedTarget.index === index) {
      ctx.beginPath();
      ctx.arc(0, 0, 42 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(169, 132, 71, .8)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (item.kind === "pinwheel") {
      for (let blade = 0; blade < 5; blade++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(9 * scale, -12 * scale, 2 * scale, -47 * scale);
        ctx.quadraticCurveTo(-9 * scale, -40 * scale, 0, 0);
        ctx.fillStyle = blade % 2 ? item.accent : item.color;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 5 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "#f3e7c7";
      ctx.fill();
    } else if (item.kind === "petal") {
      for (let petal = 0; petal < 7; petal++) {
        ctx.rotate((Math.PI * 2) / 7);
        ctx.beginPath();
        ctx.ellipse(0, -22 * scale, 8 * scale, 23 * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = petal % 2 ? item.accent : item.color;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 8 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "#edcf8e";
      ctx.fill();
    } else {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 3 * scale;
      for (let ring = 0; ring < 3; ring++) {
        ctx.save();
        ctx.rotate((ring * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 12 * scale, 32 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 5 * scale, 0, Math.PI * 2);
      ctx.fillStyle = item.accent;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlowers() {
    ctx.save();
    for (let i = 0; i < 52; i++) {
      const x = ((i * 97.31) % width);
      const y = height * (0.75 + ((i * 0.137) % 0.23));
      const size = 1 + (i % 3) * 0.55;
      ctx.globalAlpha = 0.27 + (i % 4) * 0.08;
      ctx.fillStyle = i % 3 === 0 ? "#f5e6bf" : i % 3 === 1 ? "#e5d7c5" : "#f4f1d9";
      ctx.beginPath();
      ctx.arc(x + Math.sin(elapsed * 0.001 + i) * (1 + gameState.windStrength * 0.08), y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMirrors() {
    gameState.mirrors.forEach((mirror, index) => {
      if (!mirror.visible) return;
      const x = width * mirror.x;
      const baseY = height * mirror.y;
      const angle = mirror.angle * Math.PI / 180;
      const selected = gameState.selectedTarget
        && gameState.selectedTarget.type === "mirror"
        && gameState.selectedTarget.index === index;

      ctx.save();
      ctx.translate(x, baseY);
      ctx.strokeStyle = "#687f72";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -31);
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
      ctx.translate(0, -34);
      ctx.rotate(angle);
      ctx.fillStyle = selected ? "#f5d894" : "#b9d6d2";
      ctx.strokeStyle = selected ? "#a98447" : "#6e9992";
      ctx.lineWidth = 2;
      ctx.fillRect(-17, -6, 34, 12);
      ctx.strokeRect(-17, -6, 34, 12);
      ctx.strokeStyle = "rgba(255, 255, 245, .8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-11 + mirror.frame * 5, -3);
      ctx.lineTo(-7 + mirror.frame * 5, 3);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawWindTurbine(turbine) {
    if (!turbine.visible) return;
    const x = width * turbine.x;
    const baseY = height * turbine.y;
    const radius = Math.max(12, Math.min(width, height) * 0.025);
    const hubY = baseY - radius * 1.55;

    ctx.save();
    ctx.strokeStyle = "#718a79";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, hubY);
    ctx.moveTo(x - 7, baseY);
    ctx.lineTo(x + 7, baseY);
    ctx.stroke();
    ctx.translate(x, hubY);
    ctx.rotate(turbine.rotation);
    ctx.fillStyle = "#dce8d9";
    ctx.strokeStyle = "#718a79";
    ctx.lineWidth = 1.5;
    for (let blade = 0; blade < 3; blade++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3, -radius * 0.48, 1, -radius);
      ctx.quadraticCurveTo(-3, -radius * 0.78, 0, 0);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#d6b77c";
    ctx.fill();
    ctx.restore();
  }

  function drawObstacleTracks() {
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(73, 99, 78, .28)";
    sprites.obstacles.forEach((obstacle) => {
      if (obstacle.kind !== "barrier" || !obstacle.visible) return;
      const y = height * obstacle.y;
      ctx.beginPath();
      ctx.moveTo(width * obstacle.minX, y);
      ctx.lineTo(width * obstacle.maxX, y);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawMechanicalObstacle(obstacle) {
    if (!obstacle.visible) return;
    const x = width * obstacle.x;
    const y = height * obstacle.y;

    ctx.save();
    ctx.translate(x, y);
    if (obstacle.kind === "gear") {
      const radius = obstacle.collisionRadius + 2;
      ctx.rotate(obstacle.rotation);
      ctx.beginPath();
      for (let point = 0; point < 24; point++) {
        const angle = point * Math.PI / 12;
        const pointRadius = point % 2 === 0 ? radius : radius * 0.78;
        const pointX = Math.cos(angle) * pointRadius;
        const pointY = Math.sin(angle) * pointRadius;
        if (point === 0) ctx.moveTo(pointX, pointY);
        else ctx.lineTo(pointX, pointY);
      }
      ctx.closePath();
      ctx.fillStyle = obstacle.frame % 2 ? "#aebca8" : "#c0c9b4";
      ctx.strokeStyle = "#5e7668";
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = "#edf0df";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#627b6b";
      ctx.fill();
    } else {
      const barWidth = obstacle.collisionRect.width;
      const barHeight = obstacle.collisionRect.height;
      ctx.fillStyle = "#728b7d";
      ctx.fillRect(-barWidth / 2, -barHeight / 2, barWidth, barHeight);
      ctx.strokeStyle = "#4e6b60";
      ctx.lineWidth = 1;
      ctx.strokeRect(-barWidth / 2, -barHeight / 2, barWidth, barHeight);
      ctx.fillStyle = "#e2d4a9";
      ctx.fillRect(-barWidth * 0.28, -barHeight / 2, 3, barHeight);
      ctx.fillRect(barWidth * 0.18, -barHeight / 2, 3, barHeight);
      ctx.fillStyle = "#dce6d5";
      ctx.beginPath();
      ctx.arc(-barWidth / 2 + 3, 0, 1.2, 0, Math.PI * 2);
      ctx.arc(barWidth / 2 - 3, 0, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMechanicalPlatform(platform, index) {
    if (!platform.visible) return;
    const x = width * platform.x;
    const y = height * platform.y;
    const selected = gameState.selectedTarget
      && gameState.selectedTarget.type === "platform"
      && gameState.selectedTarget.index === index;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(platform.angle * Math.PI / 180);
    ctx.fillStyle = selected ? "#e6ce91" : "#b9c9b0";
    ctx.strokeStyle = selected ? "#986f42" : "#627b6b";
    ctx.lineWidth = 2;
    ctx.fillRect(-21, -6, 42, 12);
    ctx.strokeRect(-21, -6, 42, 12);
    ctx.fillStyle = "#748d7a";
    ctx.fillRect(-4, -10, 8, 20);
    ctx.beginPath();
    ctx.arc(-16, 0, 2, 0, Math.PI * 2);
    ctx.arc(16, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMechanicalSwitch(control, index) {
    if (!control.visible) return;
    const x = width * control.x;
    const y = height * control.y;
    const selected = gameState.selectedTarget
      && gameState.selectedTarget.type === "switch"
      && gameState.selectedTarget.index === index;

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = selected ? "#f0d99c" : "#d4d8c2";
    ctx.strokeStyle = selected ? "#986f42" : "#657b6a";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-7, -9, 14, 18);
    ctx.strokeRect(-7, -9, 14, 18);
    ctx.fillStyle = control.active ? "#829c77" : "#a9826b";
    ctx.beginPath();
    ctx.arc(0, -5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#53695c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(control.active ? 3 : -3, control.active ? -1 : 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawGear(gear) {
    if (!gear.visible) return;
    ctx.save();
    ctx.translate(width * gear.x, height * gear.y);
    ctx.rotate(gear.rotation);
    ctx.strokeStyle = gameState.componentStates.gears[sprites.gears.indexOf(gear)]
      ? "#d39a55"
      : "rgba(95, 119, 101, .62)";
    ctx.lineWidth = 2;
    for (let tooth = 0; tooth < 12; tooth++) {
      ctx.save();
      ctx.rotate(tooth * Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, -26);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawMechanicalLinkages() {
    const gear = sprites.gears[0];
    const collector = sprites.collectors[0];
    const crank = sprites.crank;
    if (!gear.visible || !collector.visible || !crank.visible) return;

    ctx.save();
    ctx.strokeStyle = "rgba(82, 104, 87, .48)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(width * gear.x + 22, height * gear.y);
    ctx.lineTo(width * crank.x - 12, height * crank.y);
    ctx.moveTo(width * gear.x, height * gear.y + 22);
    ctx.lineTo(width * collector.x, height * collector.y - collector.collisionRadius);
    ctx.stroke();
    ctx.restore();
  }

  function drawCrank() {
    const crank = sprites.crank;
    if (!crank.visible) return;
    const x = width * crank.x;
    const y = height * crank.y;

    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "#718a79";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(crank.rotation);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -23, 4, 0, Math.PI * 2);
    ctx.fillStyle = gameState.componentStates.crankActive ? "#f5d894" : "#b9d6d2";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#6e8d7b";
    ctx.fill();
    ctx.restore();
  }

  function drawCollectors() {
    sprites.collectors.forEach((collector) => {
      if (!collector.visible) return;
      const position = getCollectorPosition(collector);
      const x = position.x;
      const y = position.y;
      const pulse = 1 + collector.frame * 0.035;
      ctx.save();
      ctx.strokeStyle = collector.illuminated ? "#fff0a8" : "rgba(238, 224, 172, .74)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 7 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = collector.illuminated ? "#fff4c4" : "rgba(247, 232, 182, .72)";
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(53, 70, 61, .24)";
      ctx.fillRect(x - 13, y + 11, 26, 3);
      ctx.fillStyle = collector.illuminated ? "#fff0a8" : "#c5cfad";
      ctx.fillRect(x - 13, y + 11, 26 * collector.energy / 100, 3);
      ctx.restore();
    });
  }

  function drawCollectorTracks() {
    sprites.collectors.forEach((collector) => {
      if (!collector.visible || !collector.track) return;
      const { axis, min, max, fixed } = collector.track;
      const startX = width * (axis === "horizontal" ? min : fixed);
      const startY = height * (axis === "vertical" ? min : fixed);
      const endX = width * (axis === "horizontal" ? max : fixed);
      const endY = height * (axis === "vertical" ? max : fixed);

      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(85, 111, 98, .28)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, .48)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.fillStyle = "rgba(85, 111, 98, .42)";
      [startX, endX].forEach((x, index) => {
        const y = index === 0 ? startY : endY;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    });
  }

  function drawOperator() {
    const operator = gameState.operator;
    if (!operator.visible) return;
    const x = width * operator.x;
    const y = height * operator.y;
    const selected = gameState.selectedTarget;

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(42, 70, 57, .2)";
    ctx.beginPath();
    ctx.ellipse(0, 11, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4d736a";
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = "#46635c";
    ctx.lineWidth = 2;
    const stride = Math.sin(operator.frame * Math.PI / 2) * 3;
    ctx.beginPath();
    ctx.moveTo(-4, 7);
    ctx.lineTo(-5 - stride, 12);
    ctx.moveTo(4, 7);
    ctx.lineTo(5 + stride, 12);
    ctx.stroke();
    ctx.fillStyle = "#d7b87d";
    ctx.beginPath();
    ctx.arc(0, -13, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#46635c";
    ctx.fillRect(-8, -20, 16, 3);
    ctx.fillRect(-5, -24, 10, 5);
    ctx.fillStyle = "#e7eee0";
    ctx.fillRect(-2, -15, 2, 2);
    ctx.restore();

    if (selected) {
      const target = getTargetSprite(selected.type, selected.index);
      if (!target) return;
      const targetX = width * target.x;
      const targetOffset = selected.type === "mirror" ? 0.055 : selected.type === "sculpture" ? 0.2 : 0;
      const targetY = height * (target.y - targetOffset);
      ctx.save();
      ctx.strokeStyle = "rgba(82, 117, 101, .75)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, y - 25);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
      ctx.restore();
    }
  }

  function getCollisionShape(sprite, x = sprite.x, y = sprite.y, angle = sprite.angle) {
    const centerX = x * width;
    const centerY = y * height;
    if (sprite.collisionRect) {
      const { width: boxWidth, height: boxHeight, offsetX = 0, offsetY = 0 } = sprite.collisionRect;
      const rotation = Number.isFinite(angle) ? angle * Math.PI / 180 : 0;
      return {
        type: "rectangle",
        x: centerX + offsetX,
        y: centerY + offsetY,
        halfWidth: boxWidth / 2,
        halfHeight: boxHeight / 2,
        angle: rotation,
      };
    }
    if (Number.isFinite(sprite.collisionRadius)) {
      return {
        type: "circle",
        x: centerX + (sprite.collisionOffsetX || 0),
        y: centerY + (sprite.collisionOffsetY || 0),
        radius: sprite.collisionRadius,
      };
    }
    return null;
  }

  function getShapeBounds(shape, x, y) {
    if (!shape) return { left: x * width, right: x * width, top: y * height, bottom: y * height };
    if (shape.type === "rectangle") {
      const halfBoundsWidth = shape.halfWidth * Math.abs(Math.cos(shape.angle))
        + shape.halfHeight * Math.abs(Math.sin(shape.angle));
      const halfBoundsHeight = shape.halfWidth * Math.abs(Math.sin(shape.angle))
        + shape.halfHeight * Math.abs(Math.cos(shape.angle));
      return {
        left: shape.x - halfBoundsWidth,
        right: shape.x + halfBoundsWidth,
        top: shape.y - halfBoundsHeight,
        bottom: shape.y + halfBoundsHeight,
      };
    }
    return {
      left: shape.x - shape.radius,
      right: shape.x + shape.radius,
      top: shape.y - shape.radius,
      bottom: shape.y + shape.radius,
    };
  }

  function rectanglesOverlap(first, second) {
    const firstCos = Math.cos(first.angle);
    const firstSin = Math.sin(first.angle);
    const secondCos = Math.cos(second.angle);
    const secondSin = Math.sin(second.angle);
    const centerX = second.x - first.x;
    const centerY = second.y - first.y;

    for (let index = 0; index < 4; index++) {
      const axisX = index < 2
        ? index === 0 ? firstCos : -firstSin
        : index === 2 ? secondCos : -secondSin;
      const axisY = index < 2
        ? index === 0 ? firstSin : firstCos
        : index === 2 ? secondSin : secondCos;
      const firstLocalX = firstCos * axisX + firstSin * axisY;
      const firstLocalY = -firstSin * axisX + firstCos * axisY;
      const secondLocalX = secondCos * axisX + secondSin * axisY;
      const secondLocalY = -secondSin * axisX + secondCos * axisY;
      const firstRadius = first.halfWidth * Math.abs(firstLocalX)
        + first.halfHeight * Math.abs(firstLocalY);
      const secondRadius = second.halfWidth * Math.abs(secondLocalX)
        + second.halfHeight * Math.abs(secondLocalY);
      if (Math.abs(centerX * axisX + centerY * axisY) >= firstRadius + secondRadius) return false;
    }
    return true;
  }

  function circleRectangleOverlap(circle, rectangle) {
    const dx = circle.x - rectangle.x;
    const dy = circle.y - rectangle.y;
    const localX = dx * Math.cos(rectangle.angle) + dy * Math.sin(rectangle.angle);
    const localY = -dx * Math.sin(rectangle.angle) + dy * Math.cos(rectangle.angle);
    const nearestX = Math.max(-rectangle.halfWidth, Math.min(localX, rectangle.halfWidth));
    const nearestY = Math.max(-rectangle.halfHeight, Math.min(localY, rectangle.halfHeight));
    const localDeltaX = localX - nearestX;
    const localDeltaY = localY - nearestY;
    return localDeltaX * localDeltaX + localDeltaY * localDeltaY < circle.radius * circle.radius;
  }

  function collisionShapesOverlap(first, second) {
    if (!first || !second) return false;
    if (first.type === "rectangle" && second.type === "rectangle") {
      return rectanglesOverlap(first, second);
    }
    if (first.type === "circle" && second.type === "circle") {
      const dx = first.x - second.x;
      const dy = first.y - second.y;
      const combinedRadius = first.radius + second.radius;
      return dx * dx + dy * dy < combinedRadius * combinedRadius;
    }
    return first.type === "circle"
      ? circleRectangleOverlap(first, second)
      : circleRectangleOverlap(second, first);
  }

  function findFirstObstacleOnSegment(x1, y1, x2, y2) {
    const deltaX = x2 - x1;
    const deltaY = y2 - y1;
    const length = Math.hypot(deltaX, deltaY);
    if (length <= 0) return null;

    const segment = {
      type: "rectangle",
      x: (x1 + x2) / 2,
      y: (y1 + y2) / 2,
      halfWidth: length / 2,
      halfHeight: 1.5,
      angle: Math.atan2(deltaY, deltaX),
    };
    let firstHit = null;
    sprites.obstacles.forEach((obstacle) => {
      if (!obstacle.visible) return;
      const shape = getCollisionShape(obstacle);
      if (!collisionShapesOverlap(segment, shape)) return;

      const centerX = shape.x;
      const centerY = shape.y;
      const distance = Math.max(0, Math.min(length,
        ((centerX - x1) * deltaX + (centerY - y1) * deltaY) / length));
      if (!firstHit || distance < firstHit.distance) {
        firstHit = {
          distance,
          x: x1 + deltaX / length * distance,
          y: y1 + deltaY / length * distance,
        };
      }
    });
    return firstHit;
  }

  function canPlaceSpriteAt(sprite, x, y, angle) {
    const shape = getCollisionShape(sprite, x, y, angle);
    const bounds = getShapeBounds(shape, x, y);
    if (bounds.left < 0 || bounds.top < 0 || bounds.right > width || bounds.bottom > height) return false;
    for (const other of collisionSprites) {
      if (other === sprite || !other.visible) continue;
      if (collisionShapesOverlap(shape, getCollisionShape(other))) return false;
    }
    return true;
  }

  function canEnableObstacleGroup(group) {
    const candidates = sprites.obstacles.filter((obstacle) => obstacle.group === group && !obstacle.visible);
    const existing = collisionSprites.filter((sprite) => sprite.visible && !candidates.includes(sprite));
    const enabledShapes = [];

    for (const obstacle of candidates) {
      const shape = getCollisionShape(obstacle);
      const bounds = getShapeBounds(shape, obstacle.x, obstacle.y);
      if (bounds.left < 0 || bounds.top < 0 || bounds.right > width || bounds.bottom > height) return false;
      if (existing.some((sprite) => collisionShapesOverlap(shape, getCollisionShape(sprite)))) return false;
      if (enabledShapes.some((enabledShape) => collisionShapesOverlap(shape, enabledShape))) return false;
      enabledShapes.push(shape);
    }
    return true;
  }

  function approach(current, target, amount) {
    if (current < target) return Math.min(current + amount, target);
    return Math.max(current - amount, target);
  }

  function updateOperator(delta) {
    if (gameState.isPaused || gameState.gameOver) return;

    const operator = gameState.operator;
    const horizontal = Number(keysDown.has("ArrowRight")) - Number(keysDown.has("ArrowLeft"));
    const vertical = Number(keysDown.has("ArrowDown")) - Number(keysDown.has("ArrowUp"));
    let directionX = horizontal;
    let directionY = vertical;

    if (horizontal || vertical) {
      operator.target = null;
    } else if (operator.target) {
      directionX = (operator.target.x - operator.x) * width;
      directionY = (operator.target.y - operator.y) * height;
      if (Math.hypot(directionX, directionY) < 5) {
        operator.target = null;
        directionX = 0;
        directionY = 0;
      }
    }

    const magnitude = Math.hypot(directionX, directionY);
    if (magnitude) {
      directionX /= magnitude;
      directionY /= magnitude;
    }
    const targetVx = directionX * operatorSpeed;
    const targetVy = directionY * operatorSpeed;
    const acceleration = 900 * delta / 1000;
    operator.vx = approach(operator.vx, targetVx, acceleration);
    operator.vy = approach(operator.vy, targetVy, acceleration);

    const proposedX = operator.x + operator.vx * delta / 1000 / width;
    const proposedY = operator.y + operator.vy * delta / 1000 / height;
    const nextX = Math.max(0.04, Math.min(0.96, proposedX));
    const nextY = Math.max(0.08, Math.min(0.96, proposedY));
    const blockedX = !canPlaceSpriteAt(operator, nextX, operator.y);
    const resolvedX = blockedX ? operator.x : nextX;
    const blockedY = !canPlaceSpriteAt(operator, resolvedX, nextY);

    if (!blockedX) operator.x = nextX;
    if (blockedX || nextX !== proposedX) operator.vx = 0;
    if (!blockedY) operator.y = nextY;
    if (blockedY || nextY !== proposedY) operator.vy = 0;
    applyGravityToOperator(delta);
  }

  function applyGravityToOperator(delta) {
    const operator = gameState.operator;
    const seconds = delta / 1000;
    const drag = Math.pow(operator.gravityFriction, seconds);
    const acceleration = gameState.gravityAcceleration * seconds;
    operator.gravityVx = Math.max(-180, Math.min(180,
      (operator.gravityVx + gameState.gravityDirection.x * acceleration) * drag));
    operator.gravityVy = Math.max(-180, Math.min(180,
      (operator.gravityVy + gameState.gravityDirection.y * acceleration) * drag));

    const proposedX = operator.x + operator.gravityVx * seconds / width;
    const nextX = Math.max(0.04, Math.min(0.96, proposedX));
    if (canPlaceSpriteAt(operator, nextX, operator.y)) operator.x = nextX;
    else operator.gravityVx = 0;
    if (nextX !== proposedX) operator.gravityVx = 0;

    const proposedY = operator.y + operator.gravityVy * seconds / height;
    const nextY = Math.max(0.08, Math.min(0.96, proposedY));
    if (canPlaceSpriteAt(operator, operator.x, nextY)) operator.y = nextY;
    else operator.gravityVy = 0;
    if (nextY !== proposedY) operator.gravityVy = 0;
  }

  function selectTarget(type, index) {
    gameState.selectedTarget = { type, index };
    const target = getTargetSprite(type, index);
    if (!target) return;
    const offset = gameState.operator.x < target.x ? -0.07 : 0.07;
    gameState.operator.target = {
      x: Math.max(0.04, Math.min(0.96, target.x + offset)),
      y: Math.max(0.08, Math.min(0.96, target.y + 0.09)),
    };
    if (type === "mirror") gameState.mirrorAngle = target.angle;
    updateOperatorStatus();
  }

  function getTargetSprite(type, index) {
    const groups = {
      mirror: sprites.mirrors,
      sculpture: sprites.mechanisms,
      switch: sprites.switches,
      platform: sprites.platforms,
      gear: sprites.gears,
      crank: [sprites.crank],
    };
    return groups[type] && groups[type][index];
  }

  function awardPoints(category, points) {
    if (gameState.scoringFinalized) return;
    if (!Object.prototype.hasOwnProperty.call(gameState.scoreBreakdown, category)) {
      throw new RangeError(`Unknown score category: ${category}.`);
    }
    if (!Number.isFinite(points) || points < 0) {
      throw new RangeError("Score awards must be a non-negative finite number.");
    }
    const awardedPoints = Math.floor(points);
    if (awardedPoints === 0) return;
    gameState.score += awardedPoints;
    gameState.scoreBreakdown[category] += awardedPoints;
    updateScoreDisplay();
    updateOperatorStatus();
  }

  function unlockAchievement(id) {
    if (gameState.scoringFinalized) return;
    const achievement = gameState.achievements.find((entry) => entry.id === id);
    if (!achievement || achievement.unlocked) return;
    achievement.unlocked = true;
    awardPoints("achievementBonus", achievement.points);
    updateScoreDisplay();
  }

  function updateScoreDisplay() {
    if (scoreTotal) scoreTotal.textContent = gameState.score.toLocaleString();
    Object.keys(scoreBreakdownElements).forEach((category) => {
      const element = scoreBreakdownElements[category];
      if (element) element.textContent = gameState.scoreBreakdown[category].toLocaleString();
    });
    if (achievementCountLabel) {
      const unlockedCount = gameState.achievements.filter((achievement) => achievement.unlocked).length;
      achievementCountLabel.textContent = `${unlockedCount}/${gameState.achievements.length}`;
    }
    if (achievementList) {
      achievementList.querySelectorAll("li[data-achievement-id]").forEach((item) => {
        const achievement = gameState.achievements.find(
          (entry) => entry.id === item.dataset.achievementId,
        );
        if (!achievement) return;
        item.classList.toggle("is-unlocked", achievement.unlocked);
        item.setAttribute(
          "aria-label",
          `${achievement.name}: ${achievement.description} ${achievement.unlocked ? "Unlocked." : "Locked."}`,
        );
        const status = item.querySelector(".achievement-state");
        if (status) status.textContent = achievement.unlocked ? "UNLOCKED" : "LOCKED";
      });
    }
    if (scoreFinalLabel) {
      scoreFinalLabel.hidden = gameState.finalScore === null;
      if (gameState.finalScore !== null) {
        scoreFinalLabel.textContent = `FINAL SCORE · ${gameState.finalScore.toLocaleString()}`;
      }
    }
  }

  function finalizeScore(completedPuzzle) {
    if (gameState.scoringFinalized) return;
    if (completedPuzzle) {
      const remainingSeconds = Math.floor(Math.max(0, dayDuration * (1 - gameState.dayProgress)) / 1000);
      awardPoints("timeBonus", remainingSeconds * scoringRules.timeBonusPerRemainingSecond);
      const actionsSaved = Math.max(0, scoringRules.efficientActionPar - gameState.actionCount);
      awardPoints("efficiencyBonus", actionsSaved * scoringRules.efficientActionPointsPerActionSaved);
      if (gameState.actionCount <= scoringRules.efficientActionPar) {
        unlockAchievement("efficient-operator");
      }
      if (gameState.mechanicalStallCount === 0) unlockAchievement("no-stalls");
      unlockAchievement("puzzle-master");
    }
    gameState.finalScore = gameState.score;
    gameState.scoringFinalized = true;
    updateScoreDisplay();
  }

  function showGameEndScreen() {
    const victory = gameState.puzzleCompleted;
    gameEndEyebrow.textContent = victory ? "LEVEL 3 · SURVIVED" : "LEVEL 3 · CHALLENGE ENDED";
    gameEndTitle.textContent = victory ? "Sculptures synchronized!" : "The day has ended";
    gameEndMessage.textContent = victory
      ? "You balanced wind, gravity, stored energy, and reflected sunlight to keep both collectors charged."
      : "The daylight window closed before the sculpture garden was fully synchronized. Adjust your strategy and try again.";
    gameEndScore.textContent = `FINAL SCORE · ${gameState.finalScore.toLocaleString()}`;
    gameEndScreen.hidden = false;
    gameEndRestart.focus();
  }

  function updateOperatorStatus() {
    if (!operatorStatus) return;
    const selected = gameState.selectedTarget;
    const targetStatus = gameState.dualTargetsLit
      ? "dual target lit"
      : `targets ${gameState.illuminatedCollectors.length}/${gameState.collectorPositions.length} lit`;
    if (selected && selected.type === "mirror") {
      const mirror = gameState.mirrors[selected.index];
      const collectorIndex = Number.isInteger(mirror.collectorIndex) ? mirror.collectorIndex : selected.index;
      const collectorState = mirror.illuminated ? "beam aligned" : "beam unaligned";
      operatorStatus.textContent = `Mirror ${selected.index + 1} ${mirror.tracking ? "tracking" : "manual"} · Collector ${collectorIndex + 1} ${collectorState} · ${targetStatus} · Score ${gameState.score}`;
    } else if (selected && selected.type === "switch") {
      operatorStatus.textContent = `Switch ${selected.index + 1} ${gameState.switchStates[selected.index] ? "engaged" : "disengaged"} · Score ${gameState.score}`;
    } else if (selected && selected.type === "platform") {
      operatorStatus.textContent = `Platform ${Math.round(gameState.platformAngles[selected.index])}° · Score ${gameState.score}`;
    } else if (selected && selected.type === "gear") {
      operatorStatus.textContent = `Gear ${selected.index + 1} ${gameState.componentStates.gears[selected.index] ? "powered" : "idle"} · Score ${gameState.score}`;
    } else if (selected && selected.type === "crank") {
      operatorStatus.textContent = `Crank ${gameState.componentStates.crankActive ? "powered" : "idle"} · Momentum ${Math.round(gameState.crankMomentum)}% · Score ${gameState.score}`;
    } else if (selected) {
      operatorStatus.textContent = `Sculpture ${selected.index + 1} selected · ${gameState.mechanismActive[selected.index] ? "running" : "idle"} · Score ${gameState.score}`;
    } else {
      operatorStatus.textContent = `${gameState.dayPhase} · ${Math.round(gameState.daylight * 100)}% daylight · ${targetStatus} · Score ${gameState.score}`;
    }
  }

  const level3FinalObjectives = [
    {
      label: `East wind ${level3Difficulty.requiredWindBase}+ km/h`,
      isComplete: () => gameState.windBaseStrength >= level3Difficulty.requiredWindBase
        && gameState.windDirection.label === "E"
        && gameState.windStrength >= level3Difficulty.requiredLiveWind,
    },
    { label: "gravity pointing Right", isComplete: () => gameState.gravityDirectionIndex === 3 },
    {
      label: `energy reserve at ${level3Difficulty.requiredEnergy}%`,
      isComplete: () => !gameState.mechanicalStalled
        && gameState.energyReserve >= level3Difficulty.requiredEnergy,
    },
    {
      label: "all three mirrors tracking and reflecting",
      isComplete: () => gameState.mirrors.length === 3
        && gameState.mirrors.every((mirror) => mirror.visible && mirror.tracking && mirror.illuminated),
    },
    {
      label: `each collector charged to ${level3Difficulty.requiredCollectorCharge}%`,
      isComplete: () => gameState.collectorPositions.every(
        (collector) => collector.visible && collector.energy >= level3Difficulty.requiredCollectorCharge,
      ),
    },
    { label: "both collectors illuminated together", isComplete: () => gameState.dualTargetsLit },
  ];

  function getPuzzleInstruction() {
    if (gameState.puzzleCompleted) {
      return "All four systems are synchronized. The garden puzzle is complete.";
    }

    if (gameState.puzzleStep === 0) {
      if (gameState.windBaseStrength < level3Difficulty.requiredWindBase) {
        return `Raise wind to ${level3Difficulty.requiredWindBase} km/h · current ${Math.round(gameState.windBaseStrength)}.`;
      }
      if (gameState.windDirection.label !== "E") return "Turn the wind-direction control until it points East.";
      if (gameState.windStrength < level3Difficulty.requiredLiveWind) return "Wait for the wind lull to pass so the mechanism has enough power.";
      if (gameState.crankMomentum < 20) return "Turn the crank once to store mechanical power.";
    } else if (gameState.puzzleStep === 1) {
      const actionsToShift = level3Difficulty.gravityActionsPerShift
        - gameState.actionCount % level3Difficulty.gravityActionsPerShift;
      return `Current gravity: ${gameState.gravityDirection.label} · ${actionsToShift} action${actionsToShift === 1 ? "" : "s"} until the next clockwise shift.`;
    } else if (gameState.puzzleStep === 2) {
      if (gameState.gravityDirectionIndex !== 3) return `Set gravity to Right · current: ${gameState.gravityDirection.label}.`;
      return "Use rightward gravity to move both collectors at least a quarter-track to the right.";
    } else if (gameState.puzzleStep === 3) {
      let completedObjectives = 0;
      let missingObjective = null;
      for (const objective of level3FinalObjectives) {
        if (objective.isComplete()) completedObjectives += 1;
        else if (!missingObjective) missingObjective = objective;
      }
      if (missingObjective) {
        return `${completedObjectives}/${level3FinalObjectives.length} simultaneous objectives · need ${missingObjective.label}.`;
      }
      return `All ${level3FinalObjectives.length} objectives active · hold for ${Math.ceil(Math.max(0, level3Difficulty.finalLightHoldSeconds - gameState.puzzleLightHold))} more second(s).`;
    }

    return puzzleStages[gameState.puzzleStep].hint;
  }

  function updatePuzzleDisplay() {
    if (!puzzleTitle || !puzzleInstruction || !puzzleProgressBar || !puzzleStepLabel) return;
    const complete = gameState.puzzleCompleted;
    const stage = puzzleStages[gameState.puzzleStep];
    const title = complete ? "Puzzle complete" : stage.title;
    const instruction = getPuzzleInstruction();
    const stepLabel = complete
      ? "SEQUENCE COMPLETE"
      : `STEP ${gameState.puzzleStep + 1} / ${puzzleStages.length}`;
    if (puzzleTitle.textContent !== title) puzzleTitle.textContent = title;
    if (puzzleInstruction.textContent !== instruction) puzzleInstruction.textContent = instruction;
    if (puzzleStepLabel.textContent !== stepLabel) puzzleStepLabel.textContent = stepLabel;
    if (puzzleProgressBar.max !== puzzleStages.length) puzzleProgressBar.max = puzzleStages.length;
    const progress = complete ? puzzleStages.length : gameState.puzzleStep;
    if (puzzleProgressBar.value !== progress) puzzleProgressBar.value = progress;
  }

  function advancePuzzle(delta) {
    updatePuzzleDisplay();
    if (gameState.puzzleCompleted || gameState.isPaused || gameState.gameOver) return;
    const previousStep = gameState.puzzleStep;
    const wasCompleted = gameState.puzzleCompleted;

    if (gameState.puzzleStep === 0) {
      const windReady = gameState.windBaseStrength >= level3Difficulty.requiredWindBase
        && gameState.windDirection.label === "E"
        && gameState.windStrength >= level3Difficulty.requiredLiveWind
        && gameState.crankMomentum >= 20;
      if (windReady) {
        gameState.puzzleStep = 1;
        gameState.currentPhase = "puzzle-gravity";
        awardPoints("puzzle", 5);
      }
    } else if (gameState.puzzleStep === 1 && gameState.gravityDirectionIndex === 1) {
      gameState.puzzleCollectorStart = gameState.collectorPositions.map((collector) => collector.x);
      gameState.puzzleStep = 2;
      gameState.currentPhase = "puzzle-collector-movement";
      awardPoints("puzzle", 5);
    } else if (gameState.puzzleStep === 2 && gameState.gravityDirectionIndex === 3) {
      const collectorsMovedRight = gameState.collectorPositions.every((collector, index) => {
        const start = gameState.puzzleCollectorStart && gameState.puzzleCollectorStart[index];
        const requiredTravel = (collector.track.max - collector.track.min) * 0.25;
        return Number.isFinite(start) && collector.x >= start + requiredTravel;
      });
      if (collectorsMovedRight) {
        gameState.puzzleStep = 3;
        gameState.currentPhase = "puzzle-light-alignment";
        awardPoints("puzzle", 5);
      }
    } else if (gameState.puzzleStep === 3) {
      let alignmentReady = true;
      for (const objective of level3FinalObjectives) {
        if (!objective.isComplete()) {
          alignmentReady = false;
          break;
        }
      }
      gameState.puzzleLightHold = alignmentReady
        ? gameState.puzzleLightHold + Math.max(0, delta) / 1000
        : 0;
      if (gameState.puzzleLightHold >= level3Difficulty.finalLightHoldSeconds) {
        gameState.puzzleCompleted = true;
        gameState.currentPhase = "puzzle-complete";
        awardPoints("puzzle", 50);
        window.gameControls.setGameOver(true);
        playVictorySound();
        spawnFeedbackParticles(width * 0.5, height * 0.55, "#fff0b0", 28, 76);
      }
    }

    updatePuzzleDisplay();
    if (previousStep !== gameState.puzzleStep || wasCompleted !== gameState.puzzleCompleted) {
      updateOperatorStatus();
    }
  }

  function interactWithSelection(fromPointer) {
    const selected = gameState.selectedTarget;
    if (!selected || gameState.isPaused || gameState.gameOver) return;
    const target = getTargetSprite(selected.type, selected.index);
    if (!target) return;
    if (!fromPointer) {
      const distance = Math.hypot(
        (gameState.operator.x - target.x) * width,
        (gameState.operator.y - target.y) * height,
      );
      if (distance > 125) {
        operatorStatus.textContent = "Move closer to operate this mechanism.";
        return;
      }
    }
    if (selected.type === "mirror") {
      const mirror = gameState.mirrors[selected.index];
      mirror.tracking = false;
      const nextAngle = normalizeMirrorAngle(mirror.targetAngle + 15);
      if (!canPlaceSpriteAt(mirror, mirror.x, mirror.y, nextAngle)) {
        operatorStatus.textContent = "Mirror rotation blocked by another object.";
        return;
      }
      mirror.targetAngle = nextAngle;
      gameState.mirrorAngle = mirror.angle;
      window.gameControls.performAction("adjust-mirror");
      gameState.currentPhase = "aligning-mirrors";
      playMirrorSound();
      spawnFeedbackParticles(width * mirror.x, height * mirror.y - 34, "#e6f4e3", 7, 32);
      awardPoints("mechanical", 1);
    } else if (selected.type === "sculpture") {
      gameState.mechanismActive[selected.index] = !gameState.mechanismActive[selected.index];
      window.gameControls.performAction("operate-sculpture");
      gameState.currentPhase = "operating-sculptures";
      playTone(340, 0.18, 0.035, "triangle", 0, 520);
      spawnFeedbackParticles(width * target.x, height * target.y - 36, "#e5d7b6", 8, 34);
      awardPoints("mechanical", 5);
    } else if (selected.type === "switch") {
      const control = sprites.switches[selected.index];
      const nextState = !control.active;
      if (nextState && !canEnableObstacleGroup(control.group)) {
        operatorStatus.textContent = "Clear the mechanism before re-engaging its switch.";
        return;
      }
      control.active = nextState;
      gameState.switchStates[selected.index] = nextState;
      sprites.obstacles.forEach((obstacle) => {
        if (obstacle.group === control.group) obstacle.visible = nextState;
      });
      window.gameControls.performAction("toggle-switch");
      gameState.currentPhase = "operating-switches";
      awardPoints("mechanical", 2);
    } else if (selected.type === "platform") {
      const platform = sprites.platforms[selected.index];
      const nextAngle = ((platform.targetAngle + 45) % 360 + 360) % 360;
      if (!canPlaceSpriteAt(platform, platform.x, platform.y, nextAngle)) {
        operatorStatus.textContent = "Platform rotation blocked by another object.";
        return;
      }
      platform.targetAngle = nextAngle;
      window.gameControls.performAction("rotate-platform");
      gameState.currentPhase = "rotating-platforms";
      playGearSound();
      awardPoints("mechanical", 1);
    } else if (selected.type === "gear") {
      const gear = sprites.gears[selected.index];
      const physics = gear.physics;
      const impulse = 90;
      physics.vx += gameState.windDirection.x * impulse;
      physics.vy += gameState.windDirection.y * impulse;
      const speed = Math.hypot(physics.vx, physics.vy);
      if (speed > physics.maxVelocity) {
        const scale = physics.maxVelocity / speed;
        physics.vx *= scale;
        physics.vy *= scale;
      }
      gameState.componentStates.gears[selected.index] = !gameState.componentStates.gears[selected.index];
      window.gameControls.performAction("operate-gear");
      gameState.currentPhase = "operating-gears";
      playGearSound();
      awardPoints("mechanical", 2);
    } else if (selected.type === "crank") {
      window.gameControls.turnCrank();
      gameState.currentPhase = "operating-crank";
    }
    updateSunlight(0);
    updateOperatorStatus();
  }

  function findTargetAt(x, y) {
    for (let index = 0; index < gameState.mirrors.length; index++) {
      const mirror = gameState.mirrors[index];
      if (mirror.visible && Math.hypot((x - mirror.x) * width, (y - (mirror.y - 0.055)) * height) < 34) {
        return { type: "mirror", index };
      }
    }
    const clickPoint = { type: "circle", x: x * width, y: y * height, radius: 12 };
    const interactiveGroups = [
      ["switch", sprites.switches],
      ["platform", sprites.platforms],
      ["gear", sprites.gears],
      ["crank", [sprites.crank]],
    ];
    for (const [type, group] of interactiveGroups) {
      for (let index = 0; index < group.length; index++) {
        const sprite = group[index];
        if (sprite.visible && collisionShapesOverlap(clickPoint, getCollisionShape(sprite))) {
          return { type, index };
        }
      }
    }
    for (let index = 0; index < sculptures.length; index++) {
      const sculpture = sculptures[index];
      if (sculpture.visible && Math.hypot((x - sculpture.x) * width, (y - (sculpture.y - 0.2)) * height) < 38) {
        return { type: "sculpture", index };
      }
    }
    return null;
  }

  function draw() {
    if (!width || !height) return;
    drawSky();
    if (sprites.structures.some((structure) => structure.visible)) {
      ctx.drawImage(workshopCanvas, 0, 0, width, height);
    }
    drawCollectorTracks();
    drawObstacleTracks();
    drawMechanicalLinkages();
    drawLightBeams();
    drawWind();
    sprites.turbines.forEach(drawWindTurbine);
    sprites.mechanisms.forEach((mechanism, index) => {
      if (mechanism.visible) drawSculpture(mechanism, index);
    });
    drawMirrors();
    sprites.gears.forEach(drawGear);
    drawCrank();
    drawCollectors();
    sprites.obstacles.forEach(drawMechanicalObstacle);
    sprites.platforms.forEach(drawMechanicalPlatform);
    sprites.switches.forEach(drawMechanicalSwitch);
    drawFlowers();
    drawOperator();
    drawFeedbackParticles();
  }

  function advanceSpriteFrames(delta) {
    animatedSprites.forEach((sprite) => {
      if (!sprite.visible || sprite.frameCount < 2) return;
      sprite.frameTime = (sprite.frameTime || 0) + delta;
      while (sprite.frameTime >= sprite.frameDuration) {
        sprite.frameTime -= sprite.frameDuration;
        sprite.frame = (sprite.frame + 1) % sprite.frameCount;
      }
    });
  }

  function scheduleAnimation() {
    if (animationFrameId === null) animationFrameId = window.requestAnimationFrame(animate);
  }

  function animate(timestamp) {
    animationFrameId = null;
    if (gameState.gameOver) {
      updateGameHud();
      draw();
      return;
    }
    if (gameState.isPaused) {
      updateGameHud();
      draw();
      return;
    }
    if (timestamp - lastFrameTime < frameInterval) {
      scheduleAnimation();
      return;
    }
    const delta = previousTime ? Math.min(Math.max(0, timestamp - previousTime), 100) : 0;
    previousTime = timestamp;
    lastFrameTime = timestamp;
    elapsed += delta;
    simulationAccumulator += delta;
    while (simulationAccumulator >= simulationStep) {
      advanceSpriteFrames(simulationStep);
      updateWindEvents(simulationStep);
      advanceWindMechanism(simulationStep);
      updateDynamicPhysics(simulationStep);
      updateMechanicalObstacles(simulationStep);
      updateInteractivePlatforms(simulationStep);
      updateCollectorTracks(simulationStep);
      updateSunlight(simulationStep);
      updateEnergyManagement(simulationStep);
      advancePuzzle(simulationStep);
      updateOperator(simulationStep);
      updateFeedbackParticles(simulationStep);
      simulationAccumulator -= simulationStep;
    }
    if (gameState.gameOver) {
      updateGameHud();
      draw();
      return;
    }
    if (keysDown.has("KeyA") || keysDown.has("KeyD")) {
      const direction = Number(keysDown.has("KeyD")) - Number(keysDown.has("KeyA"));
      if (direction && gameState.selectedTarget && gameState.selectedTarget.type === "mirror") {
        const mirror = gameState.mirrors[gameState.selectedTarget.index];
        mirror.tracking = false;
        const nextAngle = normalizeMirrorAngle(mirror.targetAngle + direction * delta * 0.07);
        if (canPlaceSpriteAt(mirror, mirror.x, mirror.y, nextAngle)) mirror.targetAngle = nextAngle;
        gameState.mirrorAngle = mirror.angle;
        updateSunlight(0);
        updateOperatorStatus();
      }
    }
    updateGameHud();
    draw();
    scheduleAnimation();
  }

  function updateGameHud() {
    const phase = phaseLabels[gameState.currentPhase] || "Garden operation";
    if (currentPhaseLabel && currentPhaseLabel.textContent !== phase) {
      currentPhaseLabel.textContent = phase;
    }

    if (countdownTimer) {
      const remainingSeconds = Math.ceil(Math.max(0, dayDuration * (1 - gameState.dayProgress)) / 1000);
      const minutes = Math.floor(remainingSeconds / 60);
      const seconds = remainingSeconds % 60;
      const time = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      if (countdownTimer.textContent !== time) countdownTimer.textContent = time;
      countdownTimer.setAttribute("aria-label", `Day ends in ${minutes} minutes and ${seconds} seconds`);
    }
  }

  function updateWind() {
    gameState.windBaseStrength = Number(slider.value);
    updateEffectiveWind();
  }

  function updateEffectiveWind() {
    const maximum = Number(slider.max);
    const base = gameState.windBaseStrength;
    const target = gameState.windEvent === "gust"
      ? Math.min(maximum, base + gameState.windEventStrengthModifier)
      : gameState.windEvent === "lull"
        ? base * gameState.windEventStrengthModifier
        : base;
    const strength = base + (target - base) * gameState.windEventIntensity;

    gameState.windStrength = Math.max(0, Math.min(maximum, strength));
    gameState.mechanicalPower = maximum > 0 ? gameState.windStrength / maximum : 0;
    const displayedStrength = String(Math.round(gameState.windStrength));
    if (windValue.textContent !== displayedStrength) windValue.textContent = displayedStrength;
    const eventLabel = gameState.windEvent === "gust"
      ? "gust"
      : gameState.windEvent === "lull"
        ? "lull"
        : "calm";
    const valueText = `${gameState.windBaseStrength} kilometers per hour baseline; ${displayedStrength} current during ${eventLabel}`;
    if (slider.getAttribute("aria-valuetext") !== valueText) slider.setAttribute("aria-valuetext", valueText);
    const progress = `${(gameState.windBaseStrength / maximum) * 100}%`;
    if (slider.style.getPropertyValue("--progress") !== progress) slider.style.setProperty("--progress", progress);
    const stateLabel = gameState.windEvent === "gust"
      ? "GUST"
      : gameState.windEvent === "lull"
        ? "LULL"
        : gameState.windStrength < 5
          ? "STILL"
          : gameState.windStrength < 18
            ? "GENTLE"
            : gameState.windStrength < 25
              ? "BREEZY"
              : "GUSTY";
    if (windState.textContent !== stateLabel) windState.textContent = stateLabel;
    windPanel.classList.toggle("is-gust", gameState.windEvent === "gust");
    windPanel.classList.toggle("is-lull", gameState.windEvent === "lull");
    updateAmbientWindSound();
  }

  function updateWindEvents(delta) {
    if (delta <= 0 || gameState.isPaused || gameState.gameOver) return;
    const seconds = delta / 1000;

    if (gameState.windEvent === "calm") {
      gameState.windEventCountdown -= seconds;
      if (gameState.windEventCountdown > 0) return;

      gameState.windEvent = Math.random() < level3Difficulty.gustChance ? "gust" : "lull";
      playWindBurst(gameState.windEvent);
      gameState.windEventDuration = gameState.windEvent === "gust"
        ? randomInRange(level3Difficulty.gustDurationMin, level3Difficulty.gustDurationMax)
        : randomInRange(level3Difficulty.lullDurationMin, level3Difficulty.lullDurationMax);
      gameState.windEventRemaining = gameState.windEventDuration;
      gameState.windEventStrengthModifier = gameState.windEvent === "gust"
        ? randomInRange(level3Difficulty.gustStrengthMin, level3Difficulty.gustStrengthMax)
        : randomInRange(level3Difficulty.lullStrengthMin, level3Difficulty.lullStrengthMax);
    } else {
      gameState.windEventRemaining = Math.max(0, gameState.windEventRemaining - seconds);
      if (gameState.windEventRemaining === 0) {
        gameState.windEvent = "calm";
        gameState.windEventDuration = 0;
        gameState.windEventStrengthModifier = 0;
        gameState.windEventCountdown = randomInRange(
          level3Difficulty.windIntervalMin,
          level3Difficulty.windIntervalMax,
        );
      }
    }

    gameState.windEventIntensity = gameState.windEvent === "calm"
      ? 0
      : Math.sin(
        Math.PI * (1 - gameState.windEventRemaining / gameState.windEventDuration),
      );
    updateEffectiveWind();
  }

  function updateWindDirectionDisplay() {
    const { degrees, label } = gameState.windDirection;
    windDirectionLabel.textContent = label;
    windDirectionArrow.style.transform = `rotate(${degrees}deg)`;
    windDirectionButton.setAttribute("aria-label", `Wind direction ${label}; activate to change`);
  }

  function applyGravityDirection(index) {
    const direction = gravityDirections[index];
    gameState.gravityDirectionIndex = index;
    gameState.gravityDirection = { x: direction.x, y: direction.y, label: direction.label };
    gravityArrow.textContent = direction.arrow;
    gravityLabel.textContent = `Gravity: ${direction.label}`;
  }

  function rotateGravityClockwise() {
    applyGravityDirection((gameState.gravityDirectionIndex + 1) % gravityDirections.length);
  }

  function advanceWindMechanism(delta) {
    const maximum = Number(slider.max);
    const windPower = maximum > 0 ? gameState.windStrength / maximum : 0;
    gameState.mechanicalPower = windPower;
    if (delta <= 0 || gameState.isPaused || gameState.gameOver) return;

    const { x, y } = gameState.windDirection;
    const direction = Math.abs(x) > 0.001 ? Math.sign(x) : y < 0 ? 1 : -1;
    const seconds = delta / 1000;
    const windRotationStep = gameState.componentStates.stalled.turbines
      ? 0
      : direction * windPower * 3.6 * seconds;
    const crankRotationStep = gameState.mechanicalStalled
      ? 0
      : gameState.crankMomentum / 100 * 5 * seconds;
    const transferStep = gameState.mechanicalStalled ? 0 : windRotationStep + crankRotationStep;
    if (Math.abs(transferStep) > 0.001) playGearSound();
    sprites.crank.rotation += crankRotationStep;
    sprites.turbines.forEach((turbine) => {
      if (turbine.visible) turbine.rotation += windRotationStep;
    });
    sprites.gears.forEach((gear, index) => {
      if (gear.visible) gear.rotation -= transferStep * (index + 1);
    });
    sprites.mechanisms.forEach((mechanism, index) => {
      if (!mechanism.visible) return;
      const directionMultiplier = index % 2 ? -1 : 1;
      const activityMultiplier = gameState.mechanismActive[index] ? 1.6 : 0.65;
      mechanism.rotation += transferStep * directionMultiplier * activityMultiplier;
    });
    gameState.crankMomentum = Math.max(0, gameState.crankMomentum - 6 * seconds);
    gameState.componentStates.crankActive = gameState.crankMomentum > 0;
    updateCrankDisplay();
  }

  function updateCrankDisplay() {
    const value = Math.round(gameState.crankMomentum);
    if (crankMomentumLabel.textContent === `${value}%`) return;
    crankMomentumLabel.textContent = `${value}%`;
    crankMeterFill.style.width = `${gameState.crankMomentum}%`;
    crankMeter.setAttribute("aria-valuenow", String(value));
  }

  function updateMotionButton() {
    motionToggle.setAttribute("aria-pressed", String(gameState.isPaused));
    motionLabel.textContent = gameState.isPaused ? "Resume" : "Pause";
    motionIcon.textContent = gameState.isPaused ? "▶" : "Ⅱ";
    motionToggle.disabled = gameState.gameOver;
    crankButton.disabled = gameState.isPaused || gameState.gameOver;
  }

  function unlockAudioFromGesture() {
    if (!gameState.isMuted) ensureAudioContext();
  }

  document.addEventListener("pointerdown", unlockAudioFromGesture, { once: true, capture: true });
  document.addEventListener("keydown", unlockAudioFromGesture, { once: true, capture: true });
  slider.addEventListener("input", updateWind);
  soundToggle.addEventListener("click", () => setMuted(!gameState.isMuted));
  crankButton.addEventListener("click", () => {
    if (!gameState.isPaused && !gameState.gameOver) window.gameControls.turnCrank();
  });
  windDirectionButton.addEventListener("click", () => {
    const nextDirection = (Math.round(gameState.windDirection.degrees / 45) * 45 + 45) % 360;
    window.gameControls.setWindDirection(nextDirection);
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (gameState.isPaused || gameState.gameOver) return;
    mirrorDrag = null;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    const target = findTargetAt(x, y);
    if (target) {
      selectTarget(target.type, target.index);
      if (target.type === "mirror") {
        playMirrorSound();
        spawnFeedbackParticles(width * gameState.mirrors[target.index].x, height * gameState.mirrors[target.index].y - 34, "#e6f4e3", 5, 24);
      }
      if (["switch", "platform", "gear", "crank"].includes(target.type)) {
        gameState.operator.target = null;
        interactWithSelection(true);
      } else if (target.type !== "mirror") {
        window.gameControls.performAction(`select-${target.type}`);
      }
      if (target.type === "mirror") {
        const mirror = gameState.mirrors[target.index];
        const pivotX = bounds.left + width * mirror.x;
        const pivotY = bounds.top + height * mirror.y - 34;
        mirrorDrag = {
          index: target.index,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          startPointerAngle: Math.atan2(event.clientY - pivotY, event.clientX - pivotX),
          startMirrorAngle: mirror.angle,
          started: false,
          actionCounted: false,
        };
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = "grabbing";
      }
    } else {
      gameState.selectedTarget = null;
      gameState.operator.target = {
        x: Math.max(0.04, Math.min(0.96, x)),
        y: Math.max(0.08, Math.min(0.96, y)),
      };
      window.gameControls.performAction("move-operator");
    }
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!mirrorDrag) {
      const bounds = canvas.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      const target = findTargetAt(x, y);
      canvas.style.cursor = target && target.type === "mirror" ? "grab" : target ? "pointer" : "crosshair";
      return;
    }
    if (mirrorDrag.pointerId !== event.pointerId) return;
    const dx = event.clientX - mirrorDrag.startX;
    const dy = event.clientY - mirrorDrag.startY;
    if (!mirrorDrag.started && Math.hypot(dx, dy) < 3) return;

    const mirror = gameState.mirrors[mirrorDrag.index];
    if (!mirror.visible || gameState.isPaused || gameState.gameOver) return;
    if (!mirrorDrag.started) {
      mirror.tracking = false;
      mirror.targetAngle = mirror.angle;
      mirrorDrag.started = true;
      playMirrorSound();
      spawnFeedbackParticles(width * mirror.x, height * mirror.y - 34, "#e6f4e3", 7, 32);
    }

    const bounds = canvas.getBoundingClientRect();
    const pivotX = bounds.left + width * mirror.x;
    const pivotY = bounds.top + height * mirror.y - 34;
    const pointerAngle = Math.atan2(event.clientY - pivotY, event.clientX - pivotX);
    const pointerDelta = Math.atan2(
      Math.sin(pointerAngle - mirrorDrag.startPointerAngle),
      Math.cos(pointerAngle - mirrorDrag.startPointerAngle),
    );
    const nextAngle = normalizeMirrorAngle(mirrorDrag.startMirrorAngle + pointerDelta * 180 / Math.PI);
    if (canPlaceSpriteAt(mirror, mirror.x, mirror.y, nextAngle)) {
      const angleChange = ((nextAngle - mirrorDrag.startMirrorAngle + 270) % 180) - 90;
      if (!mirrorDrag.actionCounted && Math.abs(angleChange) > 0.1) {
        window.gameControls.performAction("rotate-mirror");
        mirrorDrag.actionCounted = true;
      }
      window.gameControls.setMirrorAngle(nextAngle);
    }
  });
  function finishMirrorDrag(event) {
    if (!mirrorDrag || mirrorDrag.pointerId !== event.pointerId) return;
    mirrorDrag = null;
    canvas.style.cursor = "crosshair";
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  canvas.addEventListener("pointerup", finishMirrorDrag);
  canvas.addEventListener("pointercancel", finishMirrorDrag);
  canvas.addEventListener("lostpointercapture", finishMirrorDrag);
  window.addEventListener("keydown", (event) => {
    if (event.target.closest && event.target.closest("input, button, a")) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === "Space" && !event.repeat) {
      interactWithSelection();
      return;
    }
    if (event.code === "KeyC" && !event.repeat && !gameState.isPaused && !gameState.gameOver) {
      window.gameControls.turnCrank();
      return;
    }
    if (event.code === "KeyT" && !event.repeat && gameState.selectedTarget
      && gameState.selectedTarget.type === "mirror" && !gameState.isPaused && !gameState.gameOver) {
      const index = gameState.selectedTarget.index;
      window.gameControls.setMirrorTracking(index, !gameState.mirrors[index].tracking);
      window.gameControls.performAction("toggle-mirror-tracking");
      return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD"].includes(event.code)) {
      if (!gameState.isPaused && !gameState.gameOver) {
        if (event.code.startsWith("Arrow") && !event.repeat && !keysDown.has(event.code)) {
          window.gameControls.performAction("move-operator");
        }
        keysDown.add(event.code);
        if (!event.repeat && (event.code === "KeyA" || event.code === "KeyD")
          && gameState.selectedTarget && gameState.selectedTarget.type === "mirror") {
          const mirror = gameState.mirrors[gameState.selectedTarget.index];
          const direction = event.code === "KeyD" ? 1 : -1;
          const nextAngle = normalizeMirrorAngle(mirror.targetAngle + direction * 2);
          if (canPlaceSpriteAt(mirror, mirror.x, mirror.y, nextAngle)) {
            window.gameControls.performAction("adjust-mirror");
            playMirrorSound();
            spawnFeedbackParticles(width * mirror.x, height * mirror.y - 34, "#e6f4e3", 5, 26);
            updateOperatorStatus();
          }
        }
      }
    }
  });
  window.addEventListener("keyup", (event) => keysDown.delete(event.code));
  window.addEventListener("blur", () => {
    keysDown.clear();
    mirrorDrag = null;
  });
  motionToggle.addEventListener("click", () => {
    window.gameControls.setPaused(!gameState.isPaused);
  });
  restartButton.addEventListener("click", () => window.location.reload());
  gameEndRestart.addEventListener("click", () => window.location.reload());
  gameEndScreen.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      gameEndRestart.focus();
    }
  });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    previousTime = 0;
    lastFrameTime = 0;
    simulationAccumulator = 0;
    if (document.hidden && !gameState.isPaused) window.gameControls.setPaused(true);
  });
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);

  updateWind();
  updateWindDirectionDisplay();
  applyGravityDirection(gameState.gravityDirectionIndex);
  updateSoundButton();
  updateMotionButton();
  resize();
  updateOperatorStatus();
  updatePuzzleDisplay();
  updateEnergyDisplay();
  updateScoreDisplay();
  updateGameHud();
  scheduleAnimation();
})();