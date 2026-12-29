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
  const ventSummary = document.getElementById("vent-summary");
  const ventButtons = Array.from(document.querySelectorAll(".vent-button"));
  const vaporCount = document.getElementById("vapor-count");
  const vaporTypeCountDisplays = [
    document.getElementById("vapor-spring-count"),
    document.getElementById("vapor-mineral-count"),
    document.getElementById("vapor-ember-count")
  ];
  const vaporTypeButtons = Array.from(document.querySelectorAll(".vapor-key"));
  const collectTarget = document.getElementById("collect-target");
  const vaporMeter = document.querySelector(".vapor-meter");
  const vaporLevel = document.getElementById("vapor-level");
  const actionStatus = document.getElementById("action-status");
  const collectButton = document.getElementById("collect-button");
  const collectState = document.getElementById("collect-state");
  const condenseButton = document.getElementById("condense-button");
  const collectElixirButton = document.getElementById("collect-elixir-button");
  const pureElixirLabel = document.getElementById("pure-elixir-label");
  const pureElixirState = document.getElementById("pure-elixir-state");
  const overlaySymbol = document.getElementById("overlay-symbol");
  const overlayEyebrow = document.getElementById("overlay-eyebrow");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const keyHint = document.querySelector(".key-hint");
  const levelIndicator = document.getElementById("level-indicator");
  const scoreTarget = document.getElementById("score-target");
  const objectiveLevel = document.getElementById("objective-level");
  const objectiveGoal = document.getElementById("objective-goal");
  const temperatureMeter = document.querySelector(".temperature-track");
  const temperatureLevel = document.getElementById("temperature-level");
  const temperatureValue = document.getElementById("temperature-value");
  const temperaturePhaseLabel = document.getElementById("temperature-phase");
  const temperatureHud = document.querySelector(".temperature-hud");
  const condenseState = document.getElementById("condense-state");

  const WIDTH = 960;
  const HEIGHT = 540;
  const BASE_TARGET = 10;
  const MAX_LEVEL = 3;
  const MIN_TEMPERATURE = 50;
  const MAX_TEMPERATURE = 120;
  const THERMAL_CYCLE_SECONDS = 18;
  const MAX_VAPOR = 3;
  const ELIXIR_OUTPUT_X = 720;
  const ELIXIR_OUTPUT_Y = 370;
  const player = { x: WIDTH / 2, y: 452, width: 78, speed: 440 };
  const vents = [
    { x: 385, y: 374, active: true },
    { x: 480, y: 351, active: true },
    { x: 575, y: 374, active: true }
  ];
  const vaporTypes = [
    { name: "Spring Dew", color: "#76e6cf", glow: "#54e3d2", points: 1 },
    { name: "Mineral Mist", color: "#a99bff", glow: "#a99bff", points: 2 },
    { name: "Ember Vapor", color: "#ffbd69", glow: "#ff9866", points: 3 }
  ];
  const vaporInventory = [0, 0, 0];
  const ventNames = ["Left", "Spring", "Right"];
  const keys = { left: false, right: false };
  const drops = [];
  const rocks = [];
  const motes = [];
  let phase = "ready";
  let level = 1;
  let score = 0;
  let vapor = 0;
  let pureElixir = 0;
  let collecting = false;
  let selectedVaporType = 0;
  let lives = 3;
  let temperature = MIN_TEMPERATURE;
  let thermalRatio = 0;
  let thermalPhase = "EXPANDING";
  let displayedTemperature = -1;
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
    vents.forEach((vent, index) => drawSteamVent(vent, index, time));
    drawPressureGauge(time);
  }

  function drawSteamVent(vent, index, time) {
    ctx.save();
    ctx.translate(vent.x, vent.y);

    if (vent.active) {
      for (let i = 0; i < 2; i++) {
        const sway = Math.sin(time * 2.4 + index + i) * (3 + i * 2);
        ctx.strokeStyle = `rgba(208, 239, 222, ${.24 + thermalRatio * .18 - i * .06})`;
        ctx.lineWidth = 4 + i * 3 + thermalRatio * 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.bezierCurveTo(-4 + sway, -21, 6 - sway, -27, sway, -36 - i * 5 - thermalRatio * 12);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "#263c35";
    ctx.beginPath();
    ctx.ellipse(0, 3, 23, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#986d43";
    ctx.fillRect(-7, -14, 14, 16);
    ctx.fillStyle = "#d0a66a";
    ctx.beginPath();
    ctx.ellipse(0, -14, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = vent.active ? "#9de1c1" : "#586b60";
    ctx.shadowColor = vent.active ? "#8ee3c5" : "transparent";
    ctx.shadowBlur = vent.active ? 9 : 0;
    ctx.beginPath();
    ctx.arc(0, -14, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "#c29359";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(7, -3);
    ctx.lineTo(14, -9);
    ctx.stroke();
    ctx.fillStyle = "#e2bd7e";
    ctx.beginPath();
    ctx.arc(15, -10, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(231, 223, 192, .75)";
    ctx.font = "8px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(["I", "II", "III"][index], 0, 15);
    ctx.restore();
  }

  function drawPressureGauge(time) {
    const openCount = vents.filter(vent => vent.active).length;
    ctx.save();
    ctx.strokeStyle = "#b88851";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(600, 376);
    ctx.bezierCurveTo(621, 372, 626, 354, 644, 354);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(660, 365);
    ctx.lineTo(660, 379);
    ctx.stroke();

    ctx.fillStyle = "#a57949";
    ctx.beginPath();
    ctx.arc(660, 337, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#203b37";
    ctx.beginPath();
    ctx.arc(660, 337, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(226, 211, 170, .7)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const angle = Math.PI * .78 + i * Math.PI * .36;
      ctx.beginPath();
      ctx.moveTo(660 + Math.cos(angle) * 11, 337 + Math.sin(angle) * 11);
      ctx.lineTo(660 + Math.cos(angle) * 14, 337 + Math.sin(angle) * 14);
      ctx.stroke();
    }
    const needleAngle = Math.PI * .78 + openCount * Math.PI * .24 + thermalRatio * Math.PI * .42 + Math.sin(time * 2) * .025;
    ctx.strokeStyle = "#f0c578";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(660, 337);
    ctx.lineTo(660 + Math.cos(needleAngle) * 11, 337 + Math.sin(needleAngle) * 11);
    ctx.stroke();
    ctx.fillStyle = "#f0c578";
    ctx.beginPath();
    ctx.arc(660, 337, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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
      const rippleX = x - rx * .62 + ((time * (8 + i * 3 + thermalRatio * 6) + i * 47) % (rx * 1.35));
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
    ctx.fillStyle = "rgba(5, 20, 20, .42)";
    ctx.beginPath();
    ctx.ellipse(0, 5, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(176, 226, 209, .23)";
    ctx.beginPath();
    ctx.moveTo(-8, -39);
    ctx.lineTo(8, -39);
    ctx.lineTo(8, -27);
    ctx.bezierCurveTo(8, -22, 28, -18, 30, -8);
    ctx.bezierCurveTo(33, 3, 23, 7, 0, 7);
    ctx.bezierCurveTo(-23, 7, -33, 3, -30, -8);
    ctx.bezierCurveTo(-28, -18, -8, -22, -8, -27);
    ctx.closePath();
    ctx.fill();

    if (vapor > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-8, -39);
      ctx.lineTo(8, -39);
      ctx.lineTo(8, -27);
      ctx.bezierCurveTo(8, -22, 28, -18, 30, -8);
      ctx.bezierCurveTo(33, 3, 23, 7, 0, 7);
      ctx.bezierCurveTo(-23, 7, -33, 3, -30, -8);
      ctx.bezierCurveTo(-28, -18, -8, -22, -8, -27);
      ctx.closePath();
      ctx.clip();
      let fillBottom = 5;
      vaporTypes.forEach((type, index) => {
        for (let unit = 0; unit < vaporInventory[index]; unit++) {
          fillBottom -= 9;
          ctx.fillStyle = type.color;
          ctx.globalAlpha = .83;
          ctx.fillRect(-34, fillBottom, 68, 10);
          ctx.globalAlpha = 1;
          ctx.fillStyle = "rgba(255, 255, 255, .55)";
          ctx.beginPath();
          ctx.arc(-8 + ((unit + index) % 3) * 8, fillBottom + 4, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();
    }

    ctx.strokeStyle = collecting ? "#f1d18b" : vaporTypes[selectedVaporType].color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -39);
    ctx.lineTo(-8, -27);
    ctx.bezierCurveTo(-8, -21, -28, -17, -30, -8);
    ctx.bezierCurveTo(-33, 3, -23, 7, 0, 7);
    ctx.bezierCurveTo(23, 7, 33, 3, 30, -8);
    ctx.bezierCurveTo(28, -17, 8, -21, 8, -27);
    ctx.lineTo(8, -39);
    ctx.stroke();
    ctx.strokeStyle = "#d7b778";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -39);
    ctx.lineTo(10, -39);
    ctx.moveTo(-8, -27);
    ctx.lineTo(8, -27);
    ctx.stroke();
    ctx.fillStyle = collecting ? "rgba(243, 213, 145, .95)" : vaporTypes[selectedVaporType].color;
    ctx.beginPath();
    ctx.ellipse(0, -39, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(239, 250, 224, .72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-21, -11);
    ctx.quadraticCurveTo(-27, -2, -20, 1);
    ctx.stroke();
    ctx.fillStyle = "#d7b778";
    ctx.beginPath();
    ctx.ellipse(0, 7, 23, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDrop(drop) {
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.fillStyle = drop.type.color;
    ctx.shadowColor = drop.type.glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.bezierCurveTo(9, 1, 9, 7, 0, 8);
    ctx.bezierCurveTo(-9, 7, -9, 1, 0, -9);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, .82)";
    ctx.beginPath();
    ctx.arc(-2.5, -2, 1.7, 0, Math.PI * 2);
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
    drawPureElixirOutput();
    drawMotes(delta);
    for (const drop of drops) drawDrop(drop);
    for (const rock of rocks) drawRock(rock);
    drawPlayer();
  }

  function drawPureElixirOutput() {
    if (pureElixir === 0) return;
    const bob = Math.sin(elapsed * 3) * 3;
    ctx.save();
    ctx.translate(ELIXIR_OUTPUT_X, ELIXIR_OUTPUT_Y + bob);
    ctx.shadowColor = "#ffd27c";
    ctx.shadowBlur = 18;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, "rgba(255, 218, 145, .95)");
    glow.addColorStop(1, "rgba(255, 174, 88, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd27c";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.bezierCurveTo(11, 1, 9, 9, 0, 10);
    ctx.bezierCurveTo(-9, 9, -11, 1, 0, -12);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff2ce";
    ctx.font = "bold 10px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`+${pureElixir}`, 0, 25);
    ctx.restore();
  }

  function updateThermalCycle() {
    const cycleAngle = (elapsed % THERMAL_CYCLE_SECONDS) / THERMAL_CYCLE_SECONDS * Math.PI * 2;
    thermalRatio = (1 - Math.cos(cycleAngle)) / 2;
    temperature = Math.round(MIN_TEMPERATURE + thermalRatio * (MAX_TEMPERATURE - MIN_TEMPERATURE));
    thermalPhase = Math.sin(cycleAngle) >= 0 ? "EXPANDING" : "CONTRACTING";
    temperatureHud.classList.toggle("is-expanding", thermalPhase === "EXPANDING");
    temperatureHud.classList.toggle("is-contracting", thermalPhase === "CONTRACTING");
    temperatureMeter.setAttribute("aria-valuenow", String(temperature));
    temperatureMeter.setAttribute("aria-valuetext", `${temperature} degrees Celsius, ${thermalPhase.toLowerCase()}`);
    temperatureLevel.style.width = `${thermalRatio * 100}%`;
    if (displayedTemperature !== temperature || temperaturePhaseLabel.textContent !== thermalPhase) {
      temperatureValue.textContent = `${temperature}°C`;
      temperaturePhaseLabel.textContent = thermalPhase;
      condenseState.textContent = thermalPhase === "CONTRACTING" ? "+1 COOL BONUS" : "MAKE ELIXIR";
      displayedTemperature = temperature;
    }
  }

  function update(delta) {
    if (phase !== "playing") return;
    elapsed += delta;
    updateThermalCycle();
    if (keys.left) player.x -= player.speed * delta;
    if (keys.right) player.x += player.speed * delta;
    player.x = Math.max(48, Math.min(WIDTH - 48, player.x));

    dropTimer -= delta;
    if (dropTimer <= 0) {
      const openVents = vents.filter(vent => vent.active);
      const sourceVent = openVents.length
        ? openVents[Math.floor(Math.random() * openVents.length)]
        : null;
      const typeRoll = Math.random();
      const typeIndex = typeRoll < .55 ? 0 : typeRoll < .85 ? 1 : 2;
      drops.push({
        x: (sourceVent ? sourceVent.x : 480) + Math.random() * 28 - 14,
        y: sourceVent ? sourceVent.y - 18 : 345,
        vx: Math.random() * 40 - 20,
        vy: -245 - thermalRatio * 45 - Math.random() * 95,
        radius: 8,
        type: vaporTypes[typeIndex]
      });
      dropTimer = Math.max(.3, .97 - openVents.length * .12 - score * .018 - (level - 1) * .08 - thermalRatio * .18) + Math.random() * .16;
    }

    rockTimer -= delta;
    if (rockTimer <= 0) {
      rocks.push({
        x: 85 + Math.random() * (WIDTH - 170),
        y: -12,
        vy: 155 + Math.random() * 60 + (level - 1) * 22,
        size: 10 + Math.random() * 7,
        rotation: Math.random() * Math.PI,
        spin: Math.random() * 2 - 1
      });
      rockTimer = Math.max(1.2, 2.3 + Math.random() * 1.4 - (level - 1) * .22);
    }

    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.vy += 560 * delta;
      drop.x += drop.vx * delta;
      drop.y += drop.vy * delta;
      if (drop.y >= player.y - 41 && drop.y <= player.y - 29 &&
          Math.abs(drop.x - player.x) < 17 && drop.vy > 0 &&
          collecting && vapor < MAX_VAPOR && drop.type === vaporTypes[selectedVaporType]) {
        drops.splice(i, 1);
        const typeIndex = vaporTypes.indexOf(drop.type);
        vaporInventory[typeIndex]++;
        vapor++;
        if (vapor === MAX_VAPOR) collecting = false;
        updateHud();
        actionStatus.textContent = vapor === MAX_VAPOR
          ? `${drop.type.name} caught (+${drop.type.points}). Flask full—condense it.`
          : `${drop.type.name} caught (+${drop.type.points}).`;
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

  function targetForLevel() {
    return BASE_TARGET + (level - 1) * 5;
  }

  function updateHud() {
    const target = targetForLevel();
    scoreDisplay.textContent = String(score).padStart(2, "0");
    scoreTarget.textContent = String(target);
    levelIndicator.textContent = `LEVEL ${level}`;
    objectiveLevel.textContent = String(level);
    objectiveGoal.textContent = `Brew ${target} elixir points`;
    livesDisplay.textContent = `${"♥ ".repeat(lives).trim()}${"♡ ".repeat(3 - lives).trim() ? ` ${"♡ ".repeat(3 - lives).trim()}` : ""}`;
    livesDisplay.setAttribute("aria-label", `${lives} ${lives === 1 ? "life" : "lives"} remaining`);
    progress.style.width = `${Math.min(100, score / target * 100)}%`;
    updateProcessControls();
  }

  function updateProcessControls() {
    vaporCount.textContent = String(vapor).padStart(2, "0");
    vaporTypeCountDisplays.forEach((display, index) => {
      display.textContent = `×${vaporInventory[index]}`;
      display.setAttribute("aria-label", `${vaporTypes[index].name}: ${vaporInventory[index]} collected, worth ${vaporTypes[index].points} each`);
    });
    vaporTypeButtons.forEach((button, index) => {
      const type = vaporTypes[index];
      const selected = index === selectedVaporType;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
      button.setAttribute("aria-label", `${selected ? "Selected: " : "Select "}${type.name}, worth ${type.points} ${type.points === 1 ? "point" : "points"}, ${vaporInventory[index]} stored`);
    });
    vaporLevel.style.width = `${vapor / MAX_VAPOR * 100}%`;
    vaporMeter.setAttribute("aria-valuenow", String(vapor));
    collectTarget.textContent = `${collecting ? "ON" : "ARM"} ${vaporTypes[selectedVaporType].name.toUpperCase()} · SPACE`;
    collectButton.classList.toggle("is-collecting", collecting);
    collectButton.setAttribute("aria-pressed", String(collecting));
    collectButton.setAttribute(
      "aria-label",
      collecting ? "Stream collection armed. Press to stop collecting." : "Stream collection off. Press to arm collection."
    );
    collectState.textContent = collecting ? "ON" : "OFF";
    collectButton.disabled = phase !== "playing" || vapor === MAX_VAPOR;
    condenseButton.disabled = vapor === 0 || phase !== "playing" || score + pureElixir >= targetForLevel();
    collectElixirButton.disabled = pureElixir === 0 || phase !== "playing";
    collectElixirButton.setAttribute(
      "aria-label",
      pureElixir > 0 ? `Collect ${pureElixir} pure elixir points` : "No pure elixir ready to collect"
    );
    pureElixirLabel.textContent = pureElixir > 0 ? `CLAIM +${pureElixir} · E` : "CLAIM PURE · E";
    pureElixirState.textContent = pureElixir > 0 ? "READY" : "EMPTY";

    if (phase === "paused") {
      actionStatus.textContent = "Expedition paused.";
    } else if (phase !== "playing") {
      actionStatus.textContent = "Select a vapor, arm collection, catch it, then condense.";
    } else if (pureElixir > 0) {
      actionStatus.textContent = `Pure elixir ready: +${pureElixir}. Collect it to update your score.`;
    } else if (vapor === MAX_VAPOR) {
      actionStatus.textContent = "Flask full. Condense the vapor to keep collecting.";
    } else if (collecting) {
      actionStatus.textContent = `Collector armed for ${vaporTypes[selectedVaporType].name} only.`;
    } else if (vapor > 0) {
      actionStatus.textContent = "Vapor captured. Condense it or collect another drop.";
    } else {
      actionStatus.textContent = `Collector idle. Select ${vaporTypes[selectedVaporType].name} and arm it.`;
    }
  }

  function selectVaporType(index) {
    if (!vaporTypes[index]) return;
    selectedVaporType = index;
    updateProcessControls();
  }

  function toggleCollection() {
    if (phase !== "playing") return;
    if (vapor === MAX_VAPOR) {
      actionStatus.textContent = "Flask full. Condense the vapor before collecting more.";
      return;
    }
    collecting = !collecting;
    updateProcessControls();
  }

  function condenseVapor() {
    if (phase !== "playing" || vapor === 0) return;
    const condensed = vapor;
    const vaporPoints = vaporInventory.reduce((total, count, index) => total + count * vaporTypes[index].points, 0);
    const availablePoints = Math.max(0, targetForLevel() - score - pureElixir);
    const basePoints = Math.min(vaporPoints, availablePoints);
    const coolingBonus = thermalPhase === "CONTRACTING" ? 1 : 0;
    const bonusPoints = Math.min(coolingBonus, availablePoints - basePoints);
    const produced = basePoints + bonusPoints;
    if (produced === 0) {
      actionStatus.textContent = "Collect the ready elixir before condensing another batch.";
      return;
    }
    vapor = 0;
    vaporInventory.fill(0);
    collecting = false;
    pureElixir += produced;
    updateHud();
    const bonusText = bonusPoints > 0 ? " The cooling contraction added +1 bonus." : "";
    actionStatus.textContent = `Condensed ${condensed} ${condensed === 1 ? "vapor" : "vapors"} into +${produced} pure elixir.${bonusText} Collect it to score.`;
    collectElixirButton.focus({ preventScroll: true });
  }

  function collectPureElixir() {
    if (phase !== "playing" || pureElixir === 0) return;
    const collected = pureElixir;
    pureElixir = 0;
    score += collected;
    updateHud();
    actionStatus.textContent = `Collected ${collected} pure elixir points. Score: ${score} of ${targetForLevel()}.`;
    if (score >= targetForLevel()) {
      completeLevel();
    } else {
      collectButton.focus({ preventScroll: true });
    }
  }

  function updateVentControls() {
    const openCount = vents.filter(vent => vent.active).length;
    ventSummary.textContent = `${openCount} ACTIVE`;
    ventButtons.forEach((button, index) => {
      const isOpen = vents[index].active;
      button.classList.toggle("is-open", isOpen);
      button.setAttribute("aria-pressed", String(isOpen));
      button.setAttribute("aria-label", `${ventNames[index]} steam vent, ${isOpen ? "open" : "closed"}`);
      button.querySelector("strong").textContent = isOpen ? "OPEN" : "CLOSED";
    });
  }

  function toggleVent(index) {
    if (!vents[index]) return;
    vents[index].active = !vents[index].active;
    updateVentControls();
  }

  function showOverlay(type) {
    overlay.classList.remove("is-hidden");
    startButton.hidden = false;
    if (type === "ready") {
      overlaySymbol.textContent = "♨";
      overlayEyebrow.textContent = "THE SPRING IS READY";
      overlayTitle.textContent = "Brew the wild.";
      overlayCopy.textContent = "Select Spring Dew (+1), Mineral Mist (+2), or Ember Vapor (+3). Arm collection, then condense.";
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
      overlayEyebrow.textContent = "ALL LEVELS COMPLETE";
      overlayTitle.textContent = "A perfect elixir!";
      overlayCopy.textContent = "You mastered all three geothermal levels. The Steamworks is proud of you.";
      startButton.textContent = "Play again →";
      keyHint.hidden = true;
      startButton.focus();
    } else {
      overlaySymbol.textContent = "♨";
      overlayEyebrow.textContent = "THE GEYSER WINS THIS ROUND";
      overlayTitle.textContent = "A little too hot.";
      overlayCopy.textContent = `You brewed ${score} of ${targetForLevel()} elixir points on level ${level}. Take a breath, then try again.`;
      startButton.textContent = "Try again →";
      keyHint.hidden = true;
      startButton.focus();
    }
  }

  function completeLevel() {
    if (level >= MAX_LEVEL) {
      finishGame(true);
      return;
    }
    phase = "level-transition";
    keys.left = false;
    keys.right = false;
    updateProcessControls();
    overlay.classList.remove("is-hidden");
    overlaySymbol.textContent = "✦";
    overlayEyebrow.textContent = `LEVEL ${level} COMPLETE`;
    overlayTitle.textContent = `Level ${level + 1} is next.`;
    overlayCopy.textContent = `Pure elixir secured. Level ${level + 1} begins automatically in a moment.`;
    startButton.hidden = true;
    keyHint.hidden = true;
    pauseButton.disabled = true;
    overlayTitle.focus();
    window.setTimeout(advanceToNextLevel, 1600);
  }

  function advanceToNextLevel() {
    if (phase !== "level-transition") return;
    level++;
    score = 0;
    vapor = 0;
    pureElixir = 0;
    vaporInventory.fill(0);
    collecting = false;
    lives = Math.min(3, lives + 1);
    drops.length = 0;
    rocks.length = 0;
    motes.length = 0;
    elapsed = 0;
    dropTimer = .4;
    rockTimer = 1.2;
    updateThermalCycle();
    phase = "playing";
    overlay.classList.add("is-hidden");
    startButton.hidden = false;
    pauseButton.disabled = false;
    pauseButton.setAttribute("aria-label", "Pause game");
    pauseButton.title = "Pause (P)";
    updateHud();
    lastTime = performance.now();
    collectButton.focus({ preventScroll: true });
  }

  function startGame() {
    if (phase === "paused") {
      phase = "playing";
    } else {
      level = 1;
      score = 0;
      vapor = 0;
      pureElixir = 0;
      vaporInventory.fill(0);
      collecting = false;
      lives = 3;
      dropTimer = .35;
      rockTimer = 1.5;
      player.x = WIDTH / 2;
      drops.length = 0;
      rocks.length = 0;
      motes.length = 0;
      elapsed = 0;
      updateThermalCycle();
      phase = "playing";
      updateHud();
    }
    overlay.classList.add("is-hidden");
    updateProcessControls();
    pauseButton.disabled = false;
    pauseButton.setAttribute("aria-label", "Pause game");
    pauseButton.title = "Pause (P)";
    lastTime = performance.now();
    collectButton.focus({ preventScroll: true });
  }

  function finishGame(won) {
    phase = won ? "won" : "over";
    updateProcessControls();
    showOverlay(phase);
    pauseButton.disabled = true;
    pauseButton.setAttribute("aria-label", "Game finished");
    pauseButton.title = "Game finished";
  }

  function togglePause() {
    if (phase === "playing") {
      phase = "paused";
      updateProcessControls();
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
    const vaporButton = event.target.closest && event.target.closest(".vapor-key");
    if (key === " " && vaporButton) {
      event.preventDefault();
      if (down && !event.repeat) {
        const index = Number(vaporButton.dataset.vaporIndex);
        if (index === selectedVaporType) toggleCollection();
        else selectVaporType(index);
      }
      return;
    }
    const onButton = event.target.closest && event.target.closest("button");
    if (["arrowleft", "arrowright", "a", "d"].includes(key) || (key === " " && !onButton)) event.preventDefault();
    if (key === "arrowleft" || key === "a") keys.left = down;
    if (key === "arrowright" || key === "d") keys.right = down;
    if (down && !event.repeat && key === " " && !onButton) toggleCollection();
    if (down && !event.repeat && ["1", "2", "3"].includes(key)) selectVaporType(Number(key) - 1);
    if (down && !event.repeat && key === "c") condenseVapor();
    if (down && !event.repeat && key === "e") collectPureElixir();
    if (down && !event.repeat && key === "p") togglePause();
    if (down && !event.repeat && key === "enter" && ["ready", "paused", "over", "won"].includes(phase)) startGame();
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
  collectButton.addEventListener("click", toggleCollection);
  condenseButton.addEventListener("click", condenseVapor);
  collectElixirButton.addEventListener("click", collectPureElixir);
  vaporTypeButtons.forEach((button, index) => {
    button.addEventListener("click", () => selectVaporType(index));
  });
  ventButtons.forEach((button, index) => {
    button.addEventListener("click", () => toggleVent(index));
  });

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
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * WIDTH;
    const y = (event.clientY - rect.top) / rect.height * HEIGHT;
    const ventIndex = vents.findIndex(vent => Math.abs(x - vent.x) < 25 && Math.abs(y - vent.y) < 24);
    if (ventIndex >= 0) {
      toggleVent(ventIndex);
      return;
    }
    if (phase === "playing" && pureElixir > 0 &&
        Math.hypot(x - ELIXIR_OUTPUT_X, y - ELIXIR_OUTPUT_Y) < 34) {
      collectPureElixir();
      return;
    }
    if (phase === "playing") player.x = Math.max(48, Math.min(WIDTH - 48, x));
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && phase === "playing") togglePause();
  });

  resizeCanvas();
  updateThermalCycle();
  updateHud();
  updateVentControls();
  showOverlay("ready");
  requestAnimationFrame(gameLoop);
})();
