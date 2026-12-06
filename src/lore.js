/*25: deepen the existing campaign; dialogue/lore only, no terrain, rewards or new objectives. */
SH_META.version='hollowreach25-veyra-lore';
var N25_LORE={
 fall:['The Witness','The bell once warned us when a roof was failing. Then the court made it ring for waking, working, even mourning. I loosened your cage because I heard someone inside it refuse the rhythm. Follow the lanterns. Do not mistake breaking a cage for bringing its prisoners home.'],
 shelter:['The Pilgrim','My daughter Sera worked the lower looms. Her letters grew shorter as the bell rang longer. The last one said: I have left a space for you. I thought she meant a grave. If you find her, tell her I am still keeping the lamp lit. Bring me an answer, not a crown.'],
 refuge:['The Bellkeeper','I rang the first alarm when the looms began to fail. Veilmother ordered me to keep ringing so nobody would hear the workers below. I told myself a warning could not become a weapon. Then I watched people keep working through it. I do not ask you to forgive me. Open a road my bell cannot close.'],
 spindle:['Sera, the Last Weaver','I am the Pilgrim’s daughter. I stopped writing when letters began to count as stolen work. I kept a place in this weave for home, not for a grave. This spindle holds the service doors shut. Release it and the youngest can cross without climbing the broken stairs. A way out should fit more than its strongest traveller.'],
 reliquary:['Iri, the Namekeeper','My sister crossed the glass road. The court erased her name before anyone knew whether she had died. These marks are the people their records refuse to hold. I cannot promise that remembering will bring them back. I can refuse to let a ruler decide they never lived.'],
 workshop:['The Glasswright’s Apprentice','My master made glass to carry the warning farther. The court taught it to repeat a command. He keeps replacing cracked panes because he thinks silence will bring the roofs down. He has forgotten that hands can hold a roof without a bell ordering them. Stop him, and I can reforge a Needle that cuts the command, not the people carrying it.'],
 cistern:['Orr, the Cistern Keeper','The throne still has water. The lower wells do not. I kept the pumps running because one family was sleeping behind this wall. Turn this wheel and the service channel opens back to your road. I will hold it for the next family too. Saving a kingdom ought to begin somewhere smaller than a throne.'],
 watcher:['Nemi, the Watcher','I was taught to recognise the ruler’s procession by its bell. The one beyond Veilmother walks without an escort. I know those footsteps. I have heard them hesitate at this very stair. Be careful of someone who remembers your choices so well that she forgets you can make another.'],
 belfry:['The Bellkeeper','Veilmother carries the command. Veyra seals the exits. They call it protection because neither can bear to watch the kingdom fall. I used that word too. When the bell stops, the roofs will still need mending. That is not a reason to keep the workers chained beneath them.']};
for(var n25key in N25_LORE){var n25i=fIndex(n25key);if(n25i>=0){n15_lore[n25key]=N25_LORE[n25key];F_ROOMS[n25i].speech=[N25_LORE[n25key][1]];}}
var N25_STONES={
 seamer_rest:'Once this gate measured the weight a bridge could bear. The court changed its marks. Now it measures who is permitted to cross.',
 loom:'The first threads held up a roof. Later knots tethered the hands beneath it. No one recorded the day the repair became a restraint.',
 thread:'A warning knot should come loose when the danger passes. Every knot here has been tightened twice.',
 threadless:'Where the command cannot reach, the workers have tied loose threads between their doors. The knots can be opened from either side.',
 reliquary:'The rainmark lists no victories and names no rulers. Beside one name, Iri has left the space where an account of her sister’s death should be. The court’s silence is not proof that she never lived.',
 spindle:'The spindle binds the service gates to the royal road. Beneath its seal: For their safety. Someone has scratched a smaller crossing beside it, wide enough for children to walk together.',
 cistern:'The pump’s service wheel has been turned so often that the metal has worn to the shape of a hand. Beyond it, water runs toward rooms the throne has stopped counting.',
 watcher:'A needle-scratch beneath the broken bell reads: I remember standing here. A second line, deeper: Remembering is not the same as being right.'};
