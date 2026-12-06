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

test("measured rise produces the same rafter geometry as an equivalent entered pitch",()=>{
 const slug="rafter-calculator",a=defaults(slug),r=workshopVariant(slug,a,{measuredRise:60});
 assert.equal(r.metrics[0].value,6);
 assert.equal(r.rows.find(row=>row.item==="Bearing reference").verticalDrop,60);
 assert.throws(()=>workshopVariant(slug,a,{measuredRise:-1}));
});
test("corner-angle chart brackets nominal miter and bevel magnitudes",()=>{
 const slug="crown-molding-calculator",a=defaults(slug),r=workshopVariant(slug,a,{cornerTolerance:2});
 assert.equal(r.rows.length,5);assert.equal(r.rows[2].wallCornerAngle,90);
 assert.ok(r.rows[0].miterMagnitudeAngle>r.rows.at(-1).miterMagnitudeAngle);
 assert.throws(()=>workshopVariant(slug,a,{cornerTolerance:90}));
});
test("inverse soffit projection reproduces the target datum",()=>{
 const slug="soffit-calculator",a=defaults(slug),r=workshopVariant(slug,a,{targetDrop:18});
 assert.ok(Math.abs(r.rows[1].soffitFaceDrop-18)<1e-7);
 assert.throws(()=>workshopVariant(slug,a,{targetDrop:1}));
 assert.throws(()=>workshopVariant(slug,{...a,pitch:0},{targetDrop:18}));
});
test("stair count comparison retains primary tread and respects user flight limits",()=>{
 const slug="stair-calculator",a=defaults(slug),r=workshopVariant(slug,a,{minRiser:6,maxFlightRun:150});
 assert.deepEqual(r.rows.map(row=>row.risers),[14,15,16]);
 assert.ok(r.rows.every(row=>row.riserHeight<=a.desired&&row.flightRun<=150));
 assert.throws(()=>workshopVariant(slug,a,{minRiser:6,maxFlightRun:100}));
});
test("deck direction comparison re-evaluates across and along datums",()=>{
 const slug="deck-material-calculator",a=defaults(slug),r=workshopVariant(slug,a,{});
 assert.equal(r.rows.length,2);
 assert.equal(r.rows[0].acrossBoardWidth,a.width);
 assert.equal(r.rows[1].acrossBoardWidth,a.length);
 assert.equal(r.rows[1].alongBoardLength,a.width);
 assert.equal(r.rows[0].status,"Modeled layout");
 assert.ok(r.rows[0].boardStockCount>0);
});
test("across-flats ring diameters convert to vertex diameter and preserve segment count",()=>{
 const slug="segmented-bowl-calculator",a=defaults(slug),r=workshopVariant(slug,a,{outerFlat:12,innerFlat:8,outerFlatStep:0,innerFlatStep:0});
 assert.equal(r.rows.length,a.rings*a.segments);
 assert.ok(Math.abs(r.metrics[0].value*Math.cos(Math.PI/a.segments)-12)<1e-10);
 assert.throws(()=>workshopVariant(slug,a,{outerFlat:8,innerFlat:12,outerFlatStep:0,innerFlatStep:0}));
});
test("adjacent pitch study identifies inconsistent ridge heights",()=>{
 const slug="hip-rafter-calculator",a=defaults(slug),r=workshopVariant(slug,a,{adjacentPitch:6,riseTolerance:.125});
 assert.equal(r.metrics[0].value,0);
 assert.match(r.note,/Within entered/);
 const mismatch=workshopVariant(slug,a,{adjacentPitch:8,riseTolerance:.125});
 assert.equal(mismatch.metrics[0].value,20);
 assert.match(mismatch.note,/disagree/);
});
test("adjustable shelf grid retains two rows of holes on each side panel",()=>{
 const slug="shelf-spacing-calculator",a=defaults(slug),r=workshopVariant(slug,a,{gridPitch:32/25.4,firstCenter:32/25.4,topCenterClearance:32/25.4,gridDiameter:5/25.4});
 assert.equal(r.rows.length,r.metrics[0].value*4);
 assert.ok(r.rows.every(row=>row.centerY-row.holeDiameter/2>=0&&row.centerY+row.holeDiameter/2<=a.height));
 assert.throws(()=>workshopVariant(slug,a,{gridPitch:.1,firstCenter:1,topCenterClearance:1,gridDiameter:.2}));
});
test("both sheet calculators compare existing modeled orientations without losing valid primary option",()=>{
 for(const slug of ["hip-roof-calculator","roof-sheathing-calculator"]){
  const a=defaults(slug),r=workshopVariant(slug,a,{});
  assert.equal(r.rows.length,2);
  assert.ok(r.rows[a.orientation].sheetPositionCount>0);
  assert.equal(r.rows[a.orientation].status,"Modeled layout");
 }
});
