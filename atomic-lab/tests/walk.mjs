import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import katex from "katex"
import {stops} from "../src/stops.ts"
import ts from "typescript"
import vm from "node:vm"
import {collision,ray,mystery} from "../src/core.ts"
const src=readFileSync("src/main.ts","utf8")
const code=src.slice(src.indexOf("let stopIndex="),src.indexOf("function loop(now:"))
const noop=()=>{}
const els={}
const el=()=>({dataset:{},classList:{add:noop,remove:noop},querySelector:el,addEventListener:noop,remove:noop})
const context={stops,document:{createElement:el,addEventListener:noop},lab:el(),$:id=>els[id]??=el(),action:noop,btn:noop,teach:noop,setPlay:noop,panels:noop,output:noop,fit:noop,refresh:noop,recompute:noop,formula:x=>katex.renderToString(x,{throwOnError:true}),single:()=>false,geo:()=>true,init:()=>({c:{},layers:[{}, {el:"Si",nm:600}],guess:[{nm:55}]}),p:collision("Au",2),ray,mystery,fmt:String,assert}
vm.runInNewContext(ts.transpile(code,{target:ts.ScriptTarget.ES2022})+`
goWalk(0,true)
for(let n=0;n<18;n++){
 assert.equal(stopIndex,n)
 assert.ok($("walkText").innerHTML.includes(stops[n][2]))
 assert.ok($("walkText").innerHTML.includes(stops[n][3]))
 for(let f=0;f<160;f++)walkFrame(.125)
}
assert.equal(rolling,false)
assert.equal(opened,true)
goWalk(15,false)
assert.equal(s.layers[0].nm,80)
leaveWalk()
assert.equal(stopIndex,-1)
`,context)
console.log("18 stops, 36 formulas, replay and exit OK (mock UI)")
