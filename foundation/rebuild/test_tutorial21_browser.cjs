'use strict';
const assert=require('node:assert/strict');
module.exports=async function tutorial(page){
 const lesson=page.locator('.lesson21');
 const button=name=>lesson.getByRole('button',{name,exact:true}).click({timeout:6000});
 await lesson.waitFor({timeout:6000});
 const save=()=>page.evaluate(()=>JSON.stringify([PF.c,PF.own,PF.tp,PF.st,PF.ds]));
 const before=await save();
 for(const w of [320,844,390]){
  await page.setViewportSize({width:w,height:w===320?568:w===844?390:844});
  assert.ok(await lesson.evaluate(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().bottom<=innerHeight+1));
 }
 for(let j=0;j<4;j++)await lesson.locator('.d21-hand button').nth(j).click();
 assert.equal(await lesson.locator('[aria-pressed=true]').count(),3);
 await button('Trocar 3 e continuar');
 await button('Você joga de novo');
 assert.match(await lesson.innerText(),/cada ação/);
 for(const name of ['O rival joga ou passa','Passar também','Poupar a criatura','Ambos os lados sofrem dano','Barreira · custa 1','Usar Pulso']){
  await button(name);await button('Continuar')
 }
 await button('Ir para o lobby');assert.equal(await save(),before);
 assert.ok(await page.evaluate(()=>PF.learn21===1&&PF.tutd===1&&scr==='lobby'));
 await page.locator('.lhelp[data-k=tut]').first().click({timeout:5000});
 await button('Pular tutorial');
 // Simulate a returning Beta 20 guest, then verify one-time introduction.
 await page.evaluate(()=>{delete PF.learn21;pfSave()});
 await page.reload({waitUntil:'load',timeout:60000});await button('Pular tutorial');
 await page.reload({waitUntil:'load',timeout:60000});
 await page.locator('.asc-dock').waitFor({timeout:6000});
 assert.equal(await lesson.count(),0);assert.equal(await save(),before);
 console.log('TUTORIAL21 PASS · introduction, feedback, completion, skip, replay and prior local profile')
};
