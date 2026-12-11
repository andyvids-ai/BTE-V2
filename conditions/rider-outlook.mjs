// BTE 2.0 Conditions R1. Explicit caller-supplied policy; eligibility is not a safety guarantee.
function band(v){return !Number.isFinite(v)||v<0?null:v>=36?"Ecstatic":v>=29?"Excited":v>=19?"Happy":v>=13?"Hopeful":v>=9?"Foiling":"Waiting";}

function validPolicy(p){return !!p&&[p.minWind,p.maxWind,p.maxSpread,p.gustFlag].every(v=>Number.isFinite(v)&&v>=0)&&p.minWind<=p.maxWind&&p.gustFlag>0&&Number.isInteger(p.hours)&&p.hours>=1;}
function utcHour(s){if(typeof s!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:00:00(?:\.000)?Z$/.test(s))return NaN;const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString()===s.replace(/(?:\.000)?Z$/,".000Z")?t:NaN;}
function assessHour(h,p){
 if(!h||!validPolicy(p)||!Number.isFinite(h.wind)||h.wind<0||!Number.isFinite(h.gust)||h.gust<h.wind||typeof h.daylight!=="boolean"||typeof h.accepted!=="boolean")return {ready:false,why:["Missing or inconsistent conditions"]};
 const why=[];if(!h.daylight)why.push("Outside daylight");if(!h.accepted)why.push("Wind from the wrong direction for this plan");if(h.wind<p.minWind)why.push("Not enough grunt");if(h.wind>p.maxWind)why.push("Above the selected wind range");if(h.gust>=p.gustFlag||h.gust-h.wind>p.maxSpread)why.push("Big gusts or a wide gust spread");
 return {ready:why.length===0,why};
}

function windows(rows,p){
 if(!Array.isArray(rows)||!validPolicy(p))throw Error("Explicit window duration required");
 const out=[];let run=null,prev=null;
 for(const h of rows){const t=utcHour(h?.at);if(!Number.isFinite(t)|| (prev!==null&&t<=prev))throw Error("Forecast timestamps must be valid and increasing");
 if(run&&t!==prev+3600000){if(run.count>=p.hours)out.push(run);run=null;}
 if(assessHour(h,p).ready){if(!run)run={start:t,end:t+3600000,count:1};else{run.end=t+3600000;run.count++;}}
 else if(run){if(run.count>=p.hours)out.push(run);run=null;}prev=t;}
 if(run&&run.count>=p.hours)out.push(run);return out;
}
export {band,assessHour,windows,validPolicy,utcHour};
