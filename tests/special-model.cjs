const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const model=html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext(model+`
const db=initial();
const form={name:'Special Test',date:'2026-12-28',gameType:'Bowl',ruleSet:'College',quarterLength:15,neutralSite:false,
  away:{name:'Nebraska',abbreviation:'NEB',identifier:'N'},home:{name:'Northwestern',abbreviation:'NW',identifier:'W'}};
const g=createGame(db,form),a=g.away.teamId,h=g.home.teamId;
function start(team,q=1,decision=null){
  const d=newPossessionDraft(g,db.settings);d.teamId=team;changePossessionPeriod(g,d,q,db.settings);
  if(isOvertime(q))overtimeDefaults(g,d,q);
  return startPossession(db,g.id,d,decision);
}
function end(outcome,changes={}){
 const p=g.currentPossession;
 return endPossession(db,g.id,p.id,outcome,'',{...newOutcomeDetails(db.settings,p),...changes});
}
function event(outcome,team,q=1,changes={}){
  return saveBetweenEvent(db,g.id,{...newEventDraft(g,db.settings),outcome,teamId:team,quarter:q,...changes});
}
function scores(aScore,hScore,aEarn,aPossible,hEarn,hPossible){
 const t=gameTotals(g);
 assert.equal(t[a].score,aScore);assert.equal(t[h].score,hScore);
 assert.equal(t[a].earned,aEarn);assert.equal(t[a].possible,aPossible);
 assert.equal(t[h].earned,hEarn);assert.equal(t[h].possible,hPossible);
}
// Record return scores and non-scoring events without manufacturing possessions.
const e=event('Kickoff Return TD',a,1,{notes:'Opening return',patAttempt:2});
assert.equal(e.kind,'event');assert.equal(e.actualPoints,8);assert.equal(e.potentialPoints,0);
assert.equal(g.phase,'between');assert.equal(g.currentPossession,null);scores(8,0,0,0,0,0);
const e2=event('Punt Return TD',h,1,{patResult:'Not Attempted'});
assert.equal(e2.actualPoints,6);assert.equal(e2.patAttempt,null);scores(8,6,0,0,0,0);
for(const outcome of BETWEEN_EVENTS.filter(o=>!isReturnTD(o))){
 const r=event(outcome,h,1,{notes:'test'});assert.equal(r.actualPoints,0);assert.equal(r.potentialPoints,0);
}
assert.equal(g.history.length,9);
const id=e.id,created=e.createdAt;
saveBetweenEvent(db,g.id,{...e,patAttempt:1,patResult:'Good',quarter:2,notes:'Corrected'},id);
assert.equal(g.history[0].id,id);assert.equal(g.history[0].createdAt,created);assert.equal(g.history[0].notes,'Corrected');
scores(7,6,0,0,0,0);
assert.equal(quarterTotals(g)[0][a],0);assert.equal(quarterTotals(g)[1][a],7);
deleteBetweenEvent(db,g.id,e2.id);assert.equal(g.history.length,8);scores(7,0,0,0,0,0);
assert.throws(()=>deleteBetweenEvent(db,g.id,'missing'),/not found/);
const active=start(a,1);
assert.throws(()=>event('Other',h),/End the current possession/);
assert.throws(()=>deleteBetweenEvent(db,g.id,active.id),/not found/);
const td=end('Touchdown',{tdType:'Pass'});
scores(14,0,7,7,0,0);
assert.equal(td.scoringQuarterConfirmed,false);
const next=newPossessionDraft(g,db.settings);changePossessionPeriod(g,next,2,db.settings);
const need=quarterDecision(g,next.quarter);
assert.equal(need.defaultQuarter,2);assert.equal(need.choices.join(','),'1,2');
assert.throws(()=>startPossession(db,g.id,next),/Confirm the previous scoring quarter/);
assert.equal(g.phase,'between');assert.equal(td.scoringQuarter,1);
assert.throws(()=>startPossession(db,g.id,next,{recordId:td.id,quarter:3}),/Confirm the previous scoring quarter/);
startPossession(db,g.id,next,{recordId:td.id,quarter:2});
assert.equal(td.scoringQuarter,2);assert.equal(td.scoringQuarterConfirmed,true);assert.equal(td.quarter,1);
assert.equal(quarterTotals(g)[1][a],14);scores(14,0,7,7,0,0);
end('Punt');
correctScoringQuarter(db,g.id,td.id,1);assert.equal(quarterTotals(g)[0][a],7);assert.equal(quarterTotals(g)[1][a],7);
start(a,2);const fg=end('Field Goal Made');
const next3=newPossessionDraft(g,db.settings);changePossessionPeriod(g,next3,3,db.settings);
startPossession(db,g.id,next3,{recordId:fg.id,quarter:2});
assert.equal(fg.scoringQuarter,2);assert.equal(fg.scoringQuarterConfirmed,true);
end('Punt');
// Explicit scoring-quarter choice and legacy records should not produce duplicate prompts.
start(a,3);const explicit=end('Field Goal Made',{scoringQuarter:3,scoringQuarterConfirmed:true});
assert.equal(quarterDecision(g,4),null);
start(h,4);const legacy=end('Field Goal Made');delete legacy.scoringQuarterConfirmed;
assert.equal(quarterDecision(g,5),null);
const ot1=start(a,5);assert.equal(ot1.clockSeconds,null);assert.equal(ot1.yardLine,25);assert.equal(ot1.fieldSideId,h);
assert.equal(clockLabel(ot1.clockSeconds),'Untimed');assert.equal(periodLabel(5),'OT1');
const ot1r=end('Touchdown',{tdType:'Run'});
assert.equal(ot1r.offensivePoints,7);assert.equal(ot1r.potentialPoints,7);assert.equal(ot1r.scoringQuarter,5);
const ot2=start(h,6);
assert.equal(newOutcomeDetails(db.settings,ot2).patAttempt,2);
const ot2r=end('Touchdown',{tdType:'Pass'});
assert.equal(ot2r.actualPoints,8);assert.equal(ot2r.potentialPoints,7);assert.equal(ot2r.scoringQuarter,6);
const ot3=start(a,7);assert.equal(ot3.yardLine,3);assert.equal(ot3.fieldSideId,h);
assert.equal(outcomesFor(g,ot3).join(','),SHOOTOUT_OUTCOMES.join(','));
assert.throws(()=>calculateOutcome(g,ot3,'Touchdown',{tdType:'Run',patAttempt:2,patResult:'Good'}),/supported outcome/);
const made=end('Two-Point Conversion Made');assert.equal(made.actualPoints,2);assert.equal(made.offensivePoints,2);assert.equal(made.potentialPoints,2);
const ot3b=start(h,7);assert.equal(ot3b.yardLine,3);
const missed=end('Two-Point Conversion Missed');assert.equal(missed.actualPoints,0);assert.equal(missed.potentialPoints,2);
const ot4=start(a,8);assert.equal(periodLabel(8),'OT4');assert.equal(ot4.yardLine,3);assert.equal(ot4.clockSeconds,null);
const old=JSON.stringify(db);const loaded=parseDatabase(old);
assert.equal(loaded.games[0].currentPossession.quarter,8);
assert.equal(loaded.games[0].currentPossession.clockSeconds,null);
assert.equal(quarterTotals(g)[4][a],7);assert.equal(quarterTotals(g)[5][h],8);assert.equal(quarterTotals(g)[6][a],2);
const t=gameTotals(g),qt=quarterTotals(g);
for(const team of [a,h])assert.equal(qt.reduce((sum,r)=>sum+r[team],0),t[team].score);
const draft={...ot4};changePossessionPeriod(g,draft,4,db.settings);assert.equal(draft.clockSeconds,900);assert.equal(draft.kickoffTouchback,false);
const pro=createGame(db,{...form,ruleSet:'Pro',name:'Pro'});
assert.throws(()=>changePossessionPeriod(pro,newPossessionDraft(pro,db.settings),5,db.settings),/supported period/);
assert.throws(()=>startPossession(db,pro.id,{...newPossessionDraft(pro,db.settings),quarter:5,clockSeconds:null}),/College overtime/);
`,{assert,crypto:require('node:crypto').webcrypto});
for(const [,script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script);
console.log('PASS: all 9 between-possession events, event editing/deletion, score/efficiency separation, quarter decisions and correction, legacy retention, OT1/OT2 and shootouts, quarter totals, and untimed persistence.');
