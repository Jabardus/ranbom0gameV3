// ================= SETUP =================
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.onresize = () => {
  resize();
  buildMenu();
};
resize();

let keys = {},
  mouse = { x: 0, y: 0 },
  cam = { x: 0, y: 0 };
let bullets = [],
  enemies = [],
  bloods = [],
  walls = [],
  doors = [],
  floors = [],
  props = [];
let particles = [];
let score = 0,
  level = 1;
let gameState = "menu";
let highScore = 0;

let sfxVolume = 0.7;
let musicVolume = 0.4;

// ================= AUDIO SYSTEM =================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let musicNodes = [];
let isMusicPlaying = false;

// Sound effect generator
function playSound(type) {
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  gainNode.gain.value = sfxVolume * 0.15;

  switch (type) {
    case "ar": // Assault Rifle - sharp crack
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        50,
        audioCtx.currentTime + 0.1,
      );
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioCtx.currentTime + 0.1,
      );
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
      break;

    case "shotgun": // Shotgun - deep boom
      oscillator.type = "sawtooth";
      oscillator.frequency.setValueAtTime(100, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        30,
        audioCtx.currentTime + 0.3,
      );
      gainNode.gain.setValueAtTime(sfxVolume * 0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioCtx.currentTime + 0.3,
      );
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.3);
      break;

    case "bat": // Bat/Melee - whoosh
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        200,
        audioCtx.currentTime + 0.2,
      );
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioCtx.currentTime + 0.2,
      );
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.2);
      break;

    case "hit": // Enemy hit sound
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        100,
        audioCtx.currentTime + 0.15,
      );
      gainNode.gain.setValueAtTime(sfxVolume * 0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioCtx.currentTime + 0.15,
      );
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15);
      break;
  }
}

// Action music generator
function startMusic() {
  if (isMusicPlaying) return;
  isMusicPlaying = true;

  // Bass line
  const bass = audioCtx.createOscillator();
  const bassGain = audioCtx.createGain();
  bass.type = "sine";
  bass.frequency.value = 55; // A1
  bassGain.gain.value = musicVolume * 0.3;
  bass.connect(bassGain);
  bassGain.connect(audioCtx.destination);
  bass.start();
  musicNodes.push({ osc: bass, gain: bassGain });

  // Rhythm pattern
  setInterval(() => {
    if (!isMusicPlaying) return;
    const rhythm = audioCtx.createOscillator();
    const rhythmGain = audioCtx.createGain();
    rhythm.type = "square";
    rhythm.frequency.value = 110; // A2
    rhythmGain.gain.value = musicVolume * 0.15;
    rhythm.connect(rhythmGain);
    rhythmGain.connect(audioCtx.destination);
    rhythm.start();
    rhythmGain.gain.exponentialRampToValueAtTime(
      0.01,
      audioCtx.currentTime + 0.3,
    );
    rhythm.stop(audioCtx.currentTime + 0.3);
  }, 500);

  // Melody line
  const melodyNotes = [220, 247, 262, 294, 330]; // A3, B3, C4, D4, E4
  let melodyIndex = 0;

  setInterval(() => {
    if (!isMusicPlaying) return;
    const melody = audioCtx.createOscillator();
    const melodyGain = audioCtx.createGain();
    melody.type = "triangle";
    melody.frequency.value = melodyNotes[melodyIndex % melodyNotes.length];
    melodyIndex++;
    melodyGain.gain.value = musicVolume * 0.1;
    melody.connect(melodyGain);
    melodyGain.connect(audioCtx.destination);
    melody.start();
    melodyGain.gain.exponentialRampToValueAtTime(
      0.01,
      audioCtx.currentTime + 0.4,
    );
    melody.stop(audioCtx.currentTime + 0.4);
  }, 750);
}

function stopMusic() {
  isMusicPlaying = false;
  musicNodes.forEach((node) => {
    node.osc.stop();
  });
  musicNodes = [];
}

function updateMusicVolume() {
  musicNodes.forEach((node) => {
    node.gain.gain.value = musicVolume * 0.3;
  });
}

// ================= INPUT =================
document.onkeydown = (e) => (keys[e.key.toLowerCase()] = true);
document.onkeyup = (e) => (keys[e.key.toLowerCase()] = false);

let mouseDown = false;
canvas.onmousemove = (e) => {
  let r = canvas.getBoundingClientRect();
  mouse.x = e.clientX - r.left;
  mouse.y = e.clientY - r.top;

  if (gameState === "options" && mouseDown) {
    let popupX = canvas.width / 2 - 200;
    let popupY = canvas.height / 2 - 100;

    // Music slider
    if (mouse.y > popupY && mouse.y < popupY + 40) {
      let sliderX = popupX + 120;
      musicVolume = Math.min(1, Math.max(0, (mouse.x - sliderX) / 250));
      updateMusicVolume(); // Update music volume in real-time
    }
    // SFX slider
    if (mouse.y > popupY + 80 && mouse.y < popupY + 120) {
      let sliderX = popupX + 120;
      sfxVolume = Math.min(1, Math.max(0, (mouse.x - sliderX) / 250));
    }
  }
};

