// ================= CANVAS =================
const canvas = document.getElementById("shootingCanvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// ================= GLOBAL STATES =================
let showGreeting = false;
let greetingAlpha = 0;
let greetingScale = 0.8;
let subGreetingAlpha = 0;

let particles = [];
let shockwaves = [];
let rockets = [];

let flashAlpha = 0;
let celebrationMode = false;

// ================= SHOOTING STAR =================
class ShootingStar {
  constructor() {
    this.startX = canvas.width;
    this.startY = canvas.height * 0.25;

    this.endX = canvas.width * 0.25;
    this.endY = canvas.height * 0.9;

    this.x = this.startX;
    this.y = this.startY;

    this.duration = 3800;
    this.startTime = performance.now();

    this.trail = [];
    this.maxTrail = 40;

    this.done = false;
    this.blasted = false;
  }

  update(t) {
    const p = Math.min((t - this.startTime) / this.duration, 1);

    this.x = this.startX + (this.endX - this.startX) * p;
    this.y = this.startY + (this.endY - this.startY) * p;

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > this.maxTrail) this.trail.shift();

    if (p >= 1) this.done = true;
  }

  draw() {
    for (let i = 0; i < this.trail.length - 1; i++) {
      const a = i / this.trail.length;
      ctx.strokeStyle = `rgba(255,220,180,${a})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.trail[i].x, this.trail[i].y);
      ctx.lineTo(this.trail[i + 1].x, this.trail[i + 1].y);
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 10);
    glow.addColorStop(0, "white");
    glow.addColorStop(1, "rgba(255,200,150,0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ================= BLAST PARTICLE (WITH TRAILS) =================
class BlastParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3 + 1.5;

    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    this.alpha = 1;
    this.decay = Math.random() * 0.015 + 0.01;

    this.gravity = 0.05;
    this.friction = 0.98;

    this.size = Math.random() * 2 + 1;

    this.trail = [];
    this.maxTrail = 6;
  }

  update() {
    this.vx *= this.friction;
    this.vy *= this.friction;
    this.vy += this.gravity;

    this.x += this.vx;
    this.y += this.vy;

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > this.maxTrail) this.trail.shift();

    this.alpha -= this.decay;
    if (this.alpha < 0) this.alpha = 0;
  }

  draw() {
    // 🔥 Trail
    for (let i = 0; i < this.trail.length - 1; i++) {
      const a = (i / this.trail.length) * this.alpha;
      ctx.strokeStyle = `rgba(255,200,120,${a})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(this.trail[i].x, this.trail[i].y);
      ctx.lineTo(this.trail[i + 1].x, this.trail[i + 1].y);
      ctx.stroke();
    }

    // Core spark
    ctx.fillStyle = `rgba(255,200,120,${this.alpha})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ================= SHOCKWAVE =================
class Shockwave {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = 0;
    this.alpha = 0.5;
  }

  update() {
    this.r += 6;
    this.alpha -= 0.02;
  }

  draw() {
    ctx.strokeStyle = `rgba(255,200,120,${this.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ================= ROCKET =================
class Rocket {
  constructor(x) {
    this.x = x;
    this.y = canvas.height;
    this.vy = -(6 + Math.random() * 8);
    this.dead = false;
  }

  update() {
    this.y += this.vy;
    this.vy += 0.15;

    if (this.vy > 0 && !this.dead) {
      this.dead = true;

      for (let i = 1; i < 90; i++) {
        particles.push(new BlastParticle(this.x, this.y));
      }

      shockwaves.push(new Shockwave(this.x, this.y));
      // flashAlpha = 0.5;
    }
  }

  draw() {
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(this.x, this.y, 2, 0, Math.PI * 3);
    ctx.fill();
  }
}

// ================= MAIN LOOP =================
let star = null;
let starStarted = false;

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (flashAlpha > 0) {
    ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    flashAlpha -= 0.07;
  }

  if (star) {
    star.update(performance.now());
    star.draw();

    if (star.done && !star.blasted) {
      for (let i = 0; i < 120; i++) {
        particles.push(new BlastParticle(star.x, star.y));
      }
      shockwaves.push(new Shockwave(star.x, star.y));
      flashAlpha = 1;

      star.blasted = true;
      star = null;
    }
  }

  particles = particles.filter(p => {
    p.update();
    p.draw();
    return p.alpha > 0;
  });

  shockwaves = shockwaves.filter(s => {
    s.update();
    s.draw();
    return s.alpha > 0;
  });

  if (celebrationMode && Math.random() < 0.05) {
    rockets.push(new Rocket(Math.random() * canvas.width));
  }

  rockets = rockets.filter(r => {
    r.update();
    r.draw();
    return !r.dead;
  });

  if (showGreeting) {
    if (greetingAlpha < 1) greetingAlpha += 0.01;
    if (greetingScale < 1) greetingScale += 0.003;
    if (greetingAlpha > 0.9 && subGreetingAlpha < 1) subGreetingAlpha += 0.015;

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(greetingScale, greetingScale);
    ctx.textAlign = "center";

    const base = Math.min(canvas.width, canvas.height);
    ctx.globalAlpha = greetingAlpha;
    ctx.font = `bold ${base * 0.09}px 'Brush Script MT', cursive`;
    ctx.shadowColor = "rgba(255,200,120,0.8)";
    ctx.shadowBlur = 30;
    ctx.fillStyle = "#FFD88A";
    ctx.fillText("Happy New Year 2026", 0, -10);

    ctx.globalAlpha = subGreetingAlpha;
    ctx.shadowBlur = 10;
    ctx.font = `${base * 0.035}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#fff";
    ctx.fillText(
      "May this year bring peace, growth & happiness ✨",
      0,
      base * 0.07
    );

    ctx.restore();
  }

  requestAnimationFrame(animate);
}
animate();

// ================= COUNTDOWN =================
let count = 5;
const countdownEl = document.getElementById("countdown");

function startCountdown() {
  countdownEl.textContent = count;

  const timer = setInterval(() => {
    count--;
    countdownEl.textContent = count;

    if (count === 4 && !starStarted) {
      star = new ShootingStar();
      starStarted = true;
    }

    if (count === 0) {
      clearInterval(timer);
      countdownEl.style.display = "none";
      showGreeting = true;
      celebrationMode = true;
    }
  }, 1000);
}
startCountdown();
