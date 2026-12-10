// BTE 2.0 directional reference module R1. Standalone; no production integration.
// Bearings are true-north clockwise; wind FROM, movement TO. Shore vector x right/y toward land, facing sea.
const BEACHES=Object.freeze(Object.fromEntries(Object.entries({"barassie":{"name":"Barassie","onshoreFrom":270},"troon":{"name":"Troon South Beach","onshoreFrom":247.5},"ardeer":{"name":"Ardeer","onshoreFrom":225}}).map(([k,v])=>[k,Object.freeze(v)])));
function bearing(value){if(typeof value!=="number"||!Number.isFinite(value))throw new TypeError("Bearing must be a finite number");return ((value%360)+360)%360;}

function signedAngle(value,reference){return bearing(bearing(value)-bearing(reference)+180)-180;}

function windAtBeach(beachId,windFrom){
 if(!Object.hasOwn(BEACHES,beachId))throw new RangeError("Unknown beach");
 const beach=BEACHES[beachId], from=bearing(windFrom), offset=signedAngle(from,beach.onshoreFrom), magnitude=Math.abs(offset);
 const side=offset===0||magnitude===180?null:offset<0?"left":"right";
 const sector=magnitude===0?"onshore":magnitude<90?"cross-onshore":magnitude===90?"cross-shore":magnitude<180?"cross-offshore":"offshore";
 return {beachId,windFrom:from,flowTo:bearing(from+180),onshoreFrom:beach.onshoreFrom,offset,side,sector,offshoreComponent:magnitude>90,geometryProvenance:"owner-approved working reference; not surveyed"};
}

function shoreVector(beachId,headingTo){const wind=windAtBeach(beachId,bearing(headingTo+180));const r=wind.offset*Math.PI/180;const clean=n=>Math.abs(n)<1e-12?0:n;return {x:clean(-Math.sin(r)),y:clean(Math.cos(r))};}

function sessionHeadings(beachId,headings={}){
 if(!Object.hasOwn(BEACHES,beachId))throw new RangeError("Unknown beach");
 const result={};
 for(const phase of ["approach","carve","boost","flightDisplacement","landingBoard"]){
  const item=headings[phase];
  if(item==null){result[phase]=null;continue;}
  if(!["measured","estimated","rider-reported"].includes(item.provenance))throw new TypeError("Explicit heading provenance required");
  const headingTo=bearing(item.headingTo);
  result[phase]={headingTo,provenance:item.provenance,shoreVector:shoreVector(beachId,headingTo)};
 }
 return result;
}

function selfTest(){
 let passed=0;const check=(condition,label)=>{if(!condition)throw new Error("FAIL "+label);passed++;};
 const expected={barassie:[90,112.5,135,157.5,-180,-157.5,-135,-112.5,-90,-67.5,-45,-22.5,0,22.5,45,67.5],troon:[112.5,135,157.5,-180,-157.5,-135,-112.5,-90,-67.5,-45,-22.5,0,22.5,45,67.5,90],ardeer:[135,157.5,-180,-157.5,-135,-112.5,-90,-67.5,-45,-22.5,0,22.5,45,67.5,90,112.5]};
 for(const [id,angles] of Object.entries(expected)) for(let i=0;i<16;i++){
  const w=windAtBeach(id,i*22.5), e=angles[i], a=Math.abs(e);
  const sector=a===0?"onshore":a===90?"cross-shore":a===180?"offshore":a<90?"cross-onshore":"cross-offshore";
  const v=shoreVector(id,w.flowTo);
  check(w.offset===e&&w.sector===sector&&w.side===(a===0||a===180?null:e<0?"left":"right")&&w.offshoreComponent===(a>90)&&w.flowTo===(i*22.5+180)%360&&Math.abs(Math.hypot(v.x,v.y)-1)<1e-12&&(e===0?v.x===0&&v.y===1:a===90?v.y===0&&Math.sign(v.x)===-Math.sign(e):a===180?v.x===0&&v.y===-1:Math.sign(v.x)===-Math.sign(e)&&Math.sign(v.y)===(a<90?1:-1)),id+" compass "+i);
 }
 check(windAtBeach("barassie",360).offset===90,"360 wrap");
 check(windAtBeach("barassie",-90).offset===0,"negative wrap");
 check(windAtBeach("troon",225).offset===-22.5,"Troon SW");
 check(windAtBeach("ardeer",135).offset===-90,"Ardeer SE");
 check(windAtBeach("barassie",180).offset===-90,"Barassie S");
 check(windAtBeach("barassie",179.99).offshoreComponent,"boundary offshore");
 check(!windAtBeach("barassie",180.01).offshoreComponent,"boundary onshore");
 check(Object.values(sessionHeadings("troon")).every(v=>v===null),"unknown phases stay unknown");
 const h=sessionHeadings("troon",{approach:{headingTo:90,provenance:"measured"},landingBoard:{headingTo:45,provenance:"estimated"}});
 check(h.approach.headingTo===90&&h.landingBoard.headingTo===45&&h.boost===null&&h.landingBoard.provenance==="estimated","independent phases");
 for(const bad of [NaN,Infinity,null,"225"]){let failed=false;try{windAtBeach("troon",bad)}catch{failed=true}check(failed,"invalid bearing");}
 let failed=false;try{windAtBeach("unknown",0)}catch{failed=true}check(failed,"unknown beach");
 failed=false;try{sessionHeadings("troon",{boost:{headingTo:45}})}catch{failed=true}check(failed,"missing provenance");
 return passed;
}

export { BEACHES, bearing, signedAngle, windAtBeach, shoreVector, sessionHeadings, selfTest };