canvas.onmousedown = () => {
  mouseDown = true;

  if (gameState === "menu") {
    buttons.forEach((b) => b.click());
  }

  if (gameState === "controls") {
    // Click anywhere to close controls popup
    gameState = "menu";
  }

  if (gameState === "options") {
    // Click outside popup or on close area to close
    let popupX = canvas.width / 2 - 250;
    let popupY = canvas.height / 2 - 200;
    if (
      mouse.x < popupX ||
      mouse.x > popupX + 500 ||
      mouse.y < popupY ||
      mouse.y > popupY + 400
    ) {
      gameState = "menu";
    }
    // Check close button
    if (
      mouse.x > canvas.width / 2 - 60 &&
      mouse.x < canvas.width / 2 + 60 &&
      mouse.y > canvas.height / 2 + 140 &&
      mouse.y < canvas.height / 2 + 180
    ) {
      gameState = "menu";
    }
  }
};
canvas.onmouseup = () => (mouseDown = false);

// ================= HELPERS =================
function dist(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}
function rectHit(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

// ================= PARTICLES =================
function spawnParticle(x, y, color, vx, vy, life) {
  particles.push({
    x,
    y,
    vx: vx || (Math.random() - 0.5) * 4,
    vy: vy || (Math.random() - 0.5) * 4,
    life: life || 30,
    maxLife: life || 30,
    color,
    size: 3 + Math.random() * 3,
  });
}

function updateParticles() {
  particles = particles.filter((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.95;
    p.vy *= 0.95;
    p.life--;
    return p.life > 0;
  });
}

function drawParticles() {
  particles.forEach((p) => {
    let alpha = p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

// ================= COLLISION =================
function blocked(x, y) {
  for (let w of walls)
    if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) return true;
  for (let p of props)
    if (x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h) return true;
  for (let d of doors) {
    let b = d.blocks();
    if (b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true;
  }
  return false;
}

function lineBlocked(x1, y1, x2, y2) {
  let s = dist(x1, y1, x2, y2) / 6;
  for (let i = 0; i < s; i++) {
    let t = i / s;
    let x = x1 + (x2 - x1) * t;
    let y = y1 + (y2 - y1) * t;
    if (blocked(x, y)) return true;
  }
  return false;
}

// ================= DOOR =================
class Door {
  constructor(x, y, w, h) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.open = false;
    this.amount = 0;
  }
  update() {
    if (
      dist(player.x, player.y, this.x + this.w / 2, this.y + this.h / 2) < 45 ||
      keys.e
    )
      this.open = true;
    if (this.open && this.amount < 1) this.amount += 0.15;
  }
  blocks() {
    if (this.amount >= 1) return null;
    return {
      x: this.x + this.amount * this.w,
      y: this.y,
      w: this.w * (1 - this.amount),
      h: this.h,
    };
  }
  draw() {
    let b = this.blocks();
    if (!b) return;

    // Wood texture with grain
    ctx.fillStyle = "#5c3a1f";
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Door panels
    ctx.strokeStyle = "#3d2814";
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x + 4, b.y + 6, b.w - 8, b.h / 2 - 10);
    ctx.strokeRect(b.x + 4, b.y + b.h / 2 + 4, b.w - 8, b.h / 2 - 10);

    // Door handle
    ctx.fillStyle = "#d4af37";
    ctx.beginPath();
    ctx.arc(b.x + b.w - 10, b.y + b.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Wood grain details
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = "rgba(61,40,20,0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(b.x + 8, b.y + 10 + i * 10);
      ctx.lineTo(b.x + b.w - 8, b.y + 10 + i * 10);
      ctx.stroke();
    }
  }
}

// ================= PLAYER =================
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.speed = 3;
    this.angle = 0;
    this.cooldown = 0;
    this.weapon = 1;
    this.hp = 100;
    this.walkFrame = 0;
  }

  update() {
    if (gameState !== "game") return;

    if (keys["1"]) this.weapon = 1;
    if (keys["2"]) this.weapon = 2;
    if (keys["3"]) this.weapon = 3;

    let ax = 0,
      ay = 0;
    if (keys.a) ax--;
    if (keys.d) ax++;
    if (keys.w) ay--;
    if (keys.s) ay++;

    let l = Math.hypot(ax, ay);
    if (l) {
      ax /= l;
      ay /= l;
      this.walkFrame += 0.2;
    }

    let sp = keys.shift ? 1.4 : this.speed;
    this.move(ax * sp, 0);
    this.move(0, ay * sp);

    this.angle = Math.atan2(mouse.y + cam.y - this.y, mouse.x + cam.x - this.x);

    if (mouseDown && this.cooldown <= 0) {
      let a = this.angle;

      if (this.weapon === 1) {
        bullets.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(a) * 11,
          vy: Math.sin(a) * 11,
          life: 90,
          enemy: false,
        });
        this.cooldown = 12;
        playSound("ar"); // AR sound effect
        // Muzzle flash particles
        for (let i = 0; i < 3; i++) {
          spawnParticle(
            this.x + Math.cos(a) * 15,
            this.y + Math.sin(a) * 15,
            "#ffaa00",
            Math.cos(a) * 2,
            Math.sin(a) * 2,
            8,
          );
        }
      }

      if (this.weapon === 2) {
        for (let i = 0; i < 8; i++) {
          let s = a + (Math.random() - 0.5) * 0.5;
          bullets.push({
            x: this.x,
            y: this.y,
            vx: Math.cos(s) * 9,
            vy: Math.sin(s) * 9,
            life: 50,
            enemy: false,
          });
        }
        this.cooldown = 70;
        playSound("shotgun"); // Shotgun sound effect
        // Shotgun blast particles
        for (let i = 0; i < 8; i++) {
          spawnParticle(
            this.x + Math.cos(a) * 15,
            this.y + Math.sin(a) * 15,
            "#ff8800",
            Math.cos(a + (Math.random() - 0.5) * 0.5) * 3,
            Math.sin(a + (Math.random() - 0.5) * 0.5) * 3,
            10,
          );
        }
      }

      if (this.weapon === 3) {
        playSound("bat"); // Bat sound effect
        enemies = enemies.filter((e) => {
          if (dist(this.x, this.y, e.x, e.y) < 40) {
            spawnBlood(e.x, e.y, 30);
            score += 600;
            playSound("hit"); // Hit sound effect
            // Impact particles
            for (let i = 0; i < 8; i++) {
              spawnParticle(
                e.x,
                e.y,
                "#ff0000",
                (Math.random() - 0.5) * 6,
                (Math.random() - 0.5) * 6,
                20,
              );
            }
            return false;
          }
          return true;
        });
        this.cooldown = 30;
      }
    }

    if (this.cooldown > 0) this.cooldown--;
    if (keys[" "]) this.execute();
  }

  move(dx, dy) {
    this.x += dx;
    let b = { x: this.x - 8, y: this.y - 8, w: 16, h: 16 };
    for (let w of walls) if (rectHit(b, w)) this.x -= dx;
    for (let p of props) if (rectHit(b, p)) this.x -= dx;
    for (let d of doors) {
      let k = d.blocks();
      if (k && rectHit(b, k)) this.x -= dx;
    }

    this.y += dy;
    b = { x: this.x - 8, y: this.y - 8, w: 16, h: 16 };
    for (let w of walls) if (rectHit(b, w)) this.y -= dy;
    for (let p of props) if (rectHit(b, p)) this.y -= dy;
    for (let d of doors) {
      let k = d.blocks();
      if (k && rectHit(b, k)) this.y -= dy;
    }
  }

  execute() {
    playSound("bat"); // Execute swing sound
    enemies = enemies.filter((e) => {
      let d = dist(this.x, this.y, e.x, e.y);
      let a = Math.atan2(e.y - this.y, e.x - this.x);
      if (d < 35 && Math.abs(this.angle - a) < 0.8) {
        spawnBlood(e.x, e.y, 35);
        score += 1000;
        playSound("hit"); // Execute hit sound
        // Execute particles
        for (let i = 0; i < 15; i++) {
          spawnParticle(
            e.x,
            e.y,
            "#ff0000",
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 8,
            30,
          );
        }
        return false;
      }
      return true;
    });
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(2, 12, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body with tactical vest
    ctx.fillStyle = "#2a2a3a";
    ctx.fillRect(-7, -6, 14, 18);

    // Vest details
    ctx.fillStyle = "#3a3a4a";
    ctx.fillRect(-6, -5, 12, 4);
    ctx.fillRect(-6, 2, 12, 4);

    // Arms
    let wobble = Math.sin(this.walkFrame) * 2;
    ctx.fillStyle = "#d8c6b2";
    ctx.fillRect(-8, -2 + wobble, 3, 8);
    ctx.fillRect(5, -2 - wobble, 3, 8);

    // Head
    ctx.fillStyle = "#d8c6b2";
    ctx.beginPath();
    ctx.arc(0, -10, 6, 0, Math.PI * 2);
    ctx.fill();

    // Helmet/hair
    ctx.fillStyle = "#3d2814";
    ctx.beginPath();
    ctx.arc(0, -12, 6, Math.PI, Math.PI * 2);
    ctx.fill();

    // Weapon
    if (this.weapon === 1) {
      ctx.fillStyle = "#4a4a5a";
      ctx.fillRect(6, -2, 12, 3);
      ctx.fillStyle = "#2a2a3a";
      ctx.fillRect(14, -3, 4, 5);
    } else if (this.weapon === 2) {
      ctx.fillStyle = "#6a4a3a";
      ctx.fillRect(6, -3, 14, 6);
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(16, -4, 4, 8);
    } else {
      ctx.fillStyle = "#5a3a2a";
      ctx.fillRect(6, -2, 16, 4);
      ctx.fillStyle = "#8a6a5a";
      ctx.fillRect(18, -3, 4, 6);
    }

    ctx.restore();
  }
}

