// PCG64 XSL-RR and Ziggurat normal port from NumPy 2.3.5 (BSD-3-Clause).
// Only the recovered arrangements' seed states are needed; no SeedSequence port.
import {ki_double,wi_double,fi_double,ziggurat_nor_r,ziggurat_nor_inv_r} from './ziggurat.mjs';
const mask64=(1n<<64n)-1n,mask128=(1n<<128n)-1n;
export function numpyRandom(seed=42,stateOverride){
 const seeds={12:[287820662789174611121686965811335717241n,141594020766391051164819261345714058667n],42:[274674114334540486603088602300644985544n,332724090758049132448979897138935081983n]};
 let [state,inc]=seeds[seed];if(stateOverride!==undefined)state=stateOverride;let cached=null;
 function raw(){state=(state*47026247687942121848144207491837523525n+inc)&mask128;const x=((state>>64n)^state)&mask64,rot=state>>122n;return ((x>>rot)|(x<<((-rot)&63n)))&mask64;}
 function uniform(){return Number(raw()>>11n)/9007199254740992;}
 function binary(){let u;if(cached!==null){u=cached;cached=null;}else{const r=raw();u=Number(r&0xffffffffn);cached=Number(r>>32n);}return u>=2147483648?1:-1;}
 function normal(){for(;;){let r=raw();const idx=Number(r&255n);r>>=8n;const sign=r&1n,rabs=(r>>1n)&0xfffffffffffffn;let x=Number(rabs)*wi_double[idx];if(sign)x=-x;if(Number(rabs)<ki_double[idx])return x;if(idx===0){for(;;){const xx=-ziggurat_nor_inv_r*Math.log1p(-uniform()),yy=-Math.log1p(-uniform());if(yy+yy>xx*xx)return (rabs>>8n)&1n?-(ziggurat_nor_r+xx):ziggurat_nor_r+xx;}}else if((fi_double[idx-1]-fi_double[idx])*uniform()+fi_double[idx]<Math.exp(-.5*x*x))return x;}}
 return {raw,uniform,binary,normal};
}
