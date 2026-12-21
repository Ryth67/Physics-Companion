import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { orbit,D, materials, type Path, type El, type Pair } from "./core";
const teal = 0x54e4ce,
  gold = 0xffc16d,
  blue = 0x82b9ff,
  red = 0xff826e;
export function scene(host: HTMLElement, info: (s: string) => void) {
  const renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    canvas = renderer.domElement;
  host.prepend(canvas);
  const world = new T.Scene(),
    cam = new T.OrthographicCamera(-6, 6, 5, -5, 0.01, 200),
    ctl = new OrbitControls(cam, canvas);
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  cam.position.set(0, -6, 15);
  ctl.minZoom = 0.35;
  ctl.maxZoom = 10;
  ctl.enableDamping = true;
  const lamp = new T.DirectionalLight(0xffedd5, 3.1),
    rim = new T.DirectionalLight(0x9dcaff, 3);
  lamp.position.set(-5, 6, 8);
  rim.position.set(2, 4, -4);
  world.add(lamp, rim, new T.HemisphereLight(0xeaffff, 0x345574, 1.4));
  const root = new T.Group();
  world.add(root);
  let peri = V(),
    centerNucleus = false;
  let move = (i: number) => {
      void i;
    },
    follow = false,
    position = V(),
    target = V(),
    eye = V(),
    zoom = 1,
    transition = false;
  const picks: T.Object3D[] = [];
  function clear() {
    root.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Sprite) {
        if (!(o instanceof T.Sprite)) o.geometry.dispose();
        if (o instanceof T.InstancedMesh) o.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    root.clear();
    picks.length = 0;
    move = () => {};
    position = V();
  }
  function mesh(
    g: T.BufferGeometry,
    c: number,
    pos: T.Vector3,
    opacity = 1,
    metal = 0.25,
  ) {
    const obj = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: c,
        metalness: metal,
        roughness: 0.36,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
        side: T.DoubleSide,
      }),
    );
    obj.position.copy(pos);
    root.add(obj);
    return obj;
  }
  function line(points: T.Vector3[], color = teal, dash = false, alpha = 1) {
    const m = { color, transparent: true, opacity: alpha };
    const o = new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      dash
        ? new T.LineDashedMaterial({ ...m, dashSize: 0.09, gapSize: 0.07 })
        : new T.LineBasicMaterial(m),
    );
    o.computeLineDistances();
    root.add(o);
    return o;
  }
  const seq = (n: number, f: (t: number) => T.Vector3) =>
    Array.from({ length: n + 1 }, (_, i) => f(i / n));
  function label(s: string, pos: T.Vector3, color = "#d7e9ef") {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 76;
    const ctx = c.getContext("2d")!;
    ctx.font = "500 40px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.fillText(s, 256, 53);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const obj = new T.Sprite(
      new T.SpriteMaterial({
        map,
        depthTest: false,
        transparent: true,
        depthWrite: false,
      }),
    );
    obj.position.copy(pos);
    obj.renderOrder = 5;
    obj.scale.set(2.65, 0.39, 1);
    root.add(obj);
    return obj;
  }
  function grid() {
    const g = new T.GridHelper(24, 48, 0x526574, 0x354853);
    g.rotation.x = Math.PI / 2;
    g.position.z = -0.95;
    g.material.transparent = true;
    g.material.opacity = 0.37;
    root.add(g);
  }
  function nucleus(el: El, r: number) {
    const [z, m] = materials[el],
      n = Math.round(m),
      obj = new T.InstancedMesh(
        new T.SphereGeometry((r * 1.18) / Math.cbrt(n), 14, 10),
        new T.MeshStandardMaterial({ roughness: 0.73 }),
        n,
      );
    for (let i = 0; i < n; i++) {
      const u = 1 - (2 * (i + 0.5)) / n,
        l = Math.sqrt(1 - u * u),
        a = i * 2.39996,
        t = r * Math.cbrt(0.1 + 0.9 * ((i * 0.75487766) % 1));
      obj.setMatrixAt(
        i,
        new T.Matrix4().makeTranslation(
          l * Math.cos(a) * t,
          l * Math.sin(a) * t,
          t * u,
        ),
      );
      obj.setColorAt(
        i,
        new T.Color(
          Math.floor(((i + 1) * z) / n) > Math.floor((i * z) / n)
            ? 0xe56e55
            : 0x8daac2,
        ),
      );
    }
    obj.frustumCulled = false;
    root.add(obj);
    return obj;
  }
  function single(
    path: Path,
    p: Pair,
    b: number,
    el: El,
    opts: string[],
    cm: boolean,
  ) {
    clear();
    grid();
    const f = 10.8 / (path.at(-1)!.r + path[0].r),
      at = (i: number) => V(path[i].x * f, path[i].y * f),
      mid = path[200];
    if(opts.includes("family"))for(const d of [200,100,60,30,10,0])
      line(orbit(p,d,cm).map(q=>V(q.x*f,q.y*f)),blue,false,.34)
    if(opts.includes("inertia"))line([V(-6,b*f),V(6,b*f)],blue,true)
    const core = nucleus(
      el,
      opts.includes("real")
        ? 1.2 * Math.cbrt(p.M) * f
        : Math.min(0.43, mid.r * f * 0.49),
    );
    const cloud = mesh(
      new T.SphereGeometry(1.28, 48, 28),
      blue,
      V(),
      opts.includes("cloud") ? 0.09 : 0,
    );
    cloud.visible = opts.includes("cloud");
    const particle = mesh(
      new T.SphereGeometry(
        opts.includes("real") ? 1.2 * Math.cbrt(p.m) * f : 0.102,
        28,
        18,
      ),
      gold,
      V(),
    );
    particle.material.emissive.set(0xaf590f);
    const halo = mesh(new T.SphereGeometry(0.17), gold, V(), 0.16);
    halo.visible = !opts.includes("real");
    const points = path.map((_, i) => at(i));
    const glowing = mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 400, 0.016, 6, false),
      gold,
      V(),
      0.86,
    );
    glowing.material.emissive.set(0xd98024);
    glowing.visible = opts.includes("trace");
    const trace = line(points, gold, false, 0.45),
      past = line(points, gold);
    trace.visible = past.visible = opts.includes("trace");
    const title = label(el + "   Z = " + materials[el][0], V()),
      tag = label(p.m > 2 ? "α" : "p", V(), "#ffca7c");
    const theta = cm ? p.cm(b) : p.lab(p.cm(b)),
      axis = V(Math.cos(theta), Math.sin(theta));
    const origin = V(mid.tx * f, mid.ty * f);
    if (opts.includes("guide")) {
      // CM asymptotes pass through (a,b) rotated by the hyperbola axis.

      const meet = V(-p.a * f, cm ? p.f * b * f : b * f);
      const off = meet.y;
      line([V(-8, meet.y), V(8, meet.y)], blue, true, 0.72);
      line(
        [
          meet.clone().addScaledVector(axis, -1),
          meet.clone().addScaledVector(axis, 8),
        ],
        teal,
        true,
        0.8,
      );
      line(
        seq(70, (t) =>
          meet
            .clone()
            .add(V(Math.cos(theta * t) * 1.65, Math.sin(theta * t) * 1.65)),
        ),
        teal,
      );
      label(
        "θ  " + (theta / D).toFixed(1) + "°",
        meet
          .clone()
          .add(V(2.2 * Math.cos(theta / 2), 2.2 * Math.sin(theta / 2))),
        "#76ead9",
      );
      const C = V(-2.55, 0);
      line([C, V(C.x, meet.y)], blue);
      line([C, V()], blue, true, 0.6);
      label(
        (cm && p.ratio ? "f b" : "b") + "  " + ((cm ? p.f : 1) * b).toFixed(1),
        V(-3.05, off / 2),
        "#a8ccff",
      );
      line([origin, at(200)], teal);
      label("r min", at(200).add(V(-0.61, -0.21)), "#84eee1");
      if (cm || p.ratio)
        line(
          path.map((s) => V(s.tx * f, s.ty * f)),
          red,
          true,
          0.5,
        );
    }
    const fields = new T.Group();
    root.add(fields);
    const fieldStart = root.children.length;
    if (opts.includes("field"))
      for (let i = 0; i < 12; i++) {
        const t = (i * Math.PI) / 6;
        line([V(), V(5 * Math.cos(t), 5 * Math.sin(t))], blue, true, 0.25);
      }
    if (opts.includes("rings"))
      for (const r of [1, 1.6, 2.6, 4])
        line(
          seq(90, (t) => V(r * Math.cos(t * 6.283), r * Math.sin(t * 6.283))),
          teal,
          false,
          0.28,
        );
    for (const item of root.children.slice(fieldStart)) fields.add(item);
    const arrows = ["velocity", "force", "acc"].map((key, i) => {
      const arrow = new T.ArrowHelper(V(1), V(), 1, [teal, red, blue][i]);
      arrow.visible = opts.includes(key);
      root.add(arrow);
      return arrow;
    });
    move = (i) => {
      const s = path[i];
      position = at(i);
      if(opts.includes("inertia"))position.set((i-200)/40,b*f,0)
      particle.position.copy(position);
      halo.position.copy(position);
      core.position.set(s.tx * f, s.ty * f, 0);
      if (centerNucleus) {
        target.copy(core.position);
        transition = true;
      }
      if(opts.includes("inertia"))core.position.set(0,0,0);
      cloud.position.copy(core.position);
      fields.position.copy(core.position);
      title.position.copy(core.position).y -= 0.74;
      tag.position.copy(position).y += 0.32;
      past.geometry.setDrawRange(0, i + 1);
      arrows.forEach((a, j) => {
        const dir = j ? position.clone().sub(core.position) : V(s.vx, s.vy),
          len = j
            ? (j === 1 ? 1 : 0.63) * 1.3 * (mid.r / s.r) ** 2
            : (dir.length() / p.v) * 1.15;
        a.position.copy(position);
        a.position.z += j * 0.08;
        a.setDirection(dir.normalize());
        a.setLength(len, Math.min(len * 0.5, 0.17), Math.min(len * 0.25, 0.09));
      });
    };
    position = at(200);
    peri = at(200);
  }
  function geometry(p: Pair, b: number, db: number, trace: boolean, lesson=-1) {
    const marks:T.Sprite[]=[]
    function mark(text:string,pos:T.Vector3,color:string){
      marks.push(label(text,pos,color))
    }
    clear();
    grid();
    const scale = 1.9 / Math.max(120, b + db),
      a = p.cm(b),
      h = p.cm(b + db);
    const pt = (x: number, r: number, t: number) =>
      V(x, r * Math.cos(t), r * Math.sin(t));
    const cone = (u: number, t: number) =>
      pt(3.7 * Math.cos(u), 3.7 * Math.sin(u), t);
    for (const r of [b, b + db]) {
      line(
        seq(96, (t) => pt(-4, r * scale, t * 6.283)),
        gold,
      );
      line(
        seq(96, (t) => cone(p.cm(r), t * 6.283)),
        teal,
      );
    }
    const faces: number[] = [];
    for (let i = 0; i < 64; i++) {
      const t = (i * Math.PI) / 32,
        j = t + Math.PI / 32;
      const v = [cone(h, t), cone(a, t), cone(a, j), cone(h, j)];
      for (const k of [0, 1, 2, 0, 2, 3]) faces.push(...v[k].toArray());
      if (i % 4 === 0) {
        if (trace)
          line(
            [pt(-4, (b + db / 2) * scale, t), V(), cone(p.cm(b + db / 2), t)],
            teal,
            false,
            0.58,
          );
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(faces, 3));
    g.computeVertexNormals();
    mesh(g, teal, V(), 0.54);
    mesh(new T.SphereGeometry(3.7,48,32),blue,V(),.042)
    for(const t of [a,h])line([V(),cone(t,0)],gold,true)
    line([V(-4,0,0),V(-4,b*scale,0)],blue)
    mark("b",V(-4,b*scale*.5,.35),"#82b9ff")
    mark("Δb",V(-4,(b+db*.5)*scale,-.48),"#ffca7c")
    line(seq(48,t=>pt(1.38*Math.cos(a*t),1.38*Math.sin(a*t),0)),teal)
    mark("θ",pt(1.64*Math.cos(a/2),1.64*Math.sin(a/2),0),"#79edda")
    mark("Δθ",pt(3*Math.cos((a+h)/2),3*Math.sin((a+h)/2),0),"#ffca7c")
    const disc = mesh(
      new T.RingGeometry(b * scale, (b + db) * scale, 96),
      gold,
      V(-4),
      0.52,
    );
    disc.rotation.y = Math.PI / 2;
    const beam = mesh(new T.CircleGeometry(2, 64), blue, V(-4.01), 0.12);
    beam.rotation.y = Math.PI / 2;
    for (let i = 0; i < 250; i++) {
      const r = 2 * Math.sqrt((i + 0.5) / 250),
        hit = r >= b * scale && r <= (b + db) * scale;
      mesh(
        new T.SphereGeometry(0.027, 6, 4),
        hit ? gold : blue,
        pt(-4, r, i * 2.4),
        hit ? 1 : 0.4,
      );
    }
    const rays = Array.from({ length: 24 }, (_, i) => {
      const u = (i * Math.PI) / 12,
        r = Math.sqrt(b * b + ((i * 0.618) % 1) * ((b + db) ** 2 - b * b));
      return {
        start: pt(-4, r * scale, u),
        end: cone(p.cm(r), u),
        dot: mesh(new T.SphereGeometry(0.05, 8, 6), gold, V()),
      };
    });
    move = (i) => {
      if(lesson>=0){
        const phase=lesson===0?0:lesson===1?1:lesson===2?2:3
        // b, db, theta, dtheta, entrance area, solid angle
        marks.forEach((obj,n)=>{obj.visible=phase>=([1,1,2,2,1,2][n])})
      }
      rays.forEach(({ start, end, dot }) =>
        dot.position
          .copy(i < 200 ? start : end)
          .multiplyScalar(Math.abs(i / 200 - 1)),
      );
    }
    mark("Δσ", V(-4, 2.35), "#ffca7c");
    mark("ΔΩ", cone((a + h) / 2, 0).add(V(0, 0.32)), "#79edda");
  }
  function device(
    det: number,
    tilt: number,
    rbs: boolean,
    cut: boolean,
    tracks: number[][],
    trace: boolean,
  ) {
    clear();
    grid();
    const rod = (x: number, l: number, r: number, c: number, y = 0) => {
      const o = mesh(new T.CylinderGeometry(r, r, l, 48), c, V(x, y), 1, 0.57);
      o.rotation.z = Math.PI / 2;
      return o;
    };
    function pick(o: T.Object3D, text: string) {
      o.userData.note = text;
      picks.push(o);
    }
    const src = rod(-4.18, 1.32, 0.59, 0x7c93a4);
    pick(src, "离子源 · 屏蔽外壳限制束流方向");
    rod(-2.55, 2.25, 0.17, 0x68808c);
    for (let i = 0; i < 10; i++)
      rod(-4.85 + i * 0.15, 0.045, 0.635, i === 8 ? teal : 0x415466);
    const slit = rod(-2.48, 0.18, 0.45, 0xc0cbcb);
    pick(slit, "准直器 · 限制入射束发散");
    const chamber = mesh(
      new T.CylinderGeometry(2.04, 2.04, 1.36, 96, 1, true),
      0x87cbd7,
      V(),
      cut ? 0.065 : 0.26,
    );
    chamber.rotation.x = Math.PI / 2;
    for (const z of [-0.68, 0.68])
      mesh(
        new T.TorusGeometry(2.04, 0.055, 12, 90),
        0x9fb8c1,
        V(0, 0, z),
        cut ? 0.36 : 1,
      );
    mesh(new T.TorusGeometry(3, 0.04, 12, 100), 0x7d959d, V(0, 0, -0.5));
    for (let i = 0; i < 360; i += 5) {
      const pt = (r: number) =>
        V(r * Math.cos(i * D), r * Math.sin(i * D), -0.5);
      line([pt(3), pt(i % 30 ? 3.08 : 3.23)], 0xadc2ca);
      if (!(i % 30) && i < 180) label(i + "°", pt(3.48));
    }
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      mesh(
        new T.CylinderGeometry(0.07, 0.07, 0.15, 8),
        0xb7c8d6,
        V(2.04 * Math.cos(a), 2.04 * Math.sin(a), 0.7),
      ).rotation.x = Math.PI / 2;
    }
    const stem = mesh(
      new T.CylinderGeometry(0.08, 0.08, 1.1, 18),
      0x9aadb6,
      V(0, 0, -0.89),
    );
    stem.rotation.x = Math.PI / 2;
    const clamp = mesh(
      new T.BoxGeometry(0.22, 1.28, 0.13),
      0x99aeb7,
      V(0, 0, -0.5),
    );
    clamp.rotation.z = -tilt;
    for (const y of [-0.58, 0.58]) {
      const post = mesh(
        new T.BoxGeometry(0.14, 0.075, 1.12),
        0x91a4b3,
        V(y * Math.sin(tilt), y * Math.cos(tilt)),
      );
      post.rotation.z = -tilt;
    }
    const foil = mesh(new T.BoxGeometry(0.09, 1.05, 0.93), gold, V());
    foil.rotation.z = -tilt;
    pick(foil, "样品台 · 正面法线由倾角控制");
    for(let k=0;k<24;k++){
      const a=k*Math.PI/12
      mesh(new T.CylinderGeometry(.043,.043,.09,6),0x91a4b3,V(3.65*Math.cos(a),3.65*Math.sin(a),-.15)).rotation.x=Math.PI/2
    }
    const norm = V(Math.cos(det), Math.sin(det));
    const tube = rod(0, 1.12, 0.27, 0x9fb1ba);
    tube.rotation.z += det;
    tube.position.copy(norm).multiplyScalar(2.88);
    pick(tube, "探测器 · 接收入射轴指定夹角附近的粒子");
    const sensor = rod(0, 0.08, 0.25, teal);
    sensor.rotation.z += det;
    sensor.position.copy(norm).multiplyScalar(2.3);
    for (const x of [2.4, 2.56, 3.2, 3.43]) {
      const collar = rod(0, 0.055, 0.31, 0x435964);
      collar.rotation.z += det;
      collar.position.copy(norm).multiplyScalar(x);
    }
    label(rbs ? "⁴He" : "α", V(-4.25, 1));
    label(rbs ? "RBS" : "θ", tube.position.clone().add(V(0, 0.7)));
    const dot = mesh(new T.SphereGeometry(0.077), gold, V());
    const start = V(-3.6);
    const routes = (rbs ? [[0, 0, det, 0]] : tracks).map((v, i) => {
      const end = V(
        Math.cos(v[2]),
        Math.sin(v[2]) * Math.cos(v[1]),
        Math.sin(v[2]) * Math.sin(v[1]),
      ).multiplyScalar(rbs ? 2.26 : 4.5);
      if (trace)
        line([start, V(), end], i ? teal : gold, false, i ? 0.29 : 0.96);
      return end;
    });
    move = (i) => {
      const t = i / 400;
      dot.visible = routes.length > 0;
      if (routes.length)
        dot.position
          .copy(t < 0.5 ? start : routes[0])
          .multiplyScalar(Math.abs(2 * t - 1));
    };
  }
  let aim=0
  function view(id: string,det=aim) {
    aim=det
    centerNucleus = id === "核中心";
    follow = id === "跟随";
    transition = true;
    eye =
      id==="束流" ? V(-16,-.8,1.5):
      id==="探测器" ? V(16*Math.cos(det),16*Math.sin(det),3):
      id === "俯视"
        ? V(0, 0, 16)
        : id === "装置"
          ? V(-6, -9, 13)
          : V(0, -5, 16);
    target = id === "最近接" ? peri.clone() : V();
    zoom = id === "最近接" ? 1.95 : id === "核中心" ? 1.85 : 1;
  }
  ctl.addEventListener("start", () => {
    transition = false;
    follow = false;
    centerNucleus = false;
  });
  canvas.onclick = (e) => {
    const b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      ),
      cam,
    );
    const o = ray.intersectObjects(picks)[0]?.object;
    if (o) {
      target = o.position.clone();
      zoom = 1.65;
      transition = true;
      info(o.userData.note);
    }
  };
  let flow:T.Points|undefined
  function beam(rows:number[][],compare=false,track=-1,acc=false){
    if(flow){world.remove(flow);flow.geometry.dispose();(flow.material as T.Material).dispose();flow=undefined}
    if(!rows.length)return
    const data:number[]=[], meta:number[]=[]
    for(let side=0;side<=(compare?1:0);side++)rows.forEach(([,phi,t,u],j)=>{
      const r=.16*Math.sqrt((j*.618034)%1),a=compare&&!side?u:t
      for(let k=0;k<(j===track?150:5);k++){
        data.push(Math.cos(a),Math.sin(a)*Math.cos(phi),Math.sin(a)*Math.sin(phi))
        meta.push(r*Math.cos(phi),r*Math.sin(phi),j===track?-1:(j*.75487766)%1,k)
      }
    })
    const g=new T.BufferGeometry()
    g.setAttribute("position",new T.Float32BufferAttribute(data,3))
    g.setAttribute("meta",new T.Float32BufferAttribute(meta,4))
    flow=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0},trail:{value:acc?.08:.0025},alpha:{value:track>=0?.07:.55}},vertexShader:`
      attribute vec4 meta; uniform float clock,trail,alpha; varying vec4 tint;
      void main(){
        bool star=meta.z<0.;float k=meta.w;
        float a=star?fract(clock):fract(clock+meta.z);
        float t=max(0.,a-k*(star?.005:trail));
        float l=abs(t-.5)*2.;
        vec3 p=vec3(0.,meta.xy)+(t<.5?vec3(-3.65*l,0.,0.):position*l*3.65);
        vec3 col=t<.5?vec3(1.,.82,.48):position.x<0.?vec3(1.,.31,.16):vec3(.23,.96,.84);
        tint=star?vec4(1.,.76,.18,1.-k/160.):vec4(col,(1.-k*.18)*alpha);
        if(t>.985)tint.rgb=vec3(1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=star?(k==0.?11.:3.):(t>.985?4.:2.);
      }`,fragmentShader:`varying vec4 tint; void main(){if(distance(gl_PointCoord,vec2(.5))>.5)discard;gl_FragColor=tint;}`}))
    flow.frustumCulled=false;world.add(flow)
  }
  function draw(i: number,time=i/400,split=false) {
    move(i);
    if (transition || follow) {
      if (follow) target = position.clone();
      ctl.target.lerp(target, 0.14);
      cam.position.lerp(target.clone().add(eye), 0.14);
      cam.zoom += (zoom - cam.zoom) * 0.14;
      if (!follow && Math.abs(cam.zoom-zoom)<.003 && cam.position.distanceTo(target.clone().add(eye)) < 0.01)
        transition = false;
    }
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (
      canvas.clientWidth !== w ||
      canvas.clientHeight !== h ||
      canvas.width !== Math.floor(w * renderer.getPixelRatio())
    )
      renderer.setSize(w, h);
    cam.right = Math.max(5.6, (4.25 * w) / h);
    cam.left = -cam.right;
    cam.top = (cam.right * h) / w;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    ctl.update();
    if(flow)(flow.material as T.ShaderMaterial).uniforms.clock.value=time
    if(split&&flow){
      cam.left=-5.65;cam.right=5.65;cam.top=11.3*h/w;cam.bottom=-cam.top;cam.updateProjectionMatrix()
      const g=flow.geometry,n=g.getAttribute('position').count
      renderer.setScissorTest(true)
      for(let side=0;side<2;side++){
        renderer.setViewport(side*w/2,0,w/2,h);renderer.setScissor(side*w/2,0,w/2,h)
        g.setDrawRange(side*n/2,n/2);renderer.render(world,cam)
      }
      renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)
    }else renderer.render(world,cam);
  }
  return {
    beam,single,
    device,
    geometry,
    draw,
    view,
    canvas,
    quality: (low: boolean) =>
      renderer.setPixelRatio(low ? 0.8 : Math.min(devicePixelRatio, 1.8)),
  };
}

