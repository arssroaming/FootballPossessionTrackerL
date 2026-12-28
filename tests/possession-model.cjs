const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const model=html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext(model+`
const db=initial();
const form={name:'Test',date:'2026-12-24',gameType:'Bowl',ruleSet:'College',quarterLength:15,neutralSite:false,
  away:{name:'Nebraska',abbreviation:'NEB',identifier:'N'},home:{name:'Northwestern',abbreviation:'NW',identifier:'W'}};
const game=createGame(db,form);
const aid=game.away.teamId,hid=game.home.teamId;
const legacy=parseDatabase(JSON.stringify(db));
assert.equal(legacy.games[0].currentPossession,null);
assert.equal(legacy.schemaVersion,1);
let p=newPossessionDraft(game,db.settings);
assert.equal(p.teamId,aid);assert.equal(p.fieldSideId,aid);assert.equal(p.yardLine,25);
assert.equal(p.quarter,1);assert.equal(p.clockSeconds,900);assert(p.followingKickoff&&p.kickoffTouchback);
assert.equal(fieldLabel(game,p),'N25');
assert.equal(clockLabel(p.clockSeconds),'15:00');
p.teamId=hid;applyTouchback(p,db.settings);assert.equal(fieldLabel(game,p),'W25');
p.fieldSideId=aid;assert.equal(p.teamId,hid);assert.equal(fieldLabel(game,p),'N25');
p.yardLine=50;assert.equal(fieldLabel(game,p),'50');
assert.equal(yardValue(25,'tens',20),25);
assert.equal(yardValue(25,'tens',30),35);
assert.equal(yardValue(35,'ones',1),31);
assert.equal(yardValue(10,'step',-1),9);
assert.equal(yardValue(25,'tens',0),5);
assert.equal(yardValue(1,'step',-1),1);
assert.equal(yardValue(49,'step',1),50);
assert.equal(yardValue(50,'step',-1),50);
assert.equal(yardValue(50,'ones',5),50);
assert.equal(yardValue(50,'tens',20),20);
assert.equal(clockValue(900,15,'secondStep',-1),900);
let clock=clockValue(900,15,'minute',10);
clock=clockValue(clock,15,'secondTens',40);clock=clockValue(clock,15,'secondOnes',5);
assert.equal(clockLabel(clock),'10:45');
assert.equal(clockValue(clock,15,'minute',15),900);
assert.equal(clockValue(600,12,'minute',15),720);
assert.equal(clockValue(0,12,'minuteStep',-1),0);
assert.equal(clockValue(0,12,'secondStep',-1),0);
assert.equal(clockValue(659,12,'secondStep',1),659);
for(let i=1;i<=50;i++)for(const [op,values] of [['tens',[0,10,20,30,40,50]],['ones',[0,1,5]],['step',[-1,1]]])
  for(const v of values){const x=yardValue(i,op,v);assert(x>=1&&x<=50&&Number.isInteger(x));}
for(const max of [5,12,15,30,60])for(let i=0;i<=max*60;i++)for(const [op,values] of [['minute',[0,5,10,15]],['minuteStep',[-1,1]],['secondTens',[0,10,20,30,40,50]],['secondOnes',[0,1,5]],['secondStep',[-1,1]]])
  for(const v of values){const x=clockValue(i,max,op,v);assert(Number.isInteger(x)&&x>=0&&x<=max*60);}
p.yardLine=24;p.clockSeconds=645;p.quarter=2;
assert.throws(()=>startPossession(db,game.id,{...p,yardLine:0}),/Yard line/);
assert.throws(()=>startPossession(db,game.id,{...p,clockSeconds:901}),/Clock/);
assert.throws(()=>startPossession(db,game.id,{...p,fieldSideId:'wrong'}),/field side/);
const current=startPossession(db,game.id,p);const id=current.id;
assert.equal(game.phase,'possessing');assert.equal(game.currentPossession.id,id);
assert.equal(game.history.length,0);
assert.equal(gameTotals(game)[hid].possible,0);
assert.equal(efficiencyLabel(gameTotals(game)[hid]),'0/0 — %');
assert.throws(()=>startPossession(db,game.id,p),/already in progress/);
let reloaded=parseDatabase(JSON.stringify(db));
assert.equal(reloaded.games[0].currentPossession.clockSeconds,645);
assert.equal(reloaded.games[0].phase,'possessing');
editPossession(db,game.id,{...current,clockSeconds:644,yardLine:23});
assert.equal(game.currentPossession.id,id);assert.equal(game.currentPossession.createdAt,current.createdAt);
assert.equal(game.currentPossession.clockSeconds,644);assert.equal(game.currentPossession.yardLine,23);
assert.equal(game.history.length,0);
assert.throws(()=>endPossession(db,game.id,id,'Touchdown',''),/Run or Pass/);
const record=endPossession(db,game.id,id,'Punt',' Test note ');
assert.equal(record.notes,'Test note');assert.equal(record.teamId,hid);assert.equal(record.id,id);
assert.equal(game.currentPossession,null);assert.equal(game.phase,'between');assert.equal(game.history.length,1);
assert.equal(gameTotals(game)[hid].possible,7);assert.equal(gameTotals(game)[hid].earned,0);
assert.equal(efficiencyLabel(gameTotals(game)[hid]),'0/7 · 0.0%');
assert.throws(()=>endPossession(db,game.id,id,'Punt',''),/no longer active/);
reloaded=parseDatabase(JSON.stringify(db));
assert.equal(reloaded.games[0].phase,'between');assert.equal(reloaded.games[0].history.length,1);
p=newPossessionDraft(game,db.settings);assert.equal(p.teamId,aid);assert.equal(p.quarter,2);assert.equal(p.clockSeconds,644);
assert(!p.followingKickoff&&!p.kickoffTouchback);
p.teamId=hid;p.fieldSideId=aid;startPossession(db,game.id,p); // same-team consecutive possession
const second=game.currentPossession;
endPossession(db,game.id,second.id,'Kneel','');
assert.equal(gameTotals(game)[hid].possible,7);assert.equal(game.history.length,2);
assert.equal(game.history[1].potentialPoints,0);
p=newPossessionDraft(game,db.settings);startPossession(db,game.id,p);
const game2=createGame(db,{...form,name:'Other'});
assert.equal(game.status,'Suspended');assert.throws(()=>editPossession(db,game.id,game.currentPossession),/no longer active/);
activateGame(db,game.id);
assert.equal(game.phase,'possessing');assert.equal(game.currentPossession.teamId,aid);assert.equal(game2.status,'Suspended');
assert.equal(parseDatabase(JSON.stringify(db)).games[0].history.length,2);
`,{assert,crypto:require('node:crypto').webcrypto});
for(const [,script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script);
console.log('PASS: regulation clocks (all supported adjustments over multiple quarter lengths), yard controls, kickoff defaults, stable IDs, edits, same-team transitions, exclusions, persistence and switching.');

