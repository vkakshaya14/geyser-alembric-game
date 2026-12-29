(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startButton = document.getElementById("start-button");
  const pauseButton = document.getElementById("pause-button");
  const scoreDisplay = document.getElementById("score");
  const livesDisplay = document.getElementById("lives");
  const progress = document.getElementById("progress");
  const overlaySymbol = document.getElementById("overlay-symbol");
  const overlayEyebrow = document.getElementById("overlay-eyebrow");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const keyHint = document.querySelector(".key-hint");

  const WIDTH = 960;
  const HEIGHT = 540;
  const TARGET = 10;
  const player = { x: WIDTH / 2, y: 452, width: 78, speed: 440 };
  const keys = { left: false, right: false };
  const drops = [];
  const rocks = [];
  const motes = [];
  let phase = "ready";
  let score = 0;
  let lives = 3;
  let dropTimer = 0;
  let rockTimer = 1.4;
  let elapsed = 0;
  let lastTime = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#183b3c");
    sky.addColorStop(.57, "#315653");
    sky.addColorStop(1, "#7b7658");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const glow = ctx.createRadialGradient(480, 270, 8, 480, 270, 330);
    glow.addColorStop(0, "rgba(206, 184, 116, .2)");
    glow.addColorStop(1, "rgba(206, 184, 116, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(100, 0, 760, HEIGHT);

    for (let i = 0; i < 28; i++) {
      const x = (i * 137 + 40) % WIDTH;
      const y = 42 + (i * 71) % 258;
      const twinkle = .22 + (Math.sin(time * 1.4 + i) + 1) * .18;
      ctx.fillStyle = `rgba(237, 226, 180, ${twinkle})`;
      ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }

    drawMountain("#314d48", -35, 360, 120, 258, 232, 367, 350, 299, 438, 351, 534, 390);
    drawMountain("#243f3d", -10, 390, 175, 302, 276, 370, 411, 296, 488, 368, 566, 397);
    drawSteamPlume(time);
    ctx.fillStyle = "#203634";
    ctx.beginPath();
    ctx.moveTo(0, 389);
    ctx.quadraticCurveTo(170, 365, 315, 389);
    ctx.quadraticCurveTo(470, 414, 620, 380);
    ctx.quadraticCurveTo(805, 354, 960, 391);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.closePath();
    ctx.fill();

    drawGeyser(time);
    drawGround();
  }

  function drawSteamPlume(time) {
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(time * .55 + i * 1.7) * (10 + i * 3);
      const gradient = ctx.createLinearGradient(0, 210, 0, 375);
      gradient.addColorStop(0, "rgba(220, 239, 216, 0)");
      gradient.addColorStop(.48, `rgba(220, 239, 216, ${.08 + i * .012})`);
      gradient.addColorStop(1, "rgba(220, 239, 216, .015)");
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 13 + i * 8;
      ctx.beginPath();
      ctx.moveTo(480, 375);
      ctx.bezierCurveTo(452 + sway, 342, 513 - sway, 307, 478 + sway, 270);
      ctx.bezierCurveTo(450 + sway, 242, 493 - sway, 230, 478 + sway * 1.5, 202 - i * 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMountain(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  function drawGeyser(time) {
    ctx.fillStyle = "#192f2d";
    ctx.beginPath();
    ctx.ellipse(480, 385, 101, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#987e50";
    ctx.beginPath();
    ctx.ellipse(480, 378, 78, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#294644";
    ctx.beginPath();
    ctx.ellipse(480, 375, 54, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b8e6d3";
    ctx.globalAlpha = .72 + Math.sin(time * 4) * .15;
    ctx.beginPath();
    ctx.ellipse(480, 374, 28, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    for (let i = 0; i < 5; i++) {
      const drift = Math.sin(time * .8 + i * 2) * 12;
      const y = 333 - ((time * 20 + i * 30) % 85);
      ctx.strokeStyle = `rgba(210, 230, 205, ${.08 + (i % 2) * .04})`;
      ctx.lineWidth = 9 + i * 2;
      ctx.beginPath();
      ctx.arc(480 + drift, y, 13 + i * 2, Math.PI * 1.05, Math.PI * 1.9);
      ctx.stroke();
    }
  }

  function drawGround() {
    const ground = ctx.createLinearGradient(0, 390, 0, HEIGHT);
    ground.addColorStop(0, "#263c35");
    ground.addColorStop(1, "#142a29");
    ctx.fillStyle = ground;
    ctx.fillRect(0, 397, WIDTH, HEIGHT - 397);
    ctx.strokeStyle = "rgba(220, 204, 143, .15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 399);
    ctx.quadraticCurveTo(185, 382, 355, 400);
    ctx.quadraticCurveTo(580, 417, 760, 391);
    ctx.quadraticCurveTo(870, 381, 960, 397);
    ctx.stroke();

    drawThermalPool(122, 481, 111, 26, elapsed);
    drawThermalPool(825, 491, 133, 31, elapsed + 1.7);

    for (let i = 0; i < 24; i++) {
      const x = (i * 83 + 18) % WIDTH;
      const y = 417 + (i * 37) % 112;
      ctx.fillStyle = i % 3 === 0 ? "rgba(209, 176, 111, .28)" : "rgba(178, 206, 162, .2)";
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + (i % 3), 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawBackdropRock(44, 432, 1.15, "#526054");
    drawBackdropRock(133, 445, .72, "#394a43");
    drawBackdropRock(854, 434, 1.2, "#4c5a4b");
    drawBackdropRock(931, 447, .7, "#394941");
    drawFox(220, 425);
  }

  function drawThermalPool(x, y, rx, ry, time) {
    ctx.save();
    ctx.fillStyle = "rgba(186, 155, 97, .38)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx + 8, ry + 5, -.04, 0, Math.PI * 2);
    ctx.fill();
    const water = ctx.createRadialGradient(x, y - 5, 3, x, y, rx);
    water.addColorStop(0, "rgba(137, 225, 204, .88)");
    water.addColorStop(.56, "rgba(68, 160, 146, .78)");
    water.addColorStop(1, "rgba(40, 97, 91, .9)");
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx - 2, ry - 2, -.04, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 4; i++) {
      const rippleX = x - rx * .62 + ((time * (10 + i * 3) + i * 47) % (rx * 1.35));
      const rippleY = y - 5 + Math.sin(time * 1.2 + i * 2) * ry * .34;
      ctx.strokeStyle = `rgba(212, 250, 224, ${.28 - i * .035})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(rippleX, rippleY, 12 + i * 3, 2.2, -.04, .12, Math.PI - .12);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawBackdropRock(x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(9, 23, 22, .3)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 27, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-24, 2);
    ctx.lineTo(-20, -8);
    ctx.lineTo(-9, -19);
    ctx.lineTo(3, -16);
    ctx.lineTo(15, -20);
    ctx.lineTo(25, -7);
    ctx.lineTo(22, 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(221, 208, 160, .23)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-15, -8);
    ctx.lineTo(-7, -15);
    ctx.lineTo(1, -12);
    ctx.stroke();
    ctx.restore();
  }

  function drawFox(x, y) {
    ctx.save();
    ctx.translate(x, y + Math.sin(elapsed * 1.6) * 1.2);
    ctx.fillStyle = "rgba(8, 22, 21, .4)";
    ctx.beginPath();
    ctx.ellipse(1, 2, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b96f49";
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.bezierCurveTo(-29, -2, -33, -17, -22, -21);
    ctx.bezierCurveTo(-24, -13, -13, -12, -8, -10);
    ctx.ellipse(0, -9, 15, 8, -.08, 0, Math.PI * 2);
    ctx.lineTo(10, -20);
    ctx.lineTo(16, -30);
    ctx.lineTo(20, -19);
    ctx.lineTo(26, -22);
    ctx.lineTo(24, -13);
    ctx.lineTo(17, -8);
    ctx.lineTo(12, -1);
    ctx.lineTo(8, -1);
    ctx.lineTo(9, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e5c79b";
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.quadraticCurveTo(-19, -20, -15, -13);
    ctx.quadraticCurveTo(-22, -13, -26, -18);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(17, -13);
    ctx.quadraticCurveTo(23, -12, 27, -16);
    ctx.quadraticCurveTo(24, -9, 17, -10);
    ctx.fill();
    ctx.strokeStyle = "#302d25";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, -3);
    ctx.lineTo(-6, 1);
    ctx.moveTo(7, -3);
    ctx.lineTo(7, 1);
    ctx.stroke();
    ctx.fillStyle = "#f4e7c8";
    ctx.beginPath();
    ctx.arc(22, -19, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer() {
    const x = player.x;
    ctx.save();
    ctx.translate(x, player.y);
    ctx.shadowColor = "rgba(0, 0, 0, .32)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;

    ctx.fillStyle = "#d3ac68";
    ctx.beginPath();
    ctx.ellipse(0, 0, 43, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b58b50";
    ctx.beginPath();
    ctx.moveTo(-34, -4);
    ctx.lineTo(-27, -29);
    ctx.quadraticCurveTo(0, -39, 27, -29);
    ctx.lineTo(34, -4);
    ctx.quadraticCurveTo(0, 5, -34, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#263d39";
    ctx.beginPath();
    ctx.ellipse(0, -29, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e5c887";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(29, -23);
    ctx.bezierCurveTo(53, -27, 52, -3, 34, -4);
    ctx.stroke();
    ctx.fillStyle = "#a8d8bd";
    ctx.globalAlpha = .82;
    ctx.beginPath();
    ctx.ellipse(0, -29, 18 + Math.sin(elapsed * 8) * 1.5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDrop(drop) {
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.fillStyle = "#b8f4e3";
    ctx.shadowColor = "#80e2d0";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.bezierCurveTo(9, 1, 9, 7, 0, 8);
    ctx.bezierCurveTo(-9, 7, -9, 1, 0, -9);
    ctx.fill();
    ctx.restore();
  }

  function drawRock(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rotation);
    ctx.fillStyle = "#d77854";
    ctx.shadowColor = "#ff9866";
    ctx.shadowBlur = 13;
    ctx.beginPath();
    ctx.moveTo(-rock.size * .8, -rock.size * .25);
    ctx.lineTo(-rock.size * .38, -rock.size * .75);
    ctx.lineTo(rock.size * .34, -rock.size * .62);
    ctx.lineTo(rock.size * .8, -rock.size * .06);
    ctx.lineTo(rock.size * .48, rock.size * .65);
    ctx.lineTo(-rock.size * .28, rock.size * .78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMotes(delta) {
    if (phase === "playing" && Math.random() < delta * 12) {
      motes.push({ x: Math.random() * WIDTH, y: HEIGHT + 5, speed: 15 + Math.random() * 28, drift: Math.random() * 18 - 9, radius: 1 + Math.random() * 2 });
    }
    for (let i = motes.length - 1; i >= 0; i--) {
      const mote = motes[i];
      mote.y -= mote.speed * delta;
      mote.x += Math.sin(elapsed + i) * mote.drift * delta;
      ctx.fillStyle = "rgba(225, 210, 158, .32)";
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
      if (mote.y < 320) motes.splice(i, 1);
    }
  }

  function draw(delta) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawBackground(elapsed);
    drawMotes(delta);
    for (const drop of drops) drawDrop(drop);
    for (const rock of rocks) drawRock(rock);
    drawPlayer();
  }

  function update(delta) {
    if (phase !== "playing") return;
    elapsed += delta;
    if (keys.left) player.x -= player.speed * delta;
    if (keys.right) player.x += player.speed * delta;
    player.x = Math.max(48, Math.min(WIDTH - 48, player.x));

    dropTimer -= delta;
    if (dropTimer <= 0) {
      drops.push({
        x: 405 + Math.random() * 150,
        y: 358,
        vx: Math.random() * 66 - 33,
        vy: -260 - Math.random() * 110,
        radius: 8
      });
      dropTimer = Math.max(.38, .76 - score * .018) + Math.random() * .2;
    }

    rockTimer -= delta;
    if (rockTimer <= 0) {
      rocks.push({
        x: 85 + Math.random() * (WIDTH - 170),
        y: -12,
        vy: 155 + Math.random() * 60,
        size: 10 + Math.random() * 7,
        rotation: Math.random() * Math.PI,
        spin: Math.random() * 2 - 1
      });
      rockTimer = 2.3 + Math.random() * 1.4;
    }

    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.vy += 560 * delta;
      drop.x += drop.vx * delta;
      drop.y += drop.vy * delta;
      if (drop.y >= player.y - 29 && drop.y <= player.y - 10 &&
          Math.abs(drop.x - player.x) < 33 && drop.vy > 0) {
        drops.splice(i, 1);
        score++;
        updateHud();
        if (score >= TARGET) {
          finishGame(true);
          return;
        }
        continue;
      }
      if (drop.y > HEIGHT + 15 || drop.x < -10 || drop.x > WIDTH + 10) drops.splice(i, 1);
    }

    for (let i = rocks.length - 1; i >= 0; i--) {
      const rock = rocks[i];
      rock.y += rock.vy * delta;
      rock.rotation += rock.spin * delta;
      if (rock.y > player.y - 31 && rock.y < player.y + 3 &&
          Math.abs(rock.x - player.x) < 34 + rock.size * .4) {
        rocks.splice(i, 1);
        lives--;
        updateHud();
        if (lives <= 0) {
          finishGame(false);
          return;
        }
        continue;
      }
      if (rock.y > HEIGHT + 20) rocks.splice(i, 1);
    }
  }

  function updateHud() {
    scoreDisplay.textContent = String(score).padStart(2, "0");
    livesDisplay.textContent = `${"♥ ".repeat(lives).trim()}${"♡ ".repeat(3 - lives).trim() ? ` ${"♡ ".repeat(3 - lives).trim()}` : ""}`;
    livesDisplay.setAttribute("aria-label", `${lives} ${lives === 1 ? "life" : "lives"} remaining`);
    progress.style.width = `${Math.min(100, score / TARGET * 100)}%`;
  }

  function showOverlay(type) {
    overlay.classList.remove("is-hidden");
    if (type === "ready") {
      overlaySymbol.textContent = "♨";
      overlayEyebrow.textContent = "THE SPRING IS READY";
      overlayTitle.textContent = "Brew the wild.";
      overlayCopy.textContent = "Move your alembic beneath the falling drops. Keep clear of the hot stones!";
      startButton.textContent = "Begin expedition →";
      keyHint.hidden = false;
      startButton.focus();
    } else if (type === "paused") {
      overlaySymbol.textContent = "Ⅱ";
      overlayEyebrow.textContent = "TAKE A BREATHER";
      overlayTitle.textContent = "The spring can wait.";
      overlayCopy.textContent = "Your expedition is paused. Pick up where you left off when you’re ready.";
      startButton.textContent = "Keep brewing →";
      keyHint.hidden = true;
      startButton.focus();
    } else if (type === "won") {
      overlaySymbol.textContent = "✦";
      overlayEyebrow.textContent = "RECIPE COMPLETE";
      overlayTitle.textContent = "A perfect elixir!";
      overlayCopy.textContent = "Ten pure drops, one wonderfully wild brew. The Steamworks is proud of you.";
      startButton.textContent = "Brew another →";
      keyHint.hidden = true;
      startButton.focus();
    } else {
      overlaySymbol.textContent = "♨";
      overlayEyebrow.textContent = "THE GEYSER WINS THIS ROUND";
      overlayTitle.textContent = "A little too hot.";
      overlayCopy.textContent = `You caught ${score} of 10 drops. Take a breath, then give it another go.`;
      startButton.textContent = "Try again →";
      keyHint.hidden = true;
      startButton.focus();
    }
  }

  function startGame() {
    if (phase === "paused") {
      phase = "playing";
    } else {
      score = 0;
      lives = 3;
      dropTimer = .35;
      rockTimer = 1.5;
      player.x = WIDTH / 2;
      drops.length = 0;
      rocks.length = 0;
      motes.length = 0;
      elapsed = 0;
      phase = "playing";
      updateHud();
    }
    overlay.classList.add("is-hidden");
    pauseButton.setAttribute("aria-label", "Pause game");
    pauseButton.title = "Pause (P)";
    lastTime = performance.now();
  }

  function finishGame(won) {
    phase = won ? "won" : "over";
    showOverlay(phase);
    pauseButton.setAttribute("aria-label", "Game finished");
    pauseButton.title = "Game finished";
  }

  function togglePause() {
    if (phase === "playing") {
      phase = "paused";
      showOverlay("paused");
      pauseButton.setAttribute("aria-label", "Resume game");
      pauseButton.title = "Resume (P)";
    } else if (phase === "paused") {
      startGame();
    }
  }

  function gameLoop(timestamp) {
    const delta = Math.min((timestamp - lastTime) / 1000 || 0, .04);
    lastTime = timestamp;
    update(delta);
    draw(delta);
    requestAnimationFrame(gameLoop);
  }

  function setKey(event, down) {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "a", "d", " "].includes(key)) event.preventDefault();
    if (key === "arrowleft" || key === "a") keys.left = down;
    if (key === "arrowright" || key === "d") keys.right = down;
    if (down && key === "p") togglePause();
    if (down && key === "enter" && phase !== "playing") startGame();
  }

  window.addEventListener("keydown", event => setKey(event, true));
  window.addEventListener("keyup", event => setKey(event, false));
  window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
  });
  window.addEventListener("resize", resizeCanvas);
  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", togglePause);

  function bindTouchButton(button, direction) {
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      keys[direction] = true;
      button.setPointerCapture(event.pointerId);
    });
    const release = () => { keys[direction] = false; };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  }
  bindTouchButton(document.getElementById("left-button"), "left");
  bindTouchButton(document.getElementById("right-button"), "right");

  canvas.addEventListener("pointerdown", event => {
    if (phase !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    player.x = Math.max(48, Math.min(WIDTH - 48, (event.clientX - rect.left) / rect.width * WIDTH));
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && phase === "playing") togglePause();
  });

  resizeCanvas();
  updateHud();
  showOverlay("ready");
  requestAnimationFrame(gameLoop);
})();
