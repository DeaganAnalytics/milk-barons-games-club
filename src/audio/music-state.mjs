export const musicTiming={environment:2,dialogue:.7,dramatic:.3,title:1,confirmation:1,minimumEnvironment:5,gameOverBars:3};
export const themes={title:'milk_baron_waltz_16bit',normal:'dairy_aristocracy',pool:'skimmy_dipping',dance:'pasteurised_disco',elias:'outstanding_debts',baron:'his_dairy_majesty',gambling:'the_house_always_wins',guard:'the_dairy_guard_baron_variant',staff:'at_your_service_retro_v3',mystic:'the_divine_dairy_unsettling',flirt:'dairy_attraction_casanova_v5',linInitial:'a_little_more_than_milk_v2',linAdvanced:'more_than_a_milkmaid',rich:'the_cream_of_society_v2',poor:'skimming_the_bottom',desperate:'udder_desperation_v2'};
const staff=new Set(['lin-waitress','blonde-waitress','female-waiter','male-waiter','handlebar-waiter','martini-waiter','creamery-bartender','edmund-vale','pipe','pillory-attendant']);
export function characterTheme(id){if(id==='dance')return themes.dance;if(id==='elias')return themes.elias;if(id==='baron')return themes.baron;if(id==='milk-mystic')return themes.mystic;if(id==='guard'||id==='lifeguard'||id==='dancer-guard'||id?.startsWith('practice-guard'))return themes.guard;if(staff.has(id))return themes.staff;return null;}
export function explorationTheme(coins){return coins>=176?themes.rich:coins>=50?themes.normal:coins>=25?themes.poor:themes.desperate;}
export function resolveMusic(state,timing=musicTiming){
 const cue=(id,priority,fade,align='beat')=>({id,priority,fade,align});
 if(state.mode==='gameover')return cue(null,0,0);
 if(state.mode!=='gameplay')return cue(themes.title,0,timing.title);
 if(state.intervention){const id=characterTheme(state.intervention);if(id)return cue(id,1,timing.dramatic);}
 const d=state.dialogue;
 if(d){const id=characterTheme(d.character);if(d.scripted&&id)return cue(id,1,timing.dramatic);
  if(d.character==='lin-waitress'&&d.cue==='lin-initial')return cue(themes.linInitial,2,timing.dialogue);
  if(d.character==='lin-waitress'&&d.cue==='lin-advanced')return cue(themes.linAdvanced,2,timing.dialogue);
  if([themes.elias,themes.baron,themes.mystic].includes(id))return cue(id,2,timing.dialogue);
  if(d.cue==='flirt')return cue(d.character==='lin-waitress'?(d.flirts>=3?themes.linAdvanced:themes.linInitial):themes.flirt,2,timing.dialogue);
 }
 if(state.gambling)return cue(themes.gambling,3,.5);
 if(d){const id=characterTheme(d.character);if(id)return cue(id,4,timing.dialogue);}
 if(state.zone==='pool')return cue(themes.pool,5,timing.environment,'bar');
 if(state.zone==='dance')return cue(themes.dance,5,timing.environment,'bar');
 return cue(explorationTheme(state.coins??100),6,timing.environment,'bar');
}
export class MusicDirector{
 constructor({confirmation=musicTiming.confirmation,minimumEnvironment=musicTiming.minimumEnvironment,...timing}={}){this.timing={...musicTiming,...timing};this.confirmation=confirmation;this.minimumEnvironment=minimumEnvironment;this.current=null;this.since=0;this.candidate=null;this.candidateSince=0;}
 update(state,time){const next=resolveMusic(state,this.timing);if(next.id===this.current?.id){this.candidate=null;return null;}
  if(next.priority>=5&&this.current?.priority>=5){if(this.candidate?.id!==next.id){this.candidate=next;this.candidateSince=time;}
   if(time-this.candidateSince<this.confirmation||time-this.since<this.minimumEnvironment)return null;
  }
  this.current=next;this.since=time;this.candidate=null;return next;
 }
}
