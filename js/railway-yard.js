// Illustrative block layout. World X follows the station, Z is elevation.
(() => {
  const host = document.querySelector("#yard"),
    toggle = document.querySelector("#run");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const T = window.THREE,
    canvas = document.createElement("canvas");
  const gl = T && canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!T || (!gl && !canvas.getContext("2d"))) return; // The inline vector plan stays in view.
  // Software orthographic projection for browsers without a WebGL2 context.
  // Cache the fixed geometry and project only trains and lamps at runtime.
  function software() {
    const layer = document.createElement("canvas"),
      ctx = canvas.getContext("2d");
    let dpi = 1,
      cache;
    function plot(g, list, shape) {
      const pixel = canvas.width / W;
      g.setTransform(pixel, 0, 0, pixel, canvas.width / 2, canvas.height / 2);
      for (const [x, y, z, w, d, h, color, a] of list) {
        const c = Math.cos(a),
          s = Math.sin(a),
          tone = "#" + color.toString(16).padStart(6, "0");
        g.fillStyle = tone;
        if (shape === "lamps") {
          g.beginPath();
          g.arc(x, -0.8 * y - 0.6 * z, w * 0.54, 0, Math.PI * 2);
          g.fill();
          continue;
        }
        const top = -0.8 * y - 0.6 * (z + h / 2);
        g.save();
        g.translate(x, top);
        if (h > 1.2) {
          const u = (c * w) / 2,
            v = -s * w * 0.4,
            r = (-s * d) / 2,
            t = -c * d * 0.4;
          const pts = [
            [u + r, v + t],
            [u - r, v - t],
            [-u - r, -v - t],
            [-u + r, -v + t],
          ];
          for (let j = 0; j < 4; j++) {
            const [l, b] = pts[j],
              [m, e] = pts[(j + 1) % 4];
            if (m >= l) continue;
            g.beginPath();
            g.moveTo(l, b);
            g.lineTo(m, e);
            g.lineTo(m, e + h * 0.6);
            g.lineTo(l, b + h * 0.6);
            g.closePath();
            g.fillStyle = tone;
            g.fill();
            g.fillStyle = j % 2 ? "#1724301c" : "#17243047";
            g.fill();
          }
        }
        g.fillStyle = tone;
        g.scale(1, -0.8);
        g.rotate(a);
        if (shape === "round") {
          g.beginPath();
          g.ellipse(0, 0, w / 2, d / 2, 0, 0, Math.PI * 2);
          g.fill();
        } else g.fillRect(-w / 2, -d / 2, w, d);
        g.restore();
      }
    }
    return {
      setPixelRatio(n) {
        dpi = n;
      },
      setSize(w, h) {
        canvas.width = layer.width = w * dpi;
        canvas.height = layer.height = h * dpi;
        cache = null;
      },
      render() {
        if (!cache) {
          cache = layer.getContext("2d");
          plot(cache, still);
          plot(cache, stacks, "round");
        }
        ctx.resetTransform();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(layer, 0, 0);
        plot(ctx, moving);
        plot(ctx, lights, "lamps");
      },
    };
  }
  const renderer = gl
    ? new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
    : software();
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.up.set(0, 0, 1);
  camera.position.set(0, -1200, 1600);
  camera.lookAt(0, 0, 0);
  const sun = new T.DirectionalLight(0xffefd8, 2);
  sun.position.set(-500, 100, 800);
  scene.add(sun, new T.HemisphereLight(0xfffcf6, 0xa8b4ca, 1.85));
  const box = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2);
  const lamp = new T.SphereGeometry(0.5, 12, 8);
  const material = new T.MeshStandardMaterial({
    roughness: 0.58,
    metalness: 0.23,
  });
  const paint = new T.MeshBasicMaterial();
  const temp = new T.Object3D(),
    ink = new T.Color();
  let W,
    H,
    phone,
    base,
    ratio,
    clock = 0,
    paused = reduce.matches,
    previous = 0;
  let stacks = [],
    still = [],
    moving = [],
    lights = [],
    batches = [],
    wires = [],
    trains = [],
    heads = [],
    switches = [];
  // Batch identical geometry. Only mobile equipment and lights change per frame.
  function part(list, x, y, z, w, d, h, c, a = 0) {
    list.push([x, y, z, w, d, h, c, a]);
  }
  function commit(mesh, list) {
    if (!gl) return;
    for (let i = 0; i < list.length; i++) {
      const [x, y, z, w, d, h, c, a] = list[i];
      temp.position.set(x, y, z);
      temp.rotation.z = a;
      temp.scale.set(w, d, h);
      temp.updateMatrix();
      mesh.setMatrixAt(i, temp.matrix);
      mesh.setColorAt(i, ink.set(c));
    }
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  function batch(geo, mat, list, capacity = list.length) {
    if (!gl) return;
    const mesh = new T.InstancedMesh(geo, mat, capacity);
    mesh.frustumCulled = false;
    scene.add(mesh);
    batches.push(mesh);
    commit(mesh, list);
    return mesh;
  }
  function line(list, p, q, z, w, h, c) {
    let dx = q[0] - p[0],
      dy = q[1] - p[1];
    part(
      list,
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2,
      z,
      Math.hypot(dx, dy) + 0.4,
      w,
      h,
      c,
      Math.atan2(dy, dx),
    );
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  function track(x, id) {
    const u = x / W;
    const branch = smooth(
      Math.min(1, Math.max(0, (0.32 - Math.abs(u)) / 0.15)),
    );
    return [x, base + (id === 1 ? branch * 69 : id === 2 ? -54 : 0)];
  }
  function rails(id, start, end) {
    const step = phone ? 11 : 9;
    for (let x = start; x < end; x += step) {
      const p = track(x, id),
        q = track(Math.min(end, x + step), id);
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      line(still, p, q, 0, 23, 1, 0xe0d7ca);
      part(still, p[0], p[1], 1, 3.2, 21, 1.2, 0x9c8977, a);
      for (const side of [-6, 6])
        line(
          still,
          [p[0], p[1] + side],
          [q[0], q[1] + side],
          2.5,
          1.6,
          2,
          0x555e65,
        );
    }
  }
  // Printed traces terminate at equipment cabinets. Pulses follow each segment.
  function trace(points, trigger) {
    const curve = new T.CurvePath();
    for (let i = 1; i < points.length; i++) {
      line(still, points[i - 1], points[i], 0.3, 1.6, 0.5, 0xb48162);
      curve.add(
        new T.LineCurve3(
          ...points.slice(i - 1, i + 1).map((p) => new T.Vector3(...p, 1.5)),
        ),
      );
    }
    curve.getLength();
    wires.push({ curve, trigger, start: -10 });
    for (const p of [points[0], points.at(-1)]) {
      part(stacks, ...p, 1, 7, 7, 1, 0xbc835e);
      part(stacks, ...p, 2, 3, 3, 1, 0xf9f2e5);
    }
  }
  function chip(x, y, sign) {
    part(still, x + 4, y - 4, 0.5, 69, 69, 1, 0xdecdb9);
    part(still, x, y, 5, 65, 65, 9, 0x535b64);
    part(still, x, y, 11, 49, 49, 4, 0x839299);
    part(stacks, x - 18, y + 18, 14, 5, 5, 1, 0xffb36f);
    // Tiny oscilloscope trace engraved on the processor lid.
    const wave = [
      [-19, 0],
      [-11, 0],
      [-11, 8],
      [-3, 8],
      [-3, -8],
      [5, -8],
      [5, 8],
      [13, 8],
      [13, 0],
      [19, 0],
    ];
    for (let j = 1; j < wave.length; j++) {
      const at = (i) => [x + wave[i][0], y + wave[i][1]];
      line(still, at(j - 1), at(j), 13.5, 1.8, 1, 0xffecba);
    }
    for (let k = -25; k <= 25; k += 5) {
      for (const d of [-1, 1]) {
        part(still, x + k, y + d * 36, 3, 2.6, 9, 3, 0xb89a77);
        part(still, x + d * 36, y + k, 3, 9, 2.6, 3, 0xb89a77);
      }
    }
    for (let j = 0; j < 5; j++) {
      const v = y + (j - 2) * 10,
        t = x + sign * (68 + j * 9);
      trace(
        [
          [x + sign * 40, v],
          [t, v],
          [t + sign * 52, v + 52],
          [t + sign * (106 + j * 13), v + 52],
        ],
        null,
      );
      part(stacks, x - sign * 62, y + j * 16 - 22, 6, 11, 11, 12, 0x727d81);
      part(stacks, x - sign * 62, y + j * 16 - 22, 13, 9, 9, 2, 0xc1ced1);
      part(still, x + sign * (55 + j * 16), y - 47, 3, 8, 16, 5, 0xb19a83);
    }
  }
  function signal(x, id) {
    const y = track(x, id)[1] + (id === 2 || Math.abs(x) < W * 0.2 ? -20 : 18);
    const head = { x, y, id, state: "" };
    heads.push(head);
    part(still, x, y, 3, 12, 10, 6, 0x8c979b);
    part(still, x, y, 23, 3, 3, 41, 0x455360);
    part(still, x, y, 55, 14, 7, 48, 0x212d38);
    for (let j = 0; j < 4; j++)
      part(still, x, y - 5, 41 + j * 10, 12, 6, 1, 0x36454b);
    // Relay cabinet, fibre link and track detector.
    part(still, x + 17, y, 7, 11, 9, 14, 0xa4abad);
    part(still, x + 17, y, 15, 13, 11, 2, 0x647276);
    part(still, x, track(x, id)[1] + 7, 4, 6, 3, 4, 0xee7d3d);
    const d = id === 2 ? -1 : 1;
    trace(
      [
        [x + 17, y],
        [x + 17, y + d * 38],
        [x + 45, y + d * 66],
        [x + 88, y + d * 66],
      ],
      head,
    );
  }
  // Arc-length sampling keeps individual cars spaced through the turnout.
  function makeRoute(id) {
    let pts = [];
    for (let i = 0; i <= 200; i++)
      pts.push(new T.Vector3(...track((i / 200 - 0.5) * W * 1.6, id), 0));
    const path = new T.CatmullRomCurve3(pts);
    path.arcLengthDivisions = 500;
    return { path, length: path.getLength() };
  }
  function setup() {
    for (const m of batches) {
      scene.remove(m);
      m.dispose();
    }
    batches = [];
    still = [];
    stacks = [];
    moving = [];
    lights = [];
    wires = [];
    heads = [];
    switches = [];
    phone = innerWidth < 760;
    W = phone ? 820 : Math.max(1240, innerWidth * 0.94);
    H = (W * host.clientHeight) / host.clientWidth;
    base = -H * (phone ? 0.515 : 0.39);
    Object.assign(camera, {
      left: -W / 2,
      right: W / 2,
      top: H / 2,
      bottom: -H / 2,
    });
    camera.updateProjectionMatrix();
    ratio = Math.min(devicePixelRatio, phone ? 1.25 : 1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    rails(0, -W * 0.58, W * 0.58);
    rails(1, -W * 0.32, W * 0.32);
    if (!phone) rails(2, -W * 0.58, W * 0.58);
    for (const d of [-1, 1]) {
      const x = d * 0.32 * W,
        y = track(x, 0)[1];
      switches.push({ x, y, d });
      part(still, x, y + 16, 4, 19, 8, 7, 0x667780);
      part(still, x, y + 16, 8, 12, 5, 1, 0xff934e);
      signal(d * W * 0.365, 0);
      if (!phone) signal(d * W * 0.23, 2);
    }
    signal(-W * 0.166, 0);
    const angle = 0;
    part(still, 0, base + 34, 4, W * 0.29, 30, 8, 0xcdbda8, angle);
    for (const n of [-1, 1])
      part(
        still,
        0,
        base + 34 + n * 12,
        8.5,
        W * 0.29,
        1.6,
        1,
        0xffae56,
        angle,
      );
    for (let i = -2; i <= 2; i++) {
      part(still, i * W * 0.049, base + 34, 16, 3, 3, 20, 0x667881);
    }
    part(still, 0, base + 34, 27, W * 0.24, 14, 2.5, 0x9baeb7, angle);
    chip(-W * 0.452, base + H * 0.235, 1);
    if (!phone) chip(W * 0.4, H * 0.365, -1);
    for (const sw of switches) {
      const [x, y] = [-W * 0.452, base + H * 0.235];
      trace(
        [
          [x, y - 40],
          [x, y - 59],
          [x + 27, y - 86],
          [sw.x - 28, y - 86],
          [sw.x, y - 114],
          [sw.x, sw.y + 16],
        ],
        sw,
      );
    }
    trains = [
      {
        routes: [makeRoute(1), makeRoute(0)],
        dir: 1,
        color: 0xe95929,
        period: phone ? 28 : 35,
        offset: 10,
      },
    ];
    if (!phone)
      trains.push({
        routes: [makeRoute(2)],
        dir: -1,
        color: 0x22749a,
        period: 29,
        offset: 8,
      });
    batch(box, material, still);
    batch(round, material, stacks);
    dynamic = batch(box, material, moving, 1024);
    bulbs = batch(lamp, paint, lights, 128);
    draw();
    host.classList.add("ready");
    toggle.hidden = false;
  }
  let dynamic, bulbs;
  function coach(pos, a, color, first, last) {
    const c = Math.cos(a),
      s = Math.sin(a);
    const add = (u, v, z, w, d, h, t) =>
      part(
        moving,
        pos.x + c * u - s * v,
        pos.y + s * u + c * v,
        z,
        w,
        d,
        h,
        t,
        a,
      );
    add(1, -2, 3.5, 59, 20, 0.5, 0x887f73);
    add(0, 0, 6, 59, 15, 5, 0x35404a);
    add(0, 0, 16, 57, 18, 17, 0xf7f5ed);
    add(0, 0, 24, 56, 17, 2.5, 0xd3dde0);
    add(0, 0, 26, 23, 12, 2, 0x94a2a9);
    for (const side of [-1, 1]) {
      add(0, side * 9, 12, 57, 1, 3, color);
      add(0, side * 9, 18, 55, 1, 6, 0x1f3748);
      for (let u = -20; u <= 20; u += 10)
        add(u, side * 9.5, 18, 1.5, 1, 7, 0xe1e9eb);
      for (const u of [-16, 16]) add(u, side * 9.6, 16, 4, 1, 14, color);
    }
    if (first || last) {
      const n = first ? 1 : -1;
      add(28 * n, 0, 15, 4, 17, 14, color);
      add(30 * n, 0, 19, 1, 15, 6, 0x213847);
      for (const y of [-5, 5])
        add(31 * n, y, 12, 1, 3, 2, first ? 0xffedaf : 0xd73118);
    }
  }
  function run(train) {
    const t = (clock + train.offset) / train.period,
      cycle = Math.floor(t),
      u = t - cycle;
    const route = train.routes[cycle % train.routes.length],
      dir = train.dir;
    const count = phone ? 3 : 4,
      stop = 0.5 + ((count - 1) * 30) / route.length;
    // Quadratic braking, a dwell, then acceleration.
    const travel = (q) => (q < 0.75 ? q / 0.875 : 1 - (1 - q) ** 2 / 0.4375);
    const f =
      u < 0.47
        ? stop * travel(u / 0.47)
        : u < 0.55
          ? stop
          : 1 - (1 - stop) * travel((1 - u) / 0.45);
    let front, back;
    for (let i = 0; i < count; i++) {
      const k = f - (i * 60) / route.length;
      if (k < 0) continue;
      const v = dir > 0 ? k : 1 - k,
        p = route.path.getPointAt(v),
        a = route.path.getTangentAt(v);
      if (!i) front = p.x + dir * 30;
      back = p.x - dir * 30;
      coach(
        p,
        Math.atan2(a.y * dir, a.x * dir),
        train.color,
        i === 0,
        i === count - 1,
      );
    }
    train.front = front;
    train.back = back;
    // The points are reserved before entry and stay locked until the rear clears.
    if (train.routes.length > 1) {
      if (!train.locked) train.branch = cycle % 2 === 0;
      train.locked = front >= -W * 0.4 && back < W * 0.36;
    }
  }
  function draw() {
    moving.length = lights.length = 0;
    for (const t of trains) run(t);
    for (const sw of switches) {
      const branch = trains[0].branch;
      if (sw.state !== branch) {
        sw.state = branch;
        sw.start = clock;
      }
      line(
        moving,
        [sw.x, sw.y],
        [sw.x - sw.d * 27, sw.y + (branch ? 5 : 0)],
        4,
        2,
        2,
        0xe97831,
      );
    }
    for (const head of heads) {
      const t = trains[head.id === 2 ? 1 : 0],
        d = t.dir;
      const gap = (t.back - head.x) * d;
      const state =
        (t.front - head.x) * d < 0
          ? "G"
          : gap < W * 0.14
            ? "R"
            : gap < W * 0.28
              ? "Y"
              : gap < W * 0.42
                ? "YY"
                : "G";
      if (state !== head.state) {
        head.state = state;
        head.start = clock;
      }
      const colors = [0xe22b16, 0xffb400, 0x009d67, 0xffb400];
      for (let j = 0; j < 4; j++) {
        const on = [
          state === "R",
          state[0] === "Y",
          state === "G",
          state === "YY",
        ][j];
        part(
          lights,
          head.x,
          head.y - 4,
          37 + j * 10,
          7,
          7,
          7,
          on ? colors[j] : 0x485055,
        );
      }
      if (state === "R") {
        for (let i = 0; i < 10; i++) {
          const point = (n) => {
            const x = head.x + d * n * W * 0.014;
            return track(x, head.id === 2 ? 2 : t.branch ? 1 : 0);
          };
          line(moving, point(i), point(i + 1), 3, 3, 1, 0xec6e40);
        }
      }
    }
    for (const [i, w] of wires.entries()) {
      const f = w.trigger
        ? (clock - w.trigger.start) / 1.1
        : (clock * 0.34 + i * 0.21) % 1;
      if (f >= 0 && f < 1) {
        const p = w.curve.getPoint(w.trigger ? 1 - f : f);
        part(lights, p.x, p.y, 2, 5, 5, 4, 0xff5b19);
      }
    }
    commit(dynamic, moving);
    commit(bulbs, lights);
    renderer.render(scene, camera);
  }
  let frame = 0,
    slow = 0;
  function tick(ms) {
    frame = 0;
    if (paused || document.hidden) return;
    const dt = ms - previous;
    if (dt >= (phone || !gl ? 31 : 15)) {
      clock += Math.min(0.07, dt / 1000);
      previous = ms;
      if (dt > 48 && ++slow > 22 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.8);
        renderer.setPixelRatio(ratio);
        renderer.setSize(host.clientWidth, host.clientHeight, false);
        slow = 0;
      }
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    previous = performance.now();
    toggle.setAttribute(
      "aria-label",
      paused ? "Play background animation" : "Pause background animation",
    );
    toggle.title = toggle.getAttribute("aria-label");
    toggle.textContent = paused ? "▶" : "Ⅱ";
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  toggle.onclick = () => {
    paused = !paused;
    syncMotion();
  };
  reduce.addEventListener("change", () => {
    paused = reduce.matches;
    syncMotion();
  });
  document.addEventListener("visibilitychange", syncMotion);
  let resize;
  new ResizeObserver(() => {
    clearTimeout(resize);
    resize = setTimeout(setup, 120);
  }).observe(host);
  canvas.addEventListener("webglcontextlost", () => {
    paused = true;
    syncMotion();
    host.classList.remove("ready");
    toggle.hidden = true;
  });
  setup();
  syncMotion();
})();
