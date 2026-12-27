// 3D point cloud viewer. Markup comes from _includes/pointcloud.liquid.
// A cloud file holds n points: n x 3 int16 positions, then n x 3 uint8 colors.
(() => {
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const HOME = { yaw: -0.2, pitch: 0.06, zoom: 1 };

  const VERTEX = `
    attribute vec3 position;
    attribute vec3 color;
    uniform vec4 view; // yaw, pitch, x scale, y scale
    uniform float size;
    varying vec3 tint;
    void main() {
      float a = cos(view.x), b = sin(view.x), c = cos(view.y), d = sin(view.y);
      vec3 p = vec3(a * position.x + b * position.z, position.y, a * position.z - b * position.x);
      p = vec3(p.x, c * p.y - d * p.z, d * p.y + c * p.z);
      float depth = 2.6 - p.z;
      gl_Position = vec4(p.x * view.z, p.y * view.w, (depth - 0.1) * 1.02 - 0.1, depth);
      gl_PointSize = max(1.0, size / depth);
      tint = color;
    }`;
  const FRAGMENT = `
    precision mediump float;
    varying vec3 tint;
    uniform float round;
    void main() {
      if (round > 0.5 && length(gl_PointCoord - 0.5) > 0.5) discard;
      gl_FragColor = vec4(pow(tint, vec3(0.8)), 1.0);
    }`;

  function setUp(box) {
    const stage = box.querySelector(".anim-stage");
    const read = box.querySelector(".anim-read");
    const play = box.querySelector(".anim-play");
    const buttons = [...box.querySelectorAll("[data-cloud]")];
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { antialias: true });
    if (!gl) {
      read.textContent = "This browser can't show the 3D view, so here is a picture of the dense cloud.";
      box.querySelector(".anim-bar").hidden = true;
      return;
    }
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `${stage.dataset.label} Drag or use the arrow keys to turn it, and plus or minus to zoom.`);

    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const uniform = Object.fromEntries(["view", "size", "round"].map((n) => [n, gl.getUniformLocation(program, n)]));
    const attribute = Object.fromEntries(["position", "color"].map((n) => [n, gl.getAttribLocation(program, n)]));
    Object.values(attribute).forEach((a) => gl.enableVertexAttribArray(a));

    const parts = {}; // cloud name -> loaded parts, each with n and one buffer
    const view = { ...HOME };
    let current = "dense";
    let playing = !REDUCED;
    let visible = false;
    let sway = 0;
    let last = 0;
    let frame = 0;

    function draw(now) {
      frame = 0;
      const moving = playing && visible;
      if (moving) sway += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = moving ? now : 0;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(stage.clientWidth * ratio);
      const h = Math.round(stage.clientHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const loaded = parts[current] || [];
      const total = loaded.reduce((n, part) => n + part.n, 0);
      const scale = 2.7 * view.zoom * Math.min(1, (1.15 * w) / h);
      gl.uniform4f(uniform.view, view.yaw + 0.45 * Math.sin(sway * 0.5), view.pitch, (scale * h) / w, scale);
      const sparse = total < 5000;
      gl.uniform1f(uniform.round, sparse ? 1 : 0);
      const size = h * scale * (sparse ? 0.0085 : total < 200000 ? 0.0055 : 0.0037);
      gl.uniform1f(uniform.size, sparse ? Math.max(size, 9 * ratio) : size);
      for (const part of loaded) {
        gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
        gl.vertexAttribPointer(attribute.position, 3, gl.SHORT, true, 0, 0);
        gl.vertexAttribPointer(attribute.color, 3, gl.UNSIGNED_BYTE, true, 0, 6 * part.n);
        gl.drawArrays(gl.POINTS, 0, part.n);
      }
      if (moving) ask();
    }
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    async function load(name, file) {
      const reply = await fetch(box.dataset.clouds + file);
      if (!reply.ok) throw new Error(reply.status);
      const bytes = await reply.arrayBuffer();
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
      (parts[name] ||= []).push({ n: bytes.byteLength / 9, buffer });
    }

    async function show(name) {
      current = name;
      buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.cloud === name));
      const words = buttons.find((b) => b.dataset.cloud === name).dataset.words;
      if (!parts[name]) {
        read.textContent = "Loading the points";
        try {
          await load(name, `${name}.bin`);
        } catch {
          if (current === name) read.textContent = "The points could not be loaded. Reload the page to try again.";
          return;
        }
        if (!canvas.isConnected) stage.replaceChildren(canvas);
        // Wide screens also get the other points. Phones keep the lighter cloud.
        const data = navigator.connection;
        if (name === "dense" && window.innerWidth >= 900 && !(data && data.saveData)) {
          load(name, "dense-detail.bin").then(ask, () => {});
        }
      }
      if (current === name) read.textContent = words;
      ask();
    }

    const label = () => (play.textContent = playing ? "Pause" : "Play");
    const setPlaying = (on) => {
      playing = on;
      label();
      ask();
    };
    const hold = () => {
      // Keep the direction the visitor sees when the slow turn stops.
      if (!playing) return;
      view.yaw += 0.45 * Math.sin(sway * 0.5);
      sway = 0;
      setPlaying(false);
    };
    const turn = (dx, dy) => {
      view.yaw += dx;
      view.pitch = clamp(view.pitch + dy, -1.2, 1.2);
      ask();
    };
    const zoom = (by) => {
      view.zoom = clamp(view.zoom * by, 0.6, 5);
      ask();
    };

    label();
    play.addEventListener("click", () => (playing ? hold() : setPlaying(true)));
    buttons.forEach((b) => b.addEventListener("click", () => show(b.dataset.cloud)));
    box.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => zoom(b.dataset.zoom === "in" ? 1.25 : 0.8)));

    let from = null;
    canvas.addEventListener("pointerdown", (e) => {
      hold();
      from = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!from) return;
      turn((e.clientX - from[0]) * 0.007, (e.clientY - from[1]) * 0.007);
      from = [e.clientX, e.clientY];
    });
    ["pointerup", "pointercancel"].forEach((name) => canvas.addEventListener(name, () => (from = null)));
    canvas.addEventListener("keydown", (e) => {
      const arrow = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      if (arrow) {
        hold();
        turn(...arrow);
      } else if (e.key === "+" || e.key === "=") zoom(1.1);
      else if (e.key === "-") zoom(0.9);
      else return;
      e.preventDefault();
    });

    new ResizeObserver(ask).observe(stage);
    let started = false;
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !started) {
          started = true;
          show("dense");
        }
        ask();
      },
      { rootMargin: "200px" }
    ).observe(stage);
  }

  document.querySelectorAll("[data-clouds]").forEach(setUp);
})();
