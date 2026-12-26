// Home page: the xArm follows the pointer with inverse kinematics. Without a pointer it traces a curve.
(() => {
  const hero = document.querySelector(".hero");
  if (!hero || !window.Arm3D) return;
  const canvas = hero.querySelector(".hero-arm");
  const overlay = hero.querySelector(".hero-trace");
  const table = hero.querySelector(".hero-table");
  const button = hero.querySelector(".hero-pause");
  const ctx = overlay.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RESUME_AFTER = 2500; // ms without pointer movement before the arm goes back to its curve
  const SHOULDER = [0, 0, 0.0647];

  let renderer;
  let q = [0, 0.5, 0.9, 0.5, 0];
  let trace = [];
  let pointer = null;
  let clock = 0;
  let last = 0;
  let running = false;
  let paused = reduced;
  let visible = true;

  const curve = (t) => {
    const across = 0.17 * Math.sin(t * 0.7);
    const out = 0.13 + 0.03 * Math.cos(t * 0.7);
    const { back, right } = renderer.camera;
    const flat = Math.hypot(back[0], back[1]);
    return [0, 1].map((k) => right[k] * across + (back[k] / flat) * out).concat(0.17 + 0.07 * Math.sin(t * 1.4));
  };

  // Keep the target inside the reach of the arm and above the table.
  const reachable = (p) => {
    const d = p.map((v, k) => v - SHOULDER[k]);
    const length = Math.hypot(...d);
    const scale = Math.min(1, 0.285 / length);
    const out = d.map((v, k) => SHOULDER[k] + v * scale);
    out[2] = Math.max(0.03, out[2]);
    return out;
  };

  const resize = () => {
    const box = hero.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    [canvas, overlay, table].forEach((c) => {
      c.width = Math.round(box.width * ratio);
      c.height = Math.round(box.height * ratio);
    });
    const wide = box.width >= 768;
    renderer.setCamera({
      azimuth: -1.05,
      elevation: 0.3,
      distance: wide ? 1.0 : Math.max(1.4, (560 / box.width) * 1.02),
      center: [0, 0, 0.17],
      shift: wide ? [0.42, -0.04] : [0, -0.24],
    });
    paintTable();
  };

  const paintTable = () => {
    const W = table.width;
    const H = table.height;
    const g = table.getContext("2d");
    const line = (a, b) => {
      const p = renderer.project(a);
      const r = renderer.project(b);
      g.moveTo(p[0] * W, p[1] * H);
      g.lineTo(r[0] * W, r[1] * H);
    };
    g.lineWidth = Math.max(1, Math.min(W, H) / 700);
    g.strokeStyle = "rgba(255, 255, 255, 0.16)";
    g.beginPath();
    for (let i = -5; i <= 5; i++) {
      line([i * 0.08, -0.4, 0], [i * 0.08, 0.4, 0]);
      line([-0.4, i * 0.08, 0], [0.4, i * 0.08, 0]);
    }
    g.stroke();
  };

  const paintTrace = () => {
    const W = overlay.width;
    const H = overlay.height;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2.5, Math.min(W, H) / 260);
    for (let i = 1; i < trace.length; i++) {
      const a = renderer.project(trace[i - 1]);
      const b = renderer.project(trace[i]);
      ctx.strokeStyle = `rgba(255, 176, 84, ${(i / trace.length) * 0.95})`;
      ctx.beginPath();
      ctx.moveTo(a[0] * W, a[1] * H);
      ctx.lineTo(b[0] * W, b[1] * H);
      ctx.stroke();
    }
  };

  const step = (dt) => {
    clock += dt;
    const target = reachable(pointer ? renderer.unproject(pointer[0], pointer[1], 0.11) : curve(clock));
    for (let i = 0; i < 2; i++) q = Arm3D.ikStep(q, target, 0.25);
    trace.push(Arm3D.forward(q).tip);
    if (trace.length > 220) trace.shift();
  };

  const render = () => {
    renderer.draw(q);
    paintTrace();
  };

  const frame = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (pointer && now - pointer[2] > RESUME_AFTER) pointer = null;
    step(dt);
    render();
    requestAnimationFrame(frame);
  };

  const update = () => {
    const shouldRun = !paused && visible && !document.hidden;
    button.textContent = paused ? "Play" : "Pause";
    if (shouldRun && !running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
    running = shouldRun;
  };

  const point = (event) => {
    const box = hero.getBoundingClientRect();
    pointer = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height, performance.now()];
  };

  fetch(canvas.dataset.mesh)
    .then((response) => response.json())
    .then((mesh) => {
      renderer = new Arm3D.Renderer(canvas, mesh);
      resize();
      for (let i = 0; i < 260; i++) step(1 / 60);
      render();
      hero.classList.add("is-ready");
      new ResizeObserver(() => {
        resize();
        render();
      }).observe(hero);
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      }).observe(hero);
      document.addEventListener("visibilitychange", update);
      hero.addEventListener("pointermove", point);
      hero.addEventListener("pointerdown", point);
      button.addEventListener("click", () => {
        paused = !paused;
        update();
      });
      update();
    })
    .catch((error) => console.warn("The arm could not be shown:", error.message));
})();
