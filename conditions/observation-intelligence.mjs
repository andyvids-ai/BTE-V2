// Observation-led selection. No network calls; no station, licence, observation or forecast is fabricated.
// Station registry entries and source-specific quality flags require independent verification.
function selectObservation({beachId,asOf,stations,records,maxAgeMinutes}={}){
 const finite=(x)=>typeof x==="number"&&Number.isFinite(x);
 const instant=s=>{
   if(typeof s!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s))return null;
   const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString()===s.replace(/(?:\.000)?Z$/,m=>m==="Z"&&!s.includes(".")?".000Z":m)?t:null;
 };
 const bearing=x=>finite(x)&&x>=0&&x<360;
 const inSector=(x,s)=>s.start===s.end?false:s.start<s.end?x>=s.start&&x<s.end:x>=s.start||x<s.end;
 const missing=(status,reason)=>({status,reason,observation:null,recommendationsEnabled:false});
 const now=instant(asOf);
 if(typeof beachId!=="string"||!beachId||now===null||!Array.isArray(stations)||!Array.isArray(records)||!finite(maxAgeMinutes)||maxAgeMinutes<=0)return missing("invalid-input","Explicit UTC time, station register and freshness policy required");
 const relevant=stations.filter(s=>s&&s.beachId===beachId&&typeof s.id==="string"&&s.id);
 if(new Set(relevant.map(s=>s.id)).size!==relevant.length)return missing("invalid-registry","Duplicate station identity");
 const eligible=[];
 for(const s of relevant){
   if(s.verified!==true||typeof s.evidence!=="string"||!s.evidence.trim()||typeof s.source!=="string"||!s.source.trim()||!finite(s.distanceKm)||s.distanceKm<0||!finite(s.heightM)||s.heightM<=0||typeof s.exposure!=="string"||!s.exposure.trim()||!finite(s.maxAgeMinutes)||s.maxAgeMinutes<=0||!["direct","nearby-reference"].includes(s.spatialRole))continue;
   if(s.spatialRole==="nearby-reference"&&(!Array.isArray(s.validatedSectors)||!s.validatedSectors.length||!s.validatedSectors.every(q=>q&&bearing(q.start)&&bearing(q.end)&&q.start!==q.end)))continue;
   const entries=records.filter(r=>r&&r.stationId===s.id&&r.kind==="observation"&&instant(r.observedAt)!==null&&instant(r.observedAt)<=now).sort((a,b)=>instant(b.observedAt)-instant(a.observedAt));
   if(!entries.length)continue;
   const r=entries[0],t=instant(r.observedAt),ageMinutes=(now-t)/60000;
   if(entries.length>1&&instant(entries[1].observedAt)===t)continue;
   if(ageMinutes>Math.min(maxAgeMinutes,s.maxAgeMinutes)||r.quality!=="accepted"||r.source!==s.source||!bearing(r.windFrom)||!finite(r.windMph)||r.windMph<0)continue;
   if(r.gustMph!=null&&(!finite(r.gustMph)||r.gustMph<r.windMph))continue;
   if(s.spatialRole==="nearby-reference"&&!s.validatedSectors.some(q=>inSector(r.windFrom,q)))continue;
   eligible.push({stationId:s.id,beachId,kind:"observation",spatialRole:s.spatialRole,source:s.source,observedAt:new Date(t).toISOString(),ageMinutes,distanceKm:s.distanceKm,heightM:s.heightM,exposure:s.exposure,evidence:s.evidence,windFrom:r.windFrom,windMph:r.windMph,gustMph:r.gustMph??null,calibration:"none",isBeachMeasurement:s.spatialRole==="direct"});
 }
 eligible.sort((a,b)=>(a.spatialRole==="direct"?0:1)-(b.spatialRole==="direct"?0:1)||a.ageMinutes-b.ageMinutes||a.distanceKm-b.distanceKm||(a.stationId<b.stationId?-1:a.stationId>b.stationId?1:0));
 if(!eligible.length)return missing("missing","No eligible current observation; forecasts remain a separate data product");
 return {status:"ready",reason:eligible[0].isBeachMeasurement?"Verified direct station":"Verified nearby reference for this wind sector; not a beach measurement",observation:Object.freeze(eligible[0]),recommendationsEnabled:false};
}
export {selectObservation};
