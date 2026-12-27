const canvas = document.querySelector("#sky");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;
let stars = [];
let meteors = [];

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const count = Math.floor((width * height) / 7500);
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 0.85 + 0.12,
    a: Math.random() * 0.55 + 0.12,
    speed: Math.random() * 0.015 + 0.003,
    phase: Math.random() * Math.PI * 2
  }));
}

function addMeteor() {
  const fromLeft = Math.random() > 0.42;
  const length = Math.random() * 95 + 70;
  meteors.push({
    x: fromLeft ? Math.random() * width * 0.82 : width * (0.35 + Math.random() * 0.65),
    y: -Math.random() * height * 0.25 - 20,
    vx: (fromLeft ? 1 : -1) * (Math.random() * 2.2 + 3.2),
    vy: Math.random() * 2.2 + 3.2,
    length,
    life: 1,
    fade: Math.random() * 0.012 + 0.012
  });
}

function draw(time) {
  ctx.clearRect(0, 0, width, height);

  for (const star of stars) {
    const alpha = star.a + Math.sin(time * star.speed + star.phase) * 0.12;
    ctx.beginPath();
    ctx.fillStyle = `rgba(224, 228, 238, ${Math.max(0.05, alpha)})`;
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (Math.random() < 0.0045) addMeteor();

  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.x += m.vx;
    m.y += m.vy;
    m.life -= m.fade;

    const mag = Math.hypot(m.vx, m.vy);
    const ux = m.vx / mag;
    const uy = m.vy / mag;
    const tailX = m.x - ux * m.length;
    const tailY = m.y - uy * m.length;
    const gradient = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
    gradient.addColorStop(0, "rgba(180, 205, 255, 0)");
    gradient.addColorStop(0.65, `rgba(180, 205, 255, ${0.12 * m.life})`);
    gradient.addColorStop(1, `rgba(255, 248, 224, ${0.9 * m.life})`);

    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(m.x, m.y);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.beginPath();
    ctx.fillStyle = `rgba(255, 248, 224, ${m.life})`;
    ctx.arc(m.x, m.y, 1.3, 0, Math.PI * 2);
    ctx.fill();

    if (m.life <= 0 || m.y > height + 100 || m.x > width + 150 || m.x < -150) {
      meteors.splice(i, 1);
    }
  }

  requestAnimationFrame(draw);
}

window.addEventListener("resize", resize);
resize();
requestAnimationFrame(draw);

function updateCountdown() {
  const now = new Date();
  let target = new Date(now.getFullYear(), 7, 12, 2, 0, 0);
  if (now >= target) target = new Date(now.getFullYear() + 1, 7, 12, 2, 0, 0);
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  document.querySelector("#days").textContent = String(days).padStart(2, "0");
  document.querySelector("#hours").textContent = String(hours).padStart(2, "0");
  document.querySelector("#minutes").textContent = String(minutes).padStart(2, "0");
}
updateCountdown();
setInterval(updateCountdown, 60000);

const soundButton = document.querySelector(".sound");
let audioContext;
let ambience;

soundButton.addEventListener("click", () => {
  const isOn = soundButton.getAttribute("aria-pressed") === "true";
  soundButton.setAttribute("aria-pressed", String(!isOn));
  soundButton.querySelector(".sound-label").textContent = isOn ? "SOUND OFF" : "SOUND ON";
  soundButton.setAttribute("aria-label", isOn ? "Turn ambient sound on" : "Turn ambient sound off");

  if (isOn) {
    if (ambience) ambience.gain.setTargetAtTime(0, audioContext.currentTime, 0.08);
  } else {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    ambience ||= (() => {
      const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 3, audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.018;
      const source = audioContext.createBufferSource();
      const gain = audioContext.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0.35;
      source.connect(gain).connect(audioContext.destination);
      source.start();
      return { gain };
    })();
    ambience.gain.setTargetAtTime(0.35, audioContext.currentTime, 0.12);
  }
});

const exploreButton = document.querySelector(".explore");
const proxyPanel = document.querySelector("#proxy-panel");
const proxyClose = document.querySelector(".proxy-close");
const proxyForm = document.querySelector("#proxy-form");
const proxyAddress = document.querySelector("#proxy-address");
const proxyFrame = document.querySelector("#proxy-frame");
const proxyStatus = document.querySelector("#proxy-status");

let scramjetController;
let scramjetFrame;

function setProxyOpen(isOpen) {
  proxyPanel.classList.toggle("is-open", isOpen);
  proxyPanel.setAttribute("aria-hidden", String(!isOpen));
  if (isOpen) {
    proxyAddress.focus();
  }
}

async function initScramjet() {
  if (!window.initBootstrap) {
    throw new Error("Scramjet bootstrap is unavailable");
  }
  scramjetController = await window.initBootstrap();
  scramjetFrame = scramjetController.createFrame(proxyFrame);
  proxyStatus.textContent = "Scramjet ready";
}

async function navigate(url) {
  try {
    proxyStatus.textContent = "Loading...";
    if (!scramjetController) await initScramjet();

    const trimmed = url.trim();
    if (!trimmed) return;

    let destination;
    if (/^(https?:\/\/)/i.test(trimmed)) {
      destination = trimmed;
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
      destination = `https://${trimmed}`;
    } else {
      destination = `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`;
    }

    await scramjetFrame.go(destination);
  } catch (error) {
    proxyStatus.textContent = `Unable to load: ${error.message}`;
  }
}

exploreButton.addEventListener("click", () => {
  setProxyOpen(true);
  if (!scramjetController) {
    initScramjet().catch((error) => {
      proxyStatus.textContent = `Unable to start: ${error.message}`;
    });
  }
});

proxyClose.addEventListener("click", () => setProxyOpen(false));
proxyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  navigate(proxyAddress.value);
});
