function iniciarRegalo() {
  /* ===== CAMBIA AQUÍ TUS DATOS =====
   En "src" pon la ruta de tu foto (ejemplo: "fotos/2.jpg"). Si lo dejas vacío, se ve un dibujo de relleno.
   Opcional: encuadre: "center top" para ajustar el recorte de una foto. */
  const CONFIG = {
    fondos: [], // opcional: tus propias ilustraciones, ejemplo ["fondos/1.jpg", "fondos/2.jpg"]
    titulo: "Feliz cumpleaños, mi amor",
    fotos: [
      { src: "fotos/1.jpg", mensaje: "Gracias por existir en mi vida." },
      { src: "fotos/2.jpg", mensaje: "Eres mi alegría y mi lugar favorito." },
      { src: "fotos/3.jpg", mensaje: "Contigo todo es más bonito." },
      { src: "fotos/4.jpg", mensaje: "Me encanta tu sonrisa." },
      { src: "fotos/5.jpg", mensaje: "Cada momento a tu lado es un tesoro." },
      { src: "fotos/6.jpg", mensaje: "Gracias por cuidarme tanto." },
      { src: "fotos/7.jpg", mensaje: "Contigo quiero muchos cumpleaños más." },
      { src: "fotos/8.jpg", mensaje: "Eres mi mejor aventura." },
      { src: "fotos/9.jpg", mensaje: "Te elegiría una y mil veces." },
      { src: "fotos/10.jpg", mensaje: "Feliz cumpleaños. Te amo. ❤️" },
    ],
  };

  const $ = (id) => document.getElementById(id);
  $("titulo").textContent = CONFIG.titulo;

  /* ===== Fondos ilustrados (dibujados con código) ===== */
  const azar = (i) => Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1;
  function persona(cx, y, pelo, piel, ropa) {
    return `<g transform="translate(${cx} ${y})">
  <path d="M-130 330Q-130 190 0 180Q130 190 130 330Z" fill="${ropa}"/>
  <rect x="-22" y="110" width="44" height="90" rx="18" fill="${piel}"/>
  <path d="M-72 40Q-80-80 0-88Q82-80 72 40Q70 100 0 112Q-70 100-72 40Z" fill="${piel}"/>
  <path d="M-84 30Q-96-110 0-112Q96-110 84 30Q70-30 20-42Q-10-20-40-44Q-70-30-84 30Z" fill="${pelo}"/>
  <path d="M-46 28Q-34 10-22 28M22 28Q34 10 46 28" stroke="#2a1a1a" stroke-width="6" fill="none" stroke-linecap="round"/>
  <ellipse cx="-44" cy="52" rx="14" ry="8" fill="#ff7a8a" opacity=".5"/><ellipse cx="44" cy="52" rx="14" ry="8" fill="#ff7a8a" opacity=".5"/>
  <path d="M-30 58Q0 100 30 58Z" fill="#fff" stroke="#2a1a1a" stroke-width="4" stroke-linejoin="round"/></g>`;
  }
  const corazonSvg = (x, y, k) =>
    `<path d="M0 20C-30-5-25-35 0-18C25-35 30-5 0 20Z" fill="#ff7aa8" transform="translate(${x} ${y}) scale(${k})"/>`;
  const pared = `<rect width="1200" height="630" fill="#13201f"/><rect y="330" width="1200" height="300" fill="#0d1516"/>
<g fill="none" stroke-linecap="round"><path d="M0 70H1200" stroke="#6b5a1f" stroke-width="44"/><path d="M0 62H1200" stroke="#b39a3a" stroke-width="8" opacity=".6"/><path d="M0 150H1200" stroke="#5a2a3a" stroke-width="34"/><path d="M0 205H1200" stroke="#3b1f2e" stroke-width="22"/></g>
<rect x="900" y="250" width="120" height="100" rx="18" fill="#12301f" stroke="#7fe0a3" stroke-width="4"/><rect x="150" y="470" width="90" height="70" rx="14" fill="#2a1414" stroke="#ff5a5a" stroke-width="3"/><rect x="1060" y="430" width="90" height="70" rx="14" fill="#122a1c" stroke="#9aff7a" stroke-width="3"/>`;
  function escena(k) {
    const A = (x, y) => persona(x, y, "#2fd5c0", "#f1b184", "#f2a65a"),
      B = (x, y) => persona(x, y, "#ff8a3d", "#9a6642", "#f4e3b5");
    let d = pared;
    if (k === 0)
      d +=
        A(450, 330) +
        B(760, 350) +
        corazonSvg(610, 190, 1.8) +
        corazonSvg(560, 130, 0.8) +
        corazonSvg(660, 120, 0.6);
    if (k === 1) {
      d +=
        A(380, 340) +
        B(830, 350) +
        '<rect x="525" y="520" width="150" height="70" rx="10" fill="#ff9ab5"/><rect x="552" y="470" width="96" height="52" rx="10" fill="#fff"/>' +
        [575, 600, 625]
          .map(
            (x) =>
              `<rect x="${x}" y="435" width="6" height="35" fill="#7fd6ff"/><ellipse cx="${x + 3}" cy="426" rx="6" ry="10" fill="#ffd23f"/>`,
          )
          .join("") +
        corazonSvg(600, 300, 1.2);
    }
    if (k === 2) {
      for (let i = 0; i < 70; i++)
        d += `<rect x="${azar(i) * 1200}" y="${azar(i + 99) * 630}" width="10" height="16" fill="${["#ff4d8d", "#ffd23f", "#4fd5ff", "#9a8cff", "#ff7a2f"][i % 5]}" transform="rotate(${azar(i + 7) * 360} ${azar(i) * 1200} ${azar(i + 99) * 630})"/>`;
      d += A(450, 340) + B(760, 340);
      [
        [120, "#ff4d8d"],
        [1080, "#4fd5ff"],
        [250, "#ffd23f"],
      ].forEach(
        ([x, c], j) =>
          (d += `<path d="M${x} 330V600" stroke="#fff" opacity=".5"/><ellipse cx="${x}" cy="${260 - j * 10}" rx="42" ry="56" fill="${c}"/>`),
      );
      d += corazonSvg(605, 170, 1.6);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" preserveAspectRatio="xMidYMid slice">${d}</svg>`;
  }
  const FONDOS = CONFIG.fondos.length
    ? CONFIG.fondos.map((u) => `url("${u}")`)
    : [0, 1, 2].map(
        (k) =>
          `url("data:image/svg+xml;utf8,${encodeURIComponent(escena(k))}")`,
      );
  let capa = 0,
    ultimo = -1;
  function ponerFondo(k) {
    k %= FONDOS.length;
    if (k === ultimo) return;
    ultimo = k;
    const a = $("f" + (capa + 1)),
      b = $("f" + (2 - capa));
    a.style.backgroundImage = FONDOS[k];
    a.classList.add("on");
    b.classList.remove("on");
    capa = 1 - capa;
  }
  ponerFondo(0);

  /* ===== Corazones que caen ===== */
  const fx = $("fx"),
    g = fx.getContext("2d"),
    parts = [];
  const colores = ["#ff4d8d", "#ff8fb0", "#ffb8cf", "#ff204f"];
  function ajustar() {
    fx.width = innerWidth;
    fx.height = innerHeight;
  }
  ajustar();
  addEventListener("resize", ajustar);
  const nueva = (y) => ({
    x: Math.random() * innerWidth,
    y,
    vx: 0,
    vy: 0.5 + Math.random() * 1.2,
    g: 0,
    s: 15 + Math.random() * 19,
    c: colores[Math.floor(Math.random() * 4)],
    t: "♥",
    fase: Math.random() * 6.28,
    vida: 1e9,
  });
  for (let i = 0; i < Math.min(140, Math.max(48, innerWidth / 10)); i++)
    parts.push(nueva(Math.random() * innerHeight));
  (function bucle() {
    g.clearRect(0, 0, fx.width, fx.height);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      p.vida--;
      g.globalAlpha = Math.min(1, p.vida / 30) * 0.85;
      g.fillStyle = p.c;
      g.font = p.s + "px serif";
      g.fillText(
        p.t,
        p.x + (p.fase == null ? 0 : 17 * Math.sin(p.fase + p.y / 70)),
        p.y,
      );
      if (p.vida <= 0) parts.splice(i, 1);
      else if (p.y > fx.height + 20 && p.vida > 1e8)
        Object.assign(p, nueva(-35));
    }
    g.globalAlpha = 1;
    requestAnimationFrame(bucle);
  })();
  function explosion() {
    const r = $("regalo").getBoundingClientRect();
    for (let i = 0; i < 50; i++)
      parts.push({
        x: r.left + r.width / 2,
        y: r.top + 40,
        vx: (Math.random() - 0.5) * 6,
        vy: -2 - Math.random() * 5,
        g: 0.08,
        s: 10 + Math.random() * 14,
        c: colores[i % 4],
        t: i % 3 ? "♥" : "✦",
        vida: 90 + Math.random() * 40,
      });
  }

  /* ===== Abrir el regalo ===== */
  $("regalo").onclick = function () {
    if (this.classList.contains("abierto")) return;
    this.classList.add("abierto");
    explosion();
    setTimeout(() => {
      $("intro").style.opacity = 0;
    }, 1500);
    setTimeout(() => {
      $("intro").hidden = true;
      $("galeria").hidden = false;
      mostrar();
    }, 2100);
  };

  /* ===== Carrusel 3D ===== */
  // Solo se cargan fotografías configuradas en los archivos del proyecto.
  // El archivo opcional fotos-personales.js permite sobrescribir las rutas.
  CONFIG.fotos.forEach((foto, i) => {
    const ruta = window.FOTOS_PERSONALES?.[i];
    if (typeof ruta === "string" && ruta.trim()) foto.src = ruta;
  });
  const F = CONFIG.fotos,
    n = F.length;
  let cur = 0,
    movido = false;
  const cartas = F.map((f, i) => {
    const c = document.createElement("div");
    c.className = "carta";
    c.innerHTML =
      '<div class="giro"><div class="frente"><div class="foto"><span>🎂</span></div><small>Toca para leer</small></div><div class="dorso"></div></div>';
    c.querySelector(".dorso").textContent = f.mensaje;
    if (i === 9) {
      c.classList.add("final");
      c.querySelector(".dorso").innerHTML =
        '<strong>¡Feliz<br>cumpleaños,<br>mi amor!</strong><img class="tarta" alt="Tarta en forma de cobaya con una vela" src="cobaya.png">';
    }
    if (f.src) {
      const im = new Image();
      im.alt = "Foto " + (i + 1);
      im.style.objectPosition = f.encuadre || "center";
      const url=f.src;
      im.onload = () => c.querySelector(".foto").replaceChildren(im);
      im.src = url;
    }
    c.onclick = () => {
      if (movido) return;
      ajustarFinal();
      i === cur ? c.classList.toggle("vuelta") : ir(i);
    };
    $("escena").append(c);
    return c;
  });
  function mostrar() {
    cartas.forEach((c, i) => {
      let d = i - cur;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      const a = Math.abs(d);
      c.style.transform = `translateX(${d * 58}%) translateZ(${-a * 110}px) rotateY(${-d * 38}deg)`;
      c.style.opacity = a > 3 ? 0 : 1 - a * 0.2;
      c.style.zIndex = 10 - a;
      c.style.pointerEvents = a > 3 ? "none" : "auto";
      c.style.filter = a ? "brightness(.6)" : "none";
    });
    $("cont").textContent = `${cur + 1} / ${n}`;
    ponerFondo(cur);
  }
  function ir(i) {
    cur = (i + n) % n;
    cartas.forEach((c) => c.classList.remove("vuelta"));
    mostrar();
  }
  $("ant").onclick = () => ir(cur - 1);
  $("sig").onclick = () => ir(cur + 1);
  addEventListener("keydown", (e) => {
    if ($("galeria").hidden) return;
    if (e.key === "ArrowLeft") ir(cur - 1);
    if (e.key === "ArrowRight") ir(cur + 1);
  });
  let x0 = 0;
  $("escena").onpointerdown = (e) => {
    x0 = e.clientX;
    movido = false;
  };
  $("escena").onpointerup = (e) => {
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 50) {
      movido = true;
      ir(cur + (dx < 0 ? 1 : -1));
    }
  };

  function ajustarFinal() {
    const w = cartas[9].offsetWidth, h = cartas[9].offsetHeight;
    if (!w || !h) return;
    cartas[9].style.setProperty(
      "--zoom",
      Math.min(1.95, (innerWidth * 0.89) / w, Math.max(.7, (innerHeight - 115) / h)),
    );
  }
  addEventListener("resize", ajustarFinal);
  if(new URLSearchParams(location.search).get("abrir")==="1") {
    requestAnimationFrame(()=>$("regalo").click());
  }
}
iniciarRegalo();

