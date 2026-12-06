// Portable, local-only input snapshots for one calculator. File data contains
// numeric form inputs and display choices, never site measurements, human
// inspections, structural approvals or purchasing authorization.
import {createMeasurementFragment,parseMeasurementFragment} from "./measurement-links.mjs";

const FORMAT="woodworking-measurements-v1";
const MAX_CHARS=12000;
const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FIELDS=["format","calculator","unit","fraction","currency","inputs"];
const isRecord=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const hasExactKeys=(obj,keys)=>isRecord(obj)&&
  Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));

export function buildMeasurementFile({slug,unit,fraction,currency=null,fields}){
  if(typeof slug!=="string"||!SLUG.test(slug))throw Error("Invalid calculator identity.");
  const fragment=createMeasurementFragment({unit,fraction,currency,fields});
  const doc={
    format:FORMAT,calculator:slug,unit,fraction:String(fraction),currency,
    inputs:fields.map(f=>({key:f.key,value:String(f.value).trim()}))
  };
  // Validate identical data by the existing link codec. A JSON backup and a
  // shared link must never implement two competing numeric validation rules.
  if(!fragment.startsWith("#measure="))throw Error("Invalid measurement snapshot.");
  const serialized=JSON.stringify(doc,null,2)+"\n";
  if(serialized.length>MAX_CHARS)throw Error("Measurement file exceeds size limit.");
  return serialized;
}

export function parseMeasurementFile(content,{slug,fields,allowedCurrencies=[]}){
  if(typeof content!=="string"||content.length>MAX_CHARS)
    throw Error("Measurement file is too large or unreadable.");
  let doc;
  try{doc=JSON.parse(content.replace(/^\uFEFF/,""));}
  catch{throw Error("Measurement file is not valid JSON.");}
  if(!hasExactKeys(doc,FIELDS)||doc.format!==FORMAT)
    throw Error("Unsupported or altered measurement file.");
  if(doc.calculator!==slug||typeof slug!=="string"||!SLUG.test(slug))
    throw Error("Measurement file is for a different calculator.");
  if(!Array.isArray(fields)||!Array.isArray(doc.inputs)||
    doc.inputs.length!==fields.length||
    doc.inputs.some(row=>!hasExactKeys(row,["key","value"])||
      typeof row.key!=="string"||typeof row.value!=="string"))
    throw Error("Measurement file input rows are missing or malformed.");
  const expected=new Set(fields.map(f=>f.key));
  const actual=new Set(doc.inputs.map(row=>row.key));
  if(expected.size!==fields.length||actual.size!==fields.length||
    [...actual].some(key=>!expected.has(key)))
    throw Error("Measurement file has missing, extra or duplicated input fields.");
  const values=new Map(doc.inputs.map(row=>[row.key,row.value]));
  if(typeof doc.unit!=="string"||typeof doc.fraction!=="string"||
    (doc.currency!==null&&typeof doc.currency!=="string"))
    throw Error("Measurement file contains invalid display settings.");
  const fragment=createMeasurementFragment({
    unit:doc.unit,fraction:doc.fraction,currency:doc.currency,
    fields:fields.map(f=>({key:f.key,value:values.get(f.key)}))
  });
  const snapshot=parseMeasurementFragment(fragment,fields,allowedCurrencies);
  if(!snapshot)throw Error("Measurement file cannot be decoded.");
  return snapshot;
}

