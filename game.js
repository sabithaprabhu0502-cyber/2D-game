(() => {
  const canvas = document.getElementById("garden");
  const ctx = canvas.getContext("2d");
  const slider = document.getElementById("wind-speed");
  const windValue = document.getElementById("wind-value");
  const windState = document.getElementById("wind-state");
  const motionToggle = document.getElementById("motion-toggle");
  const motionLabel = document.getElementById("motion-label");
  const motionIcon = motionToggle.querySelector(".motion-icon");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let previousTime = 0;
  let lastFrameTime = 0;
  let elapsed = 0;
  let particles = [];
  const frameInterval = 1000 / 60;

  const sculptures = [
    { x: 0.28, base: 0.80, size: 0.76, kind: "pinwheel", color: "#cc876f", accent: "#ecd0a3" },
    { x: 0.53, base: 0.79, size: 1, kind: "petal", color: "#718f84", accent: "#c5cfad" },
    { x: 0.76, base: 0.81, size: 0.69, kind: "orb", color: "#d1a96b", accent: "#e5d7b6" },
  ];

  const gameState = {
    playerAction: null,
    gravityDirection: { x: 0, y: 1 },
    windStrength: Number(slider.value),
    actionCount: 0,
    collectorHealth: 100,
    mirrorAngle: 0,
    collectorPositions: sculptures.map(({ x, base }) => ({ x, y: base })),
    score: 0,
    currentPhase: "garden",
    gameOver: false,
    isPaused: reducedMotion.matches,
  };

  window.gameState = gameState;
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
    },
    setGravityDirection(x, y) {
      if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) {
        throw new TypeError("Gravity direction must be a non-zero finite vector.");
      }
      const magnitude = Math.hypot(x, y);
      gameState.gravityDirection = { x: x / magnitude, y: y / magnitude };
    },
    setWindStrength(strength) {
      if (!Number.isFinite(strength) || strength < Number(slider.min) || strength > Number(slider.max)) {
        throw new RangeError(`Wind strength must be between ${slider.min} and ${slider.max}.`);
      }
      slider.value = String(strength);
      updateWind();
    },
    setCollectorHealth(health) {
      if (!Number.isFinite(health) || health < 0 || health > 100) {
        throw new RangeError("Collector health must be between 0 and 100.");
      }
      gameState.collectorHealth = health;
    },
    setMirrorAngle(angle) {
      if (!Number.isFinite(angle)) throw new TypeError("Mirror angle must be a finite number.");
      gameState.mirrorAngle = angle;
      draw();
    },
    setCollectorPosition(index, x, y) {
      if (!Number.isInteger(index) || index < 0 || index >= gameState.collectorPositions.length) {
        throw new RangeError("Collector index is out of range.");
      }
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
        throw new RangeError("Collector coordinates must be between 0 and 1.");
      }
      gameState.collectorPositions[index] = { x, y };
    },
    setScore(score) {
      if (!Number.isFinite(score) || score < 0) throw new RangeError("Score must be a non-negative number.");
      gameState.score = score;
    },
    setCurrentPhase(phase) {
      if (typeof phase !== "string" || !phase.trim()) throw new TypeError("Phase must be a non-empty string.");
      gameState.currentPhase = phase;
    },
    setGameOver(gameOver) {
      if (typeof gameOver !== "boolean") throw new TypeError("Game over must be a boolean.");
      gameState.gameOver = gameOver;
    },
    setPaused(isPaused) {
      if (typeof isPaused !== "boolean") throw new TypeError("Paused state must be a boolean.");
      gameState.isPaused = isPaused;
      updateMotionButton();
    },
  });

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    particles = Array.from({ length: Math.max(12, Math.round(width / 48)) }, (_, index) => ({
      x: (index * 137.5) % width,
      y: height * (0.25 + ((index * 0.618) % 0.58)),
      phase: (index * 2.37) % (Math.PI * 2),
      length: 10 + (index % 4) * 4,
    }));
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

  function drawSky() {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#dcebed");
    sky.addColorStop(0.52, "#eef2e8");
    sky.addColorStop(1, "#e1eadc");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const sunX = width * 0.76;
    const sunY = height * 0.23;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.min(width, height) * 0.29);
    glow.addColorStop(0, "rgba(255, 241, 197, .49)");
    glow.addColorStop(1, "rgba(255, 241, 197, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height * 0.7);
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(19, height * 0.034), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 239, 191, .58)";
    ctx.fill();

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

    ctx.save();
    ctx.translate(width * 0.345, height * 0.66);
    ctx.strokeStyle = "rgba(95, 119, 101, .47)";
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
    ctx.lineWidth = 1;
    for (const particle of particles) {
      const speed = 16 + gameState.windStrength * 2.8;
      const x = (particle.x + elapsed * speed / 1000) % (width + 60) - 30;
      const y = particle.y + Math.sin(elapsed * 0.0007 + particle.phase) * 8;
      const alpha = 0.12 + Math.min(gameState.windStrength / 90, 0.13);
      ctx.strokeStyle = `rgba(255,255,245,${alpha})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + particle.length * 0.45, y - 2, x + particle.length, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSculpture(item, index) {
    const baseX = width * item.x;
    const groundY = height * item.base;
    const scale = Math.min(width / 900, height / 620) * item.size;
    const rotation = elapsed * (0.00018 + gameState.windStrength * 0.000045) * (index % 2 ? -1 : 1)
      + gameState.mirrorAngle * Math.PI / 180;
    const sway = Math.sin(elapsed * 0.0012 + index * 2) * (0.025 + gameState.windStrength * 0.001);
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

  function draw() {
    if (!width || !height) return;
    drawSky();
    drawWorkshop();
    drawWind();
    sculptures.forEach(drawSculpture);
    drawFlowers();
  }

  function animate(timestamp) {
    if (timestamp - lastFrameTime < frameInterval) {
      window.requestAnimationFrame(animate);
      return;
    }
    if (!previousTime) previousTime = timestamp;
    const delta = Math.min(timestamp - previousTime, 100);
    previousTime = timestamp;
    lastFrameTime = timestamp;
    if (!gameState.isPaused) elapsed += delta;
    draw();
    window.requestAnimationFrame(animate);
  }

  function updateWind() {
    gameState.windStrength = Number(slider.value);
    windValue.textContent = String(gameState.windStrength);
    slider.setAttribute("aria-valuetext", `${gameState.windStrength} kilometers per hour`);
    slider.style.setProperty("--progress", `${(gameState.windStrength / Number(slider.max)) * 100}%`);
    windState.textContent = gameState.windStrength < 5 ? "STILL" : gameState.windStrength < 18 ? "GENTLE" : gameState.windStrength < 25 ? "BREEZY" : "GUSTY";
  }

  function updateMotionButton() {
    motionToggle.setAttribute("aria-pressed", String(gameState.isPaused));
    motionLabel.textContent = gameState.isPaused ? "Resume garden" : "Pause garden";
    motionIcon.textContent = gameState.isPaused ? "▶" : "Ⅱ";
  }

  slider.addEventListener("input", updateWind);
  motionToggle.addEventListener("click", () => {
    window.gameControls.setPaused(!gameState.isPaused);
  });
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);

  updateWind();
  updateMotionButton();
  resize();
  window.requestAnimationFrame(animate);
})();