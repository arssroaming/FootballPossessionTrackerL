const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const model=html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext(model+`
const db=initial();
const form={name:'Scoring Test',date:'2026-12-28',gameType:'Bowl',ruleSet:'College',quarterLength:15,neutralSite:false,
  away:{name:'Nebraska',abbreviation:'NEB',identifier:'N'},home:{name:'Northwestern',abbreviation:'NW',identifier:'W'}};
const game=createGame(db,form);
const aid=game.away.teamId,hid=game.home.teamId;
let p={...newPossessionDraft(game,db.settings),quarter:2};
const defaultDetails=newOutcomeDetails(db.settings,p);
assert.equal(defaultDetails.patAttempt,1);assert.equal(defaultDetails.patResult,'Good');assert.equal(defaultDetails.scoringQuarter,2);
assert.equal(newOutcomeDetails({...db.settings,patAttempt:2,patResult:'Bad'},p).patAttempt,2);
const calc=(outcome,details={})=>calculateOutcome(game,p,outcome,{...defaultDetails,...details});
function check(r,actual,earned,possible,team,q){
  assert.equal(r.actualPoints,actual);assert.equal(r.offensivePoints,earned);assert.equal(r.potentialPoints,possible);
  assert.equal(r.scoringTeamId,team);assert.equal(r.scoringQuarter,q);
}
for(const tdType of TD_TYPES){
 for(const patAttempt of [1,2])for(const patResult of PAT_RESULTS){
  const expected=6+(patResult==='Good'?patAttempt:0);
  const r=calc('Touchdown',{tdType,patAttempt,patResult});
  check(r,expected,expected,7,aid,2);
  assert.equal(r.tdType,tdType);assert.equal(r.patAttempt,patResult==='Not Attempted'?null:patAttempt);assert.equal(r.patResult,patResult);
 }
}
for(const outcome of ['Interception','Fumble Lost']){
 const normal=calc(outcome,{defensiveTouchdown:false,patResult:'Good',patAttempt:2});
 check(normal,0,0,7,null,null);
 assert.equal(normal.patAttempt,null);assert.equal(normal.patResult,null);
 for(const patAttempt of [1,2])for(const patResult of PAT_RESULTS){
   const expected=6+(patResult==='Good'?patAttempt:0);
   const r=calc(outcome,{defensiveTouchdown:true,patAttempt,patResult});
   check(r,expected,0,7,hid,2);
   assert.equal(r.defensiveTouchdown,true);assert.equal(r.tdType,null);
 }
}
check(calc('Field Goal Made'),3,3,7,aid,2);
check(calc('Safety'),2,0,7,hid,2);
for(const outcome of ['Field Goal Missed','Punt','Turnover on Downs','End of Half','End of Game'])check(calc(outcome),0,0,7,null,null);
check(calc('Kneel'),0,0,0,null,null);
assert.equal(calc('Field Goal Made',{scoringQuarter:3}).scoringQuarter,3);
assert.equal(calc('Touchdown',{tdType:'Pass',scoringQuarter:4}).scoringQuarter,4);
assert.throws(()=>calc('Touchdown'),/Run or Pass/);
assert.throws(()=>calc('Touchdown',{tdType:'Run',patAttempt:3}),/1-point or 2-point/);
assert.throws(()=>calc('Touchdown',{tdType:'Pass',patResult:'Maybe'}),/PAT result/);
assert.throws(()=>calc('Interception'),/returned/);
assert.throws(()=>calc('Fumble Lost',{defensiveTouchdown:'yes'}),/returned/);
assert.throws(()=>calc('Field Goal Made',{scoringQuarter:1}),/scoring quarter/);
assert.throws(()=>calc('Safety',{scoringQuarter:5}),/scoring quarter/);
assert.throws(()=>calc('Other'),/supported outcome/);
assert.equal(calc('Touchdown',{tdType:'Pass',patResult:'Not Attempted',patAttempt:99}).actualPoints,6);
function record(g,team,outcome,details={}){
 let draft={...newPossessionDraft(g,db.settings),teamId:team,fieldSideId:team,quarter:details.startQuarter??2,clockSeconds:600};
 const active=startPossession(db,g.id,draft);const before=g.history.length;
 const rec=endPossession(db,g.id,active.id,outcome,'Test note',{...newOutcomeDetails(db.settings,active),...details});
 assert.equal(rec.id,active.id);assert.equal(g.history.length,before+1);assert.equal(g.phase,'between');assert.equal(g.currentPossession,null);
 return rec;
}
record(game,aid,'Touchdown',{tdType:'Run'});
let totals=gameTotals(game);assert.equal(totals[aid].score,7);assert.equal(totals[aid].earned,7);assert.equal(totals[aid].possible,7);
p=newPossessionDraft(game,db.settings);assert(p.followingKickoff&&p.kickoffTouchback&&p.teamId===hid);
record(game,aid,'Interception',{defensiveTouchdown:true});
record(game,aid,'Safety');
totals=gameTotals(game);
assert.equal(totals[aid].score,7);assert.equal(totals[hid].score,9);
assert.equal(totals[aid].earned,7);assert.equal(totals[aid].possible,21);
assert.equal(efficiencyLabel(totals[aid]),'7/21 · 33.3%');
assert.equal(efficiencyLabel(totals[hid]),'0/0 — %');
record(game,hid,'Touchdown',{tdType:'Pass',patAttempt:2});
totals=gameTotals(game);assert.equal(totals[hid].score,17);assert.equal(totals[hid].earned,8);assert.equal(totals[hid].possible,7);
assert.equal(efficiencyLabel(totals[hid]),'8/7 · 114.3%');
record(game,hid,'Kneel');
assert.equal(gameTotals(game)[hid].possible,7);
record(game,hid,'Field Goal Made',{scoringQuarter:3});
assert.equal(game.history.at(-1).quarter,2);assert.equal(game.history.at(-1).scoringQuarter,3);
p=newPossessionDraft(game,db.settings);assert.equal(p.quarter,3);assert.equal(p.clockSeconds,900);assert(p.kickoffTouchback);
record(game,aid,'End of Half');
p=newPossessionDraft(game,db.settings);assert.equal(p.quarter,3);assert.equal(p.clockSeconds,900);assert(p.kickoffTouchback);
record(game,aid,'End of Game',{startQuarter:4});
assert.equal(game.status,'In Progress');
assert.equal(gameTotals(game)[aid].possible,35);
const reloaded=parseDatabase(JSON.stringify(db));
assert.equal(reloaded.games[0].history.length,8);
assert.equal(gameTotals(reloaded.games[0])[hid].score,20);
const legacy=createGame(db,{...form,name:'Stage 2 Upgrade'});
const oldP=startPossession(db,legacy.id,newPossessionDraft(legacy,db.settings));
endPossession(db,legacy.id,oldP.id,'Punt','Old punt');
delete legacy.history[0].tdType;delete legacy.history[0].defensiveTouchdown;delete legacy.history[0].patResult;delete legacy.history[0].patAttempt;
const unfinished=startPossession(db,legacy.id,newPossessionDraft(legacy,db.settings));
assert.equal(gameTotals(legacy)[aid].possible,7);
assert.equal(gameTotals(legacy)[hid].possible,0);
const oldDB=parseDatabase(JSON.stringify(db));
const oldGame=oldDB.games.find(g=>g.id===legacy.id);
assert.equal(oldGame.currentPossession.id,unfinished.id);
endPossession(oldDB,legacy.id,unfinished.id,'Touchdown','Retained possession',{tdType:'Pass',patAttempt:2,patResult:'Good',scoringQuarter:1});
assert.equal(gameTotals(oldGame)[hid].score,8);assert.equal(gameTotals(oldGame)[hid].possible,7);
`,{assert,crypto:require('node:crypto').webcrypto});
for(const [,script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script);
new vm.Script(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'));
console.log('PASS: all 11 outcomes, TD/PAT combinations, defensive TDs, scoring quarters, 7/21 and 8/7 efficiency, kneel exclusion, kickoff defaults, and Stage 2 record/current-possession retention.');