// ================= ENEMY =================
class Enemy {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.weapon = Math.random() < 0.33 ? 1 : Math.random() < 0.5 ? 2 : 3;
    this.cooldown = 0;
    this.skin = Math.random() < 0.5 ? "#e6c7a1" : "#c49a6c";
    this.clothes = `hsl(${Math.random() * 360},50%,${30 + Math.random() * 20}%)`;
    this.wanderDir = Math.random() * Math.PI * 2;
    this.wanderTimer = 60 + Math.random() * 120;
    this.walkFrame = 0;
  }

  update() {
    let d = dist(this.x, this.y, player.x, player.y);

    if (!lineBlocked(this.x, this.y, player.x, player.y) && d < 320) {
      let a = Math.atan2(player.y - this.y, player.x - this.x);

      if (this.weapon === 3) {
        this.move(Math.cos(a) * 1.8, Math.sin(a) * 1.8);
        this.walkFrame += 0.3;
        if (d < 30) {
          player.hp -= 0.4;
          // Hit particles on player
          if (Math.random() < 0.1) {
            spawnParticle(
              player.x,
              player.y,
              "#ff6666",
              (Math.random() - 0.5) * 3,
              (Math.random() - 0.5) * 3,
              15,
            );
          }
        }
      } else {
        if (d > 160) {
          this.move(Math.cos(a), Math.sin(a));
          this.walkFrame += 0.2;
        }
        if (this.cooldown <= 0) {
          bullets.push({
            x: this.x,
            y: this.y,
            vx: Math.cos(a) * 9,
            vy: Math.sin(a) * 9,
            life: 90,
            enemy: true,
          });
          this.cooldown = 55;
          // Enemy muzzle flash
          spawnParticle(
            this.x + Math.cos(a) * 12,
            this.y + Math.sin(a) * 12,
            "#ff9900",
            Math.cos(a) * 2,
            Math.sin(a) * 2,
            6,
          );
        }
      }
    } else {
      this.wanderTimer--;
      if (this.wanderTimer <= 0) {
        this.wanderDir = Math.random() * Math.PI * 2;
        this.wanderTimer = 60 + Math.random() * 120;
      }
      this.move(Math.cos(this.wanderDir) * 0.6, Math.sin(this.wanderDir) * 0.6);
      this.walkFrame += 0.15;
    }

    if (this.cooldown > 0) this.cooldown--;
  }

  move(dx, dy) {
    this.x += dx;
    let b = { x: this.x - 7, y: this.y - 7, w: 14, h: 14 };
    for (let w of walls) if (rectHit(b, w)) this.x -= dx;
    for (let p of props) if (rectHit(b, p)) this.x -= dx;
    for (let d of doors) {
      let k = d.blocks();
      if (k && rectHit(b, k)) this.x -= dx;
    }

    this.y += dy;
    b = { x: this.x - 7, y: this.y - 7, w: 14, h: 14 };
    for (let w of walls) if (rectHit(b, w)) this.y -= dy;
    for (let p of props) if (rectHit(b, p)) this.y -= dy;
    for (let d of doors) {
      let k = d.blocks();
      if (k && rectHit(b, k)) this.y -= dy;
    }
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 10, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(-this.x, -this.y);

    // Body with clothes
    let wobble = Math.sin(this.walkFrame);
    ctx.fillStyle = this.clothes;
    ctx.fillRect(this.x - 7, this.y - 6, 14, 18);

    // Arms
    ctx.fillStyle = this.skin;
    ctx.fillRect(this.x - 9, this.y - 2 + wobble * 2, 3, 8);
    ctx.fillRect(this.x + 6, this.y - 2 - wobble * 2, 3, 8);

    // Head
    ctx.fillStyle = this.skin;
    ctx.beginPath();
    ctx.arc(this.x, this.y - 10, 5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#000";
    ctx.fillRect(this.x - 2, this.y - 11, 1, 1);
    ctx.fillRect(this.x + 1, this.y - 11, 1, 1);

    ctx.restore();
  }
}

