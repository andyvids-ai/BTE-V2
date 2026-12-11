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
  console.log('Browser smoke PASS '+viewport.width);await page.close();
 }
}finally{await browser.close();}
