import {test} from "node:test";
import assert from "node:assert/strict";
import {safeCompute} from "../src/calcs.mjs";
import {buildMarkingTemplate} from "../src/print-templates.mjs";
const hole=(length=20)=>safeCompute("hole-spacing-calculator",{length,holes:6,edge:1,diameter:.5,boardWidth:10,rowCount:2,crossSetback:1}).data;
test("full nominal units and overlapping tiles do not resize source coordinates",()=>{
  for(const paper of ["A4","Letter"]){
    const t=buildMarkingTemplate("hole-spacing-calculator",hole(),paper);
    assert.equal(t.columns,4);assert.equal(t.rows,2);assert.equal(t.pages,8);
    assert.match(t.html,/width="166mm" height="205mm" viewBox="0 0 166 205"/);
    assert.match(t.html,/viewBox="156 0 166 205"/);
    assert.match(t.html,/viewBox="0 195 166 205"/);
    assert.match(t.html,/cx="25.4" cy="228.6"/);
    assert.equal((t.html.match(/100 mm horizontal \(measure both axes\)/g)||[]).length,t.pages);
    assert.equal((t.html.match(/50 mm vertical/g)||[]).length,t.pages*2);
    assert.doesNotMatch(t.html,/<script|https?:\/\/(?!www\.w3\.org)/);
  }
});
test("kerf positions are taken from the exact schedule, not inferred from preview pixels",()=>{
  const a=safeCompute("kerf-bending-calculator",{radius:4,angle:90,thickness:.75,web:.125,kerf:.125}).data;
  const t=buildMarkingTemplate("kerf-bending-calculator",a);
  const x=Number((a.rows[0].slotLeft*25.4).toFixed(7));
  assert.ok(t.html.includes('x1="'+x+'"'));
  assert.match(t.html,/20 mm strip HEIGHT is illustrative/);
});
test("unsupported, oversized and unmeasured shelf pin layouts reject",()=>{
  assert.throws(()=>buildMarkingTemplate("hole-spacing-calculator",hole(100000)));
  assert.throws(()=>buildMarkingTemplate("hole-spacing-calculator",hole(),"custom"));
  assert.throws(()=>buildMarkingTemplate("shelf-spacing-calculator",{shape:"shelves",rows:[],shelfPinEnabled:false}));
});

test("additional nominal edge strips and birdsmouth local coordinates come from verified geometry",()=>{
  const cases=[
    ["rafter-calculator",{run:120,pitch:6,ridge:0,overhang:12,depth:5.5,seat:3},"Birdsmouth seat and heel",/x2="76.2"/],
    ["wainscoting-calculator",{wall:30,panels:3,margin:1,gap:1,height:36},"Wainscot panel edge",/x1="25.4"/],
    ["baluster-spacing-calculator",{length:20,width:1.5,gap:4},"Baluster face and center",/class="guide"/],
    ["fence-picket-calculator",{length:20,width:3.5,height:48,maxGap:4,archRise:0,archMode:0,layoutMode:0,edgeMode:0,count:3},"Fence picket face and center",/class="guide"/],
    ["deck-board-calculator",{width:20,length:144,board:5.5,gap:.125,stock:144,waste:10},"Deck board face",/x1="139.7"/]
  ];
  for(const [slug,inputs,title,coordinate] of cases){
    const computed=safeCompute(slug,inputs);
    assert.equal(computed.ok,true,slug+" "+computed.error);
    const t=buildMarkingTemplate(slug,computed.data,"A4");
    assert.ok(t.html.includes(title),slug);
    assert.match(t.html,coordinate,slug);
    assert.ok(t.pages>=1);
  }
});
