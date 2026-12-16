'use strict';
// Keep tower progression and rewards intact, with equal resource rules.
function patchTower(html){
 const old='dif:TOW.on&&!gd?difOf(TOW.f,TOW.p):null';
 if(html.split(old).length!==2)throw Error('Tower initialization changed');
 return html.replace(old,'dif:null');
}
module.exports={patchTower};
