const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const model=html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext(model+String.raw`
const db=initial();
const form={name:'Export, Test "Bowl"',date:'2026-12-29',gameType:'Bowl',ruleSet:'College',quarterLength:15,neutralSite:false,
  away:{name:'Nebraska',abbreviation:'NEB',identifier:'N'},home:{name:'Iowa',abbreviation:'IOWA',identifier:'I'}};
const g=createGame(db,form),a=g.away.teamId,h=g.home.teamId;
function start(g,team,q=1){
 const p=newPossessionDraft(g,db.settings);p.teamId=team;p.fieldSideId=team;changePossessionPeriod(g,p,q,db.settings);
 if(q>4)overtimeDefaults(g,p,q);
 return startPossession(db,g.id,p);
}
function end(g,outcome,details={},notes=''){
 const p=g.currentPossession;return endPossession(db,g.id,p.id,outcome,notes,{...newOutcomeDetails(db.settings,p),...details});
}
assert.equal(exportState(g),'Never exported');
start(g,a);const td=end(g,'Touchdown',{tdType:'Pass',patAttempt:2},'first line\u000asecond "line", test');
const event=saveBetweenEvent(db,g.id,{...newEventDraft(g,db.settings),outcome:'Punt Return TD',teamId:h,quarter:1,notes:'=1+2'});
start(g,h);const kneel=end(g,'Kneel');
start(g,a);const turnover=end(g,'Interception',{defensiveTouchdown:true,scoringQuarterConfirmed:true});
start(g,h,7);const shoot=end(g,'Two-Point Conversion Made');
start(g,a,8);
const pos=g.currentPossession;
let summary=exportRows([g],'summary',1),detail=exportRows([g],'detail',1);
assert.equal(summary.length,2);assert.equal(detail.length,6);
assert(summary.every(r=>r.length===SUMMARY_COLUMNS.length));assert(detail.every(r=>r.length===DETAIL_COLUMNS.length));
const col=(rows,index,key)=>rows[index][rows[0].indexOf(key)];
assert.equal(col(summary,1,'Away Score'),8);assert.equal(col(summary,1,'Home Score'),16);
assert.equal(col(summary,1,'Away Offensive Points'),8);assert.equal(col(summary,1,'Away Potential Points'),14);
assert.equal(col(summary,1,'Away Efficiency %'),'57.1');assert.equal(col(summary,1,'Home Efficiency %'),'100.0');
assert.equal(col(summary,1,'Home OT Points'),2);assert.equal(col(summary,1,'Unfinished Possession'),'Yes');
assert.equal(col(detail,1,'Record ID'),td.id);assert.equal(col(detail,2,'Record Type'),'Event');
assert.equal(col(detail,2,'Excluded from Efficiency'),'Yes');assert.equal(col(detail,2,'Actual Scoring Points'),7);
assert.equal(col(detail,3,'Potential Points'),0);assert.equal(col(detail,4,'Scoring Team'),'IOWA');
assert.equal(col(detail,5,'Starting Period'),'OT3');assert.equal(col(detail,5,'Starting Time'),'Untimed');
assert(!detail.some(r=>r.includes(pos.id)));
const csv=exportText(detail,'csv'),tsv=exportText(detail,'tsv');
assert(csv.includes('"Export, Test ""Bowl"""'));assert(csv.includes('"first line\u000asecond ""line"", test"'));
assert(tsv.includes('first line second "line", test'));assert(tsv.includes("'=1+2"));
assert.equal(tsv.split('\u000a').length,detail.length);assert(tsv.split('\u000a').every(r=>r.split('\u0009').length===DETAIL_COLUMNS.length));
assert.equal(spreadsheetCell('  =SUM(A1)'),"'  =SUM(A1)");assert.equal(spreadsheetCell(-2),'-2');
assert.equal(exportText([['a','b'],['x,y','a"b']],'csv'),'a,b\u000d\u000a"x,y","a""b"\u000d\u000a');
const rev=gameRevision(g);markGameExports(db,[{id:g.id,revision:rev}],'2026-12-29T20:00:00Z');
assert.equal(exportState(g),'Exported');assert.equal(g.lastExportRevision,rev);
editPossession(db,g.id,{...pos,yardLine:4});assert.equal(exportState(g),'Modified since export');
markGameExports(db,[{id:g.id,revision:rev}],'2026-12-29T20:00:01Z');assert.equal(exportState(g),'Modified since export');
markGameExports(db,[{id:g.id,revision:gameRevision(g)}]);assert.equal(exportState(g),'Exported');
const g2=createGame(db,{...form,name:'Finalized game'});
start(g2,a);end(g2,'Field Goal Made',{scoringQuarterConfirmed:true});
finalizeGame(db,g2.id,'Finalized once');reopenGame(db,g2.id,'Correct score');finalizeGame(db,g2.id,'Finalized again');
assert.equal(db.activeGameId,g.id);assert.equal(g.currentPossession.id,pos.id);
assert.equal(exportRows(db.games,'summary').length,3);
assert.equal(exportRows(db.games,'detail').length,7);
validateSettings({...db.settings,ruleSet:'Pro',gameType:'Playoff',quarterLength:12,kickoffTouchback:30,patAttempt:2,patResult:'Bad',precision:2});
assert.throws(()=>validateSettings({...db.settings,kickoffTouchback:0}),/touchback/);
assert.throws(()=>validateSettings({...db.settings,precision:4}),/precision/);
Object.assign(db.settings,{kickoffTouchback:30,patAttempt:2,patResult:'Bad',precision:2});
g.notes.push('Game note');
const backup=makeBackup(db,'2026-12-29T21:00:00Z'),json=JSON.stringify(backup);
const restored=readBackup(json).database;
assert.equal(JSON.stringify(restored),JSON.stringify(db));
assert.equal(restored.games[0].currentPossession.clockSeconds,null);
assert.equal(restored.games[0].notes[0],'Game note');
assert.equal(restored.games[1].lifecycle.length,3);
assert.equal(restored.settings.kickoffTouchback,30);
assert.equal(restored.activeGameId,g.id);
assert.throws(()=>readBackup('not JSON'),/not a valid JSON/);
function invalid(edit,pattern){
  const b=JSON.parse(json);edit(b);assert.throws(()=>readBackup(JSON.stringify(b)),pattern);
}
invalid(b=>b.backupVersion=2,/unrecognized/);
invalid(b=>b.database.schemaVersion=99,/unsupported/);
invalid(b=>b.database.settings.patAttempt=5,/PAT/);
invalid(b=>b.database.games[0].history[0].actualPoints=999,/inconsistent/);
invalid(b=>b.database.games[0].history[1].potentialPoints=7,/inconsistent/);
invalid(b=>b.database.games[0].currentPossession.clockSeconds=0,/untimed/);
invalid(b=>b.database.games[0].history[0].teamId='missing',/valid possessing team/);
invalid(b=>b.database.games[0].history.push(b.database.games[0].history[0]),/duplicate history/);
invalid(b=>b.database.activeGameId=b.database.games[1].id,/active game mismatch/);
invalid(b=>b.database.games[1].lifecycle[1].note='',/lifecycle/);
// Stage 2 record shape and pre-Stage 6 games with no content revision.
const legacy=initial(),lg=createGame(legacy,form);let lp=startPossession(legacy,lg.id,newPossessionDraft(lg,legacy.settings));
const old=endPossession(legacy,lg.id,lp.id,'Punt','Legacy');
delete old.tdType;delete old.defensiveTouchdown;delete old.patAttempt;delete old.patResult;delete old.scoringQuarterConfirmed;delete lg.contentRevision;
assert.equal(readBackup(JSON.stringify(makeBackup(legacy))).database.games[0].history[0].outcome,'Punt');
`,{assert,crypto:require('node:crypto').webcrypto});
for(const [,script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script);
new vm.Script(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'));
console.log('PASS: summary and detailed export, correct scores/denominators, CSV and TSV escaping, formula protection, export revision status, settings, full backup round-trip and malformed/unsupported backup rejection.');
