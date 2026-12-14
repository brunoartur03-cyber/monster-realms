'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {configure,validate,makeStorage}=require('./build.cjs');
const src=fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8');
const url='https://examplebeta.supabase.co', key='sb_publishable_test', origin='https://beta.example';
const html=configure(src,url,key,origin);
test('all original inline scripts still parse; original endpoint absent',()=>{
 assert.ok(validate(html)>0);assert.ok(!html.includes('ftzlgvnrymvvynlgmooi.supabase.co'));assert.ok(html.includes(url));
});
test('reject original host, secret key, shared origin and changed marker',()=>{
 assert.throws(()=>configure(src,'https://ftzlgvnrymvvynlgmooi.supabase.co',key,origin));
 assert.throws(()=>configure(src,url,'sb_secret_test',origin));
 assert.throws(()=>configure(src,url,key,'https://example.github.io'));
 assert.throws(()=>configure(src.replace('<title>Monster Realms</title>','<title>changed</title>'),url,key,origin));
});
const block=html.slice(html.indexOf('function mrSafeKey('),html.indexOf('function accErr(e){'));
function harness(){
 const map=new Map([['mr_pf1','local'],['mr_auth','TOKEN'],['mr_probe2','probe'],['mr_deck3_S','deck']]);
 const ACC={u:{id:'A'},rev:0,su:'',saving:false,cl:null};const calls=[];let reply={ok:true,revision:1},row={data:{mr:1,ls:{mr_pf1:'cloud'}},revision:3,updated_at:'now'},reloads=0;
 const localStorage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const ctx=vm.createContext({ACC,MRStorage:Object.assign(localStorage,{owner:'A'}),pfSave(){return true},accStore(){},accTok:async()=>true,location:{reload(){reloads++}},accFetch:async(p,o)=>{calls.push({p,body:JSON.parse(o.body)});return p.endsWith('mr_load_progress')?row:p.endsWith('mr_progress_version')?{revision:1,data:{mr:1,ls:{mr_pf1:'historic'}}}:reply}});
 vm.runInContext(block,ctx);
 return {ctx,ACC,map,calls,setReply:r=>reply=r,getReloads:()=>reloads};
}
test('snapshot excludes auth tokens and probe keys',()=>{
 const h=harness(),s=h.ctx.accSnap();assert.equal(s.ls.mr_pf1,'local');assert.equal(s.ls.mr_auth,undefined);assert.equal(s.ls.mr_probe2,undefined);
});
test('first explicit save activates versioned autosave',async()=>{
 const h=harness();await h.ctx.accPut();assert.equal(h.ACC.rev,1);assert.equal(h.ACC.su,'A');assert.equal(h.calls[0].body.p_expected,0);
});
test('conflict stops autosave and never overwrites local progress',async()=>{
 const h=harness();h.ACC.rev=1;h.ACC.su='A';h.setReply({ok:false,conflict:true,revision:3});await assert.rejects(h.ctx.accPut(),/Outro aparelho/);
 assert.equal(h.ACC.rev,1);assert.equal(h.ACC.su,'');assert.equal(h.ACC.cl.rev,3);assert.equal(h.map.get('mr_pf1'),'local');assert.equal(h.calls.length,2);
});
test('restore removes stale game keys and retains authentication token',()=>{
 const h=harness();h.ctx.accApply({mr:1,ls:{mr_pf1:'new'}},3);
 assert.equal(h.map.get('mr_pf1'),'new');assert.equal(h.map.has('mr_deck3_S'),false);assert.equal(h.map.get('mr_auth'),'TOKEN');assert.equal(h.ACC.rev,3);assert.equal(h.getReloads(),1);
});
test('malicious restore and invalid revision fail before changes',()=>{
 const h=harness();assert.throws(()=>h.ctx.accApply({mr:1,ls:{mr_auth:'evil'}},2));assert.throws(()=>h.ctx.accApply({mr:1,ls:{mr_pf1:'evil'}},0));assert.equal(h.map.get('mr_auth'),'TOKEN');assert.equal(h.map.get('mr_pf1'),'local');
});

