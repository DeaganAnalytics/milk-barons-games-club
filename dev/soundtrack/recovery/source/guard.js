// Original guard variant, extracted from the prior Web Audio render.
// Uses tone, drum and noise from milk_baron_theme_studio.html.
function arrangeGuard(n,c,s,t){
 const root=c[0]-12;
 if(n){tone(n,t,step*.76,'sawtooth',.085,1700,.012);tone(n-12,t,step*.78,'square',.075,1300,.012)}
 if(s%2===0){tone(root+(s===4?7:0),t,step*1.55,'triangle',.23);tone(root+12,t,step*.75,'sawtooth',.06,900);drum(t,s%4===0)}
 else{for(const m of c)tone(m,t,step*.65,'sawtooth',.045,1400);if(s===3||s===7)noise(t,.07,.025,1800)}
}
