import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/conditions/');await page.locator('#chart path').first().waitFor();
  assert.match(await page.locator('h1').innerText(),/What's the shout/);
  assert.match(await page.locator('.notice').innerText(),/fictional forecast/);
  for(const id of ['barassie','troon','ardeer']){
   await page.selectOption('#beach',id);
   assert.equal(await page.locator('#cards .card').count(),4);
   assert.equal(await page.locator('#days .card').count(),3);
   for(const hour of [0,12,36,71]){
    await page.locator('#hour').evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},hour);
    const detail=await page.locator('#detail').innerText();assert.match(detail,/mph, gusting/);assert.doesNotMatch(detail,/NaN|undefined/);
   }
  }
  assert.equal(errors.length,0,errors.join('; '));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page must not horizontally overflow');
  await page.screenshot({path:'conditions-'+viewport.width+'.png',fullPage:true});
  const fixture={spot:'Barassie',freshnessVerified:false,live:false,data:{spot:'Barassie',source:{provider:'fixture',modelRunDate:null},hourly:Array.from({length:73},(_,i)=>({timeUtc:new Date(Date.parse('2026-12-11T09:00:00Z')+i*3600000).toISOString(),speedKt:20,gustKt:i===30?null:25,directionDeg:270}))}};
  await page.route('https://andyvidler.com/api/index.php?**',async route=>route.fulfill({json:fixture,headers:{'access-control-allow-origin':'*'}}));
  await page.goto('http://127.0.0.1:8765/conditions/forecast.html');
  await page.getByRole('button',{name:'Get the forecast'}).click();
  await page.locator('#results').waitFor({state:'visible'});
  assert.match(await page.locator('#status').innerText(),/Freshness not verified/);
  assert.match(await page.locator('#status').innerText(),/Riding recommendations are off/);
  assert.match(await page.locator('#detail').innerText(),/23.0 mph/);
  await page.locator('#hour').evaluate(e=>{e.value='30';e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.match(await page.locator('#detail').innerText(),/gusts not available/);
  assert.equal(errors.length,0,errors.join('; '));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:'conditions-live-'+viewport.width+'.png',fullPage:true});
  await page.selectOption('#beach','troon');await page.getByRole('button',{name:'Get the forecast'}).click();
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('No forecast available'));
  assert.equal(await page.locator('#results').isVisible(),false);
  console.log('Browser smoke PASS '+viewport.width);await page.close();
 }
}finally{await browser.close();}
