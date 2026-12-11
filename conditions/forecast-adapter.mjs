// BTE Conditions: read-only adapter for the existing normalized weather contract.
// No external provider, synthetic fallback, or inference of daylight or beach policy.
import {normalize} from '../directional-intelligence/wind-tide-plan.mjs';
import {windAtBeach,BEACHES} from '../directional-intelligence/geometry.mjs';
import {utcHour,validPolicy,windows} from './rider-outlook.mjs';

export function buildOutlook({beachId,startAt,records,daylightByHour,directionPolicy,policy}={}){
 const start=utcHour(startAt);
 if(!Object.hasOwn(BEACHES,beachId)||!Number.isFinite(start)||!Array.isArray(records)||!validPolicy(policy)||!daylightByHour||typeof directionPolicy!=='function')throw new TypeError('Explicit beach, UTC start, forecast, daylight, direction policy and thresholds required');
 const byHour=new Map();
 for(const item of records){
  if(item?.beachId!==beachId||item.kind!=='forecast')continue;
  const t=utcHour(item.validAt);
  if(!Number.isFinite(t)||t<start||t>=start+72*3600000)continue;
  const list=byHour.get(t)||[];list.push(item);byHour.set(t,list);
 }
 const rows=Array.from({length:72},(_,i)=>{
  const t=start+i*3600000,at=new Date(t).toISOString(),list=byHour.get(t)||[];
  const daylight=Object.hasOwn(daylightByHour,at)&&typeof daylightByHour[at]==='boolean'?daylightByHour[at]:null;
  const empty=status=>({at,status,wind:null,gust:null,from:null,geo:null,accepted:null,daylight,source:null});
  if(list.length!==1)return empty(list.length?'ambiguous':'missing');
  const n=normalize(list[0]);if(!n)return empty('invalid');
  const geo=windAtBeach(beachId,n.windFrom),decision=directionPolicy(geo);
  // Offshore component never qualifies; unknown policy remains unknown.
  const accepted=geo.offshoreComponent?false:typeof decision==='boolean'?decision:null;
  return {at,status:n.gustMph===null?'partial':n.gustMph<n.windMph?'inconsistent':'ready',wind:n.windMph,gust:n.gustMph,from:n.windFrom,geo,accepted,daylight,source:n};
 });
 return {beachId,startAt:new Date(start).toISOString(),rows,windows:windows(rows,policy)};
}
