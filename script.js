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

  document.addEventListener("DOMContentLoaded", () => {
    initScene();
    initTilt();
  });
})();
