import {test} from "node:test";
import assert from "node:assert/strict";
import {workshopVariant} from "../src/calcs.mjs";
import {readFileSync} from "node:fs";
const registry=JSON.parse(readFileSync(new URL("../src/tools.json",import.meta.url),"utf8"));
const defaults=slug=>Object.fromEntries(registry.tools.find(t=>t.slug===slug).inputs.map(f=>[f.key,f.value]));
test("gable variant retains stud centers and evaluates two independent slopes",()=>{
 const slug="stud-calculator",a=defaults(slug),r=workshopVariant(slug,a,{peakStation:64,peakHeight:132,rightHeight:96});
 assert.equal(r.rows[0].centerCut,91.5);assert.equal(r.rows.at(-1).centerCut,91.5);
 assert.equal(r.rows.find(x=>x.position===64).centerCut,127.5);
 assert.match(r.rows.find(x=>x.position===64).peakCrossing,/Review/);
 assert.throws(()=>workshopVariant(slug,a,{peakStation:144,peakHeight:132,rightHeight:96}));
});
test("balanced board edges close exactly at the measured width",()=>{
 const slug="deck-board-calculator",a=defaults(slug),r=workshopVariant(slug,a,{minimumEdge:2});
 assert.equal(r.rows[0].ripWidth,r.rows.at(-1).ripWidth);assert.equal(r.rows.at(-1).right,a.width);
 assert.ok(r.rows.every(x=>x.ripWidth<=a.board));
});
test("fixed balusters preserve end clearances and reject excess maximum gap",()=>{
 const slug="baluster-spacing-calculator",a=defaults(slug),r=workshopVariant(slug,a,{count:18,leftGap:3,rightGap:3});
 assert.equal(r.rows.length,18);assert.equal(r.rows[0].faceLeft,3);assert.equal(r.rows.at(-1).faceRight,93);
 assert.throws(()=>workshopVariant(slug,a,{count:3,leftGap:3,rightGap:3}));
});
test("kerf chord and sagitta derive minor-arc radius and reject major-arc ambiguity",()=>{
 const slug="kerf-bending-calculator",a=defaults(slug),r=workshopVariant(slug,a,{chord:6,sagitta:1});
 assert.equal(r.metrics[0].value,5);assert.ok(r.rows.length>0);
 assert.throws(()=>workshopVariant(slug,a,{chord:6,sagitta:4}));
});
test("asymmetric wainscot margins and trim conserve clear panel width",()=>{
 const slug="wainscoting-calculator",a=defaults(slug),r=workshopVariant(slug,a,{leftMargin:2,rightMargin:5,trimWidth:1});
 assert.equal(r.rows[0].left,2);assert.equal(r.rows.at(-1).right,a.wall-5);
 assert.ok(r.rows.every(x=>Math.abs(x.width-2-x.innerWidth)<1e-7));
 assert.throws(()=>workshopVariant(slug,a,{leftMargin:2,rightMargin:5,trimWidth:100}));
});
test("circular drilling array uses measured face and rejects edge escape",()=>{
 const slug="hole-spacing-calculator",a=defaults(slug),r=workshopVariant(slug,a,{radius:.5,startAngle:0});
 assert.equal(r.rows.length,a.holes);assert.equal(r.rows[0].centerX,Math.round((a.length/2+.5)*1e8)/1e8);
 assert.throws(()=>workshopVariant(slug,a,{radius:100,startAngle:0}));
});
