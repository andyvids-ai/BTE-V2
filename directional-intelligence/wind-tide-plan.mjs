// BTE 2.0 read-only weather/plan boundary. Normalized contract, not an existing Classic API schema.
// A single selected snapshot supplies both map and weather panel. No network calls, fallback or fabricated weather.
const beachIds=["barassie","troon","ardeer"];
function utc(s){if(typeof s!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(s))return null;const t=Date.parse(s);if(!Number.isFinite(t))return null;const canonical=new Date(t).toISOString();const normalized=s.replace(/(?:\.(\d{1,3}))?Z$/,(_,d)=>"."+String(d||"").padEnd(3,"0")+"Z");return canonical===normalized?t:null;}

function normalize(s){
 if(!s||!beachIds.includes(s.beachId)||utc(s.validAt)===null)return null;
 if(!["forecast","observation"].includes(s.kind)||typeof s.source!=="string"||!s.source.trim()||typeof s.sourceLocation!=="string"||!s.sourceLocation.trim())return null;
 if(typeof s.windFrom!=="number"||!Number.isFinite(s.windFrom)||s.windFrom<0||s.windFrom>=360||typeof s.windMph!=="number"||!Number.isFinite(s.windMph)||s.windMph<0)return null;
 if(s.gustMph!=null&&(typeof s.gustMph!=="number"||!Number.isFinite(s.gustMph)||s.gustMph<0))return null;
 if(s.kind==="forecast"&&(utc(s.issuedAt)===null||utc(s.issuedAt)>utc(s.validAt)))return null;
 if(s.kind==="observation"&&(!["direct","nearby-reference"].includes(s.spatialRole)||utc(s.observedAt)===null||utc(s.observedAt)!==utc(s.validAt)))return null;
 if(s.kind==="forecast"&&s.spatialRole!=="model")return null;
 return Object.freeze({beachId:s.beachId,kind:s.kind,source:s.source.trim(),sourceLocation:s.sourceLocation.trim(),spatialRole:s.spatialRole,validAt:new Date(utc(s.validAt)).toISOString(),issuedAt:s.kind==="forecast"?new Date(utc(s.issuedAt)).toISOString():null,observedAt:s.kind==="observation"?new Date(utc(s.observedAt)).toISOString():null,windFrom:s.windFrom,windMph:s.windMph,gustMph:s.gustMph??null});
}

function selectPlan(selection,records){
 if(!selection||!beachIds.includes(selection.beachId)||utc(selection.validAt)===null||!["observation","forecast"].includes(selection.kind)||!Array.isArray(records))return {status:"invalid-selection",snapshot:null};
 const candidates=records.filter(r=>r&&r.beachId===selection.beachId&&r.kind===selection.kind&&utc(r.validAt)===utc(selection.validAt));
 if(candidates.length===0)return {status:"missing",snapshot:null};
 if(candidates.length!==1)return {status:"ambiguous",snapshot:null};
 const snapshot=normalize(candidates[0]);if(!snapshot)return {status:"invalid-record",snapshot:null};
 return {status:"ready",snapshot,ukTime:new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",dateStyle:"medium",timeStyle:"short"}).format(new Date(snapshot.validAt)),flowTo:(snapshot.windFrom+180)%360};
}

function selfTest(){
 const r={beachId:"troon",kind:"forecast",source:"fixture model",sourceLocation:"Troon",spatialRole:"model",validAt:"2026-12-10T12:00:00Z",issuedAt:"2026-12-10T06:00:00Z",windFrom:231,windMph:25,gustMph:32};
 const s={beachId:r.beachId,kind:r.kind,validAt:r.validAt};let n=0;
 const ck=(ok,label)=>{if(!ok)throw Error(label);n++};
 let a=selectPlan(s,[r]);ck(a.status==="ready"&&a.flowTo===51&&a.snapshot.windFrom===231,"exact direction");
 ck(a.snapshot.windMph===25&&a.snapshot.gustMph===32,"mph retained");
 ck(Object.isFrozen(a.snapshot),"immutable snapshot");
 ck(selectPlan(s,[{...r,beachId:"barassie"}]).status==="missing","other beach");
 ck(selectPlan(s,[{...r,validAt:"2026-12-10T13:00:00Z"}]).status==="missing","other hour");
 ck(selectPlan(s,[{...r,kind:"observation"}]).status==="missing","no kind fallback");
 ck(selectPlan(s,[r,r]).status==="ambiguous","duplicate snapshot");
 ck(selectPlan(s,[{...r,issuedAt:"2026-12-11T00:00:00Z"}]).status==="invalid-record","future issue");
 ck(selectPlan(s,[{...r,windFrom:360}]).status==="invalid-record","invalid bearing");
 ck(selectPlan(s,[{...r,windMph:-1}]).status==="invalid-record","invalid speed");
 ck(selectPlan(s,[{...r,gustMph:null}]).snapshot.gustMph===null,"missing gust");
 ck(selectPlan(s,[{...r,sourceLocation:""}]).status==="invalid-record","source missing");
 ck(selectPlan(s,[{...r,spatialRole:"direct"}]).status==="invalid-record","forecast not observation");
 const o={...r,kind:"observation",source:"fixture station",sourceLocation:"Barassie",spatialRole:"nearby-reference",observedAt:r.validAt};
 ck(selectPlan({...s,kind:"observation"},[o]).snapshot.spatialRole==="nearby-reference","proxy provenance");
 ck(selectPlan({...s,kind:"observation"},[{...o,observedAt:"2026-12-10T11:50:00Z"}]).status==="invalid-record","observation time mismatch");
 ck(utc("2026-02-30T12:00:00Z")===null,"invalid calendar date");
 ck(utc("2026-12-10T12:00:00+00:00")===null,"canonical UTC");
 ck(utc("2026-12-10T12:00:00.1Z")!==null,"fraction");
 const d1={...r,validAt:"2026-10-25T00:30:00Z",issuedAt:"2026-10-24T18:00:00Z"},d2={...d1,validAt:"2026-10-25T01:30:00Z"};
 ck(selectPlan({...s,validAt:d1.validAt},[d1,d2]).snapshot.validAt!==selectPlan({...s,validAt:d2.validAt},[d1,d2]).snapshot.validAt,"DST repeated local hour distinct");
 ck(selectPlan({...s,validAt:"2026-12-10T12:00"},[r]).status==="invalid-selection","timezone missing");
 ck(selectPlan(s,[]).status==="missing","no invented weather");
 return n;
}
export {normalize,selectPlan,selfTest};
