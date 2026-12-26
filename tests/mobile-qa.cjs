// Run against a local preview: node tests/mobile-qa.cjs http://127.0.0.1:4173/
// Requires Playwright and Chromium (CHROMIUM_PATH can select a local binary).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2] || 'http://127.0.0.1:4173/';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Local QA only');
(async()=>{
 const {catalog,readProfile}=await import('../dist/armory.mjs');
 const owned=Object.keys(catalog).filter(id=>id!=='karl');
 const profile=readProfile({owned,copies:Object.fromEntries(owned.map(id=>[id,2])),lastClass:'knight',gold:1000000,scrap:5000,forgeXp:150});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try {
 for(const [width,height,textSize,rate] of [[320,568,16,1],[390,844,22,1],[430,932,16,4]]) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:width===390?'reduce':'no-preference',isMobile:true,hasTouch:true});
  const session=await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate',{rate});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({profile,textSize})=>{
   localStorage.setItem('hollow-dice-auto-v1',JSON.stringify({camp:true,profile}));
   localStorage.setItem('hollow-dice-boss-intro-v1','1');
   localStorage.setItem('hollow-dice-druid-intro-v1','1');
   localStorage.setItem('hollow-dice-nathan-intro-v1','1');
   document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize=textSize+'px');
  },{profile,textSize});
  await page.goto(base);await page.locator('#camp-hub').waitFor();
  const check=async selector=>{
   const el=page.locator(selector);
   assert(await el.isVisible(),selector+' hidden');
   const b=await el.boundingBox();
   assert(b.x>=-1 && b.y>=-1 && b.x+b.width<=width+1 && b.y+b.height<=height+1,selector+' outside viewport '+JSON.stringify(b));
   assert(b.height>=43,selector+' tap target '+b.height);
  };
  const noOverflow=async selector=>{
   const [scroll,client]=await page.locator(selector).evaluate(el=>[el.scrollWidth,el.clientWidth]);
   assert(scroll<=client+2,selector+' horizontal overflow '+scroll+'/'+client);
  };
  await check('#camp-heroes button:nth-child(2)');await check('#descend');await noOverflow('#camp-content');
  await page.locator('#camp-heroes button:nth-child(2)').click();
  await check('#descend');
  const campMs=await page.evaluate(()=>{const t=performance.now();document.getElementById('visit-hero').click();return performance.now()-t});
  await check('#camp-back');await noOverflow('#camp-content');
  assert.equal(await page.locator('#stock button').count(),30);
  assert.equal(await page.locator('#stock').evaluate(el=>getComputedStyle(el).overflowY),'visible');
  await page.locator('#stock button').last().scrollIntoViewIfNeeded();
  const before=await page.locator('#camp-content').evaluate(el=>el.scrollTop);
  await page.locator('#stock button').last().click();
  await check('#item-detail-close');
  await page.locator('#item-detail-close').click();
  assert(Math.abs(await page.locator('#camp-content').evaluate(el=>el.scrollTop)-before)<=2);
  await page.locator('#pack-next').click();
  assert.match(await page.locator('#pack-count').innerText(),/^31/);
  await page.locator('#pack-prev').click();
  await page.locator('#filter-ring').click();
  const ring=page.locator('#stock button').first(); await ring.click();
  await page.locator('#compare button').filter({hasText:/^Equip$/}).click();
  assert.match(await page.locator('#compare').innerText(),/Equipped/);
  await page.locator('#item-detail-close').click();
  await check('#camp-back');await page.locator('#camp-back').click();
  await page.locator('#visit-smith').click();await page.locator('#enhance-gear').click();await page.locator('#stock button').first().click();
  const enhance=page.locator('#compare button').filter({hasText:/^Enhance ·/});await enhance.click();
  assert.match(await page.locator('#forge-result').innerText(),/\+1/);
  await page.locator('#item-detail-close').click();await page.locator('#salvage-gear').click();await page.locator('#stock button').first().click();await page.locator('#compare button').filter({hasText:/Salvage extra/}).click();
  await page.locator('#confirm-salvage').click();await page.locator('#item-detail-close').click();
  await check('#camp-back');await page.locator('#camp-back').click();
  await page.locator('#visit-kennel').click();
  await page.locator('#pets button').filter({hasText:'Hummer'}).click();
  assert.equal(await page.locator('#pets button').filter({hasText:'Hummer'}).getAttribute('aria-pressed'),'true');
  await check('#camp-back');await page.locator('#camp-back').click();
  await page.locator('#descend').click();await check('#route-start');await page.locator('#route-start').click();
  const frames=await page.evaluate(()=>new Promise(resolve=>{
   const intervals=[];let last;
   function sample(t){if(last!==undefined) intervals.push(t-last);last=t;if(intervals.length<120) requestAnimationFrame(sample);else resolve(intervals)}
   requestAnimationFrame(sample);
  }));
  const ordered=frames.sort((a,b)=>a-b);
  await page.locator('#gear').click();
  await page.locator('#pack-preview summary').click();await check('#equipment .dialog-actions button');
  await noOverflow('#equipment');
  await page.locator('#equipment .dialog-actions button').click();
  await page.locator('#menu-button').click();await check('#menu-close');
  await page.screenshot({path:'/tmp/hollow-mobile-'+width+'.png'});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,height,textSize,rate,inventory:owned.length,heroRenderMs:Math.round(campMs*10)/10,frameMedian:ordered[60],frameP95:ordered[114],over33ms:frames.filter(t=>t>33.4).length,checks:'passed'}));
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