// ================= BLOOD =================
function spawnBlood(x, y, m) {
  bloods.push({ x, y, r: 2, max: m, splats: [] });
  // Create blood splatter
  for (let i = 0; i < 8; i++) {
    bloods[bloods.length - 1].splats.push({
      dx: (Math.random() - 0.5) * m * 0.4,
      dy: (Math.random() - 0.5) * m * 0.4,
      size: 2 + Math.random() * 4,
    });
  }
}

function drawBlood() {
  bloods.forEach((b) => {
    if (b.r < b.max) b.r += 0.5;

    // Main blood pool
    let gradient = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    gradient.addColorStop(0, "#aa0000");
    gradient.addColorStop(0.6, "#660000");
    gradient.addColorStop(1, "rgba(100,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    // Blood splatters
    ctx.fillStyle = "#880000";
    b.splats.forEach((s) => {
      ctx.beginPath();
      ctx.arc(b.x + s.dx, b.y + s.dy, s.size, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

// ================= MAP =================
function addProps(x, y, w, h, count, color) {
  for (let i = 0; i < count; i++) {
    let tries = 0;
    while (tries < 40) {
      let px = x + 50 + Math.random() * (w - 100);
      let py = y + 50 + Math.random() * (h - 100);
      let pw = 30 + Math.random() * 20;
      let ph = 30 + Math.random() * 20;
      let p = { x: px, y: py, w: pw, h: ph, color, type: Math.random() };
      if (
        !walls.some((w) => rectHit(p, w)) &&
        !props.some((pr) => rectHit(p, pr))
      ) {
        props.push(p);
        break;
      }
      tries++;
    }
  }
}

function buildRoom(x, y, w, h, en, doorY) {
  floors.push({
    x,
    y,
    w,
    h,
    c: ["#352838", "#283844", "#384428", "#443828"][(Math.random() * 4) | 0],
  });
  let propColor = `hsl(${Math.random() * 360},40%,35%)`;

  walls.push({ x, y, w, h: 12 });
  walls.push({ x, y: y + h, w, h: 12 });
  walls.push({ x: x + w, y, w: 12, h });

  let gapTop = doorY - y;
  let gapBottom = y + h - (doorY + 50);

  if (gapTop > 0) walls.push({ x, y, w: 12, h: gapTop });
  if (gapBottom > 0) walls.push({ x, y: doorY + 50, w: 12, h: gapBottom });

  addProps(x, y, w, h, 3 + level, propColor);

  for (let i = 0; i < en; i++) {
    let ex, ey;
    let attempts = 0;
    let validSpawn = false;
    do {
      ex = x + 80 + Math.random() * (w - 160);
      ey = y + 80 + Math.random() * (h - 160);
      attempts++;

      // Check if enemy bounding box collides with any props or walls
      let enemyBox = { x: ex - 7, y: ey - 7, w: 14, h: 14 };
      validSpawn = true;

      for (let p of props) {
        if (rectHit(enemyBox, p)) {
          validSpawn = false;
          break;
        }
      }

      if (validSpawn) {
        for (let w of walls) {
          if (rectHit(enemyBox, w)) {
            validSpawn = false;
            break;
          }
        }
      }
    } while (!validSpawn && attempts < 100);

    if (validSpawn) {
      enemies.push(new Enemy(ex, ey));
    }
  }
}

function genLevel() {
  walls = [];
  doors = [];
  floors = [];
  enemies = [];
  bullets = [];
  bloods = [];
  props = [];
  particles = [];

  let roomCount = 4;
  let roomSize = 220 + level * 40;

  let hallX = 350,
    hallY = 80,
    hallW = 120,
    hallH = roomCount * (roomSize + 120);

  floors.push({ x: hallX, y: hallY, w: hallW, h: hallH, c: "#2a2a3a" });

  walls.push({ x: hallX, y: hallY, w: 12, h: hallH });
  walls.push({ x: hallX, y: hallY, w: hallW, h: 12 });
  walls.push({ x: hallX, y: hallY + hallH, w: hallW, h: 12 });

  let cursor = hallY + 120;
  let wallCursor = hallY;

  for (let i = 0; i < roomCount; i++) {
    let ry = cursor;
    let rx = hallX + hallW + 40;
    let doorY = ry + roomSize / 2 - 25;

    buildRoom(rx, ry, roomSize, roomSize, 2 + level, doorY);

    let topH = doorY - wallCursor;
    if (topH > 0)
      walls.push({ x: hallX + hallW, y: wallCursor, w: 12, h: topH });

    doors.push(new Door(hallX + hallW, doorY, 40, 50));

    wallCursor = doorY + 50;
    cursor += roomSize + 120;
  }

  let bottomH = hallY + hallH - wallCursor;
  if (bottomH > 0)
    walls.push({ x: hallX + hallW, y: wallCursor, w: 12, h: bottomH });

  player.x = hallX + hallW / 2;
  player.y = hallY + 80;
  player.hp = 100;
}

// ================= BULLETS =================
function updateBullets() {
  bullets = bullets.filter((b) => {
    b.x += b.vx;
    b.y += b.vy;
    b.life--;

    if (b.life <= 0 || blocked(b.x, b.y)) {
      // Impact particles
      if (blocked(b.x, b.y)) {
        for (let i = 0; i < 3; i++) {
          spawnParticle(
            b.x,
            b.y,
            "#ffaa00",
            (Math.random() - 0.5) * 3,
            (Math.random() - 0.5) * 3,
            10,
          );
        }
      }
      return false;
    }

    if (b.enemy) {
      if (dist(b.x, b.y, player.x, player.y) < 12) {
        player.hp -= 8;
        // Blood particles on hit
        for (let i = 0; i < 5; i++) {
          spawnParticle(
            player.x,
            player.y,
            "#ff3333",
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 4,
            15,
          );
        }
        return false;
      }
    } else {
      let hit = false;
      enemies = enemies.filter((e) => {
        if (dist(b.x, b.y, e.x, e.y) < 12) {
          spawnBlood(e.x, e.y, 30);
          score += 600;
          playSound("hit"); // Hit sound effect
          // Hit particles
          for (let i = 0; i < 10; i++) {
            spawnParticle(
              e.x,
              e.y,
              "#ff0000",
              (Math.random() - 0.5) * 6,
              (Math.random() - 0.5) * 6,
              20,
            );
          }
          hit = true;
          return false;
        }
        return true;
      });
      if (hit) return false;
    }

    return true;
  });
}

function drawBullets() {
  bullets.forEach((b) => {
    // Bullet glow
    let gradient = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 6);
    gradient.addColorStop(0, b.enemy ? "#ff6600" : "#ffff00");
    gradient.addColorStop(1, "rgba(255,255,0,0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
    ctx.fill();

    // Bullet core
    ctx.fillStyle = b.enemy ? "#ff3300" : "#ffff66";
    ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
  });
}

// ================= LIGHTING =================
function drawLighting() {
  let g = ctx.createRadialGradient(
    player.x,
    player.y,
    60,
    player.x,
    player.y,
    480,
  );
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,.75)");
  ctx.fillStyle = g;
  ctx.fillRect(cam.x, cam.y, canvas.width, canvas.height);
}

// ================= MENU =================
class Button {
  constructor(x, y, w, h, text, fn) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.text = text;
    this.fn = fn;
    this.phase = Math.random() * 10;
  }
  hover() {
    return (
      mouse.x > this.x &&
      mouse.x < this.x + this.w &&
      mouse.y > this.y &&
      mouse.y < this.y + this.h
    );
  }
  draw(t) {
    let breathe = Math.sin(t * 0.05 + this.phase) * 6;
    let yy = this.y + breathe;

    // Button shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(this.x + 4, yy + 4, this.w, this.h);

    // Button gradient
    let gradient = ctx.createLinearGradient(this.x, yy, this.x, yy + this.h);
    if (this.hover()) {
      gradient.addColorStop(0, "#ff88dd");
      gradient.addColorStop(1, "#ff44aa");
    } else {
      gradient.addColorStop(0, "#33ddcc");
      gradient.addColorStop(1, "#11bbaa");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(this.x, yy, this.w, this.h);

    // Button border
    ctx.strokeStyle = this.hover() ? "#ffaaee" : "#55ffee";
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x, yy, this.w, this.h);

    ctx.fillStyle = "#111";
    ctx.font = "bold 26px Arial";
    ctx.textAlign = "center";
    ctx.fillText(this.text, this.x + this.w / 2, yy + 32);
    ctx.textAlign = "left";
  }
  click() {
    if (this.hover()) this.fn();
  }
}

const buttons = [];
let menuTime = 0;

function buildMenu() {
  buttons.length = 0;

  let cx = canvas.width / 2 - 150;
  let y = canvas.height / 2 - 80;

  buttons.push(
    new Button(cx, y, 300, 48, "START GAME", () => {
      score = 0;
      level = 1;
      genLevel();
      gameState = "game";
      document.body.requestFullscreen?.();
      // Resume audio context and start music
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      startMusic();
    }),
  );

  y += 70;
  buttons.push(
    new Button(cx, y, 300, 48, "CONTROLS", () => (gameState = "controls")),
  );

  y += 70;
  buttons.push(
    new Button(cx, y, 300, 48, "OPTIONS", () => (gameState = "options")),
  );

  y += 70;
  buttons.push(new Button(cx, y, 300, 48, "EXIT GAME", () => window.close()));
}

buildMenu();

function drawMenu() {
  menuTime++;

  // Animated gradient background
  let g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, "#3a0050");
  g.addColorStop(1, "#0a001f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Animated stripes
  for (let i = 0; i < 80; i++) {
    let x = (i * 140 + menuTime * 2) % canvas.width;
    let y = 100 + Math.sin(menuTime * 0.01 + i) * 40;
    ctx.fillStyle = "rgba(255,80,180,.08)";
    ctx.fillRect(x, y, 80, canvas.height);
  }

  // Title with glow
  ctx.shadowColor = "#ff55cc";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#ff55cc";
  ctx.font = "bold 72px Arial";
  ctx.textAlign = "center";
  ctx.fillText("Top Down Shooter", canvas.width / 2, 150);
  ctx.shadowBlur = 0;
  ctx.textAlign = "left";

  ctx.font = "20px Arial";
  ctx.fillStyle = "white";
  ctx.fillText("High Score: " + highScore, 20, 40);

  buttons.forEach((b) => b.draw(menuTime));
}

function drawControls() {
  // Semi-transparent overlay
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Popup box
  let popupX = canvas.width / 2 - 300;
  let popupY = canvas.height / 2 - 200;
  let popupW = 600;
  let popupH = 400;

  // Popup shadow
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(popupX + 8, popupY + 8, popupW, popupH);

  // Popup background
  let gradient = ctx.createLinearGradient(
    popupX,
    popupY,
    popupX,
    popupY + popupH,
  );
  gradient.addColorStop(0, "#2a2a3a");
  gradient.addColorStop(1, "#1a1a2a");
  ctx.fillStyle = gradient;
  ctx.fillRect(popupX, popupY, popupW, popupH);

  // Popup border
  ctx.strokeStyle = "#22e0d0";
  ctx.lineWidth = 3;
  ctx.strokeRect(popupX, popupY, popupW, popupH);

  // Title
  ctx.fillStyle = "#22e0d0";
  ctx.font = "bold 42px Arial";
  ctx.textAlign = "center";
  ctx.fillText("CONTROLS", canvas.width / 2, popupY + 60);

  // Controls list
  ctx.font = "24px Arial";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  let textX = popupX + 60;
  let textY = popupY + 120;

  ctx.fillText("WASD - Move", textX, textY);
  ctx.fillText("SHIFT - Sprint", textX, textY + 40);
  ctx.fillText("Mouse - Aim & Shoot", textX, textY + 80);
  ctx.fillText("SPACE - Execute", textX, textY + 120);
  ctx.fillText("1 - Assault Rifle", textX, textY + 160);
  ctx.fillText("2 - Shotgun", textX, textY + 200);
  ctx.fillText("3 - Melee Weapon", textX, textY + 240);

  // Close instruction
  ctx.fillStyle = "#ff55cc";
  ctx.textAlign = "center";
  ctx.font = "20px Arial";
  ctx.fillText(
    "Click anywhere to close",
    canvas.width / 2,
    popupY + popupH - 30,
  );
  ctx.textAlign = "left";
}

function drawOptions() {
  // Semi-transparent overlay
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Popup box
  let popupX = canvas.width / 2 - 250;
  let popupY = canvas.height / 2 - 200;
  let popupW = 500;
  let popupH = 400;

  // Popup shadow
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(popupX + 8, popupY + 8, popupW, popupH);

  // Popup background
  let gradient = ctx.createLinearGradient(
    popupX,
    popupY,
    popupX,
    popupY + popupH,
  );
  gradient.addColorStop(0, "#2a2a3a");
  gradient.addColorStop(1, "#1a1a2a");
  ctx.fillStyle = gradient;
  ctx.fillRect(popupX, popupY, popupW, popupH);

  // Popup border
  ctx.strokeStyle = "#22e0d0";
  ctx.lineWidth = 3;
  ctx.strokeRect(popupX, popupY, popupW, popupH);

  // Title
  ctx.fillStyle = "#22e0d0";
  ctx.font = "bold 42px Arial";
  ctx.textAlign = "center";
  ctx.fillText("OPTIONS", canvas.width / 2, popupY + 60);

  ctx.textAlign = "left";
  ctx.font = "24px Arial";
  ctx.fillStyle = "#ffffff";

  let sliderX = popupX + 120;
  let sliderY1 = popupY + 120;
  let sliderY2 = popupY + 200;
  let sliderW = 250;

  // Music Volume label
  ctx.fillText("Music Volume", popupX + 40, sliderY1 + 7);

  // Music slider background
  ctx.fillStyle = "#333344";
  ctx.fillRect(sliderX, sliderY1, sliderW, 10);

  // Music slider fill
  ctx.fillStyle = "#22e0d0";
  ctx.fillRect(sliderX, sliderY1, musicVolume * sliderW, 10);

  // Music slider handle
  ctx.fillStyle = "#ff55cc";
  ctx.beginPath();
  ctx.arc(sliderX + musicVolume * sliderW, sliderY1 + 5, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Music percentage
  ctx.fillStyle = "#ffffff";
  ctx.font = "18px Arial";
  ctx.textAlign = "right";
  ctx.fillText(
    Math.round(musicVolume * 100) + "%",
    sliderX + sliderW + 50,
    sliderY1 + 8,
  );

  // SFX Volume label
  ctx.textAlign = "left";
  ctx.font = "24px Arial";
  ctx.fillText("SFX Volume", popupX + 40, sliderY2 + 7);

  // SFX slider background
  ctx.fillStyle = "#333344";
  ctx.fillRect(sliderX, sliderY2, sliderW, 10);

  // SFX slider fill
  ctx.fillStyle = "#22e0d0";
  ctx.fillRect(sliderX, sliderY2, sfxVolume * sliderW, 10);

  // SFX slider handle
  ctx.fillStyle = "#ff55cc";
  ctx.beginPath();
  ctx.arc(sliderX + sfxVolume * sliderW, sliderY2 + 5, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // SFX percentage
  ctx.fillStyle = "#ffffff";
  ctx.font = "18px Arial";
  ctx.textAlign = "right";
  ctx.fillText(
    Math.round(sfxVolume * 100) + "%",
    sliderX + sliderW + 50,
    sliderY2 + 8,
  );

  // Close button
  ctx.textAlign = "center";
  let closeX = canvas.width / 2 - 60;
  let closeY = popupY + popupH - 80;
  let closeW = 120;
  let closeH = 40;

  // Close button hover effect
  let isHovering =
    mouse.x > closeX &&
    mouse.x < closeX + closeW &&
    mouse.y > closeY &&
    mouse.y < closeY + closeH;

  ctx.fillStyle = isHovering ? "#ff55cc" : "#22e0d0";
  ctx.fillRect(closeX, closeY, closeW, closeH);

  ctx.fillStyle = "#111";
  ctx.font = "bold 22px Arial";
  ctx.fillText("CLOSE", canvas.width / 2, closeY + 27);

  ctx.textAlign = "left";
}

// ================= GAME =================
let player = new Player(0, 0);
genLevel();

function loop() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (
    gameState === "menu" ||
    gameState === "controls" ||
    gameState === "options"
  ) {
    drawMenu();
    if (gameState === "controls") drawControls();
    if (gameState === "options") drawOptions();
    requestAnimationFrame(loop);
    return;
  }

  if (player.hp <= 0) {
    highScore = Math.max(highScore, score);
    gameState = "menu";
    stopMusic(); // Stop music when returning to menu
    buildMenu();
    requestAnimationFrame(loop);
    return;
  }

  if (enemies.length === 0) {
    level++;
    genLevel();
  }

  cam.x += (player.x - cam.x - canvas.width / 2) * 0.1;
  cam.y += (player.y - cam.y - canvas.height / 2) * 0.1;
  ctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);

  // Draw floors with texture
  floors.forEach((f) => {
    ctx.fillStyle = f.c;
    ctx.fillRect(f.x, f.y, f.w, f.h);
    // Floor grid pattern
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let i = 0; i < f.w; i += 40) {
      ctx.beginPath();
      ctx.moveTo(f.x + i, f.y);
      ctx.lineTo(f.x + i, f.y + f.h);
      ctx.stroke();
    }
    for (let i = 0; i < f.h; i += 40) {
      ctx.beginPath();
      ctx.moveTo(f.x, f.y + i);
      ctx.lineTo(f.x + f.w, f.y + i);
      ctx.stroke();
    }
  });

  drawBlood();

  // Draw walls with texture
  walls.forEach((w) => {
    let gradient = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
    gradient.addColorStop(0, "#6a6a7a");
    gradient.addColorStop(1, "#4a4a5a");
    ctx.fillStyle = gradient;
    ctx.fillRect(w.x, w.y, w.w, w.h);

    // Wall highlight
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(w.x, w.y, w.w, 2);

    // Wall shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(w.x, w.y + w.h - 2, w.w, 2);
  });

  // Draw props with variety
  props.forEach((p) => {
    if (p.type < 0.3) {
      // Crate
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = "rgba(0,0,0,0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8);
    } else if (p.type < 0.6) {
      // Barrel
      let gradient = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
      gradient.addColorStop(0, p.color);
      gradient.addColorStop(0.5, "#8a8a9a");
      gradient.addColorStop(1, p.color);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(
        p.x + p.w / 2,
        p.y + p.h / 2,
        p.w / 2,
        p.h / 2,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    } else {
      // Table
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h - 10);
      ctx.fillRect(p.x + 5, p.y + p.h - 10, 5, 10);
      ctx.fillRect(p.x + p.w - 10, p.y + p.h - 10, 5, 10);
    }
  });

  doors.forEach((d) => {
    d.update();
    d.draw();
  });

  player.update();
  enemies.forEach((e) => e.update());
  updateBullets();
  updateParticles();

  drawParticles();
  drawBullets();
  enemies.forEach((e) => e.draw());
  player.draw();

  drawLighting();

  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // HUD with background
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(10, 10, 200, 90);

  ctx.fillStyle = "white";
  ctx.font = "bold 18px Arial";
  ctx.fillText("Score: " + score, 20, 30);
  ctx.fillText("Level: " + level, 20, 55);

  // HP bar
  ctx.fillText("HP:", 20, 80);
  ctx.fillStyle = "#333";
  ctx.fillRect(60, 67, 120, 16);
  let hpPercent = Math.max(0, player.hp) / 100;
  ctx.fillStyle =
    hpPercent > 0.5 ? "#33ff33" : hpPercent > 0.25 ? "#ffaa33" : "#ff3333";
  ctx.fillRect(60, 67, 120 * hpPercent, 16);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 67, 120, 16);

  requestAnimationFrame(loop);
}

loop();
