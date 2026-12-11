import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url='http://127.0.0.1:8765/conditions/';
  await page.goto(url+'?demo=1');await page.locator('#chart path').first().waitFor();
  assert.match(await page.locator('h1').innerText(),/What's the shout/);assert.match(await page.locator('.notice').innerText(),/fictional forecast/);
  const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('.graph').scrollWidth<=document.querySelector('.graph').clientWidth+1);
  for(const id of ['barassie','troon','ardeer']){
   await page.selectOption('#beach',id);assert.equal(await page.locator('#cards .card').count(),4);assert.equal(await page.locator('#days .card').count(),3);
   const buttons=page.locator('#tabs button');assert.equal(await buttons.count(),viewport.width===390?3:4);
   for(let j=0;j<await buttons.count();j++){
    await buttons.nth(j).click();await page.locator('#hour').evaluate(e=>{e.value=e.max;e.dispatchEvent(new Event('input',{bubbles:true}));});
    const detail=await page.locator('#detail').innerText();assert.match(detail,/mph/);assert.doesNotMatch(detail,/NaN|undefined/);assert.ok(await noOverflow());
   }
  }
  await page.selectOption('#beach','barassie');await page.locator('#tabs button').nth(viewport.width===390?1:0).click();await page.screenshot({path:'conditions-'+viewport.width+'.png',fullPage:true});
  const fixture={spot:'Barassie',freshnessVerified:false,live:false,data:{spot:'Barassie',source:{provider:'fixture',modelRunDate:null},hourly:Array.from({length:73},(_,i)=>({timeUtc:new Date(Date.parse('2026-12-11T09:00:00Z')+i*3600000).toISOString(),speedKt:20,gustKt:i===30?null:25,directionDeg:270}))}};
  await page.route('https://andyvidler.com/api/index.php?**',async route=>route.fulfill({json:fixture,headers:{'access-control-allow-origin':'*'}}));
  await page.goto(url);await page.getByRole('button',{name:'Get the forecast'}).click();await page.locator('#results').waitFor({state:'visible'});
  assert.match(await page.locator('#status').innerText(),/Freshness not verified/);assert.match(await page.locator('#status').innerText(),/Riding recommendations are off/);
  assert.match(await page.locator('#detail').innerText(),/23.0 mph/);
  assert.equal(await page.locator('#tabs button').count(),viewport.width===390?4:5);
  if(viewport.width===390)await page.locator('#tabs button').nth(1).click();
  await page.locator('#hour').evaluate(e=>{e.value='30';e.dispatchEvent(new Event('input',{bubbles:true}));});assert.match(await page.locator('#detail').innerText(),/gusts not available/);assert.ok(await noOverflow());
  await page.screenshot({path:'conditions-live-'+viewport.width+'.png',fullPage:true});
  await page.selectOption('#beach','troon');await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('No forecast available'));assert.equal(await page.locator('#results').isVisible(),false);
  assert.equal(errors.length,0,errors.join('; '));console.log('Browser smoke PASS '+viewport.width);await page.close();
 }
}finally{await browser.close();}