// Explicitly saved, named browser-local project library. Each project has at
// most one complete measurement snapshot per existing calculator. No site
// inspections, material acceptance, or purchasing approvals are stored.
export const PROJECT_STORAGE_KEY="woodlayout-projects-v1";
const PROJECT_FORMAT="woodlayout-projects-v1";
const PROJECT_MAX_CHARS=1000000;
const PROJECT_SLUGS=new Set(["stud-calculator","framing-calculator","deck-board-calculator","baluster-spacing-calculator","rafter-calculator","crown-molding-calculator","soffit-calculator","kerf-bending-calculator","wainscoting-calculator","stair-calculator","rise-run-calculator","deck-material-calculator","segmented-bowl-calculator","roof-pitch-calculator","equal-spacing-calculator","hip-rafter-calculator","hip-roof-calculator","wall-stud-calculator","shelf-spacing-calculator","gable-roof-calculator","square-layout-calculator","diagonal-brace-calculator","hole-spacing-calculator","stair-stringer-calculator","roof-sheathing-calculator","fence-post-calculator","spiral-staircase-calculator","gambrel-roof-calculator","lumber-price-calculator","fence-picket-calculator","stave-calculator"]);
const nameOf=raw=>{
  const name=String(raw).trim();
  if(!name||name.length>60||/[\x00-\x1f\x7f]/.test(name))throw Error("Enter a project name (1–60 characters).");
  return name;
};
const validateProjectFile=(slug,content)=>{
  if(!PROJECT_SLUGS.has(slug)||typeof content!=="string"||content.length>MAX_CHARS)
    throw Error("Invalid project calculator or measurement file.");
  const doc=JSON.parse(content);
  if(!hasExactKeys(doc,FIELDS)||doc.format!==FORMAT||doc.calculator!==slug||
    !Array.isArray(doc.inputs)||doc.inputs.some(f=>!hasExactKeys(f,["key","value"])||
    typeof f.key!=="string"||typeof f.value!=="string")||
    typeof doc.unit!=="string"||typeof doc.fraction!=="string"||
    (doc.currency!==null&&typeof doc.currency!=="string"))
    throw Error("Invalid project measurement format.");
  createMeasurementFragment({unit:doc.unit,fraction:doc.fraction,currency:doc.currency,fields:doc.inputs});
};
export function parseProjectLibrary(raw){
  if(raw===null||raw==="")return {format:PROJECT_FORMAT,projects:[]};
  if(typeof raw!=="string"||raw.length>PROJECT_MAX_CHARS)throw Error("Project library is too large.");
  const library=JSON.parse(raw.replace(/^\uFEFF/,""));
  if(!hasExactKeys(library,["format","projects"])||library.format!==PROJECT_FORMAT||
    !Array.isArray(library.projects)||library.projects.length>20)
    throw Error("Invalid project library (maximum 20 projects).");
  const names=new Set();
  for(const project of library.projects){
    if(!hasExactKeys(project,["name","snapshots"])||typeof project.name!=="string"||
      nameOf(project.name)!==project.name||names.has(project.name)||
      !Array.isArray(project.snapshots)||project.snapshots.length>31)
      throw Error("Invalid or duplicated project.");
    names.add(project.name);
    const routes=new Set();
    for(const row of project.snapshots){
      if(!hasExactKeys(row,["slug","content"])||routes.has(row.slug))
        throw Error("Duplicate or invalid project calculator.");
      validateProjectFile(row.slug,row.content);
      routes.add(row.slug);
    }
  }
  return library;
}
export function projectSnapshot(library,name,slug){
  return library.projects.find(p=>p.name===name)?.snapshots.find(r=>r.slug===slug)?.content??null;
}
export function saveProjectSnapshot(library,rawName,slug,content){
  const name=nameOf(rawName);
  validateProjectFile(slug,content);
  const next=parseProjectLibrary(JSON.stringify(library));
  let project=next.projects.find(p=>p.name===name);
  if(!project){
    if(next.projects.length>=20)throw Error("Maximum 20 projects. Export or remove an existing project first.");
    project={name,snapshots:[]};next.projects.push(project);
  }
  project.snapshots=project.snapshots.filter(r=>r.slug!==slug);
  project.snapshots.push({slug,content});
  return parseProjectLibrary(JSON.stringify(next));
}
export function removeProjectSnapshot(library,rawName,slug){
  const name=nameOf(rawName),next=parseProjectLibrary(JSON.stringify(library));
  const project=next.projects.find(p=>p.name===name);
  if(project)project.snapshots=project.snapshots.filter(r=>r.slug!==slug);
  next.projects=next.projects.filter(p=>p.snapshots.length);
  return next;
}

// Only dimensions with equivalent named datums are passed between tools.
// Values are canonical decimal inches for length fields, not rounded labels.
// Never transfer structure/safety declarations, supplier pricing or inferred
// stock / support dimensions. The receiving user must explicitly apply.
const PAIRS=[
  ["deck-board-calculator","deck-material-calculator",["width","length","board","gap","stock"]],
  ["stair-calculator","stair-stringer-calculator",["rise","tread"]],
  ["gable-roof-calculator","hip-roof-calculator",["pitch"]],
  ["rafter-calculator","soffit-calculator",["pitch"]],
  ["rafter-calculator","gable-roof-calculator",["pitch"]]
];
export function transferTargets(source){
  return PAIRS.filter(([a,b])=>a===source||b===source)
    .map(([a,b,keys])=>({target:a===source?b:a,keys:[...keys]}));
}
const transferKeys=(source,target)=>transferTargets(source).find(t=>t.target===target)?.keys;
const transferPrefix="#transfer=";
const transferNumeric=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
export function createTransferFragment(source,target,values){
  const keys=transferKeys(source,target);
  if(!keys||!isRecord(values)||Object.keys(values).length!==keys.length||
    keys.some(k=>!Object.hasOwn(values,k)||typeof values[k]!=="number"||!Number.isFinite(values[k])))
    throw Error("Unsupported or incomplete transfer.");
  const params=new URLSearchParams([["v","1"],["s",source],["t",target]]);
  for(const key of keys)params.set("f."+key,String(values[key]));
  return transferPrefix+params.toString();
}
export function parseTransferFragment(fragment,target){
  if(typeof fragment!=="string"||!fragment.startsWith(transferPrefix))return null;
  if(fragment.length>1000)throw Error("Transfer is too large.");
  const params=new URLSearchParams(fragment.slice(transferPrefix.length));
  const source=params.get("s"),keys=transferKeys(source,target);
  if(!keys||params.get("t")!==target||params.get("v")!=="1")
    throw Error("Transfer is for a different or unsupported tool.");
  const expected=new Set(["v","s","t",...keys.map(k=>"f."+k)]);
  const actual=[...params.keys()];
  if(actual.length!==expected.size||new Set(actual).size!==expected.size||
    actual.some(k=>!expected.has(k)))throw Error("Incomplete or duplicated transfer fields.");
  const values={};
  for(const key of keys){
    const raw=params.get("f."+key);
    if(!raw||raw.length>40||!transferNumeric.test(raw)||!Number.isFinite(Number(raw)))
      throw Error("Invalid transferred measurement.");
    values[key]=Number(raw);
  }
  return {source,target,values};
}
