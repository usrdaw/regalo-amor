"use strict";
const $ = (id) => document.getElementById(id),
  c = $("canvas"),
  g = c.getContext("2d"),
  W = 480,
  H = 270,
  END = 3860,
  GROUND = 230;
g.imageSmoothingEnabled = false;
const keys = {},
  pressed = new Set(),
  touchKeys = new Map(),
  keyboardKeys = new Set();
let state = "menu",
  p,
  cam = 0,
  score = 0,
  level,
  boss,
  treasure,
  shots = [],
  bad = [],
  particles = [],
  messages = [],
  tick = 0,
  wonAt = 0,
  muted = false,
  audio,
  musicAt = 0,
  musicNote = 0,
  checkpoint = false,
  food = 0,
  fed = 0,
  met = false,
  kidnapped = false,
  lettersFound = 0,
  notes = [],
  noteTicks = 0,
  heartCount = 0;
const rand = (a, b) => a + Math.random() * (b - a),
  clamp = (n, a, b) => Math.max(a, Math.min(b, n));
/* ======================================================
   PERSONALIZA EL REGALO AQUÍ
   Cambia "texto" en cada carta del recorrido.
   Las diez fotos se añaden únicamente en regalo/fotos/ o desde el regalo final.
   También puedes cambiar el nombre y la dedicatoria final.
   ====================================================== */
const CONFIG = {
  nombre: "mi amor",
  firma: "tu princesa",
  cartas: [
    {
      texto: "Desde el día en que nos conocimos, mi mundo es mucho más bonito.",
    },
    { texto: "Eres mi persona favorita y mi lugar seguro." },
    { texto: "Me encanta compartir contigo hasta las pequeñas cosas." },
    { texto: "Juntos convertimos cualquier día en una aventura." },
    {
      texto: "Gracias por hacerme sentir querida y por llenar mi vida de amor.",
    },
    { texto: "Tus abrazos siempre me hacen sentir en casa." },
    { texto: "Me haces sonreír incluso en los días difíciles." },
    { texto: "Quiero seguir creando recuerdos a tu lado." },
    { texto: "Te elegiría una y mil veces, mi amor." },
    { texto: "Mi futuro favorito es el que sigo construyendo contigo." },
  ],
  final:
    "Nos conocimos en la ciudad de Málaga y pasamos una noche maravillosa juntos. Desde entonces, cada aventura contigo ha sido mágica. Gracias por llenar mi vida de amor y por ser mi héroe cada día. ¡Feliz cumpleaños, mi amor! Te amo.",
};
const CHAPTERS = [
  { name: "La ciudad", start: 34, left: 0, end: 865, ids: [0, 1, 2, 3] },
  { name: "Bosque mágico", start: 970, left: 865, end: 1885, ids: [4, 5, 6] },
  {
    name: "Santuario de cobayas",
    start: 1995,
    left: 1885,
    end: 2900,
    ids: [7, 8, 9],
  },
  { name: "Pobaya gigante", start: 3010, left: 2900, end: END - 24, ids: [] },
];
let chapter = 0,
  progress = { opened: [], unlocked: 0, hearts: 0, score: 0, won: false };
try {
  const saved = JSON.parse(
    localStorage.getItem("aventura-cientifero-v4") || "null",
  );
  if (saved && Array.isArray(saved.opened)) {
    progress.opened = [
      ...new Set(
        saved.opened.filter((n) => Number.isInteger(n) && n >= 0 && n < 10),
      ),
    ];
    progress.unlocked = 0;
    for (let i = 0; i < 3; i++) {
      if (CHAPTERS[i].ids.every((n) => progress.opened.includes(n)))
        progress.unlocked = i + 1;
      else break;
    }
    progress.hearts = Math.max(0, Number(saved.hearts) || 0);
    progress.score = Math.max(0, Number(saved.score) || 0);
    progress.won = !!saved.won && progress.unlocked === 3;
  }
} catch (e) {}
function saveProgress() {
  try {
    localStorage.setItem("aventura-cientifero-v4", JSON.stringify(progress));
  } catch (e) {}
}
const palette = [
  "#ff759d",
  "#ffd06a",
  "#fff2c8",
  "#a7e5cd",
  "#c6a9f6",
  "#e66b99",
];
const partner = () => CONFIG.nombre || "mi amor",
  name = () => CONFIG.firma || "tu princesa";
