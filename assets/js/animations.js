// Project animations. Each scene draws itself for a progress p from 0 to 1, so it can be played, paused and scrubbed.
// Markup comes from _includes/animation.liquid. Data comes from assets/json/anim/.
(() => {
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const phase = (p, from, to) => clamp((p - from) / (to - from));
  const ease = (t) => t * t * t * (10 - 15 * t + 6 * t * t); // the same quintic as the xArm trajectories
  const mix = (a, b, t) => a + (b - a) * t;
  const PALETTE = {
    light: {
      ink: "#13213c",
      soft: "#5b6b88",
      line: "#d3dcea",
      wall: "#b4c1d6",
      blue: "#2247d6",
      orange: "#d9660a",
      green: "#0b8f6a",
      pale: "#a9c1f5",
    },
    dark: {
      ink: "#eaf0fb",
      soft: "#a3b3d1",
      line: "#2b3f6b",
      wall: "#48608f",
      blue: "#8fb0ff",
      orange: "#ff9d3c",
      green: "#3ecf9f",
      pale: "#3d5fae",
    },
  };
  const colors = () => PALETTE[document.documentElement.dataset.theme === "dark" ? "dark" : "light"];

  const line = (g, points, color, width, dash = []) => {
    g.beginPath();
    let pen = false;
    points.forEach((p) => {
      if (!p) pen = false;
      else if (pen) g.lineTo(p[0], p[1]);
      else {
        g.moveTo(p[0], p[1]);
        pen = true;
      }
    });
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = g.lineCap = "round";
    g.setLineDash(dash);
    g.stroke();
    g.setLineDash([]);
  };
  const dot = (g, x, y, r, color) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = color;
    g.fill();
  };
  const text = (g, words, x, y, color, size, align = "left") => {
    g.font = `500 ${size}px Archivo, sans-serif`;
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(words, x, y);
  };
  // Fit a map in meters into the canvas, with y up.
  const fit = (W, H, [x0, y0, x1, y1], pad) => {
    const s = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0));
    const ox = (W - s * (x1 - x0)) / 2;
    const oy = (H - s * (y1 - y0)) / 2;
    return Object.assign((x, y) => [ox + (x - x0) * s, H - oy - (y - y0) * s], { s });
  };
  const meters = (v) => (v < 1000 ? `${Math.round(v)} m` : `${(v / 1000).toFixed(1)} km`);

  // ---------------------------------------------------------------- Kalman filter, replay of the recorded drive
  const kalman = {
    seconds: 26,
    aspect: 1.3,
    prepare(d) {
      const last = d.n - 1;
      const start = d.out.indexOf("1".repeat(60));
      let end = start;
      while (d.out[end] === "1") end++;
      // The long outage gets 45% of the playing time, the rest of the drive the other 55%.
      const share = (0.55 * start) / (last - (end - start));
      const time = (p) => {
        if (p < share) return (p / share) * start;
        if (p < share + 0.45) return start + ((p - share) / 0.45) * (end - start);
        return end + ((p - share - 0.45) / (0.55 - share)) * (last - end);
      };
      const all = (k) => d.ekf[k].concat(d.gps[k].filter((v) => v !== null));
      const box = [Math.min(...all(0)), Math.min(...all(1)), Math.max(...all(0)), Math.max(...all(1))];
      return { ...d, start, end, time, box, last };
    },
    index: (d, p) => Math.min(d.last, Math.floor(d.time(p))),
    draw(g, W, H, p, c, d, u) {
      const at = fit(W, H, d.box, 34 * u);
      const n = this.index(d, p);
      const track = ([e, m], from, to) => {
        const out = [];
        for (let i = Math.max(0, from); i <= to; i++) out.push(e[i] === null ? null : at(e[i], m[i]));
        return out;
      };
      for (let i = 0; i <= n; i++) {
        if (d.gps[2][i] === "1") dot(g, ...at(d.gps[0][i], d.gps[1][i]), 5 * u, c.green);
      }
      line(g, track(d.imu, 0, n), c.orange, 2 * u);
      line(g, track(d.ekf, 0, n), c.blue, 2.5 * u);
      for (let i = 0; i <= n; i++) {
        if (d.gps[2][i] !== "2") continue;
        const [x, y] = at(d.gps[0][i], d.gps[1][i]);
        const r = 4 * u;
        line(g, [[x - r, y - r], [x + r, y + r], null, [x - r, y + r], [x + r, y - r]], c.ink, 1.5 * u);
      }
      const [x, y] = at(d.ekf[0][n], d.ekf[1][n]);
      g.globalAlpha = 0.18;
      dot(g, x, y, Math.max(1, d.std[n] * at.s), c.blue);
      g.globalAlpha = 1;
      let k = n;
      while (k > 0 && Math.hypot(d.ekf[0][n] - d.ekf[0][k], d.ekf[1][n] - d.ekf[1][k]) < 8) k--;
      const yaw = Math.atan2(d.ekf[1][n] - d.ekf[1][k], d.ekf[0][n] - d.ekf[0][k]);
      g.save();
      g.translate(x, y);
      g.rotate(-yaw);
      g.beginPath();
      [
        [13, 0],
        [-8, 8],
        [-4, 0],
        [-8, -8],
      ].forEach(([a, b]) => g.lineTo(a * u, b * u));
      g.closePath();
      g.fillStyle = c.ink;
      g.fill();
      g.restore();
      const km = 500 * at.s;
      line(
        g,
        [
          [W - 20 * u - km, H - 18 * u],
          [W - 20 * u, H - 18 * u],
        ],
        c.soft,
        2 * u
      );
      text(g, "500 m", W - 20 * u - km / 2, H - 26 * u, c.soft, 14 * u, "center");
    },
    read(p, d) {
      const n = this.index(d, p);
      const clock = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
      const speed = `${(d.v[n] / 10).toFixed(0)} m/s`;
      if (n >= d.start && n < d.end) {
        const apart = Math.hypot(d.imu[0][n] - d.ekf[0][n], d.imu[1][n] - d.ekf[1][n]);
        return `${clock}, ${speed}. No GPS for ${n - d.start} s. The two filters are ${meters(apart)} apart.`;
      }
      return `${clock}, ${speed}. Position uncertainty ${d.std[n] || "under 1"} m.`;
    },
  };

  // ---------------------------------------------------------------- Hybrid A*, in the order the planner searched
  const hybrid = {
    seconds: 14,
    aspect: 1.2,
    prepare(d) {
      const bytes = Uint8Array.from(atob(d.seg), (ch) => ch.charCodeAt(0));
      const seg = new Uint16Array(bytes.buffer);
      // Each step of the path is one arc of 1.5 m with a fixed steering angle.
      const drive = [];
      d.path.slice(1).forEach(([, , , steer, dir], i) => {
        const [x, y, yaw] = d.path[i];
        for (let k = 0; k < 10; k++) {
          const s = (dir * 1.5 * k) / 10;
          if (Math.abs(steer) < 0.001) drive.push([x + s * Math.cos(yaw), y + s * Math.sin(yaw), yaw]);
          else {
            const r = 2.5 / Math.tan(steer);
            const a = yaw + s / r;
            drive.push([x + r * (Math.sin(a) - Math.sin(yaw)), y + r * (Math.cos(yaw) - Math.cos(a)), a]);
          }
        }
      });
      drive.push(d.path[d.path.length - 1].slice(0, 3));
      return { ...d, seg, drive, count: seg.length / 4 };
    },
    done: (d, p) => Math.floor(d.count * Math.pow(phase(p, 0, 0.55), 1.6)),
    car(g, at, [x, y, yaw], fill, stroke, width) {
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      g.beginPath();
      [
        [3.2, 0.9],
        [3.2, -0.9],
        [-0.8, -0.9],
        [-0.8, 0.9],
      ].forEach(([a, b]) => g.lineTo(...at(x + a * c - b * s, y + a * s + b * c)));
      g.closePath();
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    },
    draw(g, W, H, p, c, d, u) {
      const at = fit(W, H, [0, 0, d.w, d.h], 14 * u);
      const n = this.done(d, p);
      // The searched arcs stay on their own layer, so each frame only adds the new ones.
      const key = `${W}x${H}${c.blue}`;
      if (!d.layer || d.key !== key || d.drawn > n) {
        d.layer = Object.assign(document.createElement("canvas"), { width: W, height: H });
        d.key = key;
        d.drawn = 0;
      }
      const l = d.layer.getContext("2d");
      l.strokeStyle = c.blue;
      l.globalAlpha = 0.34;
      l.lineWidth = 1.1 * u;
      l.beginPath();
      for (let i = d.drawn; i < n; i++) {
        l.moveTo(...at(d.seg[i * 4] / 10, d.seg[i * 4 + 1] / 10));
        l.lineTo(...at(d.seg[i * 4 + 2] / 10, d.seg[i * 4 + 3] / 10));
      }
      l.stroke();
      d.drawn = n;
      g.drawImage(d.layer, 0, 0);
      const corner = [at(0, d.h), at(d.w, 0)];
      g.strokeStyle = c.wall;
      g.lineWidth = 2 * u;
      g.strokeRect(corner[0][0], corner[0][1], corner[1][0] - corner[0][0], corner[1][1] - corner[0][1]);
      g.fillStyle = c.wall;
      d.boxes.forEach(([x, y, w, h]) => {
        const a = at(x - w / 2, Math.min(d.h, y + h / 2));
        const b = at(x + w / 2, y - h / 2);
        g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      });
      this.car(g, at, d.goal, null, c.orange, 2.5 * u);
      const shown = Math.ceil(d.drive.length * phase(p, 0.56, 0.68));
      line(
        g,
        d.drive.slice(0, shown).map(([x, y]) => at(x, y)),
        c.orange,
        4 * u
      );
      const pose = d.drive[Math.round((d.drive.length - 1) * phase(p, 0.7, 0.98))];
      this.car(g, at, pose, c.orange, c.ink, 1.5 * u);
      const size = 15 * u;
      if (p < 0.68) text(g, "Start", at(d.start[0], d.start[1] - 2)[0], at(0, d.start[1] - 2)[1], c.ink, size);
      text(g, "Goal", at(d.goal[0] + 1.3, 0)[0], at(0, d.goal[1] + 1)[1], c.ink, size);
    },
    read(p, d) {
      if (p < 0.55) return `Searching: ${this.done(d, p).toLocaleString("en")} arcs tried`;
      if (p < 0.7) return `Path found after ${d.n.toLocaleString("en")} expansions`;
      const i = Math.min(d.path.length - 2, Math.floor((d.path.length - 1) * phase(p, 0.7, 0.98)));
      return p >= 0.98 ? "Parked at the goal" : d.path[i + 1][4] > 0 ? "Driving forward" : "Reversing";
    },
  };

  // ---------------------------------------------------------------- Magnetometer calibration
  const magnetometer = {
    seconds: 12,
    aspect: 1.2,
    prepare: (d) => d,
    draw(g, W, H, p, c, d, u) {
      const at = fit(W, H, [-0.2, -0.13, 0.2, 0.335], 16 * u);
      const n = Math.floor((d.p.length / 2) * phase(p, 0, 0.35));
      const hard = ease(phase(p, 0.42, 0.62));
      const soft = ease(phase(p, 0.7, 0.92));
      line(g, [[0, at(0, 0)[1]], [W, at(0, 0)[1]], null, [at(0, 0)[0], 0], [at(0, 0)[0], H]], c.line, 1.5 * u);
      g.beginPath();
      g.arc(...at(0, 0), d.r * at.s, 0, 7);
      g.strokeStyle = c.orange;
      g.lineWidth = 2 * u;
      g.setLineDash([6 * u, 6 * u]);
      g.stroke();
      g.setLineDash([]);
      const S = [mix(1, d.S[0][0], soft), mix(0, d.S[0][1], soft), mix(0, d.S[1][0], soft), mix(1, d.S[1][1], soft)];
      const move = (x, y) => {
        const a = x - d.center[0];
        const b = y - d.center[1];
        const e = d.center.map((v) => v * (1 - hard));
        return at(S[0] * a + S[1] * b + e[0], S[2] * a + S[3] * b + e[1]);
      };
      for (let i = 0; i < n; i++) dot(g, ...move(d.p[2 * i], d.p[2 * i + 1]), 2.8 * u, c.blue);
      if (n) {
        const [x, y] = move(...d.center);
        const r = 7 * u;
        line(g, [[x - r, y], [x + r, y], null, [x, y - r], [x, y + r]], c.ink, 2.5 * u);
      }
    },
    read(p) {
      if (p < 0.42) return "Raw readings while the car drives in circles";
      if (p < 0.7) return "Hard iron: subtract the center";
      return p < 0.92 ? "Soft iron: turn the ellipse into a circle" : "Calibrated: a circle around zero";
    },
  };

  // ---------------------------------------------------------------- Bundle adjustment on a simulated house
  const bundle = {
    seconds: 16,
    aspect: 1.5,
    prepare(d) {
      // Neighboring points of the house are joined, so its shape is easier to see.
      const edges = [];
      const n = d.truth.length / 3;
      const apart = (i, j) => Math.hypot(...[0, 1, 2].map((a) => d.truth[3 * i + a] - d.truth[3 * j + a]));
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (apart(i, j) < 202) edges.push([i, j]);
      return { ...d, edges, steps: d.steps.slice(0, 7), rms: d.rms.slice(0, 7) };
    },
    where: (d, p) => {
      const s = phase(p, 0.12, 0.72) * (d.steps.length - 1);
      const i = Math.min(d.steps.length - 2, Math.floor(s));
      return [i, ease(clamp((s - i) * 1.6))];
    },
    draw(g, W, H, p, c, d, u) {
      const turn = -0.75 + 1.1 * p;
      const tilt = 0.5;
      const scale = Math.min(W / 7, H / 3.9);
      const at = (x, y, z) => {
        const a = (x / 1000) * Math.cos(turn) - (y / 1000 + 1.5) * Math.sin(turn);
        const b = (x / 1000) * Math.sin(turn) + (y / 1000 + 1.5) * Math.cos(turn);
        return [W / 2 + a * scale, H * 0.6 - (b * Math.sin(tilt) + (z / 1000 - 0.4) * Math.cos(tilt)) * scale];
      };
      const [i, t] = this.where(d, p);
      const A = d.steps[i];
      const B = d.steps[i + 1];
      const X = A.x.map((v, k) => mix(v, B.x[k], t));
      d.edges.forEach((edge) =>
        line(
          g,
          edge.map((k) => at(X[3 * k], X[3 * k + 1], X[3 * k + 2])),
          c.pale,
          2 * u
        )
      );
      for (let k = 0; k < X.length; k += 3) {
        const real = at(d.truth[k], d.truth[k + 1], d.truth[k + 2]);
        const guess = at(X[k], X[k + 1], X[k + 2]);
        line(g, [real, guess], c.orange, 1.4 * u);
        dot(g, ...real, 1.8 * u, c.soft);
        dot(g, ...guess, 3.4 * u, c.blue);
      }
      for (let k = 0; k < A.c.length; k += 12) {
        const m = A.c.slice(k, k + 12).map((v, j) => mix(v, B.c[k + j], t));
        const corner = (sx, sy) => {
          const v = [sx * 230, sy * 160, 330];
          return at(...[0, 1, 2].map((a) => m[a] + m[3 + a] * v[0] + m[6 + a] * v[1] + m[9 + a] * v[2]));
        };
        const eye = at(m[0], m[1], m[2]);
        const f = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
        line(g, [...f, f[0], eye, f[1], null, f[2], eye, f[3]], c.ink, 1.8 * u);
      }
    },
    read(p, d) {
      const [i, t] = this.where(d, p);
      const error = mix(d.rms[i], d.rms[i + 1], t);
      return p > 0.72
        ? `Converged: reprojection error ${error.toFixed(1)} px`
        : `Iteration ${p < 0.12 ? 0 : i + 1}: reprojection error ${error.toFixed(1)} px`;
    },
  };

  // ---------------------------------------------------------------- Image stitching with the real homographies
  // Corners of each photo in the frame of the middle one, from SIFT matches and RANSAC. The photos are 4160 x 3120.
  const HOMOGRAPHY_CORNERS = [
    [
      [-1393, -520],
      [3163, 150],
      [3056, 2990],
      [-1536, 3306],
    ],
    [
      [-723, -221],
      [3512, 107],
      [3474, 3016],
      [-794, 3200],
    ],
    [
      [0, 0],
      [4160, 0],
      [4160, 3120],
      [0, 3120],
    ],
    [
      [508, 94],
      [4790, -214],
      [4837, 3196],
      [587, 3027],
    ],
    [
      [1011, 164],
      [5601, -476],
      [5685, 3369],
      [1107, 2965],
    ],
  ];
  // Homography that maps a w x h rectangle to four corners, as a CSS matrix3d.
  const toMatrix = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
    const dx1 = x1 - x2;
    const dx2 = x3 - x2;
    const sx = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2;
    const dy2 = y3 - y2;
    const sy = y0 - y1 + y2 - y3;
    const D = dx1 * dy2 - dx2 * dy1;
    const a = (sx * dy2 - dx2 * sy) / D;
    const b = (dx1 * sy - sx * dy1) / D;
    const m = [x1 - x0 + a * x1, x3 - x0 + b * x3, x0, y1 - y0 + a * y1, y3 - y0 + b * y3, y0, a, b];
    return `matrix3d(${m[0] / w},${m[3] / w},0,${m[6] / w},${m[1] / h},${m[4] / h},0,${m[7] / h},0,0,1,0,${m[2]},${m[5]},0,1)`;
  };
  const stitching = {
    seconds: 11,
    aspect: 1.72,
    dom: true,
    mount(stage, figure) {
      this.images = [1, 2, 3, 4, 5].map((k) => {
        const img = new Image(900, 675);
        img.src = `${figure.dataset.images}church_${k}.jpg`;
        img.alt = "";
        img.className = `anim-photo anim-photo-${k}`;
        return img;
      });
      stage.append(...this.images);
      return Promise.all(this.images.map((img) => img.decode()));
    },
    update(p, W, H) {
      const s = Math.min(W / 7400, H / 4000);
      const place = ([x, y]) => [W / 2 + (x - 2075) * s, H / 2 + (y - 1450) * s];
      const cell = W / 5;
      const inset = cell * 0.04;
      const order = [3, 1, 0, 2, 4]; // the middle photo goes first, then its neighbors
      this.images.forEach((img, k) => {
        const t = ease(phase(p, 0.08 + order[k] * 0.15, 0.3 + order[k] * 0.15));
        const x = k * cell + inset;
        const w = cell - 2 * inset;
        const h = w * 0.75;
        const y = H / 2 - h / 2;
        const strip = [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ];
        const goal = HOMOGRAPHY_CORNERS[k].map(place);
        const now = strip.map((q, j) => [mix(q[0], goal[j][0], t), mix(q[1], goal[j][1], t)]);
        img.style.transform = toMatrix(900, 675, now);
        img.style.setProperty("--fade", `${8 * t}%`);
      });
    },
    read(p) {
      if (p < 0.08) return "Five photos from one spot";
      return p < 0.92 ? "Each homography warps a photo into the view of the middle one" : "The finished panorama";
    },
  };

  // ---------------------------------------------------------------- xArm, inverse kinematics along a circle
  const xarm = {
    seconds: 14,
    aspect: 1.4,
    dom: true,
    async mount(stage, figure) {
      this.canvas = document.createElement("canvas");
      this.trace = document.createElement("canvas");
      stage.append(this.canvas, this.trace);
      const mesh = await (await fetch(`${figure.dataset.data}xarm_mesh.json`)).json();
      this.renderer = new window.Arm3D.Renderer(this.canvas, mesh);
      // The circle of the example in the package: center (0.14, 0, 0.12) m, radius 0.04 m.
      this.poses = [];
      let q = [0, 0.4, 0.9, 0.5, 0];
      for (let i = -40; i <= 240; i++) {
        const a = (Math.max(0, i) / 120) * 2 * Math.PI;
        const target = [0.14 + 0.04 * Math.cos(a), 0.04 * Math.sin(a), 0.12];
        for (let k = 0; k < 12; k++) q = window.Arm3D.ikStep(q, target);
        if (i >= 0) this.poses.push(q);
      }
      this.tips = this.poses.map((pose) => window.Arm3D.forward(pose).tip);
    },
    update(p, W, H, ratio) {
      [this.canvas, this.trace].forEach((c) => {
        if (c.width !== W * ratio || c.height !== H * ratio) Object.assign(c, { width: W * ratio, height: H * ratio });
      });
      const [w, h] = [this.trace.width, this.trace.height];
      this.renderer.setCamera({ azimuth: -0.95 + 0.5 * p, elevation: 0.42, distance: 0.62, center: [0.05, 0, 0.105] });
      const s = p * (this.poses.length - 1);
      const i = Math.min(this.poses.length - 2, Math.floor(s));
      this.q = this.poses[i].map((v, k) => mix(v, this.poses[i + 1][k], s - i));
      this.renderer.draw(this.q);
      const c = colors();
      const g = this.trace.getContext("2d");
      const at = (point) => this.renderer.project(point).map((v, k) => v * (k ? h : w));
      g.clearRect(0, 0, w, h);
      const ring = this.tips.slice(0, 121).map(at);
      line(g, ring, c.soft, 1.2 * ratio, [4 * ratio, 4 * ratio]);
      line(g, this.tips.slice(0, i + 1).map(at), c.orange, 3 * ratio);
      dot(g, ...at(window.Arm3D.forward(this.q).tip), 5 * ratio, c.orange);
    },
    read() {
      return `Joint angles: ${this.q.map((v) => `${Math.round((v * 180) / Math.PI) || 0}°`).join(", ")}`;
    },
  };

  const SCENES = {
    kalman: [kalman, "kalman_drive.json"],
    hybrid: [hybrid, "hybrid_astar.json"],
    magnetometer: [magnetometer, "magnetometer.json"],
    bundle: [bundle, "bundle_adjustment.json"],
    stitching: [stitching],
    xarm: [xarm],
  };

  class Player {
    constructor(figure) {
      const [scene, file] = SCENES[figure.dataset.anim];
      this.scene = Object.create(scene);
      this.file = file;
      this.figure = figure;
      this.stage = figure.querySelector(".anim-stage");
      this.button = figure.querySelector(".anim-play");
      this.slider = figure.querySelector(".anim-seek");
      this.readout = figure.querySelector(".anim-read");
      this.p = 0;
      this.playing = false;
      this.stage.style.aspectRatio = figure.classList.contains("anim-card") ? "" : scene.aspect;
      new IntersectionObserver(([entry]) => this.seen(entry.isIntersecting), { threshold: 0.35 }).observe(figure);
    }

    // Data loads and playing starts the first time the figure is on the screen.
    async seen(visible) {
      if (visible && !this.loading) {
        this.loading = this.load();
        try {
          await this.loading;
        } catch (error) {
          console.warn("Animation could not be shown:", error.message);
          return;
        }
        if (REDUCED) this.seek(1);
        else this.play();
        return;
      }
      if (!this.ready) return;
      if (!visible && this.playing) {
        this.stop();
        this.resume = true;
      } else if (visible && this.resume) this.play();
    }

    async load() {
      if (this.scene.dom) await this.scene.mount(this.stage, this.figure);
      else {
        const response = await fetch(this.figure.dataset.data + this.file);
        this.data = this.scene.prepare(await response.json());
        this.canvas = document.createElement("canvas");
        this.stage.append(this.canvas);
      }
      this.ready = true;
      this.figure.classList.add("is-ready");
      new ResizeObserver(() => this.render()).observe(this.stage);
      new MutationObserver(() => this.render()).observe(document.documentElement, { attributeFilter: ["data-theme"] });
      if (this.button) {
        this.button.addEventListener("click", () => (this.playing ? this.stop() : this.play()));
        this.slider.addEventListener("input", () => {
          this.stop();
          this.seek(this.slider.value / 1000);
        });
      } else this.figure.closest("a").addEventListener("pointerenter", () => this.p >= 1 && !REDUCED && this.play());
    }

    play() {
      if (this.p >= 1) this.p = 0;
      this.playing = true;
      this.resume = false;
      this.label();
      let last = performance.now();
      const frame = (now) => {
        if (!this.playing) return;
        this.p = Math.min(1, this.p + clamp((now - last) / 1000, 0, 0.1) / this.scene.seconds);
        last = now;
        this.render();
        if (this.p >= 1) this.stop();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    stop() {
      this.playing = false;
      this.resume = false;
      this.label();
    }

    seek(p) {
      this.p = p;
      this.render();
      this.label();
    }

    label() {
      if (this.button) this.button.textContent = this.playing ? "Pause" : this.p >= 1 ? "Replay" : "Play";
    }

    render() {
      const W = this.stage.clientWidth;
      const H = this.stage.clientHeight;
      if (!W || !H) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (this.scene.dom) this.scene.update(this.p, W, H, ratio);
      else {
        const w = Math.round(W * ratio);
        const h = Math.round(H * ratio);
        if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
        const g = this.canvas.getContext("2d");
        g.clearRect(0, 0, w, h);
        this.scene.draw(g, w, h, this.p, colors(), this.data, ratio * clamp(W / 700, 0.62, 1.15));
      }
      if (!this.button) return;
      this.slider.value = this.p * 1000;
      this.readout.textContent = this.scene.read(this.p, this.data);
      this.slider.setAttribute("aria-valuetext", this.readout.textContent);
    }
  }

  // Short clips on project cards play once when they come into view, and again on hover.
  const clips = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        clips.unobserve(target);
        target.play().catch(() => {});
      }),
    { threshold: 0.5 }
  );
  document.querySelectorAll(".project-clip").forEach((clip) => {
    if (REDUCED) return;
    clips.observe(clip);
    clip.closest("a").addEventListener("pointerenter", () => clip.play().catch(() => {}));
  });

  window.projectAnimations = [...document.querySelectorAll("[data-anim]")].map((figure) => new Player(figure));
})();
