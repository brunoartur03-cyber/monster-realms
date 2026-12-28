'use strict';
const {setTimeout:delay}=require('node:timers/promises');
// Playwright 1.51 can hit CSP on subsequent polls of waitForFunction.
// Keep polling on the Node side, with the same conditions and deadlines.
async function waitGuestView(page,predicate,timeout=30000){
 const deadline=Date.now()+timeout;
 do{
  if(await page.evaluate(predicate))return;
  await delay(50);
 }while(Date.now()<deadline);
 throw new Error('Guest view did not become ready within '+timeout+' ms: '+predicate);
}
module.exports={waitGuestView};
