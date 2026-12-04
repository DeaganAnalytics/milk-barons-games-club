import {HALL_CENTER, NORTH_EDGE, SIDE_RUGS} from './room.mjs';

// Wall art coordinates and reachable inspection points share one definition.
export const HALL_ARTWORKS = [
  {id: 'artwork-burgundy-banner', asset: 'burgundy-banner',
    x: HALL_CENTER.x - 170, top: NORTH_EDGE + 43, width: 62, height: 93},
  {id: 'artwork-red-banner', asset: 'red-banner',
    x: HALL_CENTER.x + 170, top: NORTH_EDGE + 43, width: 62, height: 93},
  ...SIDE_RUGS.map((rug, index) => ({
    id: index === 0 ? 'artwork-west-tapestry' : 'artwork-east-tapestry',
    asset: 'tapestry',
    x: rug.x, top: NORTH_EDGE + 28, width: 112, height: 130
  }))
].map(artwork => ({...artwork, kind: artwork.asset === 'tapestry' ? 'tapestry' : 'banner',
  title: artwork.asset === 'tapestry' ? 'Tapestry' : 'Banner', y: NORTH_EDGE + 172, radius: 24,
  portrait: new URL('../assets/dialogue/artwork/' + (artwork.asset === 'tapestry' ? 'tapestry' : 'banner') + '.webp', import.meta.url)}));

export const hallArtworkById = new Map(HALL_ARTWORKS.map(artwork => [artwork.id, artwork]));

