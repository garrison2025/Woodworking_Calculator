import {test} from "node:test";
import assert from "node:assert/strict";
import {buildMeasurementFile,parseProjectLibrary,saveProjectSnapshot,projectSnapshot,removeProjectSnapshot,
  transferTargets,createTransferFragment,parseTransferFragment} from "../src/measurement-files.mjs";
const file=(slug,value)=>buildMeasurementFile({slug,unit:"in",fraction:"16",fields:[{key:"length",value}]});
test("named local project keeps independent tool snapshots and replaces only the same tool",()=>{
  let lib=parseProjectLibrary(null);
  lib=saveProjectSnapshot(lib,"Deck","deck-board-calculator",file("deck-board-calculator",120));
  lib=saveProjectSnapshot(lib,"Deck","deck-material-calculator",file("deck-material-calculator",144));
  lib=saveProjectSnapshot(lib,"Deck","deck-board-calculator",file("deck-board-calculator",180));
  assert.equal(lib.projects[0].snapshots.length,2);
  assert.match(projectSnapshot(lib,"Deck","deck-board-calculator"),/"180"/);
  lib=parseProjectLibrary(JSON.stringify(lib));
  lib=removeProjectSnapshot(lib,"Deck","deck-board-calculator");
  assert.equal(projectSnapshot(lib,"Deck","deck-board-calculator"),null);
  assert.match(projectSnapshot(lib,"Deck","deck-material-calculator"),/"144"/);
});
test("project libraries reject malformed metadata, wrong calculator and unbounded fields",()=>{
  const lib=parseProjectLibrary(null);
  assert.throws(()=>saveProjectSnapshot(lib,"","deck-board-calculator",file("deck-board-calculator",120)));
  assert.throws(()=>saveProjectSnapshot(lib,"Deck","deck-board-calculator",file("deck-material-calculator",120)));
  assert.throws(()=>parseProjectLibrary('{"format":"woodlayout-projects-v1","projects":[],"approval":true}'));
  assert.throws(()=>parseProjectLibrary("x".repeat(1000001)));
  assert.throws(()=>saveProjectSnapshot(lib,"Deck","unknown-calculator",file("unknown-calculator",120)));
});
test("handoff permits only explicit equivalent measurements and rejects other data",()=>{
  const a="deck-board-calculator",b="deck-material-calculator";
  const vals={width:120,length:144,board:5.5,gap:.125,stock:144};
  const f=createTransferFragment(a,b,vals);
  assert.deepEqual(parseTransferFragment(f,b),{source:a,target:b,values:vals});
  assert.throws(()=>parseTransferFragment(f,a));
  assert.throws(()=>parseTransferFragment(f+"&f.width=10",b));
  assert.throws(()=>createTransferFragment(a,b,{...vals,price:2}));
  assert.throws(()=>createTransferFragment(a,"stair-calculator",vals));
  assert.equal(transferTargets("lumber-price-calculator").length,0);
});
