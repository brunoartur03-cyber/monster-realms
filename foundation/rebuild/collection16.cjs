'use strict';
const fs=require('node:fs'),path=require('node:path');
const ELEMENTS={
 F:['Fogo','Raposa das Brasas','Dragão de Basalto','🔥'],I:['Gelo','Lince Glacial','Serpe de Cristal','❄️'],
 L:['Raio','Falcão da Centelha','Grifo da Tempestade','⚡'],S:['Sombra','Pantera do Eclipse','Hidra de Obsidiana','🌑'],
 H:['Luz','Cervo Celestial','Leão do Alvorecer','☀️'],G:['Floresta','Lobo da Selva','Ent Ancestral','🌿'],
 A:['Água','Serpente Safira','Leviatã das Marés','💧'],T:['Terra','Escaravelho de Pedra','Colosso de Minério','🪨']
};
const CORE=[['chm','Projétil',1,'Cause 2 de dano a um monstro inimigo ou ao Guardião.'],['rai','Descarga',2,'Cause 3 de dano a um monstro inimigo ou ao Guardião.'],['luz','Restauração',2,'Cure 4 de vida de um monstro aliado ou do seu Guardião.'],['cha','Chamado',1,'Compre 2 cartas.']];
const EXPANSION=[
 ['mr16ward','Proteção',2,'Escolha um monstro aliado: cure 1 de vida e conceda +1 de Guarda até o início do seu próximo turno.',100],
 ['mr16spark','Investida',2,'Cause 1 de dano a um monstro inimigo. Se ele sobreviver e restarem até 2 cartas na sua mão, compre 1 carta.',100],
 ['mr16rally','Convergência',3,'Cure 1 de vida de até dois monstros aliados mais feridos. Apenas o primeiro recebe +1 de Ataque até o próximo turno aliado.',140]
];
function makeCatalog(){
 const cards={},paid=[],free={};
 for(const [el,[name,small,big,icon]] of Object.entries(ELEMENTS)){
  free[el]={};
  for(const [effect,role,c,x] of CORE){
   const id='mr16'+el.toLowerCase()+effect;free[el][effect]=id;
   cards[id]={n:role+' de '+name,t:'s',e:el,c,x,mrSpell:effect,ic:icon,mr16:1};
  }
  for(const [effect,role,c,x,price] of EXPANSION){
   const id='mr16'+el.toLowerCase()+effect.slice(4);cards[id]={n:role+' de '+name,t:'s',e:el,c,x,mrSpell:effect,ic:icon,mr16:1,price};paid.push(id);
  }
  for(const [j,n,c,a,g,h,ability,magnitude,x,price,model] of [
   [0,small,2,2,0,3,'sh',2,'Ao invocar: cure 2 de vida do Guardião.',120,'gol'],
   [1,big,4,3,1,5,'dr',1,'Ao ser destruído: compre 1 carta.',180,'cin']
  ]){
   const id='mr16'+el.toLowerCase()+'m'+j;
   cards[id]={n,t:'m',e:el,c,a,g,h,[ability]:magnitude,x,price,md:model,ic:icon,mr16:1,artIndex:Object.keys(ELEMENTS).indexOf(el)*2+j};paid.push(id);
  }
 }
 return {cards,paid,free};
}
function spellKind(cards,id){return cards[id]?.mrSpell||id}
function migrateCoreDeck(saved,free){
 const result={...saved};for(const [old,id] of Object.entries(free)){const count=Math.max(0,Math.min(3,Math.floor(+result[old]||0)))+Math.max(0,Math.min(3,Math.floor(+result[id]||0)));delete result[old];if(count)result[id]=Math.min(3,count);}
 return result;
}
function purchaseCards(state,ids,price,save){
 if(!Number.isSafeInteger(price)||price<0||!Number.isFinite(state.c)||state.c<price||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>state.own?.[id]))return false;
 const old=state.own,coins=state.c;state.own={...(old||{})};for(const id of ids)state.own[id]=1;state.c-=price;
 try{if(save())return true}catch(_){}
 state.own=old;state.c=coins;return false;
}
function patchCollection(html){
 const once=(a,b)=>{const i=html.indexOf(a);if(i<0||html.indexOf(a,i+a.length)>=0)throw Error('Collection marker changed: '+a.slice(0,100));html=html.slice(0,i)+b+html.slice(i+a.length)};
 const range=(a,b,v)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0||html.indexOf(a,i+a.length)>=0)throw Error('Collection block changed: '+a.slice(0,100));html=html.slice(0,i)+v+html.slice(j)};
 const catalog=makeCatalog();
 // Declared after calibrated starter definitions; free elemental versions replace only
 // the four equivalent spells. All original decks and ownership remain recoverable.
 once('const RAREIDS=Object.keys(C).filter(k=>!Object.values(MR15_LEGACY).some(o=>o[k]));', 'const RAREIDS=Object.keys(C).filter(k=>!Object.values(MR15_LEGACY).some(o=>o[k]));');
 once('const MR15_BASE={},MR15_OLD={},MR15_NEW={};',`const MR15_BASE={},MR15_OLD={},MR15_NEW={};
 const MR16_CATALOG=${JSON.stringify(catalog)};
 const MR16_CORE=new Set(${JSON.stringify(CORE.map(e=>e[0]))});
 Object.assign(C,MR16_CATALOG.cards);RAREIDS.push(...MR16_CATALOG.paid);
 for(const [id,c] of Object.entries(MR16_CATALOG.cards))if(c.t==='m')MR15_BASE[id]={a:c.a,g:c.g,h:c.h};
 const mr16Spell=id=>C[id]?.mrSpell||id;
 ${migrateCoreDeck.toString()}
 ${purchaseCards.toString()}`);
 once('DPRE[el]={...d,chm:3,rai:3,luz:2,cha:2};','const sp=MR16_CATALOG.free[ELEM(el)];DPRE[el]={...d,[sp.chm]:3,[sp.rai]:3,[sp.luz]:2,[sp.cha]:2};');
 // Existing profiles retain their composition; their four starter spell IDs
 // are converted in memory to the corresponding elemental versions.
 once("if(d&&typeof d==='object'){const r={};let n=0;dks().forEach(k=>{r[k]=", "if(d&&typeof d==='object'){const migrated=migrateCoreDeck(d,MR16_CATALOG.free[ELEM(DEL)]);const r={};let n=0;dks().forEach(k=>{r[k]=");
 once("Math.floor(+d[k])||0));n+=r[k]","Math.floor(+migrated[k])||0));n+=r[k]");
 once("function dks(){const base=[...Object.keys(DPRE[DEL]),...rareOwned().filter(k=>C[k].e===ELEM(DEL)||C[k].e==='N')];const sp=Object.keys(C).filter(k=>C[k].t==='s'&&(DNK.some(e=>DPRE[e][k]||MR15_LEGACY[e][k])||(PF.own||{})[k]));return [...new Set([...base,...sp])]}",
 "function dks(){const el=ELEM(DEL),base=[...Object.keys(DPRE[DEL]),...rareOwned().filter(k=>C[k].e===el||C[k].e==='N')];const sp=Object.keys(C).filter(k=>C[k].t==='s'&&!C[k].mr16&&!MR16_CORE.has(k)&&(DNK.some(e=>MR15_LEGACY[e][k])||(PF.own||{})[k]));return [...new Set([...base,...sp])]}");
 once("const need=id=>['chm','mur','veu','luz','rai','fur','gel','pil','dre','mal'].includes(id);","const need=id=>['chm','mur','veu','luz','rai','fur','gel','pil','dre','mal','mr16ward','mr16spark'].includes(mr16Spell(id));");
 once("function vt(i,id){const o=G.p[1-i],w=G.p[i];","function vt(i,id){id=mr16Spell(id);const o=G.p[1-i],w=G.p[i];if(id==='mr16ward')return w.f.map(m=>({s:i,m}));if(id==='mr16spark')return o.f.filter(m=>!m.veil).map(m=>({s:1-i,m}));");
 // Preserve original card identity in the graveyard, effects, art and logs.
 const start=html.indexOf("if(id==='chm')hit(t,2);"),end=html.indexOf('clean()}\nfunction attack',start);
 if(start<0||end<0)throw Error('Spell rule block missing');
 const effects=html.slice(start,end).replace(/\bid\b/g,'kind');
 html=html.slice(0,start)+"const kind=mr16Spell(id);if(kind==='mr16ward'){heal(t,1);t.m.gb+=1}else if(kind==='mr16spark'){hit(t,1);if(t.m.hp>0&&p.hand.length<=2)draw(p,1)}else if(kind==='mr16rally'){p.f.slice().sort((a,b)=>(b.mh-b.hp)-(a.mh-a.hp)||atk(b)-atk(a)).slice(0,2).forEach((m,j)=>{if(j===0){m.ab=(m.ab||0)+1;m.rallyBonus=(m.rallyBonus||0)+1}heal({s:i,m},1)})}else "+effects+html.slice(end);
 once('function aiSpell(id){const p=G.p[1],e=G.p[0];',`function aiSpell(id){id=mr16Spell(id);const p=G.p[1],e=G.p[0];
 if(id==='mr16ward'){const m=p.f.slice().sort((a,b)=>(b.mh-b.hp)-(a.mh-a.hp))[0];return m&&e.f.length&&m.gb<3?{s:3+Math.min(1,m.mh-m.hp),t:{s:1,m}}:false}
 if(id==='mr16spark'){const m=e.f.filter(x=>!x.veil).sort((a,b)=>a.hp-b.hp)[0];return m&&(m.hp===1||p.hand.length<=3)?{s:m.hp===1?8:2.5,t:{s:0,m}}:false}
 if(id==='mr16rally')return p.f.length>=2?{s:2+p.f.filter(m=>m.hp<m.mh).slice(0,2).length}:false;`);
 for(const marker of ['function mrHardSpell(id,base,p,e){','function mrBalanceHardSpell(id,base,p,e){','function mr13Spell(id,base,p,e,g){','function mrStyleScore(style,card,id,own,enemy){']){
  // Style scoring needs the original card object but recognizes the effect.
  once(marker,marker+'id=mr16Spell(id);');
 }
 // mr13Spell later reads C[id] for style score; the new virtual effect IDs
 // are not actual cards. Keep the reference to the original printed card.
 once('function mr13Spell(id,base,p,e,g){id=mr16Spell(id);','function mr13Spell(id,base,p,e,g){const printed=C[id];id=mr16Spell(id);');
 once('mrStyleScore(g.mrStyle,C[id],id,p,e)','mrStyleScore(g.mrStyle,printed,id,p,e)');
 // Keep upgrades already purchased for the legacy projectile/bolt cards.
 once('function mr15Upgrade(id){return PF.up15?.[id]===1?1:0}','function mr16UpgradeKey(id){const role=mr16Spell(id);return MR16_CORE.has(role)?role:id}\nfunction mr15Upgrade(id){return PF.up15?.[mr16UpgradeKey(id)]===1?1:0}');
 once('PF.up15={...(prev||{}),[id]:1};','PF.up15={...(prev||{}),[mr16UpgradeKey(id)]:1};');
 html=html.replaceAll('MR15_DAMAGE.includes(id)','MR15_DAMAGE.includes(mr16Spell(id))');
 once("const ids=Object.keys(C).filter(mr15Available).sort", "const ids=Object.keys(C).filter(id=>!MR16_CORE.has(id)&&mr15Available(id)).sort");
 // The expanded shop has deliberate purchases, predictable prices, no duplicate
 // payment for owned cards and filterable cards; keep cosmetic items and upgrades.
 once("...RAREIDS.map(k=>({t:'card',id:k,n:C[k].n,p:100+C[k].c*40,d:EM[C[k].e]+' '+EN[C[k].e]+' · custo '+C[k].c})),",
 "...RAREIDS.map(k=>({t:'card',id:k,n:C[k].n,p:C[k].price??(100+C[k].c*40),d:EM[C[k].e]+' '+EN[C[k].e]+' · custo '+C[k].c})),");
 once("function buyItem(i){const it=shopItems()[i];if(!it)return;","function buyItem(i){const it=shopItems()[i];if(!it)return;if(it.t==='card')return mr16BuyCard(it.id);");
 once("if(it.t==='pk'){const cnt=[1,2,4][+it.id.slice(2)];if(PF.c<it.p){msg='Moedas insuficientes ('+it.p+' necessárias).';uiSfx('err');return render()}PF.c-=it.p;const got=[];for(let j=0;j<cnt;j++){const id=RAREIDS[Math.floor(Math.random()*RAREIDS.length)];PF.own[id]=1;got.push(C[id].n)}pfSave();uiSfx('buy');msg='Pacote aberto: '+got.join(', ');return render()}",
 "if(it.t==='pk'){msg='Escolha as cartas diretamente no catálogo, sem sorteios ou duplicatas.';return render()}");
 // Replace old card-list markup while retaining the other store categories.
 once("shopItems().forEach((it,i)=>{\n  if(it.t!==last)", "shopItems().forEach((it,i)=>{\n  if(it.t==='card'||it.t==='pk')return;\n  if(it.t!==last)");
 once("A.innerHTML=wrapM('Loja',`<p class=\"mt-p\">Compre com moedas ganhas em missões e fases da Torre. Auras valem para o Guardião escolhido.</p>${h}`)}",
 "A.innerHTML=wrapM('Loja',`<p class=\"mt-p\">Suas moedas: <b>🪙 ${PF.c}</b> · Escolha cartas para sua coleção. Use moedas do jogo, sem dinheiro real.</p><section id=\"mr16Catalog\"></section>${h}`);mr16Shop()}");
 // The floating install prompt used to cover the lobby dock. Keep it in settings.
 once("(scr==='cfg'||scr==='lobby'||scr==='menu')&&!app.querySelector('.instBtn')", "scr==='cfg'&&!app.querySelector('.instBtn')");
 // The legacy visual shop triples every price. Keep cosmetics unchanged,
 // but card prices now use the displayed, deliberately affordable catalog value.
 once("shopItems=function(){return o().map(it=>Object.assign(it,{p:it.p*3}))}","shopItems=function(){return o().map(it=>Object.assign(it,{p:it.t==='card'?it.p:it.p*3}))}");
 // Only the guest build replaces the legacy themed store.
 const local=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
 range("let SHV='';const mImg=", "{const o=act0;act0=function(k,i){\n if(k==='rkt')",local('shop21.js')+'\n');
 once('</body>','<style>'+local('shop21.css')+'</style></body>');
 // Reserved helper insertion next to the current shop, before users can interact.
 once("function mr15Shop(){",`
function mr16BuyCard(id){
 const it=shopItems().find(x=>x.t==='card'&&x.id===id);
 if(scr!=='shop'||!it)return false;
 if(!purchaseCards(PF,[id],it.p,pfSave)){msg=PF.own?.[id]?'Carta já adquirida.':PF.c<it.p?'Moedas insuficientes.':'Não foi possível salvar a compra.';render();return false}
 msg='Carta adquirida: '+C[id].n;uiSfx('buy');render();return true
}
function mr16Bundle(el){
 const ids=MR16_CATALOG.paid.filter(id=>C[id].e===el&&!PF.own?.[id]);
 return {ids,price:Math.floor(ids.reduce((n,id)=>n+C[id].price,0)*.85)}
}
function mr16BuyBundle(el){const {ids,price}=mr16Bundle(el);if(scr!=='shop'||!purchaseCards(PF,ids,price,pfSave)){msg='Pacote indisponível ou moedas insuficientes.';render();return false}msg='Coleção ampliada: '+ids.length+' cartas de '+EN[el]+'.';uiSfx('buy');render();return true}
let mr16ShopFilter={element:'current',type:'all',owned:'available',q:''};
function mr16Shop(){
 const host=document.getElementById('mr16Catalog');if(!host)return;
 const heading=document.createElement('h2');heading.textContent='Catálogo de cartas';host.appendChild(heading);
 const f=mr16ShopFilter,filters=document.createElement('div');filters.className='mr16-filters';host.appendChild(filters);
 const select=(key,label,opts)=>{const el=document.createElement('select');el.setAttribute('aria-label',label);for(const [v,n] of opts){const o=document.createElement('option');o.value=v;o.textContent=n;el.appendChild(o)}el.value=f[key];el.onchange=()=>{f[key]=el.value;paint()};filters.appendChild(el)};
 const input=document.createElement('input');input.type='search';input.placeholder='Buscar por nome ou habilidade';input.setAttribute('aria-label','Pesquisar cartas na loja');input.value=f.q;input.oninput=()=>{f.q=input.value;paint()};filters.appendChild(input);
 select('element','Filtrar elemento',[['current','Meu elemento'],['all','Todos os elementos'],...Object.keys(MR16_CATALOG.free).map(el=>[el,EN[el]]),['N','Neutras']]);
 select('type','Tipo de carta',[['all','Todas as cartas'],['m','Monstros'],['s','Magias']]);select('owned','Coleção',[['available','Disponíveis para compra'],['all','Todas'],['owned','Adquiridas']]);
 const bundle=document.createElement('div');bundle.className='mr16-bundle';host.appendChild(bundle);const grid=document.createElement('div');grid.className='mr16-store-grid';host.appendChild(grid);
 function paint(){
  grid.replaceChildren();const el=f.element==='current'?ELEM(DEL):f.element,q=mr13Normalize(f.q);
  bundle.replaceChildren();if(el!=='all'&&el!=='N'){const pack=mr16Bundle(el);if(pack.ids.length){const text=document.createElement('span');text.textContent='Coleção '+EN[el]+': '+pack.ids.length+' cartas novas restantes · 15% de desconto';const b=document.createElement('button');b.className='mb';b.textContent='Comprar coleção · 🪙 '+pack.price;b.disabled=PF.c<pack.price;b.onclick=()=>mr16BuyBundle(el);bundle.append(text,b)}}
  const items=shopItems().filter(it=>it.t==='card').filter(it=>{const c=C[it.id];return (el==='all'||c.e===el||(f.element==='current'&&c.e==='N'))&&(f.type==='all'||c.t===f.type)&&(f.owned==='all'||(f.owned==='owned')===!!PF.own[it.id])&&(!q||mr13Normalize(c.n+' '+c.x).includes(q))}).sort((a,b)=>a.p-b.p||a.n.localeCompare(b.n));
  for(const it of items){const id=it.id,c=mrBalanceCard(id),tile=document.createElement('article');tile.className='mr16-store-card';tile.style.setProperty('--card-color',(EC[c.e]||EC.N)[0]);
   const preview=document.createElement('button');preview.type='button';preview.className='mr16-store-preview';preview.setAttribute('aria-label','Detalhes de '+c.n);preview.onclick=()=>mr14Details(id,null,{kind:'shop'});
   const img=document.createElement('img');img.src=mr14ArtURL(id);img.alt='';img.loading='lazy';
   const name=document.createElement('b');name.textContent=c.n;
   const meta=document.createElement('small');meta.textContent=(EN[c.e]||c.e)+' · '+(c.t==='m'?'Monstro':'Magia')+' · ⚡'+c.c;
   const stat=document.createElement('span');stat.textContent=c.t==='m'?'⚔ '+c.a+'  🛡 '+c.g+'  ♥ '+c.h:c.x;
   preview.append(img,name,meta,stat);tile.appendChild(preview);
   const b=document.createElement('button');b.type='button';b.className='mb';b.textContent=PF.own[id]?'Adquirida':'Comprar · 🪙 '+it.p;b.disabled=!!PF.own[id]||PF.c<it.p;b.onclick=()=>mr16BuyCard(id);tile.appendChild(b);grid.appendChild(tile)
  }
  if(!items.length){const p=document.createElement('p');p.textContent='Nenhuma carta neste filtro.';grid.appendChild(p)}
 }paint();
}
function mr15Shop(){`);
 once("const dTile=(k,i,mode)=>{const c=mrBalanceCard(k),ec=(EC[c.e]||EC.N)[0],img=cImg(k)","const dTile=(k,i,mode)=>{const c=mrBalanceCard(k),ec=(EC[c.e]||EC.N)[0],img=mr14ArtURL(k)");
 // mr14Art URL handles local SVGs; avoid bu() treating an encoded SVG as base64.
 once('background-image:url(${bu(img)})','background-image:url(\'${img}\')');
 // More readable elemental palette for newly added cards.
 once('const mr14ArtCache=new Map();',"Object.assign(mr14Palette,{G:mr14Palette.B,A:mr14Palette.W,T:mr14Palette.R});const mr14ArtCache=new Map();");
 const artFile=path.join(__dirname,'collection16-art.json');
 const art=fs.existsSync(artFile)?JSON.parse(fs.readFileSync(artFile,'utf8')):[];
 const neutrals=Object.fromEntries(Array.from('abcdef',suffix=>{
  const id='mr15'+suffix;
  const bytes=fs.readFileSync(path.join(__dirname,'neutrals',id+'.webp'));
  return [id,'data:image/webp;base64,'+bytes.toString('base64')];
 }));
 once('function mr14ArtURL(id){','const MR21_NEUTRAL='+JSON.stringify(neutrals)+';\nconst MR16_ART='+JSON.stringify(art)+';\nfunction mr14ArtURL(id){if(MR21_NEUTRAL[id])return MR21_NEUTRAL[id];if(Number.isInteger(C[id]?.artIndex)&&MR16_ART[C[id].artIndex])return MR16_ART[C[id].artIndex];');
 // All card UI paths use the same full image.
 range('const art=(SPV[id]&&(SPV[id].b||SPV[id].a||SPV[id].k||SPV[id].f)||SPR[id])?','\nconst tg=',"const art=\x60<div class=\"art\" data-em=\"\${EM[c.e]||''}\" style=\"background-image:url('\${mr14ArtURL(id)}');background-size:contain;background-color:#0008\"></div>\x60;");
 return html;
}
module.exports={makeCatalog,spellKind,migrateCoreDeck,purchaseCards,patchCollection};
