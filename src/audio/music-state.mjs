import {soundtrack} from './manifest.mjs';
export const musicTiming={fadeOut:2,fadeIn:2,confirmation:1,visibilityConfirmation:3,characterTailBars:2,minimumEnvironment:5,gameOverBars:3};
export const themes={title:'milk_baron_waltz_16bit',normal:'dairy_aristocracy',pool:'skimmy_dipping',dance:'pasteurised_disco',elias:'outstanding_debts',baron:'his_dairy_majesty',gambling:'the_house_always_wins',guard:'the_dairy_guard_baron_variant',staff:'at_your_service_retro_v3',mystic:'the_divine_dairy_unsettling',flirt:'dairy_attraction_casanova_v5',linInitial:'a_little_more_than_milk_v2',linAdvanced:'more_than_a_milkmaid',rich:'the_cream_of_society_v2',poor:'skimming_the_bottom',desperate:'udder_desperation_v2'};
const staff=new Set(['lin-waitress','blonde-waitress','female-waiter','male-waiter','handlebar-waiter','martini-waiter','creamery-bartender','edmund-vale','pipe','pillory-attendant']);
export function characterTheme(id){if(id==='dance')return themes.dance;if(id==='lifeguard')return themes.pool;if(id==='elias')return themes.elias;if(id==='baron')return themes.baron;if(id==='milk-mystic')return themes.mystic;if(id==='guard'||id==='dancer-guard'||id?.startsWith('practice-guard'))return themes.guard;if(staff.has(id))return themes.staff;return null;}
export function explorationTheme(coins){return coins>=176?themes.rich:coins>=50?themes.normal:coins>=25?themes.poor:themes.desperate;}
export function resolveMusic(state){
 const cue=(id,priority)=>({id,priority});
 if(state.mode==='gameover')return cue(null,0);
 if(state.mode!=='gameplay')return cue(themes.title,0);
 if(state.intervention){const id=characterTheme(state.intervention);if(id)return cue(id,1);}
 const d=state.dialogue;
 if(d){const id=characterTheme(d.character);if(d.scripted&&id)return cue(id,1);
  if(d.character==='lin-waitress'&&d.cue==='lin-initial')return cue(themes.linInitial,2);
  if(d.character==='lin-waitress'&&d.cue==='lin-advanced')return cue(themes.linAdvanced,2);
  if([themes.elias,themes.baron,themes.mystic].includes(id))return cue(id,2);
  if(d.cue==='flirt')return cue(d.character==='lin-waitress'?(d.flirts>=3?themes.linAdvanced:themes.linInitial):themes.flirt,2);
 }
 if(state.gambling)return cue(themes.gambling,3);
 if(d){const id=characterTheme(d.character);if(id)return cue(id,4);}
 if(state.zone==='pool')return cue(themes.pool,5);
 if(state.zone==='dance')return cue(themes.dance,5);
 return cue(explorationTheme(state.coins??100),6);
}
const metadata=new Map(soundtrack.map(track=>[track.id,track]));
export class MusicDirector{
 constructor({confirmation=musicTiming.confirmation,visibilityConfirmation=musicTiming.visibilityConfirmation,characterTailBars=musicTiming.characterTailBars,minimumEnvironment=musicTiming.minimumEnvironment}={}){
  Object.assign(this,{confirmation,visibilityConfirmation,characterTailBars,minimumEnvironment});
  this.current=null;this.since=0;this.candidate=null;this.candidateSince=0;
  this.visibleSince=new Map();this.confirmedZone=null;this.wasInDialogue=false;this.lastDialogue=null;this.tail=null;
 }
 clearCharacterTail(){this.tail=null;this.lastDialogue=null;}
 update(state,time,musicTime=time){
  // AudioContext time freezes in the background. Reset visibility if audio is
  // enabled late and its new clock starts behind the pre-audio fallback clock.
  if(musicTime<this.lastMusicTime){this.visibleSince.clear();this.tail=null;}
  this.lastMusicTime=musicTime;
  let effective=state;
  if(state.visibleZones!==undefined){
   const visible=state.visibleZones;
   if(this.confirmedZone&&!visible[this.confirmedZone])this.confirmedZone=null;
   const returning=this.wasInDialogue&&!state.dialogue;
   if(returning){
    // Restore the current visible scene directly after a conversation. Do not
    // fall back to general music while restarting the area-entry dwell timer.
    this.confirmedZone=this.confirmedZone??['dance','pool'].find(zone=>visible[zone])??null;
   }
   const eligible=[];
   for(const zone of ['dance','pool']){
    if(visible[zone]&&!state.worldObscured){
     if(!this.visibleSince.has(zone))this.visibleSince.set(zone,musicTime);
     if(musicTime-this.visibleSince.get(zone)>this.visibilityConfirmation)eligible.push(zone);
    }else this.visibleSince.delete(zone);
   }
   this.confirmedZone=this.confirmedZone??eligible[0]??null;
   effective={...state,zone:this.confirmedZone};
  }
  this.wasInDialogue=Boolean(state.dialogue);
  let next=resolveMusic(effective);
  const dialogue=state.dialogue;
  const characterCue=dialogue?resolveMusic({...state,intervention:null,gambling:false,zone:null}):null;
  const isCharacter=characterCue&&characterCue.priority<=4&&characterCue.id!==themes.gambling;
  if(state.mode!=='gameplay'){this.tail=null;this.lastDialogue=null;this.visibleSince.clear();this.confirmedZone=null;this.wasInDialogue=false;}
  else {
   if(!dialogue&&this.lastDialogue){
    const track=metadata.get(this.lastDialogue.id);
    if(track)this.tail={cue:this.lastDialogue,until:musicTime+this.characterTailBars*track.beats_per_bar*60/track.bpm};
   }
   this.lastDialogue=isCharacter?characterCue:null;
   if(isCharacter||(next.priority<5&&next.id!==this.tail?.cue.id))this.tail=null;
   if(this.tail){
    if(musicTime>=this.tail.until)this.tail=null;
    else if(next.priority>=5)next=this.tail.cue;
   }
  }
  if(next.id===this.current?.id){this.current=next;this.candidate=null;return null;}
  const confirmedArea=state.visibleZones!==undefined&&next.priority===5;
  if(!confirmedArea&&next.priority>=5&&this.current?.priority>=5){
   if(this.candidate?.id!==next.id){this.candidate=next;this.candidateSince=time;}
   if(time-this.candidateSince<this.confirmation||time-this.since<this.minimumEnvironment)return null;
  }
  this.current=next;this.since=time;this.candidate=null;return next;
 }
}
