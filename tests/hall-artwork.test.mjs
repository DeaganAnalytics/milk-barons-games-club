import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {HALL_ARTWORKS, hallArtworkById} from '../src/hall-artwork.mjs';
import {dialoguePortraitInventory} from '../src/dialogue.mjs';
import {HALL_CENTER, SIDE_RUGS, NORTH_EDGE, HALL_PLANTS, isBlocked, nearestInteraction} from '../src/room.mjs';

const away = {x: 99999, y: 99999};

test('four artwork inspections match the existing two banners and two tapestries', () => {
  assert.equal(HALL_ARTWORKS.length, 4);
  assert.equal(hallArtworkById.size, 4);
  const [burgundy, red, west, east] = HALL_ARTWORKS;
  assert.deepEqual([burgundy.asset, red.asset, west.asset, east.asset], ['burgundy-banner','red-banner','tapestry','tapestry']);
  assert.deepEqual([burgundy.x,red.x], [HALL_CENTER.x-170,HALL_CENTER.x+170]);
  assert.deepEqual([west.x,east.x], SIDE_RUGS.map(rug => rug.x));
  for (const art of HALL_ARTWORKS) {
    assert.ok(art.top+art.height <= NORTH_EDGE+160);
    assert.equal(isBlocked(art.x,art.y,13,away),false,'inspection point lies on accessible floor');
    const plants = HALL_PLANTS.map(p => ({...p,id:'pot-plant',radius:20}));
    assert.equal(nearestInteraction(art,away,null,[],[...HALL_ARTWORKS,...plants]).id,art.id);
  }
});

test('four independent artwork targets use exactly two lightweight shared portraits', () => {
  const {catalogue} = dialoguePortraitInventory();
  assert.equal(new Set(HALL_ARTWORKS.map(a => a.portrait.href)).size,2);
  for (const art of HALL_ARTWORKS) {
    const entries = catalogue.filter(p => p.character === art.id);
    assert.equal(entries.length,1);
    assert.equal(entries[0].asset,art.portrait.href);
    assert.ok(statSync(art.portrait).size<150000);
  }
});

test('both banners share one portrait and both tapestries share another', () => {
  const [leftBanner,rightBanner,leftTapestry,rightTapestry] = HALL_ARTWORKS;
  assert.equal(leftBanner.portrait.href,rightBanner.portrait.href);
  assert.equal(leftTapestry.portrait.href,rightTapestry.portrait.href);
  assert.notEqual(leftBanner.portrait.href,leftTapestry.portrait.href);
  assert.deepEqual(HALL_ARTWORKS.map(a => a.title), ['Banner','Banner','Tapestry','Tapestry']);
});
