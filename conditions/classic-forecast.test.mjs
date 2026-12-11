import test from 'node:test';
import assert from 'node:assert/strict';
import {parseClassicForecast,fetchClassicForecast} from './classic-forecast.mjs';
const start=Date.parse('2026-12-11T09:00:00Z');
const fixture=()=>({spot:'Barassie',freshnessVerified:false,live:false,data:{spot:'Barassie',source:{provider:'fixture',modelRunDate:null},hourly:Array.from({length:73},(_,i)=>({timeUtc:new Date(start+i*3600000).toISOString(),speedKt:20,gustKt:25,directionDeg:270}))}});
test('73 timestamps cover 72 hours and knots convert to mph',()=>{const a=parseClassicForecast(fixture(),'barassie');assert.equal(a.rows.length,73);assert.ok(Math.abs(a.rows[0].wind-23.01558896)<1e-7);assert.equal(a.rows[0].from,270);assert.equal(a.modelRunDate,null);assert.equal(a.recommendationsEnabled,false);});
test('missing data remains missing',()=>{const f=fixture();f.data.hourly[0].gustKt=null;f.data.hourly[0].speedKt=null;assert.equal(parseClassicForecast(f,'barassie').rows[0].wind,null);assert.equal(parseClassicForecast(f,'barassie').rows[0].gust,null);});
test('reject wrong spot',()=>assert.throws(()=>parseClassicForecast(fixture(),'troon')));
test('reject duplicate or short forecast',()=>{const f=fixture();f.data.hourly[0]=f.data.hourly[1];assert.throws(()=>parseClassicForecast(f,'barassie'));f.data.hourly.shift();assert.throws(()=>parseClassicForecast(f,'barassie'));});
test('canonical offset UTC timestamp accepted',()=>{const f=fixture();f.data.hourly[0].timeUtc='2026-12-11T09:00:00+00:00';assert.equal(parseClassicForecast(f,'barassie').rows[0].at,'2026-12-11T09:00:00.000Z');});
test('bad gust and direction not fabricated',()=>{const f=fixture();f.data.hourly[0].gustKt=5;f.data.hourly[0].directionDeg=360;const r=parseClassicForecast(f,'barassie').rows[0];assert.equal(r.gust,null);assert.equal(r.from,null);});
test('freshness alone cannot enable recommendations',()=>{const f=fixture();f.live=true;f.freshnessVerified=true;assert.equal(parseClassicForecast(f,'barassie').recommendationsEnabled,false);});
test('read only public request, no credentials',async()=>{const a=await fetchClassicForecast('barassie',{fetcher:async(u,o)=>{assert.equal(u.searchParams.get('action'),'forecast');assert.equal(u.searchParams.get('spot'),'Barassie');assert.equal(o.credentials,'omit');return {ok:true,json:async()=>fixture()};}});assert.equal(a.rows.length,73);});

test('verified Ardeer Beach alias only matches Ardeer',()=>{const f=fixture();f.spot=f.data.spot='Ardeer Beach';assert.equal(parseClassicForecast(f,'ardeer').beachId,'ardeer');assert.throws(()=>parseClassicForecast(f,'barassie'));});
