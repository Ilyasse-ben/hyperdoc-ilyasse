/* =========================================================
   Hyperdoc — Ilyasse BEN TALEB
   ========================================================= */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =======================================================
     1. Animation 3D (Three.js)
     ======================================================= */
  function initScene() {
    const canvas = document.getElementById("scene3d");
    if (!canvas || typeof THREE === "undefined") return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0f1a, 0.035);
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 0, 14);

    const group = new THREE.Group();
    scene.add(group);

    // Noyau : icosaèdre filaire qui "respire"
    const coreGeo = new THREE.IcosahedronGeometry(3, 2);
    const basePositions = coreGeo.attributes.position.array.slice();
    const core = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({ color: 0x38e8c6, wireframe: true, transparent: true, opacity: 0.35 })
    );
    group.add(core);

    // Points sur les sommets du noyau
    const corePoints = new THREE.Points(
      coreGeo,
      new THREE.PointsMaterial({ color: 0x8b5cf6, size: 0.09 })
    );
    group.add(corePoints);

    // Anneaux en orbite
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.5 });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.02, 8, 160), ringMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.015, 8, 160), ringMat.clone());
    ring2.material.color = new THREE.Color(0x38e8c6);
    ring1.rotation.x = Math.PI / 2.4;
    ring2.rotation.y = Math.PI / 3;
    group.add(ring1, ring2);

    // Petits satellites (les "technos")
    const satellites = [];
    const satColors = [0x38e8c6, 0x8b5cf6, 0xf59e0b, 0x22d3ee];
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshBasicMaterial({ color: satColors[i], wireframe: true })
      );
      s.userData = { r: 4.6 + (i % 2) * 0.8, speed: 0.25 + i * 0.07, phase: (i * Math.PI) / 2, tilt: 0.4 * (i - 1.5) };
      satellites.push(s);
      group.add(s);
    }

    // Champ d'étoiles / particules
    const COUNT = window.innerWidth < 700 ? 700 : 1600;
    const starPos = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const r = 12 + Math.random() * 40;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      starPos[i * 3 + 2] = r * Math.cos(ph);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.06, transparent: true, opacity: 0.8 })
    );
    scene.add(stars);

    // Interaction : souris + scroll
    const mouse = { x: 0, y: 0 };
    window.addEventListener("pointermove", (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    });

    function layout() {
      const w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Sur grand écran, la forme se place à droite du texte
      group.position.x = w > 900 ? 4.2 : 0;
      group.scale.setScalar(w > 900 ? 1 : 0.75);
    }
    window.addEventListener("resize", layout);
    layout();

    const clock = new THREE.Clock();
    const pos = coreGeo.attributes.position;

    function frame() {
      const t = clock.getElapsedTime();
      const scrollRatio = window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight);

      // Déformation douce du noyau
      for (let i = 0; i < pos.count; i++) {
        const ix = i * 3;
        const bx = basePositions[ix], by = basePositions[ix + 1], bz = basePositions[ix + 2];
        const n = 1 + 0.08 * Math.sin(bx * 1.3 + t * 1.6) * Math.cos(by * 1.1 + t * 1.2) + 0.05 * Math.sin(bz * 1.7 + t);
        pos.array[ix] = bx * n;
        pos.array[ix + 1] = by * n;
        pos.array[ix + 2] = bz * n;
      }
      pos.needsUpdate = true;

      core.rotation.y = t * 0.15 + scrollRatio * Math.PI * 2;
      core.rotation.x = t * 0.08;
      corePoints.rotation.copy(core.rotation);
      ring1.rotation.z = t * 0.2;
      ring2.rotation.z = -t * 0.15;

      satellites.forEach((s) => {
        const d = s.userData;
        const a = t * d.speed + d.phase;
        s.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r * Math.sin(d.tilt) , Math.sin(a) * d.r * Math.cos(d.tilt));
        s.rotation.x = s.rotation.y = t;
      });

      // Parallaxe caméra
      group.rotation.x += (mouse.y * 0.3 - group.rotation.x) * 0.04;
      group.rotation.y += (mouse.x * 0.4 - group.rotation.y) * 0.04;
      stars.rotation.y = t * 0.01 + scrollRatio * 0.6;
      camera.position.z = 14 + scrollRatio * 6;

      renderer.render(scene, camera);
      if (!reduceMotion) requestAnimationFrame(frame);
    }
    frame();
  }

  /* =======================================================
     2. Cartes inclinées en 3D au survol
     ======================================================= */
  function initTilt() {
    if (reduceMotion || window.matchMedia("(hover: none)").matches) return;
    document.querySelectorAll("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(6px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* =======================================================
     3. Langue FR / EN (français par défaut)
     ======================================================= */
  const META = {
    fr: {
      title: "Ilyasse BEN TALEB — Ingénieur logiciel & IA | Hyperdoc",
      description: "Hyperdoc d'Ilyasse BEN TALEB, élève ingénieur en Génie Logiciel et Systèmes Informatiques Distribués à l'ENSET Mohammedia. Java, Spring Boot, Angular, IA (RAG, LLM), microservices. À la recherche d'un PFE.",
      typed: ["Spring Boot · microservices", "IA générative · RAG · agents", "Angular · Next.js · Docker", "À la recherche d'un PFE 🚀"],
    },
    en: {
      title: "Ilyasse BEN TALEB — Software & AI Engineer | Hyperdoc",
      description: "Hyperdoc of Ilyasse BEN TALEB, Software Engineering & Distributed Systems student at ENSET Mohammedia. Java, Spring Boot, Angular, AI (RAG, LLM), microservices. Looking for a final-year internship.",
      typed: ["Spring Boot · microservices", "Generative AI · RAG · agents", "Angular · Next.js · Docker", "Looking for a final-year internship 🚀"],
    },
  };

  function currentLang() { return document.documentElement.dataset.lang || "fr"; }

  function setLang(lang) {
    if (!META[lang]) lang = "fr";
    const root = document.documentElement;
    root.dataset.lang = lang;
    root.lang = lang;
    document.title = META[lang].title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", META[lang].description);
    document.querySelectorAll("[data-set-lang]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.setLang === lang))
    );
    try { localStorage.setItem("lang", lang); } catch (e) { /* stockage indisponible */ }
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }

  function initLang() {
    const fromUrl = new URLSearchParams(location.search).get("lang");
    let saved = null;
    try { saved = localStorage.getItem("lang"); } catch (e) { /* ignore */ }
    setLang(fromUrl || saved || "fr");
    document.querySelectorAll("[data-set-lang]").forEach((b) =>
      b.addEventListener("click", () => setLang(b.dataset.setLang))
    );
  }

  /* =======================================================
     4. Texte qui s'écrit tout seul
     ======================================================= */
  function initTyped() {
    const el = document.getElementById("typed");
    if (!el) return;
    let item = 0, char = 0, deleting = false, timer;
    function tick() {
      const words = META[currentLang()].typed;
      const word = words[item % words.length];
      char += deleting ? -1 : 1;
      el.textContent = word.slice(0, char);
      let delay = deleting ? 35 : 70;
      if (!deleting && char >= word.length) { deleting = true; delay = 1600; }
      else if (deleting && char <= 0) { deleting = false; item++; delay = 300; }
      timer = setTimeout(tick, delay);
    }
    if (reduceMotion) { el.textContent = META[currentLang()].typed[0]; return; }
    tick();
    document.addEventListener("langchange", () => { clearTimeout(timer); char = 0; deleting = false; tick(); });
  }

  /* =======================================================
     5. Onglets accessibles (expériences)
     ======================================================= */
  function initTabs() {
    document.querySelectorAll('[role="tablist"]').forEach((list) => {
      const tabs = [...list.querySelectorAll('[role="tab"]')];
      function select(tab) {
        tabs.forEach((t) => {
          const on = t === tab;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
          const panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
      }
      tabs.forEach((t, i) => {
        t.addEventListener("click", () => select(t));
        t.addEventListener("keydown", (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
          select(next); next.focus();
        });
      });
    });
  }

  /* =======================================================
     6. Navigation : menu mobile, lien actif, apparitions
     ======================================================= */
  function initNav() {
    const toggle = document.querySelector(".nav-toggle");
    const links = document.getElementById("nav-links");
    if (toggle && links) {
      toggle.addEventListener("click", () => {
        const open = links.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      links.addEventListener("click", (e) => {
        if (e.target.closest("a")) { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
      });
    }

    const navLinks = [...document.querySelectorAll(".nav a")];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("visible");
        if (entry.isIntersecting && entry.target.id) {
          navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id));
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll("main section").forEach((s) => io.observe(s));
  }

  /* =======================================================
     7. Vidéos
     -------------------------------------------------------
     Pour ajouter une vidéo, renseigner "src" :
       - un lien YouTube  : "https://youtu.be/XXXXXXXXXXX"
       - ou un fichier    : "videos/cv.mp4"
     Tant que "src" est vide, un écran d'attente s'affiche.
     ======================================================= */
  const VIDEOS = [
    {
      src: "",
      title: { fr: "CV vidéo — 1 minute", en: "Video resume — 1 minute" },
      points: {
        fr: ["Salutation et présentation rapide", "Le poste recherché : un PFE en ingénierie logicielle", "Un exemple d'expérience : SYPEX, rapprochement bancaire", "3 compétences techniques et 3 savoir-être", "Une phrase de clôture forte"],
        en: ["Greeting and short introduction", "Target position: a final-year software engineering internship", "One past experience: SYPEX, bank reconciliation", "3 hard skills and 3 soft skills", "A strong closing statement"],
      },
    },
    {
      src: "",
      title: { fr: "Pitch — 3 minutes", en: "Pitch — 3 minutes" },
      points: {
        fr: ["Le problème", "La solution en une phrase", "La valeur : temps, coût, risque", "La preuve : démo, prototype, résultats", "Les risques et la demande claire"],
        en: ["The problem", "The solution in one sentence", "The value: time, cost, risk", "The proof: demo, prototype, results", "Risks and a clear ask"],
      },
    },
    {
      src: "",
      title: { fr: "Visite de l'hyperdoc — 1 minute", en: "Hyperdoc tour — 1 minute" },
      points: {
        fr: ["Comment l'hyperdoc est organisé", "Les sections clés : expériences, projets, certifications", "Le chatbot et la version anglaise"],
        en: ["How the hyperdoc is organised", "Key sections: experience, projects, certifications", "The chatbot and the English version"],
      },
    },
  ];

  function youtubeId(url) {
    const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : null;
  }

  function initVideos() {
    const frame = document.getElementById("video-frame");
    const info = document.getElementById("video-info");
    const tabs = [...document.querySelectorAll("[data-video]")];
    if (!frame || !info) return;
    let index = 0;

    function render() {
      const lang = currentLang();
      const v = VIDEOS[index];
      tabs.forEach((t, i) => t.setAttribute("aria-selected", String(i === index)));
      frame.innerHTML = "";
      const yt = v.src && youtubeId(v.src);
      if (yt) {
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube-nocookie.com/embed/${yt}`;
        iframe.title = v.title[lang];
        iframe.loading = "lazy";
        iframe.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen";
        frame.appendChild(iframe);
      } else if (v.src) {
        const video = document.createElement("video");
        video.src = v.src; video.controls = true; video.preload = "metadata";
        frame.appendChild(video);
      } else {
        frame.innerHTML = `<div class="video-placeholder"><div><div class="play">▶</div>${
          lang === "fr" ? "Vidéo bientôt disponible" : "Video coming soon"}<br><small>${v.title[lang]}</small></div></div>`;
      }
      info.innerHTML = `<h3>${v.title[lang]}</h3><p class="meta" style="margin:6px 0 10px">${
        lang === "fr" ? "Au programme :" : "What it covers:"}</p><ol>${v.points[lang].map((p) => `<li>${p}</li>`).join("")}</ol>`;
    }

    function go(i) {
      index = (i + VIDEOS.length) % VIDEOS.length;
      render();
      history.replaceState(null, "", `#v${index + 1}`);
    }

    tabs.forEach((t) => t.addEventListener("click", () => go(Number(t.dataset.video))));
    document.getElementById("video-prev").addEventListener("click", () => go(index - 1));
    document.getElementById("video-next").addEventListener("click", () => go(index + 1));
    document.addEventListener("keydown", (e) => {
      if (e.target.closest("input, textarea, [contenteditable]")) return;
      const sec = document.getElementById("videos").getBoundingClientRect();
      const inView = sec.top < window.innerHeight * 0.6 && sec.bottom > window.innerHeight * 0.3;
      if (["1", "2", "3"].includes(e.key)) go(Number(e.key) - 1);
      else if (inView && e.key === "ArrowRight") go(index + 1);
      else if (inView && e.key === "ArrowLeft") go(index - 1);
    });
    document.addEventListener("langchange", render);

    const m = location.hash.match(/^#v([1-3])$/);
    if (m) index = Number(m[1]) - 1;
    render();
    if (m) document.getElementById("videos").scrollIntoView();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initLang();
    initVideos();
    initScene();
    initTilt();
    initTyped();
    initTabs();
    initNav();
  });
})();
