import {parseClassicForecast} from './classic-forecast.mjs';
// Read-only diagnostics; never log response bodies, credentials, or personal data.
const spots=['Barassie','Troon South Beach','Ardeer'];
for(const [i,spot] of spots.entries()){
 try{
  const u=new URL('https://andyvidler.com/api/index.php');u.searchParams.set('action','forecast');u.searchParams.set('spot',spot);
  const r=await fetch(u,{signal:AbortSignal.timeout(12000),redirect:'error',headers:{Accept:'application/json'}});
  if(!r.ok){console.log(JSON.stringify({spot,http:r.status}));continue;}
  const j=await r.json(),d=j?.data,h=d?.hourly;
  const keys=x=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).filter(k=>/^[a-zA-Z][a-zA-Z0-9_ -]{0,50}$/.test(k)).sort():[];
  const shape=x=>Object.fromEntries(keys(x).map(k=>[k,x[k]===null?'null':Array.isArray(x[k])?'array':typeof x[k]]));
  console.log(JSON.stringify({spot,http:r.status,root:shape(j),data:shape(d),source:shape(d?.source),sourceStatus:shape(d?.sourceStatus),wind:shape(d?.wind),selected:shape(d?.selected),freshnessVerified:j?.freshnessVerified===true,live:j?.live===true,hours:Array.isArray(h)?h.length:null,firstHour:shape(h?.[0]),lastHour:shape(h?.at(-1)),firstTime:typeof h?.[0]?.timeUtc==='string'&&Number.isFinite(Date.parse(h[0].timeUtc))?new Date(h[0].timeUtc).toISOString():null,lastTime:typeof h?.at(-1)?.timeUtc==='string'&&Number.isFinite(Date.parse(h.at(-1).timeUtc))?new Date(h.at(-1).timeUtc).toISOString():null}));
  try{const a=parseClassicForecast(j,['barassie','troon','ardeer'][i]);console.log(JSON.stringify({spot,adapter:'PASS',hours:a.rows.length,recommendationsEnabled:a.recommendationsEnabled}));}catch(e){console.log(JSON.stringify({spot,adapter:'HOLD',reason:e.message,reportedSpot:typeof j?.spot==='string'?j.spot.slice(0,80):null,reportedDataSpot:typeof d?.spot==='string'?d.spot.slice(0,80):null}));}
 }catch(e){console.log(JSON.stringify({spot,error:e.name}));}
}
