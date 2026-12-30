// Positions in MR15_ROLES followed by projectile, bolt, heal and draw.
const quickCounts22=[1,2,2,3,0,2,2,1,2,3,1,1];
const quickElements22={F:'F',I:'I',L:'L',S:'S',H:'H',V:'S',B:'G',W:'A',R:'T',M:'F'};
const quickRing22='FILSHTGA';
function roles22(){
 return quickCounts22.flatMap((count,role)=>Array(count).fill(role))
}
if(typeof module!=='undefined')module.exports={roles22,quickElements22,quickRing22};
