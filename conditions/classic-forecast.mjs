// Classic public forecast -> display-only V2 contract. No writes or invented provenance.
const spots=Object.freeze({barassie:'Barassie',troon:'Troon South Beach',ardeer:'Ardeer'});
const mph=v=>v===null||typeof v!=='number'||!Number.isFinite(v)||v<0?null:v*1.1507794480235425;
function instant(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:00:00(?:\.000)?(?:Z|\+00:00)$/.test(s))return null;
 const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString()===s.replace(/(?:\.000)?(?:Z|\+00:00)$/,' .000Z').replace(' ','')?t:null;
}
export function parseClassicForecast(payload,beachId){
 if(!Object.hasOwn(spots,beachId))throw new Error('Unknown beach');
 const d=payload?.data;
 const acceptedNames=beachId==='ardeer'?['Ardeer','Ardeer Beach']:[spots[beachId]];
 if(!acceptedNames.includes(payload?.spot)||!acceptedNames.includes(d?.spot)||!Array.isArray(d.hourly))throw new Error('Forecast spot or data mismatch');
 const byTime=new Map();
 for(const h of d.hourly){
  const t=instant(h?.timeUtc);if(t===null||byTime.has(t))throw new Error('Invalid or duplicate forecast timestamp');
  const from=typeof h.directionDeg==='number'&&Number.isFinite(h.directionDeg)&&h.directionDeg>=0&&h.directionDeg<360?h.directionDeg:null;
  const wind=mph(h.speedKt),gust=mph(h.gustKt);
  byTime.set(t,{at:new Date(t).toISOString(),wind,gust:gust!==null&&wind!==null&&gust<wind?null:gust,from});
 }
 const times=[...byTime.keys()].sort((a,b)=>a-b);
 if(times.length!==73||times[72]-times[0]!==72*3600000||times.some((t,i)=>i&&t-times[i-1]!==3600000))throw new Error('Incomplete 72-hour forecast');
 const provider=typeof d.source?.provider==='string'&&d.source.provider.trim()?d.source.provider.trim():null;
 const modelRunDate=typeof d.source?.modelRunDate==='string'&&Number.isFinite(Date.parse(d.source.modelRunDate))?d.source.modelRunDate:null;
 return {beachId,rows:times.map(t=>byTime.get(t)),provider,modelRunDate,retrievedAt:typeof payload.retrievedAt==='string'?payload.retrievedAt:null,freshnessVerified:payload.freshnessVerified===true,live:payload.live===true,recommendationsEnabled:false};
}
export async function fetchClassicForecast(beachId,{fetcher=fetch}={}){
 if(!Object.hasOwn(spots,beachId))throw new Error('Unknown beach');
 const url=new URL('https://andyvidler.com/api/index.php');url.searchParams.set('action','forecast');url.searchParams.set('spot',spots[beachId]);
 const r=await fetcher(url,{headers:{Accept:'application/json'},credentials:'omit',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw new Error('Forecast unavailable (HTTP '+r.status+')');
 return parseClassicForecast(await r.json(),beachId);
}
