import assert from "node:assert/strict";
import {
  D,
  collision,
  orbit,
  foil,
  materials,
  loss,
  base,
  spectrum,
  observe,
  fit,
  deviance,
  factor,
  rng,
  He,
  type El,
} from "../src/core";
let n = 0;
function test(s: string, f: () => void) {
  f();
  console.log(++n, s);
}
const near = (a: number, b: number, t = 1e-7) =>
  assert.ok(Math.abs(a - b) < t, a + " != " + b);
const p = collision("Au", 2);
test("head on", () => near(p.cm(0), Math.PI));
test("impact", () => assert.ok(p.cm(10) > p.cm(100)));
test("energy", () => assert.ok(p.cm(60) > collision("Au", 5).cm(60)));
test("reference", () => {
  near(p.ec, 1.9602, 0.0001);
  near(p.min(0), 116.07, 0.01);
  near(p.min(60), 141.51, 0.01);
  near(p.cm(60) / D, 88.09, 0.01);
  near(p.lab(p.cm(60)) / D, 86.93, 0.01);
});
test("adaptive Verlet vs hyperbola", () => {
  for (const b of [0, 1, 60, 180]) {
    const a = orbit(p, b),
      v = orbit(p, b, false, true);
    near(v[200].r, p.min(b), 0.002);
    for (let i = 0; i < v.length; i++) {
      near(a[i].x, v[i].x, 0.008);
      near(a[i].y, v[i].y, 0.008);
    }
    near(
      Math.hypot(a[200].vx - a[200].wx, a[200].vy - a[200].wy),
      (p.v * b) / p.min(b),
    );
  }
});
test("energy angular and linear momentum", () => {
  for (const numeric of [false, true])
    for (const cm of [false, true])
      for (const q of orbit(p, 60, cm, numeric)) {
        near(q.total, cm ? p.ec : 2, 0.00001);
        near(q.L, -p.mu * p.v * 60, 1e-6);
        near(p.m * q.vx + p.M * q.wx, cm ? 0 : p.m * p.v);
        near(p.m * q.vy + p.M * q.wy, 0);
      }
});
test("frame and Jacobian", () => {
  for (let i = 1; i < 180; i++) {
    const t = i * D,
      h = 1e-6;
    near(p.lab(p.inverse(t)), t);
    near(
      (p.impact(t) * (p.impact(t - h) - p.impact(t + h))) /
        (2 * h * Math.sin(t)) /
        p.sigma(t),
      1,
      1e-6,
    );
  }
});
test("angular law", () => {
  const f = collision("Au", 5, false, true);
  near(f.sigma(30 * D) / f.sigma(60 * D), (Math.sin(15 * D) / 0.5) ** -4);
});
test("area and weighted statistics", () => {
  const a = rng(123);
  let sum = 0;
  for (let j = 0; j < 1e5; j++) sum += Math.sqrt(a());
  near(sum / 1e5, 2 / 3, 0.003);
  const start = performance.now(),
    v = foil("Au", 5, 80, 1e6, 101, 30 * D);
  console.log("million ms", performance.now() - start);
  near(v.back / v.bins.slice(45).reduce((a, b) => a + b.expected, 0), 1, 0.06);
  near(
    v.bins.reduce((a, b) => a + b.expected, 0),
    1e6,
    0.001,
  );
});
test("loss", () => {
  for (const el of Object.keys(materials) as El[])
    for (const x of [1, 80, 20000]) assert.ok(loss(el, 2000, x) <= 2000);
});
const layers = [
    { el: "Au" as El, nm: 97 },
    { el: "Si" as El, nm: 600 },
  ],
  y = spectrum(base, layers).total,
  sum = (y: number[]) => y.reduce((a, b) => a + b, 0);
test("empty layer", () =>
  near(sum(spectrum(base, [{ el: "Au", nm: 0 }, layers[1]]).parts[0]), 0));
test("resolution integral", () =>
  near(sum(y), sum(spectrum({ ...base, res: 30 }, layers).total), 1e-5));
test("repeatability", () => {
  assert.deepEqual(observe(y, 42), observe(y, 42));
  assert.deepEqual(
    foil("Cu", 5, 50, 1000, 23, 2),
    foil("Cu", 5, 50, 1000, 23, 2),
  );
});
test("blind thickness fit", () => {
  const obs = observe(y, 41),
    guess = [{ el: "Au" as El, nm: 33 }, layers[1]];
  const ls = fit(obs, base, guess, false);
  near(ls[0].nm, 97, 4);
  assert.ok(
    deviance(obs, spectrum(base, ls).total) <
      deviance(obs, spectrum(base, guess).total),
  );
  assert.ok(!fit.toString().includes("mystery"));
});
test("kinematic edges", () => {
  for (const [e, V] of Object.entries({
    Si: 1131,
    Ti: 1434,
    Cu: 1557,
    Ag: 1726,
    Au: 1845,
  })) {
    const E = 2000 * factor(materials[e as El][1], 170 * D);
    console.log(e, E);
    near(E, V, 0.6);
  }
  assert.throws(() => factor(He, Math.PI));
});

