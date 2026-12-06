import test from 'node:test';
import assert from 'node:assert/strict';
import {characterAttributes} from '../src/attributes.mjs';
import {createDancerConversation, dancerMoods} from '../src/dancer-dialogue.mjs';
import {invitationDanceReaction} from '../src/dance-invitation.mjs';

function attributes(values, run) {
  const before = {...characterAttributes}; Object.assign(characterAttributes,values);
  try {run();} finally {Object.assign(characterAttributes,before);}
}
const invite=(open,who)=>open('dancer-'+who).replies.find(reply=>reply.danceInvitation);

test('Coral invitation matrix preserves one-time outcomes and permanently excludes both girls only after the offensive approach',()=>{
  for(const eloquence of ['Low','Avg','High']) for(const intelligence of ['Low','Avg','High']) {
    attributes({eloquence,intelligence},()=>{
      const open=createDancerConversation(()=>true,()=>true);
      const option=invite(open,'coral'); const answer=option.next();
      assert.ok(dancerMoods.includes(answer.mood));
      assert.equal(invite(open,'coral'),undefined);
      assert.equal(option.next(),null,'stale button cannot replay');
      if(eloquence==='Low'&&intelligence==='Low') {
        assert.equal(option.playerMood,'happy');assert.equal(answer.text,'EXCUSE ME?!');
        assert.equal(answer.replies[0].playerMood,'sorry');
        assert.equal(answer.replies[0].next.text,"JADE! LET'S GET AWAY FROM THIS ONE!");
        assert.equal(answer.action,undefined);
        for(const who of ['coral','jade']) {
          const blocked=open('dancer-'+who);
          assert.equal(blocked.mood,'deadpan');
          assert.equal(blocked.text,who==='coral'?'Ugh. Not you again.':'Coral told me what you said. Go away.');
          assert.equal(blocked.replies.length,1);assert.equal(blocked.replies[0].conversationExit,true);
          assert.equal(blocked.replies[0].next,null);
        }
        assert.ok(invite(open,'mascot'));assert.ok(invite(open,'guard'));
        assert.ok(invite(createDancerConversation(),'coral'),'new game resets exclusion');
      } else {
        assert.equal(answer.action,'danceWithCoral');assert.ok(invite(open,'jade'));
        if(eloquence==='Low')assert.equal(answer.mood,'laughing');
        if(eloquence==='High')assert.equal(option.label,'Hey, gorgeous. Think you can keep up with me?');
      }
    });
  }
});

test('Jade refusal consumes only her invitation; successful group invitations take precedence over Coral responses in either order',()=>{
  for(const eloquence of ['Low','Avg','High']) for(const order of [['jade','coral'],['coral','jade']]) {
    attributes({eloquence,intelligence:'Avg'},()=>{
      const open=createDancerConversation();
      for(const who of order) {
        const answer=invite(open,who).next();
        assert.equal(invite(open,who),undefined);
        if(who==='jade'&&eloquence==='Low') {
          assert.equal(answer.action,undefined);assert.equal(answer.mood,'reserved');
          assert.ok(open('dancer-jade').replies.some(reply=>reply.label==='What do you think of the DJ?'));
        } else if(who==='coral'&&order[0]==='jade'&&eloquence!=='Low') {
          assert.equal(answer.text,'We just did!');assert.equal(answer.action,undefined);
        } else assert.equal(answer.action,who==='jade'?'danceWithJade':'danceWithCoral');
      }
    });
  }
});

test('Jade cow topic needs Keen Senses as well as both existing eligibility conditions',()=>{
  for(const keenSenses of ['Low','Avg','High']) for(const heard of [false,true]) for(const asked of [false,true]) {
    attributes({keenSenses},()=>{
      const open=createDancerConversation(()=>heard,()=>asked);
      assert.equal(open('dancer-jade').replies.some(reply=>reply.label==='By the Great Cow! You said cow guard!'),keenSenses!=='Low'&&heard&&asked);
    });
  }
});

test('post-dance reactions select the correct speaker for every eligible group Dexterity/Eloquence combination',()=>{
  const expected={
    Low:{Avg:['jade',"I think you've stepped on every single one of my toes."],High:['jade',"You're definitely better at flirting than dancing."]},
    Avg:{Avg:['jade','That was fun!'],High:['jade','We should do that again sometime!']},
    High:{Avg:['jade',"You're actually a really good dancer!"],High:['coral','JADE! CAN WE KEEP HIM?!']}
  };
  for(const dexterity of ['Low','Avg','High'])for(const eloquence of ['Avg','High']) {
    const reaction=invitationDanceReaction(true,{dexterity,eloquence});
    assert.deepEqual([reaction.speaker,reaction.text],expected[dexterity][eloquence]);
  }
  assert.equal(invitationDanceReaction(false,{dexterity:'Low',eloquence:'Low'}).text,'HAHAHAHA! MY POOR TOES!');
  assert.equal(invitationDanceReaction(false,{dexterity:'Low',eloquence:'High'}).text,'HAHAHAHA! I THOUGHT I WAS SUPPOSED TO KEEP UP WITH YOU?!');
  assert.equal(invitationDanceReaction(false,{dexterity:'High',eloquence:'Avg'}).text,'OH MY MILK! YOU CAN DANCE!');
  assert.equal(invitationDanceReaction(false,{dexterity:'High',eloquence:'Low'}).text,"WOW! You're much better at dancing than talking!");
});