function updateNames() {}
$("partner").addEventListener("input", updateNames);
$("name").addEventListener("input", updateNames);
function tone(f, d = 0.12, type = "square", vol = 0.035, end = f) {
  if (muted || !audio) return;
  try {
    let o = audio.createOscillator(),
      v = audio.createGain(),
      t = audio.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + d);
    v.gain.setValueAtTime(vol, t);
    v.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(v).connect(audio.destination);
    o.start(t);
    o.stop(t + d);
  } catch (e) {}
}
function unlock() {
  if (!audio) {
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  if (audio && audio.state === "suspended") audio.resume().catch(() => {});
}
const tune = [
  392, 0, 523, 659, 587, 523, 440, 0, 349, 440, 523, 587, 523, 440, 392, 0, 440,
  0, 587, 698, 659, 587, 523, 0, 392, 494, 587, 659, 523, 494, 392, 0,
];
function music() {
  if (!audio || muted || state !== "play") return;
  if (audio.currentTime >= musicAt) {
    let n = tune[musicNote++ % tune.length];
    if (n) tone(n, 0.13, "triangle", 0.023);
    if (musicNote % 4 === 1) tone(n ? n / 2 : 196, 0.27, "triangle", 0.018);
    musicAt = audio.currentTime + 0.19;
  }
}
function sfx(k) {
  if (k === "shoot") tone(640, 0.08, "square", 0.025, 250);
  if (k === "jump") tone(200, 0.16, "square", 0.032, 490);
  if (k === "coin") {
    tone(660, 0.1, "triangle", 0.06, 1100);
    setTimeout(() => tone(900, 0.1, "triangle", 0.05), 70);
  }
  if (k === "hit") tone(150, 0.22, "sawtooth", 0.05, 55);
  if (k === "boom") tone(80, 0.35, "triangle", 0.08, 35);
  if (k === "heart") {
    tone(523, 0.16, "triangle", 0.055, 700);
    setTimeout(() => tone(784, 0.18, "triangle", 0.05), 100);
  }
}
function makeLevel() {
  let platforms = [
    [110, 177, 70],
    [235, 144, 61],
    [370, 180, 84],
    [530, 155, 78],
    [690, 182, 79],
    [835, 142, 75],
    [1010, 179, 95],
    [1175, 151, 73],
    [1330, 175, 87],
    [1500, 140, 80],
    [1660, 178, 78],
    [1835, 152, 80],
    [1995, 185, 90],
    [2150, 153, 80],
    [2310, 177, 90],
    [2470, 142, 91],
    [2645, 177, 82],
    [2810, 151, 85],
    [2950, 182, 70],
    [3120, 166, 65],
    [3510, 180, 72],
  ].map(([x, y, w]) => ({ x, y, w, h: 12 }));
  let ground = [
    [0, 465],
    [508, 908],
    [1461, 991],
    [2500, 1360],
  ].map(([x, w]) => ({ x, y: GROUND, w, h: 40, ground: true }));
  let items = [];
  const add = (x, y, type) => items.push({ x, y, type, taken: false });
  for (let i = 0; i < platforms.length; i++) {
    let a = platforms[i];
    add(a.x + 14, a.y - 15, "heart");
    add(a.x + a.w - 15, a.y - 15, "heart");
  }
  for (let a of ground) {
    for (let x = a.x + 65; x < a.x + a.w - 28 && x < 3050; x += 85)
      add(x, GROUND - 14, "heart");
  }
  [420, 880, 1390, 1900, 2420, 2880, 3060].forEach((x) =>
    add(x, GROUND - 17, "heart"),
  );
  let blocks = [
    { x: 305, y: 180 },
    { x: 625, y: 155 },
    { x: 1110, y: 169 },
    { x: 1570, y: 108 },
    { x: 2080, y: 149 },
    { x: 2550, y: 119 },
    { x: 2850, y: 107 },
  ].map((o) => ({ ...o, w: 16, h: 16, used: false }));
  let enemies = [];
  let animals = [
    196, 280, 350, 567, 652, 753, 825, 1018, 1145, 1260, 1360, 1530, 1625, 1740,
    1850, 2010, 2110, 2240, 2390, 2570, 2680, 2800, 2890,
  ].map((x, i) => ({
    x,
    y: GROUND - 24,
    kind:
      i % 6 === 4
        ? "rabbit"
        : i % 9 === 6
          ? "bird"
          : i % 11 === 9
            ? "deer"
            : "guinea",
    fed: false,
    variant: i % 4,
  }));
  // Food close to every animal guarantees that it can be cared for.
  // Cartas dispersas: algunas en el suelo, otras sobre plataformas o en el aire.
  // El orden espacial no coincide con la numeración; todas admiten disparos horizontales al saltar.
  const letters = [
    [335, 202],
    [145, 148],
    [780, 172],
    [560, 124],
    [1527, 113],
    [994, 200],
    [1785, 163],
    [2745, 201],
    [2170, 124],
    [2488, 115],
  ].map(([x, y], i) => ({ x, y, w: 23, h: 21, id: i, opened: false }));
  return { platforms, ground, blocks, items, enemies, animals, letters };
}
function start(n = 0) {
  chapter = clamp(Number(n) || 0, 0, progress.unlocked);
  unlock();
  state = "play";
  level = makeLevel();
  lettersFound = progress.opened.length;
  heartCount = progress.hearts;
  score = progress.score;
  notes = [];
  noteTicks = 0;
  $("loveNote").hidden = true;
  level.letters.forEach((a) => (a.opened = progress.opened.includes(a.id)));
  food = 0;
  fed = 0;
  met = chapter > 0;
  kidnapped = chapter > 0;
  p = {
    x: CHAPTERS[chapter].start,
    y: GROUND - 24,
    w: 22,
    h: 24,
    vx: 0,
    vy: 0,
    face: 1,
    hp: 5,
    ground: true,
    inv: 0,
    fire: 0,
    coyote: 0,
  };
  cam = clamp(p.x - 100, 0, END - W);
  tick = 0;
  checkpoint = chapter === 3;
  shots = [];
  bad = [];
  particles = [];
  messages = [];
  boss = {
    x: 3320,
    y: GROUND - 79,
    w: 94,
    h: 79,
    hp: 24,
    max: 24,
    active: false,
    dead: false,
    t: 0,
    flash: 0,
    dir: -1,
  };
  treasure = {
    key: null,
    hasKey: false,
    rescued: false,
    kiss: 0,
    opening: 0,
    opened: false,
    x: 3808,
    y: GROUND - 28,
    w: 35,
    h: 28,
  };
  musicNote = 0;
  musicAt = 0;
  clearKeys();
  show();
  $("care").textContent = "✉ " + lettersFound + " / 10";
  $("mission").textContent =
    chapter === 3
      ? "Derrota a la pobaya gigante y consigue la llave del cofre."
      : "Dispara a las cartas de amor. Después, llega al final del capítulo.";
  sfx("heart");
}
function show() {
  $("bossHud").hidden = !(
    state === "play" &&
    boss &&
    boss.active &&
    !boss.dead
  );
  document.querySelector(".controls").hidden = state !== "play";
  $("mission").hidden = state !== "play";
  if (!noteTicks) $("loveNote").hidden = true;
  for (let s of ["menu", "missions", "album", "paused", "lost", "win"])
    $(s).hidden = state !== s;
  $("hud").hidden = !["play", "paused"].includes(state);
  $("pause").textContent = state === "paused" ? "▶ Continuar" : "Ⅱ Pausa";
}
function missions() {
  noteTicks = 0;
  notes = [];
  $("loveNote").hidden = true;
  state = "missions";
  clearKeys();
  $("mapCount").textContent = "✉ " + progress.opened.length + "/10";
  document.querySelectorAll("[data-chapter]").forEach((btn) => {
    const i = Number(btn.dataset.chapter),
      done =
        i === 3
          ? progress.won
          : CHAPTERS[i].ids.every((n) => progress.opened.includes(n));
    btn.disabled = i > progress.unlocked;
    btn.querySelector("em").textContent = done
      ? "Completada"
      : btn.disabled
        ? "Bloqueado"
        : "Jugar";
    btn.classList.toggle("done", done);
  });
  show();
}
function completeChapter() {
  if (chapter >= 3) return;
  chapter++;
  progress.unlocked = Math.max(progress.unlocked, chapter);
  progress.hearts = heartCount;
  progress.score = score;
  saveProgress();
  // Se mantiene el mundo, cámara, personaje y los botones pulsados.
  if (chapter === 3) {
    checkpoint = true;
    p.hp = Math.min(5, p.hp + 2);
  }
  $("zone").textContent = CHAPTERS[chapter].name;
  $("mission").textContent =
    chapter === 3
      ? "Derrota a la pobaya gigante y rescata a la princesa."
      : "Encuentra las cartas escondidas por el recorrido.";
  float(CHAPTERS[chapter].name, p.x + 55, p.y - 38);
  sfx("heart");
}
function openAlbum() {
  state = "album";
  noteTicks = 0;
  notes = [];
  $("albumCount").textContent = progress.opened.length + "/10";
  const grid = $("albumGrid");
  grid.replaceChildren();
  CONFIG.cartas.forEach((card, i) => {
    const btn = document.createElement("button");
    const available = progress.opened.includes(i);
    btn.disabled = !available;
    btn.textContent = (available ? "♥ " : "🔒 ") + (i + 1);
    btn.setAttribute("aria-label", "Carta " + (i + 1));
    btn.onclick = () => {
      notes = [{ id: i, count: i + 1 }];
      showNextNote();
    };
    grid.append(btn);
  });
  show();
}
$("albumBtn").onclick = openAlbum;
$("albumBack").onclick = missions;
document
  .querySelectorAll("[data-chapter]")
  .forEach((btn) => (btn.onclick = () => start(Number(btn.dataset.chapter))));
$("newGame").onclick = () => {
  if (
    !confirm(
      "¿Comenzar de nuevo? Se reiniciarán las cartas y misiones desbloqueadas.",
    )
  )
    return;
  progress = { opened: [], unlocked: 0, hearts: 0, score: 0, won: false };
  saveProgress();
  missions();
};
function clearKeys() {
  for (let k in keys) keys[k] = false;
  pressed.clear();
  touchKeys.clear();
  keyboardKeys.clear();
  document.querySelectorAll(".held").forEach((b) => b.classList.remove("held"));
}
function setKey(k, on) {
  if (on && !keys[k]) pressed.add(k);
  keys[k] = on;
}
const map = {
  ArrowLeft: "left",
  a: "left",
  ArrowRight: "right",
  d: "right",
  ArrowUp: "up",
  w: "up",
  ArrowDown: "jump",
  s: "jump",
  x: "jump",
  " ": "fire",
  z: "fire",
};
addEventListener("keydown", (e) => {
  if (!$("giftView").hidden) return;
  if (noteTicks) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) closeNote();
    }
    return;
  }
  if (e.target instanceof HTMLInputElement) return;
  let k = map[e.key] || map[e.key.toLowerCase()];
  if (k) {
    e.preventDefault();
    keyboardKeys.add(k);
    setKey(k, true);
    if (state === "play") unlock();
  }
  if (e.key === "Escape" || e.key.toLowerCase() === "p") {
    if (!e.repeat) pause();
  }
});
addEventListener("keyup", (e) => {
  let k = map[e.key] || map[e.key.toLowerCase()];
  if (k) {
    keyboardKeys.delete(k);
    if (!Array.from(touchKeys.values()).includes(k)) setKey(k, false);
  }
});
document.querySelectorAll("[data-key]").forEach((b) => {
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  b.addEventListener("pointerdown", (e) => {
    if (state !== "play" || noteTicks) return;
    e.preventDefault();
    unlock();
    try {
      b.setPointerCapture(e.pointerId);
    } catch {}
    touchKeys.set(e.pointerId, b.dataset.key);
    setKey(b.dataset.key, true);
    b.classList.add("held");
  });
  function release(e) {
    const k = touchKeys.get(e.pointerId);
    touchKeys.delete(e.pointerId);
    if (
      k &&
      !Array.from(touchKeys.values()).includes(k) &&
      !keyboardKeys.has(k)
    )
      setKey(k, false);
    if (!Array.from(touchKeys.values()).includes(b.dataset.key))
      b.classList.remove("held");
  }
  b.addEventListener("pointerup", release);
  b.addEventListener("pointercancel", release);
  b.addEventListener("lostpointercapture", release);
});
function pause() {
  if (noteTicks) return;
  if (state === "play") {
    state = "paused";
    clearKeys();
    show();
  } else if (state === "paused") {
    state = "play";
    clearKeys();
    unlock();
    show();
  }
}
function playAdventure() {
  unlock();
  if (progress.won) {
    progress = { opened: [], unlocked: 0, hearts: 0, score: 0, won: false };
    saveProgress();
  }
  start(progress.unlocked);
}
$("play").onclick = playAdventure;
$("resume").onclick = pause;
$("pause").onclick = pause;
$("restart").onclick = missions;
$("retry").onclick = () => start(chapter);
$("again").onclick = playAdventure;
$("home").onclick = missions;
$("sound").onclick = () => {
  unlock();
  muted = !muted;
  $("sound").textContent = muted ? "♫ Silencio" : "♫ Sonido";
};
$("full").onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else
    document
      .querySelector(".game")
      .requestFullscreen?.()
      ?.catch(() => {});
};
addEventListener("blur", () => {
  if (state === "play") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "play") pause();
});
const R = (x, y, w, h, col) => {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
function heart(x, y, s, col = "#ff648e") {
  let u = s / 7;
  for (let [a, b, w, h] of [
    [1, 0, 2, 1],
    [4, 0, 2, 1],
    [0, 1, 7, 3],
    [1, 4, 5, 1],
    [2, 5, 3, 1],
    [3, 6, 1, 1],
  ])
    R(x + a * u, y + b * u, w * u, h * u, col);
}
function circle(x, y, r, col) {
  g.fillStyle = col;
  g.beginPath();
  g.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2);
  g.fill();
}
function text(t, x, y, size = 9, col = "#fff2dd", align = "left") {
  g.font = "bold " + size + "px monospace";
  g.textAlign = align;
  g.fillStyle = "#452743";
  g.fillText(t, x + 1, y + 1);
  g.fillStyle = col;
  g.fillText(t, x, y);
}
function overlap(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}
function burst(x, y, n = 12, colors = palette, shape = "square") {
  for (let i = 0; i < n; i++)
    particles.push({
      x,
      y,
      vx: rand(-2.8, 2.8),
      vy: rand(-4, -0.4),
      life: rand(22, 52),
      color: colors[i % colors.length],
      shape,
      size: rand(2, 5),
    });
}
function float(t, x, y) {
  messages.push({ t, x, y, life: 65 });
}
function hit(d = 1) {
  if (p.inv > 0 || state !== "play") return;
  p.hp -= d;
  p.inv = 85;
  p.vy = -3.6;
  p.vx = -p.face * 2;
  burst(p.x + 11, p.y + 10, 9, ["#ff7292", "#fff0d6"]);
  sfx("hit");
  if (p.hp <= 0) {
    p.hp = 0;
    state = "lost";
    clearKeys();
    show();
  }
}
function collect(i) {
  i.taken = true;
  if (i.type === "lettuce") {
    food++;
    score += 100;
    float("+1 comida", i.x, i.y);
    sfx("coin");
    burst(i.x, i.y, 7, ["#73d58a", "#f7f6bd"]);
  } else if (i.type === "carrot") {
    p.hp = Math.min(5, p.hp + 1);
    score += 150;
    float("¡Vida +1!", i.x, i.y);
    sfx("heart");
    burst(i.x, i.y, 10, ["#ffd267", "#ff965c"]);
  } else {
    heartCount++;
    if (p.hp < 5) p.hp = Math.min(5, p.hp + 1);
    score += 300;
    float(
      ["¡Te quiero!", "¡Guapo!", "¡Mi amor!", "¡Eres genial!"][
        Math.floor(Math.random() * 4)
      ],
      i.x,
      i.y,
    );
    burst(i.x, i.y, 13, palette, "heart");
    sfx("heart");
  }
}
function showNextNote() {
  if (!notes.length) {
    noteTicks = 0;
    $("loveNote").hidden = true;
    clearKeys();
    return;
  }
  const note = notes.shift(),
    card = CONFIG.cartas[note.id];
  noteTicks = 1;
  clearKeys();
  $("noteCount").textContent = "Carta " + (note.id + 1) + " de 10";
  $("noteText").textContent = card.texto;
  $("loveNote").hidden = false;
  $("continueNote").focus({ preventScroll: true });
}
function closeNote() {
  if (!noteTicks) return;
  showNextNote();
  $("continueNote").blur();
}
$("continueNote").onclick = closeNote;
function openLetter(a) {
  if (a.opened) return;
  a.opened = true;
  progress.opened.push(a.id);
  lettersFound = progress.opened.length;
  score += 500;
  progress.score = score;
  progress.hearts = heartCount;
  saveProgress();
  notes.push({ id: a.id, count: lettersFound });
  burst(a.x + 11, a.y + 10, 25, palette, "heart");
  sfx("heart");
  $("care").textContent = "✉ " + lettersFound + " / 10";
  if (!noteTicks) showNextNote();
}
// Abrir el regalo está reservado a la victoria. La galería conserva su estado al cerrarla.
function openGift() {
  if (state !== "win" || !progress.won || !treasure.opened) return;
  clearKeys();
  $("giftView").hidden = false;
  document.body.classList.add("gift-open");
  if (!$("giftFrame").getAttribute("src"))
    $("giftFrame").src = "regalo/index.html?abrir=1";
  $("closeGift").focus();
}
function closeGift() {
  $("giftView").hidden = true;
  document.body.classList.remove("gift-open");
  clearKeys();
  if (state === "win") $("openGift").focus();
}
$("openGift").onclick = openGift;
$("closeGift").onclick = closeGift;
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("giftView").hidden) {
    e.preventDefault();
    closeGift();
  }
});
function finishVictory() {
  progress.won = true;
  progress.hearts = heartCount;
  progress.score = score;
  saveProgress();
  $("finalLetter").textContent = CONFIG.final;
  state = "win";
  wonAt = tick;
  clearKeys();
  $("winName").textContent = partner();
  $("signed").textContent = "Con todo mi amor, " + name() + " ♥";
  $("finalScore").textContent =
    "10 cartas de amor · " + heartCount + " corazones";
  show();
  for (let i = 0; i < 4; i++)
    setTimeout(
      () => tone([523, 659, 784, 1047][i], 0.38, "triangle", 0.065),
      i * 160,
    );
}
function nearChest() {
  return (
    Math.abs(p.x + p.w / 2 - (treasure.x + treasure.w / 2)) < 35 &&
    p.y + p.h > treasure.y - 3
  );
}
// Reencuentro romántico: pausa breve del control, sin perder el progreso.
const KISS_DURATION = 180;
function beginKiss() {
  treasure.rescued = true;
  treasure.kiss = KISS_DURATION;
  clearKeys();
  p.x = 3739;
  p.y = GROUND - p.h;
  p.vx = p.vy = 0;
  p.face = 1;
  p.ground = true;
  p.inv = 0;
  shots = [];
  bad = [];
  cam = clamp(p.x - 150, 0, END - W);
  $("mission").textContent = "♥ ¡Por fin juntos! ♥";
  burst(3770, GROUND - 29, 36, palette, "heart");
  sfx("heart");
}
function update() {
  if (noteTicks > 0) {
    pressed.clear();
    return;
  }
  if (treasure.kiss > 0) {
    tick++;
    clearKeys();
    if (treasure.kiss === KISS_DURATION - 30) {
      burst(3770, GROUND - 35, 40, palette, "heart");
      sfx("heart");
    }
    if (--treasure.kiss === 0) {
      $("mission").textContent = treasure.hasKey
        ? "♥ Princesa rescatada · avanza hasta el cofre."
        : "♥ Princesa rescatada · recoge la llave dorada.";
      clearKeys();
    }
    return;
  }
  if (treasure.opening > 0) {
    tick++;
    if (--treasure.opening === 0) finishVictory();
    return;
  }
  tick++;
  music();
  if (p.inv > 0) p.inv--;
  if (p.fire > 0) p.fire--;
  let move = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (move) p.face = move;
  p.vx += (move * 2.7 - p.vx) * 0.28;
  if (Math.abs(p.vx) < 0.05) p.vx = 0;
  if (p.ground) p.coyote = 7;
  else p.coyote = Math.max(0, p.coyote - 1);
  if ((pressed.has("up") || pressed.has("jump")) && p.coyote > 0) {
    p.vy = -9.2;
    p.ground = false;
    p.coyote = 0;
    sfx("jump");
  }
  if ((keys.fire || pressed.has("fire")) && p.fire <= 0) {
    let a = false,
      kind = tick % 3 === 0 ? "heart" : "seed";
    shots.push({
      x: p.x + 11 + (a ? 0 : p.face * 12),
      y: p.y + 9,
      vx: a ? 0 : p.face * 7,
      vy: a ? -7 : 0,
      kind,
      life: 38,
    });
    p.fire = 11;
    sfx("shoot");
  }
  let solids = [...level.ground, ...level.platforms, ...level.blocks];
  p.x += p.vx;
  p.x = clamp(p.x, CHAPTERS[chapter].left, CHAPTERS[chapter].end);
  for (let a of solids) {
    if (overlap(p, a)) {
      if (p.vx > 0) p.x = a.x - p.w;
      else if (p.vx < 0) p.x = a.x + a.w;
      p.vx = 0;
    }
  }
  p.vy = Math.min(9, p.vy + 0.38);
  p.y += p.vy;
  p.ground = false;
  for (let a of solids) {
    if (overlap(p, a)) {
      if (p.vy > 0) {
        p.y = a.y - p.h;
        p.vy = 0;
        p.ground = true;
      } else if (p.vy < 0) {
        p.y = a.y + a.h;
        p.vy = 0.3;
        if ("used" in a && !a.used) {
          a.used = true;
          level.items.push({
            x: a.x + 8,
            y: a.y - 13,
            type: "heart",
            taken: false,
          });
          burst(a.x + 8, a.y, 12, palette, "heart");
          sfx("coin");
        }
      }
    }
  }
  if (p.y > H + 30) {
    hit();
    if (state === "play") {
      let safe = level.ground.filter((a) => a.x < p.x).pop() || level.ground[0];
      p.x = clamp(p.x - 55, safe.x + 10, safe.x + safe.w - 30);
      p.y = GROUND - 40;
      p.vy = 0;
      p.inv = 95;
    }
  }
  if (p.x > 112 && !met) {
    met = true;
    float("¡Aquí empezó nuestra historia!", p.x + 50, p.y - 21);
    sfx("heart");
  }
  for (let a of level.animals) {
    if (
      !a.fed &&
      Math.abs(p.x + 11 - (a.x + 11)) < 23 &&
      Math.abs(p.y - a.y) < 25
    ) {
      a.fed = true;
      fed++;
      score += 250;
      float("¡Ñam! Gracias ♥", a.x + 11, a.y - 18);
      burst(a.x + 11, a.y, 12, palette, "heart");
      sfx("heart");
    }
  }
  if (p.x > 860 && !kidnapped) {
    kidnapped = true;
    float("¡La pobaya gigante ha encerrado a la princesa!", p.x + 85, p.y - 40);
    sfx("boom");
  }
  if (p.x > 2970 && lettersFound === 10 && !checkpoint) {
    checkpoint = true;
    p.hp = Math.min(5, p.hp + 2);
    float("¡Punto de control!", p.x, p.y - 25);
    sfx("heart");
  }
  for (let i of level.items)
    if (!i.taken && overlap(p, { x: i.x - 7, y: i.y - 7, w: 14, h: 14 }))
      collect(i);
  for (let e of level.enemies) {
    if (e.hp <= 0 || Math.abs(e.x - p.x) > 520) continue;
    e.t++;
    if (e.flash > 0) e.flash--;
    e.x += e.dir * (e.kind === "vacuum" ? 1.0 : 0.65);
    if (e.x < e.left || e.x > e.right) e.dir *= -1;
    e.y = e.kind === "cloud" ? 177 + Math.sin(e.t / 24) * 9 : GROUND - e.h;
    if (overlap(p, e)) {
      if (p.vy > 1 && p.y + p.h < e.y + 9) {
        e.hp--;
        p.vy = -6;
        sfx("hit");
        if (e.hp <= 0) {
          score += 200;
          burst(e.x, e.y);
        }
      } else hit();
    }
    if (e.kind === "clock" && e.t % 155 === 0 && Math.abs(e.x - p.x) < 175)
      bad.push({
        x: e.x,
        y: e.y + 7,
        vx: p.x < e.x ? -2.4 : 2.4,
        vy: 0,
        life: 100,
        kind: "wave",
      });
  }
  if (state === "play" && chapter < 3 && p.x >= CHAPTERS[chapter].end) {
    if (CHAPTERS[chapter].ids.every((id) => progress.opened.includes(id))) {
      completeChapter();
    } else {
      p.vx = 0;
      if (tick % 70 === 0) float("¡Faltan cartas!", p.x + 12, p.y - 15);
    }
  }

  if (chapter === 3 && p.x > 3060 && lettersFound === 10 && !boss.dead) {
    boss.active = true;
    boss.t++;
    if (boss.flash > 0) boss.flash--;
    boss.x = 3320 + Math.sin(boss.t / 88) * 70;
    if (boss.t % 85 === 0) {
      let dir = p.x < boss.x ? -1 : 1;
      for (let j = 0; j < 3; j++)
        bad.push({
          x: boss.x + 35,
          y: boss.y + 20 + j * 12,
          vx: dir * (2.2 + j * 0.25),
          vy: j === 0 ? -0.3 : 0,
          life: 190,
          kind: "wave",
        });
      tone(100, 0.22, "triangle", 0.04, 65);
    }
    if (overlap(p, boss)) hit();
    if (p.x > boss.x + boss.w + 22) p.x = boss.x + boss.w + 22;
  }
  for (let b of shots) {
    b.x += b.vx;
    b.y += b.vy;
    b.life--;
    const rect = { x: b.x - 3, y: b.y - 3, w: 6, h: 6 };
    for (let a of level.letters) {
      if (
        b.life > 0 &&
        !a.opened &&
        CHAPTERS[chapter].ids.includes(a.id) &&
        overlap(rect, a)
      ) {
        b.life = 0;
        openLetter(a);
      }
    }
    for (let e of level.enemies) {
      if (b.life > 0 && e.hp > 0 && overlap(rect, e)) {
        b.life = 0;
        e.hp--;
        e.flash = 8;
        burst(b.x, b.y, 4, ["#ffce73", "#fff0d6"]);
        if (e.hp <= 0) {
          score += 200;
          float("+200", e.x, e.y);
          burst(e.x, e.y, 15);
          sfx("boom");
        }
      }
    }
    if (b.life > 0 && boss.active && !boss.dead && overlap(rect, boss)) {
      b.life = 0;
      boss.hp--;
      boss.flash = 5;
      burst(b.x, b.y, 4);
      if (boss.hp <= 0) {
        boss.dead = true;
        score += 2000;
        bad = [];
        burst(boss.x + 35, boss.y + 15, 65, palette, "heart");
        treasure.key = {
          x: Math.round(boss.x + 45) - 22,
          y: GROUND - 33,
          w: 46,
          h: 27,
        };
        float("¡Recoge la llave!", boss.x + 45, boss.y - 8);
        sfx("boom");
      }
    }
  }
  shots = shots.filter((b) => b.life > 0 && b.y > -20 && b.x > 0 && b.x < END);
  for (let b of bad) {
    b.x += b.vx;
    b.y += b.vy;
    b.life--;
    if (overlap(p, { x: b.x - 5, y: b.y - 5, w: 10, h: 10 })) {
      hit();
      b.life = 0;
    }
  }
  bad = bad.filter((b) => b.life > 0 && b.x > 0 && b.x < END);
  if (state === "play" && chapter === 3 && boss.dead && lettersFound === 10) {
    if (treasure.key && overlap(p, treasure.key)) {
      treasure.hasKey = true;
      burst(treasure.key.x, treasure.key.y, 20, ["#ffce73", "#fff0ad"]);
      treasure.key = null;
      float("¡Llave conseguida!", p.x + 12, p.y - 18);
      sfx("heart");
    }
    if (
      !treasure.rescued &&
      Math.abs(p.x + 11 - 3770) < 25 &&
      p.y + p.h > GROUND - 30
    ) {
      beginKiss();
      return;
    }
    if (
      treasure.hasKey &&
      treasure.rescued &&
      !treasure.opened &&
      nearChest() &&
      pressed.has("fire")
    ) {
      treasure.opened = true;
      treasure.hasKey = false;
      treasure.opening = 70;
      clearKeys();
      p.vx = 0;
      shots = [];
      burst(treasure.x + 17, treasure.y, 60, palette, "heart");
      sfx("heart");
      $("mission").textContent = "¡El cofre se abre!";
      $("care").textContent = "✉ 10 / 10";
      return;
    }
  }
  cam = clamp(cam + (p.x - 150 - cam) * 0.13, 0, END - W);
  $("life").textContent = "♥".repeat(p.hp) + "♡".repeat(5 - p.hp);
  $("score").textContent = String(score).padStart(5, "0");
  $("progress").style.width = (p.x / END) * 100 + "%";
  $("zone").textContent = CHAPTERS[chapter].name;
  $("care").textContent =
    "✉ " +
    lettersFound +
    " / 10" +
    (chapter === 3 && treasure.hasKey ? " · 🔑" : "");
  if (chapter === 3)
    $("mission").textContent = !boss.dead
      ? "Derrota a la pobaya gigante."
      : !treasure.hasKey
        ? (treasure.key && treasure.key.x < p.x ? "← " : "→ ") +
          "Recoge la llave dorada que dejó el jefe."
        : !treasure.rescued
          ? "🔑 Llave conseguida · acércate a la princesa."
          : nearChest()
            ? "¡Pulsa Disparar (Z o espacio) para abrir el cofre!"
            : "Princesa rescatada · avanza hasta el cofre.";
  else {
    const missing = level.letters.filter(
      (a) => !a.opened && CHAPTERS[chapter].ids.includes(a.id),
    );
    const near = missing.sort(
      (a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x),
    )[0];
    $("mission").textContent = near
      ? "Cartas restantes: " +
        missing.length +
        " · " +
        (Math.abs(near.x - p.x) < 85 && near.y < GROUND - 45
          ? "↑ Busca en las plataformas"
          : near.x < p.x
            ? "← Busca detrás"
            : "→ Sigue avanzando")
      : "¡Cartas reunidas! Continúa al siguiente lugar.";
  }

  pressed.clear();
}
function cloudHeart(x, y, s) {
  heart(x, y, s, "#edc0df");
  heart(x + 1, y - 2, s - 2, "#fff0ed");
}
function drawBackground(camera) {
  const city = camera < 860,
    forest = !city;
  if (forest) {
    let grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#1b4964");
    grad.addColorStop(0.58, "#8dc7ae");
    grad.addColorStop(1, "#e6d9aa");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    circle(377 - ((camera * 0.05) % 35), 52, 29, "#e9ffd3");
    for (let i = -1; i < 12; i++) {
      let x = i * 63 - ((camera * 0.26) % 63);
      R(x + 24, 63 + (i % 3) * 16, 10, 170, "#467f75");
      R(x, 53 + (i % 3) * 16, 57, 38, "#5d9c85");
      R(x + 9, 43 + (i % 3) * 16, 41, 20, "#72b29b");
    }
    for (let i = -1; i < 8; i++) {
      let x = i * 90 - ((camera * 0.48) % 90),
        y = 105 + (i % 3) * 16;
      R(x + 32, y, 13, 135, "#315e65");
      R(x + 34, y, 4, 125, "#57867a");
      R(x + 10, y - 19, 57, 30, "#397e70");
      R(x + 1, y - 5, 78, 25, "#4c9a7c");
      R(x + 16, y - 26, 48, 20, "#5dac88");
      R(x + 23, y + 24, 40, 5, "#72c6aa");
    }
    for (let i = 0; i < 30; i++) {
      let x = (i * 83 + Math.sin(tick / 22 + i) * 8) % 480,
        y = 30 + ((i * 53) % 180);
      R(x, y, 2, 2, i % 3 ? "#e4f6b6" : "#ffe19a");
    }
    R(0, 241, W, 29, "#395e61");
    return;
  }

  let grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#847ab8");
  grad.addColorStop(0.55, "#e5acc7");
  grad.addColorStop(1, "#ffd7af");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  circle(387 - ((camera * 0.055) % 45), 63, 29, "#ffe7b6");
  circle(387 - ((camera * 0.055) % 45), 63, 23, "#fff1c8");
  for (let i = 0; i < 11; i++) {
    let x = ((((i * 106 + 30 - camera * 0.19) % 1166) + 1166) % 1166) - 55;
    let y = 27 + (i % 4) * 23;
    cloudHeart(x, y, 16 + (i % 3) * 7);
    if (i % 2 === 0) {
      cloudHeart(x + 22, y + 7, 11);
    }
  }
  for (let i = -1; i < 10; i++) {
    let x = i * 100 - ((camera * 0.3) % 100);
    let y = 147 + (i % 3) * 11;
    g.fillStyle = "#b692c6";
    g.beginPath();
    g.moveTo(x - 25, 232);
    g.lineTo(x + 38, y);
    g.lineTo(x + 65, y + 21);
    g.lineTo(x + 115, 232);
    g.fill();
    R(x + 38, y, 5, 4, "#e6bfd5");
  }
  for (let i = -1; i < 10; i++) {
    let x = i * 80 - ((camera * 0.48) % 80),
      y = 173 + (i % 3) * 12;
    g.fillStyle = "#9f99bc";
    g.beginPath();
    g.moveTo(x - 25, 240);
    g.lineTo(x + 33, y);
    g.lineTo(x + 100, 240);
    g.fill();
  }
  for (let i = -1; i < 12; i++) {
    let x = i * 56 - ((camera * 0.65) % 56);
    let h = 17 + (i % 4) * 5;
    R(x + 6, 218 - h, 4, h + 12, "#8e6e9a");
    R(x, 218 - h, 16, 12, "#b3a5cc");
    R(x + 4, 214 - h, 8, 6, "#cec0e1");
  }
  for (let i = -1; i < 8; i++) {
    let x = i * 85 - ((camera * 0.55) % 85),
      y = 128 + (i % 3) * 17;
    R(x + 7, y, 55, 104, "#b17f9a");
    R(x + 10, y + 3, 49, 100, i % 2 ? "#e3b5aa" : "#dec5ba");
    R(x + 4, y - 8, 61, 9, "#806280");
    R(x + 17, y - 15, 33, 8, "#956b8b");
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 2; k++) {
        R(x + 15 + k * 22, y + 13 + j * 23, 13, 14, "#5f7191");
        R(x + 17 + k * 22, y + 15 + j * 23, 9, 10, "#f9dfb0");
        R(x + 21 + k * 22, y + 15 + j * 23, 1, 10, "#a3859e");
      }
    R(x + 27, 201, 15, 29, "#6e5478");
    R(x + 5, y + 5, 4, 95, "#f3d9bb");
  }
  R(0, 241, W, 29, "#51455e");
}
function bunting(x, y, w) {
  g.strokeStyle = "#8c597c";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + w / 2, y + 22, x + w, y);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    let a = x + (i * w) / 8 + 3,
      b = y + Math.sin((i / 8) * Math.PI) * 10;
    g.fillStyle = palette[i % palette.length];
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(a + 12, b + 3);
    g.lineTo(a + 6, b + 13);
    g.fill();
  }
}
function block(a) {
  let x = a.x,
    y = a.y;
  R(x, y, 16, 16, "#71445b");
  R(x + 1, y + 1, 14, 13, a.used ? "#a083a1" : "#ffb85f");
  R(x + 2, y + 2, 12, 2, a.used ? "#c2a8c0" : "#ffe6a1");
  R(x + 2, y + 12, 12, 2, "#aa695c");
  if (!a.used) text("?", x + 8, y + 12, 12, "#7f446c", "center");
}
function drawPlatform(a) {
  let { x, y, w, h } = a;
  R(x, y, w, h, a.ground ? "#795875" : "#805977");
  R(x, y, w, 4, "#527c77");
  R(x, y, w, 2, "#bce3a2");
  R(x, y + 4, w, 3, "#7eaf85");
  for (let i = 3; i < w - 3; i += 13) {
    R(x + i, y + 9, 6, 2, "#a67b8b");
    if (a.ground) {
      R(x + i + 4, y + 19, 5, 2, "#ab8190");
      R(x + i - 1, y + 31, 7, 2, "#644961");
    }
  }
}
// Retratos pixel art de la pareja, inspirados en la fotografía de sus figuras.
// Cuadrícula de 44×48 píxeles: conserva las dimensiones físicas de los personajes.
function coupleGlasses(skin, kiss) {
  // Montura rectangular, puente y patillas; ojos expresivos bajo los cristales.
  R(6, 16, 16, 12, "#42312d");
  R(25, 16, 16, 12, "#42312d");
  R(22, 18, 3, 2, "#593e32");
  R(8, 18, 12, 8, skin);
  R(27, 18, 12, 8, skin);
  R(7, 16, 14, 1, "#aa8b6c");
  R(26, 16, 14, 1, "#aa8b6c");
  R(8, 18, 1, 7, "#c4a78a");
  R(28, 18, 1, 7, "#c4a78a");
  if (kiss) {
    R(12, 21, 6, 2, "#32242a");
    R(31, 21, 6, 2, "#32242a");
  } else {
    R(12, 19, 5, 6, "#251d22");
    R(31, 19, 5, 6, "#251d22");
    R(12, 19, 2, 2, "#fff6df");
    R(31, 19, 2, 2, "#fff6df");
    R(15, 23, 1, 1, "#f8e5cb");
    R(34, 23, 1, 1, "#f8e5cb");
  }
}
function scientist(x, y, face = 1, walk = 0, kiss = false, romance = false) {
  g.save();
  g.translate(Math.round(x + 11), Math.round(y));
  g.scale(face * 0.5, 0.5);
  g.translate(-22, 0);
  // Pantalón azul marino, zapatos y camisa blanca.
  const stride = walk % 2;
  R(11, 40, 12, 6, "#273b50");
  R(25, 40, 12, 6, "#223247");
  R(11, 40, 4, 5, "#40556b");
  R(25, 40, 4, 5, "#40556b");
  R(10, 46 + stride, 14, 2, "#1a1b24");
  R(24, 46 + (1 - stride), 14, 2, "#1a1b24");
  R(7, 29, 30, 12, "#c9c4b8");
  R(11, 29, 24, 12, "#f5f1e8");
  R(12, 39, 23, 2, "#e1dcd3");
  R(8, 30, 4, 8, "#dedbd0");
  R(5, 32, 5, 6, "#ede7dc");
  R(5, 38, 5, 3, "#f3d0b8");
  R(16, 29, 4, 4, "#d4cfc5");
  R(26, 29, 4, 4, "#d4cfc5");
  R(21, 32, 1, 8, "#e1dacf");
  R(29, 34, 4, 3, "#596369");
  R(30, 33, 1, 1, "#596369");
  R(32, 33, 1, 1, "#596369");
  R(30, 35, 2, 1, "#f5f1e8");
  if (kiss || romance) {
    R(35, 31, 8, 4, "#eee9df");
    R(42, 31, 4, 4, "#f9dfca");
  } else {
    R(34, 31, 7, 5, "#f5f1e8");
    R(40, 32, 4, 4, "#f6d7bd");
    R(43, 31, 7, 4, "#547976");
    R(47, 30, 3, 3, "#80e3ce");
  }
  // Cabeza cuadrada y pelo negro corto, peinado hacia arriba.
  R(6, 5, 34, 25, "#4d3832");
  R(7, 7, 31, 22, "#f8ddc8");
  R(7, 9, 3, 18, "#e5bba4");
  R(37, 13, 4, 13, "#eec7b0");
  R(5, 4, 35, 8, "#181b20");
  R(7, 2, 32, 6, "#212328");
  R(11, 0, 26, 4, "#171a1f");
  R(12, 2, 21, 1, "#373b42");
  R(7, 5, 8, 2, "#333840");
  R(15, 4, 16, 2, "#2d3239");
  R(31, 3, 6, 2, "#3b3e44");
  R(5, 10, 3, 7, "#191a20");
  R(37, 8, 3, 5, "#191a20");
  R(10, 13, 8, 2, "#574137");
  R(29, 13, 8, 2, "#574137");
  coupleGlasses("#fbe4d1", kiss);
  R(22, 22, 3, 3, "#e1b09c");
  R(25, 24, 2, 1, "#fff0dd");
  // Barba corta perfilada y bigote.
  R(10, 27, 6, 2, "#4b3531");
  R(13, 29, 23, 2, "#4b3531");
  R(33, 26, 6, 3, "#4b3531");
  R(19, 26, 5, 1, "#4b3531");
  R(24, 25, 8, 2, "#4b3531");
  R(33, 26, 3, 1, "#4b3531");
  if (kiss) {
    R(36, 26, 4, 2, "#98616a");
    R(40, 26, 1, 1, "#bd7b80");
  } else {
    R(25, 27, 8, 1, "#a96f65");
    R(27, 28, 5, 1, "#fce5d2");
  }
  g.restore();
}
function princess(x, y, face = 1, kiss = false) {
  g.save();
  g.translate(Math.round(x + 11), Math.round(y));
  g.scale(face * 0.5, 0.5);
  g.translate(-22, 0);
  // Melena negra larga, flequillo y sudadera negra de la foto.
  R(3, 8, 36, 28, "#171820");
  R(1, 12, 9, 24, "#1b1b22");
  R(3, 32, 5, 6, "#25242e");
  R(34, 11, 7, 25, "#171820");
  R(10, 41, 12, 5, "#77777c");
  R(25, 41, 12, 5, "#77777c");
  R(11, 42, 10, 1, "#a2a3a5");
  R(26, 42, 10, 1, "#a2a3a5");
  R(9, 46, 14, 2, "#303038");
  R(24, 46, 14, 2, "#303038");
  R(7, 29, 32, 13, "#1e1e25");
  R(10, 31, 25, 11, "#26262e");
  R(4, 31, 6, 8, "#1a1a21");
  R(4, 39, 6, 3, "#a66c46");
  R(14, 29, 18, 4, "#36343d");
  R(17, 32, 1, 6, "#8e8990");
  R(29, 32, 1, 6, "#8e8990");
  R(16, 39, 15, 2, "#373640");
  // Pequeño dibujo blanco de cobaya en la sudadera.
  R(20, 35, 8, 3, "#e9e4dc");
  R(20, 34, 2, 2, "#e9e4dc");
  R(26, 34, 2, 2, "#e9e4dc");
  R(19, 37, 10, 1, "#e9e4dc");
  R(22, 36, 1, 1, "#24232b");
  R(26, 36, 1, 1, "#24232b");
  if (kiss) {
    R(35, 31, 10, 4, "#26262e");
    R(43, 31, 3, 4, "#b67a50");
  } else {
    R(35, 31, 6, 8, "#191a21");
    R(36, 39, 5, 3, "#a66c46");
  }
  // Rostro de tono cálido, cabello negro voluminoso y gafas rectangulares.
  R(8, 6, 30, 25, "#71472f");
  R(9, 8, 29, 21, "#b87950");
  R(9, 12, 4, 17, "#9b603f");
  R(35, 13, 5, 14, "#ad704a");
  R(5, 4, 35, 9, "#171820");
  R(9, 1, 26, 5, "#202129");
  R(5, 7, 5, 13, "#171820");
  R(3, 10, 6, 21, "#171820");
  R(12, 9, 7, 5, "#191a21");
  R(20, 8, 7, 3, "#171820");
  R(27, 8, 7, 4, "#171820");
  R(34, 7, 6, 8, "#191a21");
  R(39, 13, 3, 14, "#171820");
  R(9, 3, 25, 1, "#383841");
  R(5, 7, 2, 11, "#303039");
  R(6, 25, 2, 7, "#303039");
  R(12, 14, 7, 1, "#57392b");
  R(29, 14, 7, 1, "#57392b");
  coupleGlasses("#c58a60", kiss);
  R(22, 23, 3, 3, "#985f43");
  R(25, 25, 2, 1, "#d49a6e");
  R(12, 27, 4, 1, "#d18b73");
  R(34, 27, 3, 1, "#d18b73");
  if (kiss) {
    R(37, 26, 3, 2, "#a75d55");
    R(40, 26, 1, 1, "#d89180");
  } else {
    R(23, 28, 8, 1, "#763e38");
    R(25, 29, 5, 1, "#c88662");
  }
  g.restore();
}
function drawAnimal(a) {
  let x = a.x,
    y = a.y;
  if (a.kind === "guinea") {
    guinea(x, y, a.variant % 2 ? 1 : -1, 0, false);
  } else if (a.kind === "rabbit") {
    R(x + 4, y + 9, 15, 12, "#e8cfdc");
    R(x + 10, y + 3, 4, 9, "#e8cfdc");
    R(x + 16, y + 1, 4, 12, "#e8cfdc");
    R(x + 17, y + 3, 2, 6, "#f48aa9");
    R(x + 16, y + 13, 2, 2, "#3f354b");
    R(x + 2, y + 17, 5, 4, "#fff2e8");
  } else if (a.kind === "bird") {
    R(x + 5, y + 13, 13, 9, "#8accc9");
    R(x + 13, y + 8, 7, 8, "#a9e3d1");
    R(x + 18, y + 12, 4, 2, "#eec477");
    R(x + 17, y + 10, 1, 2, "#412f49");
    R(x + 6, y + 16, 7, 4, "#69a4bd");
  } else {
    R(x + 3, y + 10, 17, 10, "#c29176");
    R(x + 15, y + 3, 9, 12, "#e9b38a");
    R(x + 17, y, 2, 5, "#895b66");
    R(x + 22, y, 2, 5, "#895b66");
    R(x + 5, y + 20, 3, 4, "#785969");
    R(x + 15, y + 20, 3, 4, "#785969");
    R(x + 20, y + 6, 2, 2, "#493650");
  }
  if (a.fed) {
    heart(x + 8, y - 10 + Math.sin(tick / 12 + a.x), 7, "#ffa4c3");
    R(x + 2, y + 22, 18, 2, "#78ca96");
  } else {
    R(x + 5, y - 9, 11, 7, "#fff1c8");
    R(x + 9, y - 7, 4, 3, "#61a86d");
    R(x + 10, y - 4, 2, 1, "#61a86d");
  }
}
function guinea(x, y, face = 1, walk = 0, hero = true) {
  g.save();
  g.translate(Math.round(x + 11), Math.round(y));
  g.scale(face, 1);
  g.translate(-11, 0);
  // cape with a fluttering hem
  if (hero) {
    R(-4, 8, 9, 10, "#b33268");
    R(-7, 12 + (walk % 2), 10, 8, "#e64d71");
    R(-9, 18, 8, 3, "#a33159");
    R(1, 8, 5, 4, "#ffb3af");
  }
  R(3, 3, 14, 2, "#664354");
  R(1, 5, 19, 3, "#664354");
  R(0, 8, 22, 12, "#664354");
  R(2, 20, 19, 3, "#664354");
  R(3, 6, 15, 14, "#bd795d");
  R(1, 10, 19, 8, "#d99b6d");
  R(5, 5, 12, 7, "#efbf87");
  R(13, 9, 8, 10, "#ffe2b2");
  R(9, 15, 11, 5, "#fff0cc");
  R(3, 10, 5, 5, "#ac6b59");
  R(3, 4, 5, 5, "#694054");
  R(4, 5, 3, 3, "#e9a5a1");
  R(15, 4, 5, 4, "#734354");
  R(16, 5, 3, 2, "#eea3a9");
  if (hero) {
    R(4, 6, 16, 3, "#e94d73");
    R(5, 6, 12, 1, "#ffabb5");
    R(-1, 5, 5, 2, "#d43c67");
    R(-3, 6, 4, 2, "#ff7595");
  } else {
    heart(4, 1, 6, "#ff7fa6");
  }
  R(16, 10, 2, 3, "#38283b");
  R(16, 10, 1, 1, "#fff");
  R(21, 13, 2, 2, "#a9576a");
  R(19, 16, 3, 1, "#8f5365");
  R(12, 14, 3, 2, "#f99e96");
  R(4, 21 + (walk % 2), 5, 3, "#9b615b");
  R(14, 21 + ((walk + 1) % 2), 5, 3, "#9b615b");
  g.restore();
}
function enemy(e) {
  let x = Math.round(e.x),
    y = Math.round(e.y);
  if (e.flash % 2 === 1) return;
  if (e.kind === "vacuum") {
    R(x + 2, y + 4, 18, 11, "#5a405c");
    R(x, y + 8, 22, 7, "#5b536f");
    R(x + 3, y + 5, 16, 8, "#a1a1b5");
    R(x + 6, y + 3, 10, 4, "#d8c8db");
    R(x + 2, y + 12, 18, 4, "#513a56");
    R(x + 4, y + 15, 4, 3, "#38283c");
    R(x + 14, y + 15, 4, 3, "#38283c");
    R(x + 6, y + 8, 3, 3, "#f16883");
    R(x + 13, y + 8, 3, 3, "#f16883");
    R(x + 8, y + 7, 4, 1, "#5f4058");
    R(x + 10, y + 11, 4, 1, "#433149");
  } else if (e.kind === "clock") {
    R(x + 3, y + 2, 16, 14, "#825162");
    R(x + 1, y + 5, 20, 8, "#825162");
    R(x + 3, y + 4, 16, 10, "#e49c6d");
    R(x + 5, y + 5, 12, 9, "#ffe4b2");
    R(x + 10, y + 7, 1, 5, "#8a566c");
    R(x + 10, y + 11, 4, 1, "#8a566c");
    R(x + 2, y, 6, 4, "#d86f82");
    R(x + 14, y, 6, 4, "#d86f82");
    R(x + 3, y + 15, 4, 3, "#634354");
    R(x + 15, y + 15, 4, 3, "#634354");
    R(x + 6, y + 8, 3, 1, "#583747");
    R(x + 13, y + 8, 3, 1, "#583747");
  } else {
    R(x + 2, y + 4, 18, 10, "#6f638c");
    R(x + 6, y + 1, 10, 14, "#6f638c");
    R(x, y + 7, 22, 6, "#6f638c");
    R(x + 4, y + 5, 15, 7, "#a99ac5");
    R(x + 7, y + 3, 7, 7, "#c4b4dd");
    R(x + 6, y + 8, 3, 2, "#443451");
    R(x + 14, y + 8, 3, 2, "#443451");
    R(x + 9, y + 12, 4, 1, "#453250");
    R(x + 8, y + 15, 3, 4, "#ffe18a");
  }
}
function collectDraw(i) {
  let x = i.x,
    y = i.y + Math.round(Math.sin(tick / 14 + i.x) * 2);
  if (i.type === "heart") {
    heart(x - 6, y - 6, 13, "#9d4c73");
    heart(x - 5, y - 6, 11, "#ff779d");
    R(x - 3, y - 5, 2, 2, "#ffe3ed");
  } else if (i.type === "lettuce") {
    R(x - 5, y - 3, 10, 8, "#366e60");
    R(x - 6, y - 5, 5, 7, "#77c97d");
    R(x + 1, y - 6, 5, 8, "#9ae293");
    R(x - 2, y - 8, 5, 12, "#c6e7a0");
    R(x - 1, y, 3, 5, "#5aaf79");
  } else {
    R(x - 2, y - 8, 3, 4, "#74b88a");
    R(x + 1, y - 9, 3, 4, "#9ed995");
    R(x - 5, y - 4, 10, 4, "#f6c350");
    R(x - 4, y, 8, 3, "#f7a94b");
    R(x - 2, y + 3, 5, 3, "#ed8d55");
    R(x - 1, y + 6, 2, 2, "#dd7657");
    R(x - 3, y - 4, 3, 2, "#fff3ad");
  }
}
function cat() {
  if (boss.dead) return;
  let x = Math.round(boss.x),
    y = boss.y;
  g.save();
  g.translate(x + 5, y + 5);
  g.scale(3.65, 3);
  guinea(0, 0, -1, 0, false);
  g.restore();
  R(x + 27, y + 4, 30, 4, "#68405f");
  R(x + 29, y - 4, 5, 12, "#f3c265");
  R(x + 39, y - 8, 6, 16, "#f3c265");
  R(x + 51, y - 4, 5, 12, "#f3c265");
  R(x + 28, y + 4, 30, 4, "#e3a65b");
  R(x + 41, y + 1, 4, 4, "#dc648c");
  if (boss.flash) {
    R(x + 18, y + 28, 7, 5, "#fff0d6");
    R(x + 64, y + 28, 7, 5, "#fff0d6");
  }
  for (let i = 0; i < 5; i++) {
    let a = tick / 18 + i * 1.25;
    heart(x + 45 + Math.cos(a) * 51, y + 31 + Math.sin(a) * 31, 6, "#ce9eeb");
  }
}
function drawLoveLetter(a) {
  if (a.opened) return;
  let x = a.x,
    y = a.y;
  R(x - 2, y - 2, a.w + 4, a.h + 4, "#745171");
  R(x, y, a.w, a.h, "#fff0d2");
  R(x + 2, y + 2, a.w - 4, a.h - 4, "#ffd9b8");
  for (let i = 0; i < 10; i++) {
    R(x + 1 + i, y + 2 + Math.floor(i * 0.65), 2, 1, "#c581a1");
    R(x + a.w - 3 - i, y + 2 + Math.floor(i * 0.65), 2, 1, "#c581a1");
  }
  heart(x + 8, y + 7, 8, "#e46391");
  text(String(a.id + 1), x + 11, y - 6, 9, "#fff0bb", "center");
  if (tick % 40 < 20) R(x + 22, y - 6, 2, 4, "#ffeea0");
}
function balloon(x, y, col) {
  R(x - 1, y + 10, 1, 22, "#7b567e");
  R(x - 5, y, 10, 10, col);
  R(x - 3, y - 3, 6, 16, col);
  R(x - 3, y, 2, 4, "#fff1de");
  R(x - 1, y + 12, 2, 3, col);
}
// La llave se dibuja por separado del cofre: aparece donde cae el jefe.
function drawGoldenKey(k) {
  const x = k.x,
    y = k.y + Math.round(Math.sin(tick / 10) * 3),
    cx = x + 23,
    cy = y + 12;
  circle(cx, cy, 34, "rgba(255,215,55,0.12)");
  circle(cx, cy, 28, "rgba(255,207,61,0.22)");
  // Silueta oscura y oro de alto contraste, con borde, brillo y dientes.
  R(x + 3, y - 1, 18, 24, "#633b15");
  R(x, y + 3, 24, 16, "#633b15");
  R(x + 4, y + 1, 16, 20, "#e8a21d");
  R(x + 1, y + 4, 22, 14, "#ffc52e");
  R(x + 5, y + 3, 14, 4, "#fff0a0");
  R(x + 3, y + 7, 4, 8, "#fff3a5");
  R(x + 8, y + 7, 10, 8, "#633b15");
  R(x + 10, y + 9, 6, 4, "#fff0a0");
  R(x + 22, y + 7, 24, 10, "#633b15");
  R(x + 22, y + 8, 22, 7, "#ffcb31");
  R(x + 22, y + 8, 21, 2, "#fff5b0");
  R(x + 31, y + 15, 6, 9, "#633b15");
  R(x + 39, y + 15, 6, 7, "#633b15");
  R(x + 32, y + 14, 4, 8, "#ffbd23");
  R(x + 40, y + 14, 4, 6, "#ffd64b");
  for (let i = 0; i < 5; i++) {
    let a = tick / 19 + (i * Math.PI * 2) / 5,
      px = cx + Math.cos(a) * 31,
      py = cy + Math.sin(a) * 22;
    R(px - 1, py - 4, 2, 9, "#fff6b8");
    R(px - 4, py - 1, 9, 2, "#fff6b8");
  }
  const ay = y - 18;
  R(cx - 25, ay - 16, 50, 13, "#553b25");
  text("LLAVE", cx, ay - 6, 10, "#fff2a1", "center");
  R(cx - 6, ay, 12, 3, "#ffed91");
  R(cx - 4, ay + 3, 8, 3, "#ffdf45");
  R(cx - 2, ay + 6, 4, 3, "#ffdf45");
}
function drawTreasure() {
  const c = treasure,
    x = c.x,
    y = c.y;

  R(x - 2, y + 26, 39, 3, "#294a49");
  R(x, y + 9, 35, 19, "#56314a");
  R(x + 2, y + 11, 31, 15, "#bd794f");
  R(x + 4, y + 14, 27, 9, "#89504a");
  R(x + 4, y + 10, 4, 16, "#f1bc60");
  R(x + 27, y + 10, 4, 16, "#f1bc60");
  if (c.opened) {
    R(x + 1, y - 6, 33, 12, "#56314a");
    R(x + 4, y - 4, 27, 8, "#d99a58");
    R(x + 4, y - 4, 3, 8, "#ffe19a");
    R(x + 28, y - 4, 3, 8, "#ffe19a");
    R(x + 3, y + 8, 29, 5, "#fff2a0");
    for (let i = 0; i < 10; i++) {
      let a = tick / 13 + i * 0.628;
      heart(
        x + 17 + Math.cos(a) * (10 + i * 2),
        y - 13 + Math.sin(a) * (8 + i),
        4 + (i % 3),
        palette[i % palette.length],
      );
    }
  } else {
    R(x, y + 2, 35, 12, "#56314a");
    R(x + 2, y, 31, 10, "#da9a58");
    R(x + 4, y + 1, 4, 12, "#f6c66b");
    R(x + 27, y + 1, 4, 12, "#f6c66b");
    R(x + 13, y + 9, 10, 11, "#ffcf6f");
    R(x + 16, y + 12, 4, 5, "#6d4050");
  }
}
function tower(x, showPrincess = false) {
  R(x, 108, 90, 122, "#855a83");
  R(x + 4, 112, 82, 118, "#e8b3bf");
  R(x + 10, 115, 70, 115, "#f2c5ca");
  for (let yy = 123; yy < 230; yy += 14) {
    for (let xx = x + 11 + (yy % 2) * 14; xx < x + 76; xx += 24)
      R(xx, yy, 14, 2, "#d9a0b0");
  }
  R(x - 7, 104, 104, 10, "#7c507a");
  for (let k = 0; k < 5; k++) R(x - 7 + k * 23, 91, 12, 15, "#9e6190");
  R(x + 20, 156, 50, 74, "#8d6185");
  R(x + 24, 160, 42, 70, "#523c61");
  R(x + 29, 156, 32, 8, "#523c61");
  heart(x + 39, 124, 13, "#d85e8e");
  R(x + 45, 73, 3, 22, "#84557b");
  R(x + 47, 73, 22, 13, "#ff7d9b");
  heart(x + 51, 76, 7, "#fff0d6");
  balloon(x - 17, 127, "#f28aab");
  balloon(x - 28, 145, "#ffc976");
  balloon(x + 106, 126, "#a3d8ce");
  balloon(x + 116, 145, "#cda2e9");
  bunting(x - 15, 184, 120);
  if (showPrincess) princess(x + 34, GROUND - 24, -1);
  if (boss && !boss.dead) {
    for (let z = 0; z < 5; z++) R(x + 25 + z * 9, 164, 2, 65, "#8e789e");
    R(x + 24, 164, 40, 4, "#a398b1");
    R(x + 24, 226, 40, 4, "#a398b1");
  }
  heart(x + 39, GROUND - 39 + Math.sin(tick / 15) * 2, 11, "#ff7d9e");
  text(
    name().length > 22 ? name().slice(0, 21) + "…" : name(),
    x + 45,
    150,
    9,
    "#fff4d9",
    "center",
  );
}
function cake(x, y) {
  R(x - 35, y + 25, 70, 4, "#956487");
  R(x - 30, y + 7, 60, 18, "#e8ac8c");
  R(x - 30, y + 6, 60, 6, "#fff2d0");
  R(x - 28, y + 16, 56, 4, "#db6e94");
  for (let i = 0; i < 6; i++) R(x - 28 + i * 10, y + 10, 5, 5, "#fff2d0");
  R(x - 22, y - 6, 44, 12, "#f39ab1");
  R(x - 22, y - 7, 44, 5, "#fff2d0");
  for (let i = -2; i <= 2; i++) {
    R(x + i * 8 - 1, y - 17, 3, 10, "#b79be1");
    R(x + i * 8 - 1, y - 20, 3, 4, "#ffdf6e");
    R(x + i * 8, y - 22 - (tick % 3), 1, 3, "#fff4af");
  }
}
// Dedicated three-tier birthday cake, drawn entirely on Canvas.
function drawBirthdayCake() {
  const cv = $("birthdayCake"),
    q = cv.getContext("2d");
  q.clearRect(0, 0, 180, 154);
  q.imageSmoothingEnabled = false;
  const r = (x, y, w, h, col) => {
    q.fillStyle = col;
    q.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function he(x, y, n, col) {
    let u = n / 7;
    for (let [a, b, w, h] of [
      [1, 0, 2, 1],
      [4, 0, 2, 1],
      [0, 1, 7, 3],
      [1, 4, 5, 1],
      [2, 5, 3, 1],
      [3, 6, 1, 1],
    ])
      r(x + a * u, y + b * u, w * u, h * u, col);
  }
  for (let i = 0; i < 20; i++) {
    let x = 5 + ((i * 37) % 168),
      y = 5 + ((i * 29 + Math.floor(tick / 3) * (1 + (i % 2))) % 139);
    let col = ["#ffd16c", "#ff9ac4", "#fff0d6", "#b6ddce"][i % 4];
    if (i % 3 === 0) he(x, y, 7, col);
    else {
      r(x, y, 2, 5, col);
      r(x - 1, y + 2, 4, 1, col);
    }
  }
  r(12, 137, 156, 6, "#9b8cbf");
  r(22, 143, 136, 3, "#634e7f");
  r(19, 134, 142, 3, "#f5e1ed");
  // Chocolate outline and vanilla/caramel frosting make a sculpted, rounded guinea-pig cake.
  for (let [x, y, w, h] of [
    [43, 48, 92, 9],
    [29, 57, 126, 12],
    [20, 69, 144, 16],
    [15, 85, 150, 29],
    [25, 114, 132, 15],
    [40, 129, 111, 5],
  ])
    r(x, y, w, h, "#794764");
  for (let [x, y, w, h] of [
    [45, 51, 88, 10],
    [31, 60, 121, 11],
    [23, 72, 137, 14],
    [19, 86, 142, 27],
    [28, 113, 126, 14],
    [42, 126, 108, 5],
  ])
    r(x, y, w, h, "#d99b76");
  r(30, 75, 31, 32, "#b87969");
  r(35, 63, 38, 19, "#ebbd92");
  r(48, 54, 48, 12, "#f7d1a2");
  r(65, 64, 74, 25, "#f7ddb7");
  r(87, 78, 70, 37, "#ffe9c3");
  r(76, 99, 68, 25, "#fff0d2");
  r(29, 109, 33, 13, "#c68b75");
  r(40, 128, 26, 6, "#b07275");
  r(111, 128, 28, 6, "#d0978f");
  // Rounded cookie ears, dark fondant eyes, pink sugar nose and cheeks.
  r(39, 44, 27, 25, "#794764");
  r(43, 48, 20, 19, "#edabc0");
  r(46, 51, 13, 12, "#b86f94");
  r(114, 43, 27, 24, "#794764");
  r(118, 47, 19, 17, "#e8abc0");
  r(121, 50, 12, 12, "#b86f94");
  r(53, 83, 10, 12, "#52334c");
  r(55, 84, 4, 4, "#fff8e6");
  r(121, 83, 10, 12, "#52334c");
  r(123, 84, 4, 4, "#fff8e6");
  r(84, 101, 17, 7, "#c87896");
  r(89, 108, 7, 5, "#9e5e7d");
  r(79, 113, 12, 2, "#9e5e7d");
  r(95, 113, 12, 2, "#9e5e7d");
  r(47, 98, 15, 5, "#ef9eaa");
  r(127, 98, 15, 5, "#ef9eaa");
  // Layer of dripping icing and sugar hearts on the edible cake base.
  r(23, 121, 134, 6, "#ea7f9f");
  for (let j = 0; j < 10; j++) {
    let x = 27 + j * 13;
    r(x, 125, 7, 4, "#ea7f9f");
    he(x, 119, 5, "#fff2d6");
  }
  for (let i = 0; i < 5; i++) {
    let x = 59 + i * 16,
      y = 31 + Math.abs(2 - i) * 2;
    r(x - 3, y, 6, 20, "#a56391");
    r(
      x - 2,
      y,
      4,
      19,
      ["#ff96b9", "#a8d7dc", "#d0b1ee", "#a8d7dc", "#ff96b9"][i],
    );
    for (let j = 3; j < 18; j += 5) r(x - 2, y + j, 4, 2, "#fff1db");
    r(x, y - 3, 1, 3, "#6d486b");
    let f = Math.floor(tick / 5 + i) % 3;
    r(x - 3, y - 11 - f, 7, 8 + f, "#ffad65");
    r(x - 2, y - 13 - f, 5, 7, "#ffd56e");
    r(x - 1, y - 9, 3, 5, "#fff7c0");
  }
}

function drawKiss() {
  const t = KISS_DURATION - treasure.kiss;
  const approach = Math.min(1, t / 30),
    release = Math.max(0, (t - 145) / 35);
  const gap = 9 * (1 - approach) + 5 * release,
    embrace = t >= 30 && t < 145;
  g.save();
  R(0, 0, W, H, "#21152cbb");
  const grad = g.createLinearGradient(0, 55, 0, 225);
  grad.addColorStop(0, "#4e315b");
  grad.addColorStop(1, "#a95079");
  R(69, 49, 342, 180, "#e5a0bc");
  R(72, 52, 336, 174, "#652e59");
  R(76, 56, 328, 166, grad);
  // Corazones que ascienden, con destellos y un corazón central durante el beso.
  for (let i = 0; i < 16; i++) {
    const y = 192 - ((t * 1.05 + i * 37) % 123),
      x = 87 + ((i * 49) % 300) + Math.sin(t / 20 + i) * 7;
    if (x > 151 && x < 329 && y > 95) continue;
    heart(x, y, 5 + (i % 3) * 3, ["#f9b9d1", "#f37eaa", "#ffe4c5"][i % 3]);
  }
  R(115, 193, 250, 2, "#d49ab4");
  g.save();
  g.translate(240, 103);
  g.scale(3.65, 3.65);
  scientist(-20 - gap, 0, 1, 0, embrace, true);
  princess(-2 + gap, 0, -1, embrace);
  g.restore();
  if (embrace) {
    let size = 18 + Math.round(Math.sin(t / 9) * 3);
    heart(240 - size / 2, 80, size, "#ffe0e4");
    heart(240 - size / 2 + 2, 82, size - 4, "#ff84ae");
  }
  text("¡Por fin juntos!", 240, 73, 17, "#fff2dc", "center");
  text(
    embrace ? "¡Te amo, mi amor!" : "Siempre a tu lado",
    240,
    214,
    13,
    "#fff2dc",
    "center",
  );
  g.restore();
}
function draw() {
  if (["menu", "missions", "album"].includes(state)) {
    drawBackground(tick * 0.35);
    g.save();
    g.translate(0, 0);
    drawPlatform({ x: 0, y: 230, w: 480, h: 40, ground: true });
    bunting(15, 25, 450);
    tower(365);
    scientist(60, 206, 1, Math.floor(tick / 8));
    for (let i = 0; i < 10; i++)
      heart(
        (i * 53 + tick * 0.2) % W,
        90 + Math.sin(i + tick / 33) * 27,
        7 + (i % 3) * 3,
        "#fff0dd",
      );
    g.restore();
    return;
  }
  if (!p) return;
  drawBackground(cam);
  g.save();
  g.translate(-Math.round(cam), 0);
  for (let i = 0; i < END; i += 320) {
    bunting(i + 20, 65, 190);
  }
  for (let a of [...level.ground, ...level.platforms])
    if (a.x + a.w > cam - 20 && a.x < cam + W + 20) drawPlatform(a);
  for (let a of level.blocks)
    if (a.x > cam - 20 && a.x < cam + W + 20) block(a);
  for (let a of level.letters)
    if (
      CHAPTERS[chapter].ids.includes(a.id) &&
      a.x > cam - 30 &&
      a.x < cam + W + 30
    )
      drawLoveLetter(a);
  for (let a of level.animals)
    if (a.x > cam - 30 && a.x < cam + W + 30) drawAnimal(a);
  for (let i of level.items)
    if (!i.taken && i.x > cam - 20 && i.x < cam + W + 20) collectDraw(i);
  for (let e of level.enemies)
    if (e.hp > 0 && e.x > cam - 30 && e.x < cam + W + 30) enemy(e);
  for (let x = 65; x < 3000; x += 132) {
    if (level.ground.some((a) => x > a.x && x < a.x + a.w)) {
      R(x, GROUND - 5, 2, 5, "#58897a");
      R(x - 2, GROUND - 8, 6, 4, "#facad4");
      R(x, GROUND - 7, 2, 2, "#fff3bc");
    }
  }
  if (chapter < 3 && cam + W > CHAPTERS[chapter].end - 35) {
    let ex = CHAPTERS[chapter].end + 16,
      ready = CHAPTERS[chapter].ids.every((id) => progress.opened.includes(id)),
      col = ready ? "#b6f2c4" : "#c6a9f6";
    R(ex, 171, 4, 59, col);
    R(ex + 2, 170, 22, 6, col);
    R(ex + 2, 176, 18, 3, "#76577c");
    text(ready ? "SIGUE" : "CARTAS", ex, 164, 9, "#fff0bf", "center");
  }
  if (chapter === 3 && cam + W > 3150) cat();
  if (chapter === 3 && cam + W > 3650) tower(3725, boss.dead);
  if (chapter === 3 && cam + W > treasure.x - 30) drawTreasure();
  if (boss.active && !boss.dead) {
    R(3050, GROUND - 12, 9, 12, "#c88db0");
    text("¡BOSS!", 3100, 143, 12, "#fff4c9", "center");
  }
  for (let b of shots) {
    if (b.kind === "heart") heart(b.x - 4, b.y - 4, 8, "#fff1c9");
    else {
      R(b.x - 4, b.y - 2, 8, 4, "#f4af5e");
      R(b.x - 2, b.y - 2, 3, 2, "#fff0ad");
    }
  }
  for (let b of bad) {
    heart(b.x - 6, b.y - 5, 12, "#a684ce");
    heart(b.x - 4, b.y - 4, 8, "#e2cbff");
  }
  if (p.inv % 8 < 4)
    scientist(
      p.x,
      p.y,
      p.face,
      Math.abs(p.vx) > 0.25 ? Math.floor(tick / 5) : 0,
    );
  for (let a of particles) {
    if (a.shape === "heart") heart(a.x, a.y, a.size, a.color);
    else R(a.x, a.y, a.size, a.size, a.color);
  }
  for (let a of messages) text(a.t, a.x, a.y, 9, "#fff5b9", "center");
  if (
    chapter === 3 &&
    treasure.key &&
    treasure.key.x + 80 > cam &&
    treasure.key.x < cam + W + 40
  )
    drawGoldenKey(treasure.key);
  if (state === "win") {
    cake(3700, 180);
    cake(3825, 180);
  }
  g.restore();
  if (treasure.kiss > 0) drawKiss();
  $("bossHud").hidden = !(boss.active && !boss.dead && state === "play");
  if (!$("bossHud").hidden)
    $("bossHealth").style.width = (boss.hp / boss.max) * 100 + "%";
  if (state === "win") {
    for (let i = 0; i < 90; i++) {
      let x = (i * 79 + Math.sin(tick * 0.03 + i) * 15) % W,
        y = (i * 47 + (tick - wonAt) * (0.6 + (i % 4) * 0.3)) % H;
      if (i % 4 === 0) heart(x, y, 5 + (i % 5), palette[i % palette.length]);
      else R(x, y, 2 + (i % 3), 4, palette[i % palette.length]);
    }
    for (let j = 0; j < 4; j++) {
      let t = (tick - wonAt + j * 21) % 83,
        radius = t * 1.1,
        x = 43 + j * 126,
        y = 45 + (j % 2) * 34;
      for (let i = 0; i < 12; i++) {
        let ang = (i * Math.PI) / 6;
        heart(
          x + Math.cos(ang) * radius,
          y + Math.sin(ang) * radius,
          5,
          palette[(j + i) % palette.length],
        );
      }
    }
    cake(58, 222);
    cake(425, 222);
  }
}
function effects() {
  for (let a of particles) {
    a.x += a.vx;
    a.y += a.vy;
    a.vy += 0.12;
    a.life--;
  }
  particles = particles.filter((a) => a.life > 0);
  for (let a of messages) {
    a.y -= 0.35;
    a.life--;
  }
  messages = messages.filter((a) => a.life > 0);
}
let last = 0,
  acc = 0;
function frame(ts) {
  if (!last) last = ts;
  acc += Math.min(50, ts - last);
  last = ts;
  while (acc >= 1000 / 60) {
    if (state === "play") update();
    else if (["menu", "missions", "album", "win"].includes(state)) tick++;
    if ((state === "play" && !noteTicks) || state === "win") effects();
    acc -= 1000 / 60;
  }
  draw();
  if (state === "win") drawBirthdayCake();
  requestAnimationFrame(frame);
}
show();
requestAnimationFrame(frame);
