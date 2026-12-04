import assert from 'node:assert/strict';import {io} from 'socket.io-client';import {randomUUID} from 'node:crypto';
const base=process.argv[2]||'http://localhost:3000';let calls=0,changes=0;const sessions=[];
async function rpc(op,s,data={},extra={}){calls++;const response=await fetch(base+'/api/rpc',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,code:s?.code,token:s?.token,version:s?.view?.version,id:randomUUID(),data,...extra}),signal:AbortSignal.timeout(90000)});const result=await response.json();if(!response.ok)throw new Error(result.error);if(s&&result.view)s.view=result.view;return result;}
async function refresh(){for(const s of sessions)await rpc('sync',s);}
async function action(id,type,data={}){const s=sessions.find(s=>s.view.me===id);await refresh();return rpc('game',s,{type,...data});}
let socket;
try{
 const created=await rpc('create',null,{name:'Smoke-1'});sessions.push({token:created.token,code:created.view.code,view:created.view});for(let i=1;i<6;i++){const r=await rpc('join',{code:sessions[0].code},{name:'Smoke-'+(i+1)});sessions.push({token:r.token,code:r.view.code,view:r.view});}
 await refresh();socket=io(base,{auth:{code:sessions[0].code,token:sessions[0].token},transports:['websocket']});socket.on('changed',()=>changes++);await new Promise((resolve,reject)=>{socket.on('connect',resolve);socket.on('connect_error',reject);setTimeout(()=>reject(new Error('WebSocket timeout')),30000).unref();});
 const host=sessions[0];await rpc('configure',host,{mode:'recommended'});await refresh();for(const s of sessions){await rpc('ready',s);await refresh();}
 const fixed=randomUUID();await rpc('start',host,{}, {id:fixed});const version=host.view.version;const again=await rpc('start',host,{}, {id:fixed,version:version-1});assert.equal(again.duplicate,true);assert.equal(host.view.version,version);
 await refresh();await assert.rejects(rpc('cancel',sessions[1]),/房主/);await assert.rejects(rpc('cancel',host,{}, {version:0}),/同步/);await assert.rejects(rpc('sync',{code:host.code,token:'bad-token'}),/凭证/);
 let steps=0;
 while(steps++<100){await refresh();const g=host.view.game;assert.ok(g);for(const s of sessions){assert.equal(s.view.game.cards,undefined);assert.equal(s.view.game.accusations,undefined);assert.equal(s.view.game.clues.some(x=>x.includes(s.token)),false);if(!g.roles||!Object.keys(g.roles).length)assert.equal(Object.keys(s.view.game.roles).length,0);}
 const leader=sessions.find(s=>s.view.me===g.leader);
 if(g.phase==='ended')break;
 if(g.phase==='reveal'){for(const s of sessions)if(!g.confirmed.includes(s.view.me))await action(s.view.me,'confirm');}
 else if(g.phase==='team'){const team=host.view.players.slice(0,g.teamSizes[g.round-1]).map(x=>x.id);await action(g.leader,'team',{team,magic:team.find(id=>sessions.find(s=>s.view.me===id).view.game.role!=='youth')||team[0]});}
 else if(g.phase==='quest'){for(const id of g.team){await refresh();const s=sessions.find(s=>s.view.me===id);if(!s.view.game.submitted.includes(id)){const legal=s.view.game.legalCards;await action(id,'quest',{success:legal.includes(true)?true:false});}}}
 else if(g.phase==='transition'){const next=g.nextLeaders[0];await action(g.leader,'transition',{leader:next,holder:g.amuletRecipients.find(id=>id!==next)});}
 else if(g.phase==='amulet')await action(g.pending.viewer,'inspect',{target:g.inspectable[0]});
 else if(g.phase==='amulet-answer'||g.phase==='setup-answer'){const s=sessions.find(s=>s.view.game.pending?.needsAnswer);await action(s.view.me,'answer',{side:s.view.game.legalAnswers[0]});}
 else if(g.phase==='hunt'){const hunter=sessions.find(s=>s.view.game.role==='blind-hunter');const targets=sessions.filter(s=>s.view.game.side==='good'&&!g.huntHits.some(h=>h.target===s.view.me));const t=targets.find(s=>s.view.game.role==='cleric')||targets[0];const role=t.view.game.role;await action(hunter.view.me,'hunt',{target:t.view.me,role:['duke','archduke','apprentice'].includes(role)?'loyal-servant':role});}
 else if(g.phase==='discussion')throw new Error('Smoke intentionally avoids five-minute final timer; covered by engine clock tests');else throw new Error('Unexpected phase '+g.phase);
 }
 await refresh();assert.equal(host.view.game.phase,'ended');assert.ok(changes>0);await rpc('ready',host);await refresh();for(const s of sessions.slice(1)){await rpc('ready',s);await refresh();}await rpc('start',host);assert.equal(host.view.game.round,1);assert.equal(host.view.game.results.length,0);
 await refresh();await rpc('leave',sessions[2],{}, {version:-1});await rpc('sync',host);assert.equal(host.view.game,null);assert.equal(host.view.players.length,5);const re=await rpc('create',null,{name:'Fresh-room'});await rpc('leave',{code:re.view.code,token:re.token,view:re.view});
 console.log(JSON.stringify({ok:true,base,players:6,calls,steps,websocketChanges:changes,checks:['create/join','WSS or WS','hidden views','role constraints','full game','amulet','hunt','duplicate','unauthorized','stale','restart-round','leave stale version','new room']}));
}finally{socket?.disconnect();for(const s of sessions)try{await rpc('leave',s);}catch{}}



