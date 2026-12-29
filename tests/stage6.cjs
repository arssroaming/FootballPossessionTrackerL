const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const base=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const file=path.join(base,url.pathname==='/'?'index.html':url.pathname);
 try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html':file.endsWith('.js')?'text/javascript':file.endsWith('.png')?'image/png':'application/manifest+json');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,acceptDownloads:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.waitForFunction(()=>document.querySelector('#offline').textContent==='Ready');
  const button=name=>page.getByRole('button',{name,exact:true});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('football-possession-tracker:database:/')));
  const nav=async name=>{await button('Open navigation').click();await button(name).click();};
  await nav('Settings');
  await page.locator('#defaultTouchback').fill('30');
  await page.locator('#defaultPatAttempt').selectOption('2');
  await page.locator('#defaultPatResult').selectOption('Bad');
  await page.locator('#defaultPrecision').selectOption('2');
  await button('Save Defaults').click();
  await nav('Current Game');await button('New Game').click();
  await page.locator('#gameName').fill('Stage 6 Test');
  await page.locator('#awayName').fill('Nebraska');await page.locator('#awayAbbr').fill('NEB');await page.locator('#homeName').fill('Iowa');await page.locator('#homeAbbr').fill('IOWA');
  await button('Create Game').click();
  await button('Start Possession').click();assert.equal(await page.locator('#fieldDisplay').textContent(),'N30');
  await button('Confirm Start').click();await button('End Possession').click();await button('Touchdown').click();await button('Run').click();
  assert.equal(await page.locator('[data-detail="patAttempt"][data-value="2"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-detail="patResult"][data-value="Bad"]').getAttribute('aria-pressed'),'true');
  await page.locator('#outcomeNotes').fill('Export, test');
  await button('Confirm End').click();
  assert.match(await page.locator('#screen').textContent(),/6\/7 · 85.71%/);
  await button('Export Game').click();await button('Detailed History').click();
  let dlPromise=page.waitForEvent('download');await button('Download CSV').click();
  let dl=await dlPromise,contents=fs.readFileSync(await dl.path(),'utf8');
  assert.match(contents,/Record ID/);assert.match(contents,/"Export, test"/);
  await button('Back').click();assert.match(await page.locator('#gameExportStatus').textContent(),/Exported/);
  await button('Start Next Possession').click();await button('Confirm Start').click();
  assert.match(await page.locator('#gameExportStatus').textContent(),/Modified since export/);
  await button('Export Game').click();await button('Copy for Google Sheets').click();
  await page.waitForFunction(()=>document.querySelector('#exportMessage').textContent.length>0);
  if(await page.locator('#manualCopy').isVisible()){
    assert.match(await page.locator('#clipboardText').inputValue(),/Game ID\tGame Name/);await button('I Copied the Text').click();
  }else assert.match(await page.locator('#exportMessage').textContent(),/Copied/);
  await nav('Settings');await button('Backup & Restore').click();
  await context.setOffline(true);
  dlPromise=page.waitForEvent('download');await button('Download Backup (JSON)').click();dl=await dlPromise;
  const backup=fs.readFileSync(await dl.path()),snapshot=JSON.parse(backup.toString()).database;
  assert.equal(snapshot.games[0].currentPossession.kind,'possession');
  // Change settings, then validate that a bad file and cancel do not restore the prior settings.
  await button('Back').click();await page.locator('#defaultTouchback').fill('25');await button('Save Defaults').click();
  await button('Backup & Restore').click();
  await page.locator('#restoreFile').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"invalid":true}')});
  await page.waitForFunction(()=>document.querySelector('#restoreError').textContent.length>0);
  assert.equal((await read()).settings.kickoffTouchback,25);
  const payload={name:'backup.json',mimeType:'application/json',buffer:backup};
  await page.locator('#restoreFile').setInputFiles(payload);
  await page.locator('#restoreConfirmCheck').waitFor();assert(await button('Confirm Restore').isDisabled());
  await button('Cancel').click();assert.equal((await read()).settings.kickoffTouchback,25);
  await page.locator('#restoreFile').setInputFiles(payload);await page.locator('#restoreConfirmCheck').check();await button('Confirm Restore').click();
  assert.match(await page.locator('#backupMessage').textContent(),/restored successfully/);
  const restored=await read();assert.equal(restored.settings.kickoffTouchback,30);
  assert.deepEqual(restored.games,snapshot.games);assert.deepEqual(restored.teams,snapshot.teams);
  await page.reload();await page.getByRole('heading',{name:'Current possession · IOWA'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: settings, CSV download, clipboard/fallback, export revision, offline backup, invalid restore, cancel, valid restore and active state.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
