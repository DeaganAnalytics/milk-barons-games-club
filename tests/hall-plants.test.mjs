import test from 'node:test';
import assert from 'node:assert/strict';
import {HALL_PLANTS,HALL_PLANT_WIDTH,HALL_PLANT_HEIGHT,HALL_CENTER,ROOM_WIDTH,MILK_POOL,WEST_EDGE,EAST_EDGE,NORTH_EDGE,SOUTH_TRIM_Y,PRACTICE_RANGE,DANCE_FLOOR,RUGS,guestEnclosure,insideGuestEnclosure,isBlocked,insidePracticeRange,routeAroundBaron} from '../src/room.mjs';
import {createPlayer, movePlayer} from '../src/player.mjs';
import {partyGuests} from '../src/party-guests.mjs';
const away={x:99999,y:99999};

test('ten plants occupy the requested corners, door pair, rug wall pair, speaker side and pool side',()=>{
 assert.equal(HALL_PLANTS.length,10);assert.equal(new Set(HALL_PLANTS.map(p=>p.id)).size,10);
 const at=id=>HALL_PLANTS.find(p=>p.id===id);
 assert.equal(at('door-west').x+at('door-east').x,2*HALL_CENTER.x);assert.equal(at('door-west').y,at('door-east').y);
 assert.equal(at('west-rug').y,at('east-rug').y);
 assert.ok(RUGS.some(rug=>rug.x<HALL_CENTER.x&&rug.y===at('west-rug').y-HALL_PLANT_HEIGHT/2));
 assert.ok(at('dj-speaker').x-HALL_PLANT_WIDTH/2>DANCE_FLOOR.x+235,'plant clears the right speaker artwork');
 const poolPlant=at('pool-east');
 assert.ok(poolPlant.x-HALL_PLANT_WIDTH/2>MILK_POOL.x+238,'pool-side plant artwork clears the pool rim');
 assert.ok(poolPlant.x-HALL_PLANT_WIDTH/2<MILK_POOL.x+260,'pool-side plant sits just beside the pool');
 assert.equal(poolPlant.y,MILK_POOL.y+26);
 const southeast=at('southeast');assert.ok(southeast.y-HALL_PLANT_HEIGHT>PRACTICE_RANGE.south,'foliage clears the range, not only its collision base');
 for(const plant of HALL_PLANTS){if(plant.id.startsWith('north')||plant.id.startsWith('door'))assert.ok(plant.y-HALL_PLANT_HEIGHT>NORTH_EDGE+154,'foliage must clear the north wall base');assert.ok(plant.x-HALL_PLANT_WIDTH/2>WEST_EDGE+40);assert.ok(plant.x+HALL_PLANT_WIDTH/2<EAST_EDGE-40);assert.ok(plant.y<SOUTH_TRIM_Y);assert.ok(!insidePracticeRange(plant.x,plant.y,plant.halfWidth));}
});

test('plant bases collide while foliage remains walkable and NPC routes detour around pots',()=>{
 const plant=HALL_PLANTS.find(p=>p.id==='west-rug');
 assert.equal(isBlocked(plant.x,plant.y,13,away),true);
 assert.equal(isBlocked(plant.x,plant.y-35,13,away),false,'foliage must not block the entire artwork rectangle');
 const from={x:plant.x,y:plant.y-70,radius:14},target={x:plant.x,y:plant.y+70};
 const route=routeAroundBaron(from,target,away);assert.ok(route.length>1,'NPC must route around the urn');
 let previous=from;
 for(const next of route){for(let i=1;i<=30;i++){const x=previous.x+(next.x-previous.x)*i/30,y=previous.y+(next.y-previous.y)*i/30;assert.equal(isBlocked(x,y,14,away,previous),false);}previous=next;}
 assert.deepEqual(route.at(-1),target);
});

test('all plants remain reachable with and without the ladies ropes, and both guests remain enclosed',()=>{
 const saved=guestEnclosure.active;
 try{
  for(const active of [false,true]){
   guestEnclosure.active=active;
   const step=12,minX=WEST_EDGE+40,minY=NORTH_EDGE+164,cols=Math.floor((EAST_EDGE-39-minX)/step)+1,rows=Math.floor((SOUTH_TRIM_Y-16-minY)/step)+1;
   const cell=(x,y)=>Math.round((y-minY)/step)*cols+Math.round((x-minX)/step);
   const start=cell(HALL_CENTER.x,HALL_CENTER.y+228),visited=new Set([start]),queue=[start];
   for(let cursor=0;cursor<queue.length;cursor++){
    const id=queue[cursor],cx=id%cols,cy=Math.floor(id/cols);
    for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
     const nx=cx+dx,ny=cy+dy,n=ny*cols+nx;if(nx<0||nx>=cols||ny<0||ny>=rows||visited.has(n))continue;
     const x=minX+nx*step,y=minY+ny*step;
     if(isBlocked(x,y,13,away)||insidePracticeRange(x,y,13))continue;
     visited.add(n);queue.push(n);
    }
   }
   for(const plant of HALL_PLANTS){
    const reachable=queue.some(id=>{const x=minX+(id%cols)*step,y=minY+Math.floor(id/cols)*step;return Math.hypot(x-plant.x,y-plant.y)<=42;});
    assert.ok(reachable,`${plant.id} must be approachable with ropes ${active}`);
   }
   const southwest=HALL_PLANTS.find(p=>p.id==='southwest'),beside={x:WEST_EDGE+116,y:southwest.y-10};
   assert.equal(isBlocked(beside.x,beside.y,13,away),false,'corridor between southwest plant and rope must stay open');
   assert.ok(guestEnclosure.west-(southwest.x+southwest.halfWidth)>=36,'passage must fit Pip with clearance');
   if(active)for(const guest of partyGuests){assert.equal(insideGuestEnclosure(guest),true,guest.id);assert.ok(guest.x-22>guestEnclosure.west+5,'rope posts must not overlap the guests');}
  }
 }finally{guestEnclosure.active=saved;}
});

test("pushing behind any pot cannot put Pip's feet in front of its draw plane", () => {
 for (const plant of HALL_PLANTS) {
  const player={...createPlayer(),x:plant.x,y:plant.y-45};
  for(let step=0;step<100;step++)movePlayer(player,away,0,1.5);
  assert.ok(player.y+22<plant.y,`${plant.id}: Pip must still sort behind the plant when blocked`);
  assert.equal(isBlocked(player.x,player.y+1.5,player.radius,away,player),true);
  // The opposite side must stay in front rather than hiding Pip behind the urn.
  const front={...createPlayer(),x:plant.x,y:plant.y+45};
  for(let step=0;step<100;step++)movePlayer(front,away,0,-1.5);
  assert.ok(front.y+22>plant.y,`${plant.id}: Pip must sort in front when approaching from the south`);
 }
});