import {foilEvent,ray} from "../src/core"
import {course} from "../src/guide"
import katex from "katex"
test("event replay preserves lab angle, energy and tallies",()=>{
 const sample=foil("Au",5,80,5000,42,35*D,true,5000)
 const short=foil("Au",5,80,5000,42,35*D)
 assert.deepEqual(short.bins,sample.bins)
 const events=sample.tracks.map((t,j)=>foilEvent(t,j,"Au",5,35*D))
 const event=events.find(e=>e.scatteringAngle>90*D)!
 const pair=collision(event.targetElement,event.incidentEnergy)
 near(pair.lab(pair.cm(event.impactParameter)),event.scatteringAngle)
 near(event.exitEnergy,event.incidentEnergy*factor(pair.M,event.scatteringAngle))
 assert.equal(events.filter(e=>e.detectorHit).length,sample.raw)
})
test("depth and lab energy",()=>{
 const layers=[{el:"Au" as El,nm:80},{el:"Si" as El,nm:600}]
 const [a,b,c]=[0,40,79].map(z=>ray(base,layers,z))
 assert.ok(a.out>b.out && b.out>c.out)
 near(a.out,2000*factor(materials.Au[1],170*D))
})
test("timeline and KaTeX",()=>{
 assert.equal(course.reduce((s,v)=>s+v.duration,0),600)
 assert.equal(new Set(course.map(t=>t.id)).size,32)
 for(const step of course)for(const f of step.formulas){
   assert.ok(!f.includes("\r"))
   katex.renderToString(f,{throwOnError:true})
 }
})
test("classroom sequence",()=>{
 assert.deepEqual(course.slice(0,6).map(t=>t.scene),[[0,0],[1,0],[1,1],[0,2],[1,2],[0,1]])
 assert.equal(course.filter(t=>(t.lead+t.follow).includes("？")).length,2)
 for(let j=0;j<8;j++)assert.equal(course.find(t=>t.j===j)?.k,0)
 for(const t of course)assert.ok(t.lead && t.follow && !t.heading.includes("？"))
})

import {locate,timecode,total,narration,equation} from "../src/guide"
test("variable timing and replay",()=>{
 assert.equal(timecode(total),"10:00")
 assert.deepEqual(course.filter(t=>!t.k).map(t=>t.start),[0,43,120,210,330,390,450,540])
 for(const [g,t] of course.entries()){
   assert.deepEqual(locate(t.start),{g,offset:0})
   for(let n=0;n<t.duration*10;n++){
     assert.equal(locate(t.start+n/10).g,g)
   }
   for(const u of [0,.2,.4,.7,.99])katex.renderToString(equation(g,u),{throwOnError:true})
 }
 assert.equal(narration(2,4.9),"")
 assert.ok(narration(2,5))
 assert.deepEqual(locate(600),{g:31,offset:13})
})

import {compareDepth,depthPanel} from "../src/depth"
import {ray,type Layer} from "../src/core"
test("depth probe and shared boundaries",()=>{
 const layers:Layer[]=[{el:"Au",nm:80},{el:"Ti",nm:40},{el:"Si",nm:600}]
 for(const z of [0,36,80,80.1,90,120,120.1,640,720]){
   const {index,rays:[top,q,bottom]}=compareDepth(base,layers,z)
   assert.equal(q.out,ray(base,layers,z).out)
   assert.equal(top.el,q.el)
   assert.equal(bottom.el,q.el)
   assert.equal(q.el,layers[index].el)
   assert.ok(top.out>=q.out && q.out>=bottom.out)
   assert.ok(!/NaN|undefined|Infinity/.test(depthPanel(base,layers,z)))
 }
 assert.equal(compareDepth(base,[{el:"Au",nm:0},{el:"Si",nm:600}],0).rays[0].el,"Si")
})
test("annular area per solid angle converges to the Rutherford cross section",()=>{
 for(const b of [0,5,54,120,220]){
   const p=collision("Au",5),hi=p.cm(b)
   const limit=(p.a/2)**2/Math.sin(hi/2)**4
   const avg=(w:number)=>w*(2*b+w)/(2*(Math.cos(p.cm(b+w))-Math.cos(hi)))
   assert.ok(Math.abs(avg(1)-limit)<Math.abs(avg(40)-limit))
   assert.ok(Math.abs(avg(.001)/limit-1)<.0001)
 }
})
import {regroup,spectrumPlot} from "../src/spectrumPlot"
test("dense spectrum conserves yield, energy scale and finite display",()=>{
 for(const energy of [1,2,4])for(const res of [6,15,50]){
   const c={...base,energy,res}, layers:Layer[]=[{el:"Au",nm:80},{el:"Si",nm:600}]
   const dense=spectrum(c,layers,1), standard=spectrum(c,layers)
   const grouped=regroup(dense.total)
   assert.equal(grouped.length,standard.total.length)
   const sum=(v:number[])=>v.reduce((a,b)=>a+b,0)
   assert.ok(Math.abs(sum(grouped)/sum(dense.total)-1)<1e-10)
   assert.ok(Math.abs(sum(grouped)/sum(standard.total)-1)<.001)
   for(const [w,h] of [[360,200],[800,310],[1370,460]])for(const zoom of [true,false]){
     const svg=spectrumPlot(w,h,dense.total,observe(grouped,42),compareDepth(c,layers,40).rays.map(r=>r.out),zoom)
     assert.ok(svg.includes('viewBox="0 0 '+w+' '+h+'"'))
     assert.ok(!/NaN|Infinity|undefined/.test(svg))
   }
 }
})
