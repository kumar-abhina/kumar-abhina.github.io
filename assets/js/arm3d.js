// The Hiwonder xArm in 3D: forward kinematics, inverse kinematics and a small WebGL renderer.
// Link offsets and joint limits come from urdf/xarm.urdf in kumar-abhina/Xarm-controller.
// The mesh is a simplified version of the xArm 1S model by David M. Klee (nuro-arm, MIT License).
window.Arm3D = (() => {
  const JOINTS = [
    { z: 0.047, axis: "z", min: -2, max: 2, part: "swivel", flip: true },
    { z: 0.0177, axis: "y", min: -1.58, max: 1.58, part: "upperarm" },
    { z: 0.0988, axis: "y", min: -2, max: 2, part: "forearm" },
    { z: 0.0947, axis: "y", min: -1.8, max: 2, part: "wrist", flip: true },
    { z: 0.0588, axis: "z", min: -2, max: 2, part: "hand", flip: true },
  ];
  const TIP = 0.05;
  const COLORS = {
    base: [0.36, 0.55, 1.0],
    swivel: [1.0, 0.56, 0.16],
    upperarm: [0.94, 0.96, 1.0],
    forearm: [0.36, 0.55, 1.0],
    wrist: [1.0, 0.56, 0.16],
    hand: [0.44, 0.49, 0.62],
  };

  // Column-major 4x4 matrices.
  const multiply = (a, b) => {
    const out = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return out;
  };
  const jointMatrix = (axis, angle, z) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return axis === "z" ? [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, z, 1] : [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, z, 1];
  };
  const HALF_TURN = jointMatrix("z", Math.PI, 0);
  const IDENTITY = jointMatrix("z", 0, 0);

  const forward = (q) => {
    const frames = [];
    let T = IDENTITY;
    JOINTS.forEach((joint, i) => {
      T = multiply(T, jointMatrix(joint.axis, q[i], joint.z));
      frames.push(T);
    });
    return { frames, tip: [0, 1, 2].map((k) => T[8 + k] * TIP + T[12 + k]) };
  };

  const solve3 = (A, b) => {
    const det = (m) =>
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(A);
    return [0, 1, 2].map((i) => det(A.map((row, r) => row.map((v, c) => (c === i ? b[r] : v)))) / D);
  };

  // One damped least squares step: dq = J^T (J J^T + lambda^2 I)^-1 e
  const ikStep = (q, target, gain = 0.5, lambda = 0.03) => {
    const { frames, tip } = forward(q);
    const e = target.map((v, k) => v - tip[k]);
    const J = frames.map((T, i) => {
      const a = JOINTS[i].axis === "z" ? [T[8], T[9], T[10]] : [T[4], T[5], T[6]];
      const d = [tip[0] - T[12], tip[1] - T[13], tip[2] - T[14]];
      return [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]];
    });
    const A = [0, 1, 2].map((r) => [0, 1, 2].map((c) => J.reduce((sum, col) => sum + col[r] * col[c], r === c ? lambda * lambda : 0)));
    const y = solve3(A, e);
    return q.map((v, i) => {
      const dq = gain * (J[i][0] * y[0] + J[i][1] * y[1] + J[i][2] * y[2]);
      return Math.min(JOINTS[i].max, Math.max(JOINTS[i].min, v + Math.max(-0.12, Math.min(0.12, dq))));
    });
  };

  const VERTEX = `attribute vec3 position; attribute vec3 normal; uniform mat4 view; uniform mat4 model; varying vec3 n;
    void main() { n = mat3(model[0].xyz, model[1].xyz, model[2].xyz) * normal; gl_Position = view * model * vec4(position, 1.0); }`;
  const FRAGMENT = `precision mediump float; uniform vec3 color; uniform vec3 light; varying vec3 n;
    void main() { float d = dot(normalize(n), light); gl_FragColor = vec4(color * (0.62 + 0.4 * d), 1.0); }`;

  class Renderer {
    constructor(canvas, mesh) {
      const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
      if (!gl) throw new Error("WebGL is not available");
      this.gl = gl;
      this.canvas = canvas;
      const program = gl.createProgram();
      [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, FRAGMENT],
      ].forEach(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      });
      gl.linkProgram(program);
      gl.useProgram(program);
      this.uniform = Object.fromEntries(["view", "model", "color", "light"].map((name) => [name, gl.getUniformLocation(program, name)]));
      this.attribute = ["position", "normal"].map((name) => gl.getAttribLocation(program, name));
      this.attribute.forEach((location) => gl.enableVertexAttribArray(location));
      gl.enable(gl.DEPTH_TEST);
      this.parts = Object.fromEntries(Object.entries(mesh).map(([name, part]) => [name, this.upload(part)]));
    }

    // Flat shading: every triangle gets its own three vertices and one normal.
    upload({ v, f }) {
      const data = new Float32Array(f.length * 6);
      for (let i = 0; i < f.length; i += 3) {
        const p = [0, 1, 2].map((k) => [0, 1, 2].map((a) => v[f[i + k] * 3 + a] / 10000));
        const u = p[1].map((x, a) => x - p[0][a]);
        const w = p[2].map((x, a) => x - p[0][a]);
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const length = Math.hypot(...n) || 1;
        for (let k = 0; k < 3; k++) data.set([...p[k], ...n.map((x) => x / length)], (i + k) * 6);
      }
      const buffer = this.gl.createBuffer();
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
      this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
      return { buffer, count: f.length };
    }

    // The camera orbits `center` at `azimuth` and `elevation` (radians). `shift` moves the picture in clip space.
    setCamera({ azimuth, elevation, distance, center, fov = 0.5, shift = [0, 0] }) {
      const back = [Math.cos(elevation) * Math.cos(azimuth), Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation)];
      const right = [-Math.sin(azimuth), Math.cos(azimuth), 0];
      const up = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]];
      const eye = center.map((c, k) => c + back[k] * distance);
      const aspect = this.canvas.width / this.canvas.height;
      const scale = 1 / Math.tan(fov / 2);
      this.camera = { back, right, up, eye, aspect, scale, shift };
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const near = 0.05;
      const far = 5;
      const V = [];
      for (let k = 0; k < 3; k++) V.push(right[k], up[k], back[k], 0);
      V.push(-dot(right, eye), -dot(up, eye), -dot(back, eye), 1);
      const P = [
        scale / aspect,
        0,
        0,
        0,
        0,
        scale,
        0,
        0,
        -shift[0],
        -shift[1],
        (far + near) / (near - far),
        -1,
        0,
        0,
        (2 * far * near) / (near - far),
        0,
      ];
      this.view = multiply(P, V);
    }

    // World point to position in the canvas, as fractions of its width and height.
    project(p) {
      const M = this.view;
      const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
      const x = (M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w;
      const y = (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w;
      return [(x + 1) / 2, (1 - y) / 2];
    }

    // Where the ray through a canvas position meets the plane that faces the camera, `offset` in front of the base.
    unproject(fx, fy, offset) {
      const { back, right, up, eye, aspect, scale, shift } = this.camera;
      const x = ((fx * 2 - 1 - shift[0]) * aspect) / scale;
      const y = (1 - fy * 2 - shift[1]) / scale;
      const ray = [0, 1, 2].map((k) => right[k] * x + up[k] * y - back[k]);
      const flat = Math.hypot(back[0], back[1]);
      const normal = [back[0] / flat, back[1] / flat, 0];
      const t = (offset - normal[0] * eye[0] - normal[1] * eye[1]) / (normal[0] * ray[0] + normal[1] * ray[1]);
      return eye.map((v, k) => v + ray[k] * t);
    }

    draw(q) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(this.uniform.view, false, this.view);
      const { back, right, up } = this.camera;
      const light = [0, 1, 2].map((k) => 0.55 * back[k] - 0.45 * right[k] + 0.7 * up[k]);
      gl.uniform3fv(this.uniform.light, light);
      const { frames } = forward(q);
      this.drawPart("base", IDENTITY);
      JOINTS.forEach((joint, i) => this.drawPart(joint.part, joint.flip ? multiply(frames[i], HALF_TURN) : frames[i]));
    }

    drawPart(name, model) {
      const gl = this.gl;
      const { buffer, count } = this.parts[name];
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(this.attribute[0], 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(this.attribute[1], 3, gl.FLOAT, false, 24, 12);
      gl.uniformMatrix4fv(this.uniform.model, false, model);
      gl.uniform3fv(this.uniform.color, COLORS[name]);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
  }

  return { Renderer, forward, ikStep };
})();