function fakeStorage(){const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
test('guest and two accounts cannot read or enumerate each other’s progress',()=>{
 const disk=fakeStorage(),tabA=fakeStorage(),tabB=fakeStorage();
 const guest=makeStorage(disk,tabA);guest.setItem('mr_pf1','guest');guest.setItem('mr_auth',JSON.stringify({u:{id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'}}));
 const a=makeStorage(disk,tabA);a.setItem('mr_pf1','A');a.setItem('mr_deck3_A','deck A');
 const b0=makeStorage(disk,tabB);b0.setItem('mr_auth',JSON.stringify({u:{id:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'}}));
 const b=makeStorage(disk,tabB);assert.equal(b.getItem('mr_pf1'),null);assert.equal(b.length,0);b.setItem('mr_pf1','B');
 assert.equal(a.getItem('mr_pf1'),'A');assert.equal(a.length,2);assert.equal(guest.getItem('mr_pf1'),'guest');assert.equal(b.key(0),'mr_pf1');
 a.removeItem('mr_auth');const after=makeStorage(disk,tabA);assert.equal(after.owner,'guest');assert.equal(after.getItem('mr_pf1'),'guest');assert.equal(a.getItem('mr_pf1'),'A');assert.equal(b.getItem('mr_pf1'),'B');assert.equal(after.getItem('mr_auth'),null);
});
test('account mismatch blocks cloud write and restore',async()=>{
 const h=harness();h.ACC.u={id:'B'};await assert.rejects(h.ctx.accPut(),/Conta local diferente/);assert.throws(()=>h.ctx.accApply({mr:1,ls:{mr_pf1:'B'}},2));assert.equal(h.calls.length,0);assert.equal(h.map.get('mr_pf1'),'local');
});

test('history button and handler appear in generated game',()=>{assert.ok(html.includes('data-k="accHistory"'));assert.ok(html.includes("if(k==='accHistory')return mrHistoryOpen()"))});
test('historical restore uses current CAS revision and applies only confirmed cloud revision',async()=>{
 const h=harness();h.ACC.rev=3;h.ACC.su='A';h.setReply({ok:true,revision:4});
 await h.ctx.mrHistoryRestore(1,3);
 assert.equal(h.calls[0].body.p_revision,1);assert.equal(h.calls[1].body.p_expected,3);assert.equal(h.map.get('mr_pf1'),'historic');assert.equal(h.ACC.rev,4);assert.equal(h.getReloads(),1);
});
test('history conflict does not overwrite local progress and stops autosave',async()=>{
 const h=harness();h.ACC.rev=3;h.ACC.su='A';h.setReply({ok:false,conflict:true,revision:4});
 await assert.rejects(h.ctx.mrHistoryRestore(1,3),/Outro aparelho/);assert.equal(h.map.get('mr_pf1'),'local');assert.equal(h.ACC.su,'');assert.equal(h.getReloads(),0);assert.equal(h.ACC.saving,false);
});
test('invalid history revision and wrong account do not call the server',async()=>{
 const h=harness();await assert.rejects(h.ctx.mrHistoryRestore(3,3),/Revisão inválida/);h.ACC.u={id:'B'};await assert.rejects(h.ctx.mrHistoryRestore(1,3),/Conta alterada/);assert.equal(h.calls.length,0);
});

test('failed local profile write prevents any cloud upload',async()=>{
 const h=harness();h.ctx.pfSave=()=>false;h.ACC.rev=3;h.ACC.su='A';
 await assert.rejects(h.ctx.accPut(),/Nenhum progresso foi enviado/);
 assert.equal(h.calls.length,0);assert.equal(h.ACC.rev,3);assert.equal(h.ACC.saving,false);
});
test('conflict view permits sign out and browser save verifies readback',()=>{
 assert.ok(html.includes('data-k="accOut"')&&html.includes('Storage verification failed'));
 assert.ok(html.includes('if(pfSave()!==true)'));
});

test('cloud response cannot advance or roll back the local revision arbitrarily',async()=>{
 const h=harness();h.ACC.rev=3;h.setReply({ok:true,revision:8});await assert.rejects(h.ctx.accPut(),/Resposta inválida/);assert.equal(h.ACC.rev,3);
 h.setReply({ok:true,revision:2});await assert.rejects(h.ctx.accPut(),/Resposta inválida/);assert.equal(h.ACC.rev,3);assert.equal(h.ACC.saving,false);
});
test('generated beta offers an explicit cinematic escape hatch',()=>{assert.ok(html.includes('Pular abertura'));assert.ok(html.includes('setTimeout(dismiss,12000)'))});

test('silent storage write failure preserves previous progress and pauses autosave',()=>{
 const h=harness();h.ACC.rev=2;h.ACC.su='A';
 const store=h.ctx.MRStorage,write=store.setItem;
 store.setItem=(k,v)=>{if(k==='mr_pf1'&&v==='new')return;write(k,v)};
 assert.throws(()=>h.ctx.accApply({mr:1,ls:{mr_pf1:'new'}},3),/Progresso anterior preservado/);
 assert.equal(h.map.get('mr_pf1'),'local');assert.equal(h.map.get('mr_deck3_S'),'deck');
 assert.equal(h.ACC.rev,2);assert.equal(h.ACC.su,'');assert.equal(h.getReloads(),0);
});
test('partial restore rolls back changed keys and removes newly inserted keys',()=>{
 const h=harness();h.ACC.rev=2;h.ACC.su='A';
 const store=h.ctx.MRStorage,remove=store.removeItem;
 store.removeItem=k=>{if(k==='mr_deck3_S')return;remove(k)};
 assert.throws(()=>h.ctx.accApply({mr:1,ls:{mr_pf1:'new',mr_deck3_NEW:'new deck'}},3),/Progresso anterior preservado/);
 assert.equal(h.map.get('mr_pf1'),'local');assert.equal(h.map.get('mr_deck3_S'),'deck');
 assert.equal(h.map.has('mr_deck3_NEW'),false);assert.equal(h.map.get('mr_auth'),'TOKEN');
 assert.equal(h.ACC.su,'');assert.equal(h.getReloads(),0);
});
test('unverifiable rollback warns rather than marking restore as completed',()=>{
 const h=harness();h.ACC.rev=2;h.ACC.su='A';
 const store=h.ctx.MRStorage,write=store.setItem;
 store.setItem=(k,v)=>{if(k==='mr_pf1'&&v==='local')return;if(k==='mr_deck3_NEW')throw Error('quota');write(k,v)};
 assert.throws(()=>h.ctx.accApply({mr:1,ls:{mr_pf1:'new',mr_deck3_NEW:'deck'}},3),/Não salve na nuvem/);
 assert.equal(h.ACC.su,'');assert.equal(h.ACC.rev,2);assert.equal(h.getReloads(),0);
});
test('unexpected top-level snapshot fields are rejected before storage changes',()=>{
 const h=harness();h.ACC.su='A';
 assert.throws(()=>h.ctx.accApply({mr:1,ls:{mr_pf1:'new'},extra:true},3),/dados não permitidos/);
 assert.equal(h.map.get('mr_pf1'),'local');assert.equal(h.ACC.su,'A');assert.equal(h.getReloads(),0);
});
test('historical restore committed by server but blocked locally does not reactivate autosave',async()=>{
 const h=harness();h.ACC.rev=3;h.ACC.su='A';h.setReply({ok:true,revision:4});
 const store=h.ctx.MRStorage,write=store.setItem;
 store.setItem=(k,v)=>{if(k==='mr_pf1'&&v==='historic')return;write(k,v)};
 await assert.rejects(h.ctx.mrHistoryRestore(1,3),/Progresso anterior preservado/);
 assert.equal(h.calls.length,2);assert.equal(h.map.get('mr_pf1'),'local');assert.equal(h.ACC.rev,3);
 assert.equal(h.ACC.su,'');assert.equal(h.ACC.saving,false);assert.equal(h.getReloads(),0);
});