for(var n25stone in N25_STONES){var n25r=fIndex(n25stone);if(n25r>=0)F_ROOMS[n25r].inscription=N25_STONES[n25stone];}
F04_LORE.reliquary=['THE NAMES THE COURT REMOVED',N25_LORE.reliquary[1]];
F04_LORE.spindle=['A PLACE LEFT OPEN',N25_LORE.spindle[1]];
F04_LORE.cistern=['ONE FAMILY FIRST',N25_LORE.cistern[1]];
F04_LORE.watcher=['A FAMILIAR FOOTSTEP',N25_LORE.watcher[1]];
F04_BOSS_LINES[1]='This gate was built to hold a bridge together. I was ordered to keep it closed. I have forgotten which duty came first.';
F04_BOSS_LINES[2]='I held this roof through a hundred winters. Every thread you cut carries weight. Tell me who will hold it when you are gone.';
F04_BOSS_LINES[3]='I heard a warning break into a thousand voices. I gave it glass so none would be lost. Now you ask me to trust a silence I cannot repair.';
F04_BOSS_LINES[4]='No court commands this bell. No throne can claim its voice. Hear what the rigger chose to leave beyond their reach.';
F04_BOSS_LINES[7]='Every voice was different. I made them one, and the kingdom survived. Will you call that cruelty while its roofs still stand?';
F04_BOSS_LINES[8]='I opened these gates. The bell fell silent. Then the roofs fell. I remember being you, certain that an open door was the end of the story. I came back to stop us. Put down your Needle. I can keep them safe.';
var N25_SURVIVORS=[
'Sera is here. All this time I thought her silence meant I had lost her. You did not bring back the old kingdom. You brought my daughter somewhere she could answer. Leave the crown. We have a home to mend.',
'I will not ring until someone asks me to. If a roof is failing, I will name the house and go there myself. A warning should tell people what is wrong, not what they must become. Remembering my part is where the work starts.',
'The space in my weaving was for a homecoming. I can fill it now. There are still people on the other roads, and rooms that need a roof. Next time I tie a crossing, the ones using it will help me choose where it goes.',
'My sister is not here. An open gate cannot undo that. But nobody beyond it can order me to forget her. Tonight I will say the names of the lost and the living. Neither list belongs to a ruler.'];
var n25_near=fNearby;fNearby=function(p){var o=n25_near(p);if(o&&o.type==='survivor13'){var role=Math.round((o.x-24)/3);if(role>=0&&role<4)o.line=N25_SURVIVORS[role];}return o;};
;null;

function n25_loreFor(p,id){var base=N25_LORE[id]||n15_lore[id],text=base[1],r=p.run;if(id==='spindle'&&r.discoveries.spindle)text='You opened it. A way out that does not ask for a crown. I can leave the loom without leaving everyone behind. If you see the Pilgrim before I do, say I am coming home, not that the work is finished.';else if(id==='reliquary'&&r.discoveries.rainmark)text='You read them. Now someone beyond this chamber can say what the court erased. Remember my sister without promising to bring her back. A name is not a debt the living must die trying to repay.';else if((id==='refuge'||id==='belfry')&&r.defeated[7])text='The command is gone. Listen: people are calling to one another without waiting for the bell. The roofs still need mending. This time I will ask for help, and leave room for someone to say no.';else if(id==='workshop'&&r.defeated[3])text='The glass is quiet enough to hear the hammer again. Your Needle can cut a command; mine can help repair what carried it. Neither of us has to inherit our master’s mistake.';else if(id==='fall'&&r.defeated[1])text='The brass gate is open. Good. Now remember why you crossed it. A broken lock is only a beginning if the people behind it can walk away.';return[base[0],text];}
;null;
