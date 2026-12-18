
'use strict';
const NODE=typeof document==='undefined';
// Both the loaded server engine and browser must support the same match rules.
const MATCH_PROTOCOL='bf-rebalance-5';
let G=null,drag=null,panel='';
// Tuning guide: rates are seconds between attacks, speed is lane pixels/sec.
// Local Unity economy. Kill bonus stays opt-in to match the fixed payout model.
const ECON={win:150,lose:30,killCash:0,baseCost:100,growth:1.5,maxLevel:10,
  daily:60,adCash:100,adLimit:3,chestLimit:1,chestCash:160,adSeconds:3,
  quests:{craft:['Craft 5 cards',5,75],win:['Win 2 battles',2,100],kills:['Defeat 15 enemies',15,60]}};
const RULES={tick:1/30,start:85,rate:4,inc:[40,80,120],hp:520,soul:8,soulFee:10,attentionWindow:.75,healFraction:.35,
  firstWave:5,waveSpacing:22,spawnGap:2.2,cluster:3,near:65,starter:['knight','fireball','snare'],recent:3};
// Fixed card prices in Gold. Cash unlock prices remain in CARDS.
// V5 role-first, rarity-aware balance: [power-based Gold reference, fixed recipe-skill allowance, deployment cooldown seconds].
// No runtime speed discount; manual and Quick Craft pay the same price. Cash unlock prices are unchanged.
// One automatic short-range defense per castle, not per player.
const CASTLE_DEFENSE=Object.freeze({range:40,damage:12,interval:1.5,campaignEnemyDamage:6});
const CARD_BALANCE={
 knight:[65,5,5],
 archers:[75,5,6],
 wizard:[100,5,10],
 viking:[95,5,8],
 patrol:[120,10,13],
 fireball:[60,0,12],
 lightning:[45,0,7],
 heal:[85,0,18],
 freeze:[110,5,18],
 slow:[50,5,12],
 snare:[60,5,14],
 burst:[110,5,19],
 rebirth:[110,5,22],
 ward:[75,5,18],
 storm:[130,10,22],
 berserker:[105,10,10],
 necromancer:[125,10,14],
 guardian:[110,10,12],
 meteor:[110,10,13],
 blizzard:[65,10,12],
 rage:[90,10,15],
 chain:[105,10,12],
 prison:[85,10,16],
 ambush:[95,10,14],
 curse:[60,10,13],
 flame:[100,5,10],
 mage:[65,5,7],
 inferno:[100,10,17],
 wall:[95,10,16],
 golem:[100,5,11],
 arctic:[60,5,7],
 nova:[95,10,14],
 ground:[65,10,14],
 bones:[70,5,8],
 boneguard:[95,5,10],
 stormbone:[75,10,10],
 grave:[65,5,13],
 sentinel:[85,5,10],
 crystal:[95,5,13],
 barrier:[65,5,15]
};
const GOLD=Object.fromEntries(Object.entries(CARD_BALANCE).map(([id,[power,allowance]])=>[id,power-allowance]));
const COOLDOWN=Object.fromEntries(Object.entries(CARD_BALANCE).map(([id,values])=>[id,values[2]]));
const MAT={
 W:{name:'Wood',color:'#9a5825',path:'M12 2 5 10H8L3 17H10V22H14V17H21L16 10H19Z'},
 S:{name:'Stone',color:'#586680',path:'M2 16 6 7 14 3 21 9 22 16 14 21 6 20ZM6 7 13 11 21 9M13 11 10 20'},
 I:{name:'Iron',color:'#096c89',path:'M2 12 14 5 20 6 22 12 10 20 2 18ZM2 12 9 13 20 6M9 13 10 20'},
 X:{name:'Soul',color:'#793ada',path:'M12 2C13 8 21 9 20 15Q19 22 12 22Q3 21 4 14Q4 11 7 8L9 12Q13 8 12 2ZM12 14Q7 20 12 21Q17 20 12 14Z'}
};
Object.assign(MAT,{
 F:{name:'Fire',price:100,desc:'Burning attacks and area damage.',color:'#c2410c',path:'M13 2Q17 8 15 11L19 8Q24 20 12 22Q0 20 6 9L8 13Q12 9 13 2ZM12 14Q7 20 12 21Q16 20 12 14Z'},
 D:{name:'Ice',price:100,desc:'Freeze groups and slow advancing enemies.',color:'#0274bc',path:'M12 2V22M3 7L21 17M3 17L21 7M9 4L12 7L15 4M9 20L12 17L15 20M4 10L7 9L6 5M18 19L17 15L21 14M3 14L7 15L6 19M18 5L17 9L21 10'},
 B:{name:'Bone',price:90,desc:'Raise skeletons and field armored defenders.',color:'#705c75',path:'M4 15A3 3 0 0 0 6 21A3 3 0 0 0 10 17L17 10A3 3 0 0 0 21 6A3 3 0 0 0 15 4L14 7L7 14Z'},
 C:{name:'Crystal',price:110,desc:'Protect nearby allies or unleash magic.',color:'#b02387',path:'M2 9L7 3H17L22 9L12 22ZM2 9H22M7 3L9 9L12 22L15 9L17 3'}
});
['Light weapons and ranged allies.','Defensive patterns and spells.','Melee fighters and lightning.','Optional power boost in a spare cell.'].forEach((desc,i)=>Object.assign(MAT[Object.keys(MAT)[i]],{price:0,desc}));
for(const [id,m] of Object.entries(MAT))m.id=id;
MAT.X.path='M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z';
const U={
 flame:{name:'Flame Knight',hp:285,dmg:23,rate:1,range:16,speed:25,r:11,lab:'F',hero:1,burn:6,seconds:3},
 mage:{name:'Fire Mage',hp:85,dmg:23,rate:1.5,range:74,speed:20,r:10,lab:'M',hero:1,splash:36,shot:'#ea580c'},
 golem:{name:'Ice Golem',hp:420,dmg:14,rate:1.4,range:14,speed:17,r:13,lab:'G',hero:1,chill:48},
 arctic:{name:'Frost Archer',hp:75,dmg:15,rate:1.25,range:88,speed:24,r:9,lab:'F',hero:1,frost:0.9,shot:'#0ea5e9'},
 skeleton:{name:'Skeleton',hp:50,dmg:10,rate:1.1,range:13,speed:29,r:7,lab:'s',summon:1},
 boneguard:{name:'Bone Guardian',hp:320,dmg:20,rate:1.25,range:15,speed:21,r:11,lab:'B',hero:1,armor:5},
 sentinel:{name:'Crystal Sentinel',hp:240,dmg:22,rate:1.25,range:60,speed:21,r:11,lab:'C',hero:1,protect:70,reduction:0.25,shot:'#a855f7'},
 soldier:{name:'Soldier',hp:54,dmg:7,rate:.8,range:14,speed:29,r:8,lab:'S',cost:16,step:7},
 knight:{name:'Knight',hp:200,dmg:18,rate:1,range:16,speed:23,r:12,lab:'K',hero:1},
 archer:{name:'Archer',hp:42,dmg:9,rate:1.25,range:82,speed:26,r:8,lab:'A',hero:1},
 wizard:{name:'Wizard',hp:120,dmg:36,rate:1.5,range:76,speed:22,r:10,lab:'W',hero:1,splash:47,shot:'#9333ea'},
 viking:{name:'Viking',hp:155,dmg:45,rate:1,range:15,speed:34,r:10,lab:'V',hero:1},
 berserker:{name:'Berserker',hp:180,dmg:25,rate:0.85,range:15,speed:31,r:10,lab:'B',hero:1,fury:1.25},
 necromancer:{name:'Necromancer',hp:190,dmg:30,rate:1.4,range:75,speed:21,r:10,lab:'N',hero:1,raise:125,limit:3,shot:'#7e22ce'},
 guardian:{name:'Guardian',hp:370,dmg:19,rate:1.2,range:16,speed:22,r:12,lab:'G',hero:1,protect:56,reduction:0.25},
 shade:{name:'Shade',hp:50,dmg:10,rate:1.1,range:12,speed:25,r:6,lab:'n',summon:1},
 raider:{name:'Raider',hp:80,dmg:14,rate:1,range:14,speed:30,r:8,lab:'A',summon:1},
 grunt:{hp:74,dmg:11,rate:1,range:14,speed:22,r:8,lab:'C',gold:6},
 orb:{hp:49,dmg:13,rate:1.3,range:85,speed:19,r:8,lab:'R',gold:9,shot:'#b91c1c'},
 boss:{hp:840,dmg:40,rate:1.2,range:23,speed:14,r:17,sq:1,lab:'B',gold:60,splash:34}
};
const BASIC=['soldier'], KIND={hero:'Monster',spell:'Spell',trap:'Trap'};
const hero=(name,icon,price,recipe,...team)=>({name,icon,price,recipe,team,type:'hero'});
const magic=(name,icon,price,recipe,effect,power,trigger)=>({name,icon,price,recipe,effect,power,trigger,type:trigger?'trap':'spell'});
const CARDS={
 knight:hero('Knight','♞',0,['I','I','S'],'knight'),
 archers:hero('Archers ×3','➶',110,['WIW'],'archer','archer','archer'),
 wizard:hero('Wizard','✦',150,['S','W','W'],'wizard'),
 viking:hero('Viking','⚒',135,['II','W.'],'viking'),
 patrol:hero('Patrol','⚑',210,['WIW','.I.','.S.'],'knight','archer','archer'),
 fireball:magic('Kaboom','☀',0,['SI'],'fire',42),
 lightning:magic('Lightning','ϟ',100,['S.','.S'],'bolt',155),
 heal:{...magic('Heal','✚',120,['S','W'],'heal',90),healFraction:.3,healCap:200},
 freeze:magic('Freeze','❄',160,['IS','SI'],'freeze',5.5),
 slow:magic('Slow','◷',95,['WSW'],'slow',7),
 snare:magic('Snare','⌖',0,['W.','WS'],'freeze',3.5,'middle'),
 burst:magic('Burst','✹',155,['ISI','.W.'],'fire',105,'group'),
 rebirth:{...magic('Rebirth','♥',145,['.W.','SIS'],'heal',155,'fallen'),healFraction:.45,healCap:320},
 ward:magic('Ward','⬟',125,['SS','IW'],'slow',10,'gate'),
 storm:{...magic('Storm','☇',180,['I.I','.S.','W.W'],'bossBolt',600,'boss'),pvpPower:330}
};
// Prices in these constructors unlock ownership with Cash. GOLD pays per craft.
const advancedCards={
 berserker:hero('Berserker','⚔',120,['I.I','.W.','.I.'],'berserker'),
 necromancer:hero('Necromancer','☠',160,['.S.','IWI','.W.'],'necromancer'),
 guardian:hero('Guardian','⬠',145,['ISI','S.S','.S.'],'guardian'),
 meteor:{...magic('Meteor','☄',140,['..I','.I.','SS.'],'meteor',170),radius:49},
 blizzard:{...magic('Blizzard','❅',110,['SSS','.I.','I..'],'blizzard',4),move:0.4,attack:0.75},
 rage:{...magic('Battle Rage','▲',130,['.I.','IWI','.W.'],'rage',8),haste:0.45},
 chain:{...magic('Chain Lightning','↯',150,['.II','IS.','.I.'],'chain',130),targets:4,reach:75,falloff:0.85},
 prison:{...magic('Ice Prison','◈',115,['I.I','ISI'],'prison',6,'middle'),radius:55},
 ambush:{...magic('Ambush','◆',135,['W.W','.I.','W.W'],'ambush',3,'ambush'),line:.42},
 curse:{...magic('Curse','☾',105,['S.S','.I.','S.S'],'curse',6,'group'),weakness:0.25}
};
// Four starter patterns for elemental builds and six hybrid pairs.
Object.assign(CARDS,{
 flame:hero('Flame Knight','♞',115,['F','I','I'],'flame'),
 mage:hero('Fire Mage','♨',110,['.F.','WWW'],'mage'),
 golem:hero('Ice Golem','⬢',115,['DD','DD'],'golem'),
 arctic:hero('Frost Archer','➶',100,['DW','W.'],'arctic'),
 bones:hero('Skeleton Army','☠',105,['BBB','.F.'],'skeleton','skeleton','skeleton','skeleton'),
 sentinel:hero('Crystal Sentinel','◇',120,['.C.','C.C','.C.'],'sentinel'),
 inferno:{...magic('Inferno','♨',115,['F.F','.F.','FFF'],'burn',14),seconds:6},
 boneguard:hero('Bone Guardian','♜',125,['IBI','.B.'],'boneguard'),
 grave:magic('Grave Trap','♱',105,['BBB','.B.'],'grave',4,'fallen'),
 crystal:{...magic('Crystal Burst','✧',125,['CCC','.C.'],'crystal',150),radius:56},
 barrier:magic('Crystal Barrier','⬡',100,['CFC','C.C'],'barrier',5,'middle')
});
Object.assign(advancedCards,{
 wall:{...magic('Flame Wall','▥',120,['FDF','F.F'],'wall',120,'middle'),seconds:9,radius:40},
 nova:{...magic('Frost Nova','❆',115,['.D.','DBD','.D.'],'nova',4.5),radius:66,damage:55},
 ground:{...magic('Frozen Ground','❄',95,['D.D','CCC'],'ground',3,'middle'),seconds:7,radius:54},
 stormbone:{...magic('Bone Storm','✣',110,['B.B','.C.','B.B'],'bone',80),targets:3},
});
for(const card of Object.values(CARDS))card.recipeVisibility??='standard';
for(const [id,card] of Object.entries(advancedCards))CARDS[id]={...card,recipeVisibility:'advanced'};
const CARD_ROLES={
 "knight": {
  "role": "Budget frontline",
  "counter": "Heavy tanks and high single-target damage"
 },
 "archers": {
  "role": "Fragile ranged squad",
  "counter": "Area damage and fast melee"
 },
 "wizard": {
  "role": "Epic ranged splash",
  "counter": "Staggered deployment and focused burst"
 },
 "viking": {
  "role": "Fast single-target damage",
  "counter": "Armor and ranged support"
 },
 "patrol": {
  "role": "Combined frontline and ranged deployment",
  "counter": "Area damage and heavy frontline"
 },
 "fireball": {
  "role": "Global light-unit damage",
  "counter": "High-health units and staggered deployment"
 },
 "lightning": {
  "role": "Focused damage to nearest enemy",
  "counter": "Sacrificial frontline and armor"
 },
 "heal": {
  "role": "Sustain existing army and castle",
  "counter": "Burst damage before healing"
 },
 "freeze": {
  "role": "Global hard control",
  "counter": "Staggered reinforcements and timed deployment"
 },
 "slow": {
  "role": "Global soft control",
  "counter": "Fresh reinforcements after casting"
 },
 "snare": {
  "role": "Entry-triggered short global freeze",
  "counter": "Trigger with small advance"
 },
 "burst": {
  "role": "Conditional global burst",
  "counter": "Deploy in small groups"
 },
 "rebirth": {
  "role": "Conditional army and castle recovery",
  "counter": "Burst damage and prevent large surviving armies"
 },
 "ward": {
  "role": "Gate defense and sustained slow",
  "counter": "Ranged siege and staggered entry"
 },
 "storm": {
  "role": "Legendary focused hero or boss removal",
  "counter": "Lead with a cheaper hero"
 },
 "berserker": {
  "role": "Escalating melee damage",
  "counter": "Burst before low HP and crowd control"
 },
 "necromancer": {
  "role": "Legendary snowball summoner",
  "counter": "Focus caster and area damage"
 },
 "guardian": {
  "role": "Epic allied protection",
  "counter": "Focus protector with ranged pressure"
 },
 "meteor": {
  "role": "Epic dense-group removal",
  "counter": "Stagger deployments"
 },
 "blizzard": {
  "role": "Global soft control with movement emphasis",
  "counter": "Fresh reinforcements"
 },
 "rage": {
  "role": "Team-wide attack and movement burst",
  "counter": "Freeze and burst damage"
 },
 "chain": {
  "role": "Epic multi-target burst",
  "counter": "Separated units and durable tanks"
 },
 "prison": {
  "role": "Conditional local hard control",
  "counter": "Trigger with small advance"
 },
 "ambush": {
  "role": "Conditional forward raider squad",
  "counter": "Area damage"
 },
 "curse": {
  "role": "Conditional attack weakening",
  "counter": "Stagger units and wait out debuff"
 },
 "flame": {
  "role": "Durable burning frontline",
  "counter": "Ranged control and high-health tanks"
 },
 "mage": {
  "role": "Budget ranged splash",
  "counter": "Focused damage and staggered deployment"
 },
 "inferno": {
  "role": "Global damage over time",
  "counter": "Armor and quick pressure"
 },
 "wall": {
  "role": "Conditional area denial",
  "counter": "Stagger entry after zone expires"
 },
 "golem": {
  "role": "Heavy tank with slowing aura",
  "counter": "Long-range attacks and high single-target damage"
 },
 "arctic": {
  "role": "Single-target ranged slow",
  "counter": "Fast melee and burst"
 },
 "nova": {
  "role": "Local damage and hard control",
  "counter": "Staggered deployment"
 },
 "ground": {
  "role": "Conditional soft-control zone",
  "counter": "Wait out zone or trigger with small advance"
 },
 "bones": {
  "role": "Four-unit swarm",
  "counter": "Area damage"
 },
 "boneguard": {
  "role": "Armored frontline",
  "counter": "Heavy individual hits"
 },
 "stormbone": {
  "role": "Limited multi-target damage",
  "counter": "High-health units and sacrificial frontline"
 },
 "grave": {
  "role": "Conditional skeleton reinforcement",
  "counter": "Area damage"
 },
 "sentinel": {
  "role": "Ranged allied protection",
  "counter": "Focus protector or large single-target hits"
 },
 "crystal": {
  "role": "Burst centered on strongest enemy",
  "counter": "Stagger vulnerable units"
 },
 "barrier": {
  "role": "Temporary team-wide damage reduction",
  "counter": "Wait out protection"
 }
};
const advanced=id=>CARDS[id]?.recipeVisibility==='advanced';
// Rarity expresses intended per-deployment impact; explicit values account for role, rarity and recipe effort. No runtime rarity multiplier.
// Each card id must appear exactly once (Developer tools › Test cards & skills checks this).
const RARITY={
 common:{name:'Common',cards:['knight','fireball','snare','archers','lightning','slow','mage','arctic','bones','grave','barrier','blizzard','curse','ground','stormbone']},
 rare:{name:'Rare',cards:['viking','heal','ward','flame','golem','sentinel','inferno','boneguard','crystal','berserker','rage','prison','ambush','wall','nova']},
 epic:{name:'Epic',cards:['wizard','freeze','burst','rebirth','guardian','meteor','chain']},
 legendary:{name:'Legendary',cards:['patrol','storm','necromancer']}
};
const rarityOf=id=>Object.keys(RARITY).find(r=>RARITY[r].cards.includes(id))||'common';
const canHint=id=>CARDS[id]?.recipeVisibility==='standard'&&known(id)&&(!G||compatible(id,G.loadout));
const TRIGGERS={ambush:`Enemy reaches ${Math.round(CARDS.ambush.line*100)}% of the lane from your gate`,middle:'Enemy at or past halfway',group:`${RULES.cluster}+ enemies in play`,fallen:'Ally falls',gate:`Enemy within ${RULES.near} of your gate`,boss:'Boss appears or is present'};
const BARRIER=.32;
const START_MATS=['W','S','I','X'];
// Only base ingredients appear in filters. Each pack must fit with starter materials alone.
MAT.X.optional=true;
const PACKS={F:['flame','inferno'],D:['golem','arctic'],B:['boneguard','grave'],C:['sentinel','crystal']};
const DUPLICATE_RATE=.5; // Cash, rounded down per card
// Branch, name, icon, description, benefit per rank, units, Cash prices, prerequisite
const SKILLS={
 basicHP:['Army','Soldier HP','♥','Each Soldier gains maximum health.',5,' HP',[55,90,135]],
 basicDmg:['Army','Soldier hit','⚔','Each Soldier deals more damage per hit.',1,' power',[80,120,170],'basicHP'],
 heroHP:['Army','Hero HP','♟','Heroes gain maximum health.',5,'% HP',[85,125,180]],
 heroDmg:['Army','Hero power','✦','Boost direct hero attacks, including splash damage.',4,'% damage',[90,140,195],'heroHP'],
 start:['Economy','First Gold','●','Begin every battle with extra Gold.',5,' Gold',[50,90,140]],
 income:['Economy','Income','↗','Gain additional passive Gold every second.',.25,' Gold/s',[80,135,190,250],'start'],
 bounty:['Economy','Bounties','◆','Earn extra Gold for each defeated enemy.',1,' Gold/kill',[105,190]],
 troops:['Economy','Soldier cost','↓','Spend less Gold per Soldier, even after repeated purchases.',1,' Gold off',[80,135,190],'bounty'],
 castle:['Castle','Castle HP','♜','Raise your castle’s maximum and starting health.',40,' HP',[60,110,170]],
 guard:['Castle','Fortify','⬟','Reduce incoming damage to your castle.',4,'% reduction',[85,140,210],'castle'],
 soul:['Forge','Soul power','✧','Strengthen the optional Soul bonus. Requires equipped Soul in battle.',2,' percentage points',[65,115,165]],
 discount:['Forge','Craft cost','⚒','Lower the base Gold price of each craft. Soul surcharge stays the same.',1,' Gold off',[95,155,230]]
};
let H=316;
const W=400,PB=62,EB=338,LANE=[183,270],KEY='battleforge-campaign-v1',V3_KEY='battleforge-collection-ux-v3',UX_KEY='battleforge-collection-ux-v2',COMBAT_KEY='battleforge-combat-v1',LEGACY_KEY='battleforge-collection-v1';
const $=id=>document.getElementById(id),ids=Object.keys(CARDS),entries=Object.entries;


// Profile values are in game seconds. Each group (e.g. CR) arrives together.
const competitive={
 label:'Competitive Balance',first:1.8,gap:1.75,bossScale:.77,
 speed:1.24,entry:32,orbRange:96,orbSplash:22,rate:6,inc:[35,55,80],gain:1.5,
 gold:{grunt:5,orb:7,boss:95},reinforce:7,patrol:['C','R','C','C'],breach:3
};
const PROFILES={
 current:{label:'Current Balance',first:RULES.firstWave,gap:RULES.spawnGap,speed:1,orbRange:U.orb.range,orbSplash:0,rate:RULES.rate,inc:RULES.inc,gain:1,
  gold:{grunt:U.grunt.gold,orb:U.orb.gold,boss:U.boss.gold},reinforce:0,breach:1},
 competitive,
 high:{...competitive,label:'High Pressure',first:1,gap:1.35,speed:1.42,reinforce:4.8}
};
const DEFAULT_PROFILE='competitive';
const selectedProfile=()=>PROFILES[save.profile]||PROFILES[DEFAULT_PROFILE];


// Campaign tuning. IDs stay fixed even if the order of the rows changes.
// Each row selects an encounter, castle HP and (optionally) per-stage overrides.
// C club, R orb, H guard, F runner, S swarm, M specialist, B boss.
// Within a wave spaces separate timed groups. Letters together spawn at once.
const ENCOUNTERS={
 patrol:['Advance between small groups of melee fighters.','C C C','C C R C','C C R C R','C CR C C R C','B C R'],
 volley:['Push through the front line to reach the ranged attackers.','C C R C','CC R C C','C R C CR R','CC R C CR R C','B CR C'],
 charge:['Runners close the distance quickly. Keep a defender ready.','F F CC F','CF R F CC','FF C R F R','CC FF R CF R','BF C FR'],
 wall:['Break down the guards before their escorts pile up.','H C R C','CH R C R','H F CR C R','HH R C R F','BH R C'],
 crush:['Thin out groups of light enemies with area damage.','SS SS C R','CS SS R SSC','SSS R CC SS R','CSS SSR C SSS R','BSS SR CS'],
 crossfire:['Guards screen pairs of ranged attackers. Disrupt the back line.','H R C R C','CC R HR R','CH RR C F R','H R CR CR R','B RR HC'],
 flanks:['Fast vanguards alternate with heavy guards. Save a reserve.','FF C F H','H C R FF C','FC FF HR C F','CH F FF CR R','BF H FR'],
 focus:['Specialists attack behind a melee screen. Time your spells.','C M C R','CH M C R','H M FC R C','CC M CR H R','BC M CR'],
 tide:['Repeated groups leave little time to recover.','CC S CS R F','SS C M CC R','FC SS R SS HC','CC SS M SC FR','BS CS M SS'],
 bastion:['Shield your attackers against a slow, guarded advance.','H C M C','HC H R F','H R M H R','H CF HR M C','BH R M'],
 storm:['Break the first rush, then clear the casters behind it.','FC F CR F','FF M C FR','H F M FF R','FC M HR FC R','BF M FR'],
 siege:['Save crowd control for the boss and its escorts.','CC R H F','HC R M FC','CH R CF M R','HC M CR FR C','BC R MF C']
};
const WORLDS=[
 {id:'green',name:'The Greenlands',feature:'Melee fighters and ranged volleys',boss:'Briar King',power:'Heavy melee strikes hit nearby allies.',major:{dmg:57,splash:52,rate:1.35},special:{name:'Longbow',range:119,dmg:16},rows:[
 [1,'Green Vale','patrol',4800],[2,'River Pass','volley',5250,{health:1,boss:{name:'Captain',hp:675}}],[3,'Stone Ridge','charge',5600,{health:1,boss:{name:'Captain',hp:675}}],[4,'Iron Hills','wall',6100,{health:1,boss:{name:'Captain',hp:675}}],[5,'Clover Field','crush',6800],[6,'Falcon Bridge','crossfire',7200],[7,'Wildwood','flanks',7100],[8,'High Canopy','focus',7600],[9,'Thorn March','tide',7800],[10,'Briar Keep','siege',8100]]},
 {id:'fire',name:'The Firelands',feature:'Fast attacks and lingering burns',boss:'Cinder Drake',power:'Fire blasts burn the target and splash nearby allies.',major:{burn:7,seconds:3,splash:45,range:55,shot:'#f97316'},special:{name:'Pyromancer',burn:5,seconds:3,shot:'#ea580c'},units:{grunt:{rate:.88},runner:{burn:3,seconds:2},orb:{rate:1.16}},rows:[
 [11,'Ash Road','charge',7100],[12,'Scorched Grove','focus',7250],[13,'Cinder Run','flanks',7500],[14,'Magma Falls','tide',7400],[15,'Kiln Watch','bastion',7600],[16,'Burning Steps','storm',7900],[17,'Basalt Fort','wall',8000],[18,'Ember Spires','crossfire',8100],[19,'Lava Rapids','storm',8050,{gap:1.38}],[20,'Caldera Throne','siege',8300]]},
 {id:'ice',name:'Frozen Kingdom',feature:'Armored guards and slowing attacks',boss:'Winter Queen',power:'Freezes the front line with each strike.',major:{ice:.65,splash:48},special:{name:'Frostcaller',frost:1.4,shot:'#06b6d4'},units:{guard:{armor:2},orb:{frost:.65}},rows:[
 [21,'Snowline','wall',7350],[22,'Icebound Lake','volley',7500],[23,'Glass Canyon','focus',7700],[24,'Glacier Gate','bastion',7650],[25,'Whiteout','crush',7950],[26,'Rime Pass','flanks',7900],[27,'Cold Beacon','crossfire',8100],[28,'Shatter Peak','storm',7950],[29,'Permafrost','bastion',8150,{waves:['H M C F','HC R M C','H M R HF','HC M HR F R','BH M R']}],[30,'Frost Palace','siege',8500]]},
 {id:'ruins',name:'The Forgotten Realm',feature:'Undead hordes, curses and summons',boss:'Hollow King',power:'Raises pairs of restless spirits during combat.',major:{summonEvery:4.5,brood:2},special:{name:'Gravecaller',summonEvery:6,brood:1,weaken:1.6},units:{orb:{weaken:1.25},swarm:{hp:29,speed:30}},rows:[
 [31,'Burial Road','crush',7650],[32,'Silent Graves','focus',7550],[33,'Sunken Temple','tide',7800],[34,'Dusk Chapel','crossfire',7950],[35,'Ghost Walk','storm',8000],[36,'Broken Pillars','bastion',7900],[37,'Catacombs','crush',8200,{waves:['SS CC SSS F','CSS M SS R','SSS M SS CR','SSS M CC SSR','BSS M SS']}],[38,'Wailing Pass','flanks',8050],[39,'Endless Night','tide',8300,{gap:1.4}],[40,'Hollow Court','siege',8600,{escort:'BSS M R SS'}]]},
 {id:'gem',name:'Crystal Empire',feature:'Magic, shields and mixed attacks',boss:'Prism Regent',power:'Renews shields on itself and nearby defenders.',major:{ward:70,pulse:4.5,range:42,shot:'#9333ea'},special:{name:'Ward mage',ward:26,pulse:5,shot:'#db2777'},units:{orb:{shot:'#9333ea',splash:30},runner:{burn:3,seconds:2},guard:{frost:.75},swarm:{weaken:1}},rows:[
 [41,'Opal Steps','focus',7700],[42,'Violet Rift','flanks',7850],[43,'Quartz Gate','bastion',8050],[44,'Starfall','tide',8150],[45,'Amethyst Wall','crossfire',8300],[46,'Prism Rush','storm',8000],[47,'Moonlit Vault','crush',8300,{waves:['SS C H F','SS R M FC','SSS M C FR','CSS M HR SS','BS M CR']}],[48,'Mirror Guard','bastion',8450,{gap:1.4}],[49,'Shining Storm','storm',8500,{waves:['FF C M CR','FC M HR F','SS M H FR R','HC M FR SS R','BF M HR']}],[50,'Imperial Crown','siege',8900,{escort:'BC M F R'}]]}
];
const FOES={grunt:{name:'Club'},orb:{name:'Orb'},guard:{name:'Guard',hp:132,rate:1.3,speed:17,r:11,lab:'H',sq:1},runner:{name:'Runner',hp:51,dmg:9,speed:35,rate:.84,lab:'F'},swarm:{name:'Swarm',hp:33,dmg:6,speed:27,r:7,lab:'S'},mage:{dmg:10,rate:1.6,hp:61,lab:'M',r:10}};
const enemyType={C:'grunt',R:'orb',B:'boss',H:'guard',F:'runner',S:'swarm',M:'mage'};
const ranged=t=>t==='orb'||t==='mage';
const STAGES=WORLDS.flatMap((world,w)=>world.rows.map(([id,name,pattern,keep,change={}],i)=>{
 const major=i===world.rows.length-1,[brief,...waves]=ENCOUNTERS[pattern];
 if(change.escort)waves[4]=change.escort;
 const enemies=Object.fromEntries(entries(FOES).map(([k,v])=>[k,{...v,...(k==='mage'?world.special:{}),...world.units?.[k]}]));
 if(['ice','ruins'].includes(world.id)&&pattern==='crossfire')Object.assign(enemies.orb,{name:'Siege orb',range:111,splash:81,dmg:19});
 if(w>0&&['storm','focus','bastion'].includes(pattern))Object.assign(enemies.orb,{name:'Siege orb',range:119,splash:64,dmg:20});
 const objectives=[['win'],i===2||i===6?['craft',5+w]:['hp',i===4?85:50],i===3||i===7?['soldier',3]:['time',major?70:66-w*2]];
 return {id,world:world.id,theme:world.id,name,major,pattern,brief,objectives,
 difficulty:major?'World boss':i>=7?'Hard':i<2&&w===0?'Intro':i<4?'Normal':'Challenging',
 start:RULES.start,keep,waves,first:competitive.first,gap:[1.75,1.55,1.72,1.52,1.58][w],
 interval:+(major?10.5:14-Math.min(i*.27,2)-w*.35).toFixed(2),
 health:1+Math.min(i,7)*.024+w*.073,damage:1+Math.min(i,8)*.017+w*.06,enemies,
 boss:{name:major?world.boss:'Captain',...(major?{hp:w===0?965:840,...world.major}:{})},
 reinforce:competitive.reinforce,patrol:[['C','R','C','C'],['F','R','C','F'],['C','R','C','H'],['SS','R','C','SS'],['C','R','F','M']][w],
 rewards:{win:ECON.win,lose:ECON.lose,chest:1},...change};
})).map((s,index)=>({...s,n:index+1}));
const worldFor=s=>WORLDS.find(w=>w.id===s.world);
// Profiles change pace and economy while keeping encounters and objectives intact.
function pace(s,p){
 const old=p===PROFILES.current,fast=p===PROFILES.high;
 return {...s,health:s.health*.80,damage:s.damage*.85,keep:Math.round((old?s.keep*1.48:s.keep)*.93),first:old||fast?p.first:s.first,
 interval:old?RULES.waveSpacing:fast?s.interval*.85:s.interval,gap:old||fast?p.gap:s.gap,
 reinforce:old||fast?p.reinforce:s.reinforce};
}



// Progress survives a reload. Gold, inventory on the table and battle units are per run.
function dateKey(){const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
function daily(){return {date:dateKey(),gift:false,cashAds:0,chestAds:0,craft:0,kills:0,win:0,claimed:[]}}
function fresh(){return {profile:DEFAULT_PROFILE,quickEnabled:true,cash:0,mats:[...START_MATS],loadout:[...START_MATS],reserve:[...START_MATS],kitIndex:0,owned:[...RULES.starter],recipes:[...RULES.starter],decks:[[...RULES.starter],[]],active:0,up:{},completed:[],stars:{},awarded:[],freeStages:false,freeWorlds:false,opened:[],day:daily(),chests:0,loot:[],metrics:false,hints:true,sound:true,theme:'auto',soul:false,boss:false,tutorial:true}}

let save=fresh(),persistent=true,checking=false;
function store(data=save){
 if(NODE||checking)return true;
 try{localStorage.setItem(KEY,JSON.stringify(data));persistent=true;return true}
 catch{persistent=false;return false}
}
function migrate(old){
 // Keep the Collection edition's storage untouched. Its report predates pacing metrics.
 const next={...old,profile:DEFAULT_PROFILE,quickEnabled:true};
 delete next.lastReport;
 return next;
}
if(!NODE)try{
 const current=localStorage.getItem(KEY);
 if(current)save={kitIndex:0,reserve:[...START_MATS],...JSON.parse(current)};
 else{
  const combat=localStorage.getItem(V3_KEY)||localStorage.getItem(UX_KEY)||localStorage.getItem(COMBAT_KEY),prior=combat||localStorage.getItem(LEGACY_KEY);
  if(prior){save=combat?JSON.parse(combat):migrate(JSON.parse(prior));
   save.kitIndex=0;save.reserve=[...START_MATS];
   save.stars=Object.fromEntries(save.completed.map(n=>[n,1]));save.awarded=[...save.completed];
   save.opened=save.freeStages?[1,2,3,4,5,6]:[];save.freeStages=false;save.freeWorlds=false;store()}
 }
}catch{persistent=false}
function rollover(){if(save.day.date===dateKey())return false;save.day=daily();store();return true}

function grant(id){grantTo(save,id)}
function grantTo(target,id){
 if(!target.owned.includes(id))target.owned.push(id);
 if(!target.recipes.includes(id))target.recipes.push(id);
}

function openChest(){
 if(!save.chests)return;
 save.chests--;
 const pool=ids.filter(id=>!save.owned.includes(id)),id=pool[Math.floor(Math.random()*pool.length)];
 if(id)grant(id);else save.cash+=ECON.chestCash;
 const item=id?CARDS[id].name+' + recipe':`+${ECON.chestCash} Cash`;
 save.loot.unshift(item);store();return item;
}
const deck=()=>save.decks[save.active],owned=id=>save.owned.includes(id),known=id=>G?.pvp?G.pool.includes(id):owned(id)&&save.recipes.includes(id);

const cleared=n=>!!STAGES[n-1]&&save.completed.includes(STAGES[n-1].id);
const available=n=>Number.isInteger(n)&&!!STAGES[n-1]&&(n===1||save.freeStages||cleared(n-1)||cleared(n)||save.opened.includes(STAGES[n-1].id)||save.freeWorlds&&STAGES[n-2].world!==STAGES[n-1].world);
const frontier=()=>STAGES.find(s=>!cleared(s.n))?.n||STAGES.length;
const objectiveText=([kind,value])=>({win:'Destroy the enemy castle',hp:`Keep at least ${value}% castle HP`,time:`Win within ${value} seconds`,craft:`Craft at least ${value} cards`,soldier:`Recruit at most ${value} Soldiers`,boss:'Defeat the boss'})[kind];
function score(win){
 const checks=G.map.objectives.map(([kind,value])=>!!win&&({win:true,hp:G.pHp*100>=G.pMax*value,time:G.t<=value+1e-7,craft:G.crafted>=value,soldier:G.bought.soldier<=value,boss:G.bossKills>0})[kind]);
 return {checks,stars:checks.filter(Boolean).length}
}


const required=id=>[...new Set(CARDS[id].recipe.join('').replaceAll('.',''))];
const compatible=(id,list=save.loadout)=>required(id).every(k=>list.includes(k));
const usable=id=>known(id)&&compatible(id,G.loadout);
const craftables=(list=save.loadout,all=false)=>ids.filter(id=>(all||known(id))&&compatible(id,list));
const validKit=()=>save.loadout.length===4&&new Set(save.loadout).size===4&&save.loadout.every(k=>MAT[k]&&save.mats.includes(k));


// Ownership, base ingredients, equipped materials, funds and deck slots are independent.
// Only direct purchases pass through this gate. Earned cards still use grant().
function cardState(id){
 const base=required(id).filter(k=>!MAT[k].optional),unowned=base.filter(k=>!save.mats.includes(k)),
 unequipped=base.filter(k=>!save.loadout.includes(k)),have=owned(id),selected=deck().includes(id),
 fits=compatible(id),afford=save.cash>=CARDS[id].price,canBuy=!have&&!unowned.length&&afford;
 const status=have?'Owned':unowned.length?'Material Locked':afford?'Ready to buy':'Not enough Cash';
 const section=have?'mine':unowned.length?'locked':!fits?'other':advanced(id)?'advanced':'standard';
 return {id,base,unowned,unequipped,have,selected,fits,afford,canBuy,status,section};
}
function buyCard(id){
 if(G||!ids.includes(id)||!cardState(id).canBuy)return false;
 const next={...save,cash:save.cash-CARDS[id].price,owned:[...save.owned],recipes:[...save.recipes]};
 grantTo(next,id);
 if(!store(next)){toast('Could not save the card. No Cash spent.');return false}
 save=next;return true;
}
function materialAction(k){
 if(G||!MAT[k]||!save.mats.includes(k))return;
 const i=save.loadout.indexOf(k);
 if(i>=0)save.loadout.splice(i,1);
 else if(save.loadout.length<4)save.loadout.push(k);
}
function packQuote(k){
 const pack=PACKS[k],material=MAT[k];
 if(!material||save.mats.includes(k)||pack?.length!==2||new Set(pack).size!==2)return null;
 const kit=new Set([k]);
 for(const id of pack){
  if(CARDS[id]?.recipeVisibility!=='standard'||!required(id).includes(k)||!compatible(id,[k,...START_MATS]))return null;
  required(id).forEach(m=>kit.add(m));
 }
 if(kit.size>4)return null;
 for(const m of START_MATS)if(kit.size<4)kit.add(m);
 const items=pack.map(id=>({id,duplicate:owned(id),refund:owned(id)?Math.floor(CARDS[id].price*DUPLICATE_RATE):0}));
 const refund=items.reduce((sum,i)=>sum+i.refund,0);
 return {k,material,items,refund,kit:[...kit],price:material.price,can:save.cash>=material.price};
}
function buyPack(k){
 if(G)return null;
 const q=packQuote(k);
 if(!q?.can)return null;
 const next={...save,cash:save.cash-q.price+q.refund,mats:[...save.mats,k],owned:[...save.owned],recipes:[...save.recipes]};
 q.items.forEach(item=>grantTo(next,item.id));
 // The material itself is the receipt. Commit the balance and all unlocks in one write.
 if(!store(next)){toast('Could not save the pack. No Cash spent.');return null}
 save=next;
 return q;
}

const rank=k=>(G?.pvp?G.up:save.up)[k]||0;
function quote(k){
 const [branch,name,icon,desc,step,units,costs,req]=SKILLS[k],n=rank(k),cost=costs[n];
 const max=n>=costs.length,locked=!!req&&!rank(req);
 return {branch,name,icon,desc,step,units,costs,req,n,cost,max,locked,can:!locked&&!max&&save.cash>=cost};
}
function train(k){
 const q=quote(k);if(G||!q.can)return false;
 save.cash-=q.cost;save.up[k]=q.n+1;store();return true;
}
function mods(){return Object.fromEntries(entries(SKILLS).map(([k,s])=>[k,rank(k)*s[4]]))}
const soulPct=()=>RULES.soul+rank('soul')*SKILLS.soul[4];
function stats(type,m=1){
 const d={...U[type]},a=mods(),basic=BASIC.includes(type);
 d.hp=(d.hp*(d.hero?1+a.heroHP/100:1)+(basic?a.basicHP:0))*m;
 d.dmg=(d.dmg*(d.hero?1+a.heroDmg/100:1)+(basic?a.basicDmg:0))*m;

 return d;
}
// One description source, derived from the same values used by the engine.
// Numbers are unenhanced; unit stats include the active player's skills.
const fmt=v=>String(+v.toFixed(2));
const pct=v=>fmt(v*100)+'%';
function unitDescription(k){
 const d=stats(k);
 return `${fmt(d.hp)} HP · ${fmt(d.dmg)} damage / ${fmt(d.rate)}s · ${fmt(d.dmg/d.rate)} base DPS · range ${d.range} · speed ${d.speed}`;
}
function unitAbility(k){
 const d=U[k],parts=[];
 if(d.splash)parts.push(`Secondary enemies within ${d.splash} of the target take 60% attack damage.`);
 if(d.burn)parts.push(`Hits burn for ${d.burn} damage/s for ${d.seconds}s; stronger burns replace weaker ones.`);
 if(d.chill)parts.push(`Enemies within ${d.chill} move and attack at half speed.`);
 if(d.frost)parts.push(`Hits halve target movement and attack speed for ${d.frost}s.`);
 if(d.armor)parts.push(`Reduces incoming damage by ${d.armor}, minimum 1 before shields.`);
 if(d.protect)parts.push(`Other allies within ${d.protect} take ${pct(d.reduction)} less damage; strongest aura applies.`);
 if(d.fury)parts.push(`Damage rises with missing HP, up to +${pct(d.fury)} near death.`);
 if(d.raise)parts.push(`Raises a shade at enemy deaths within ${d.raise}; max ${d.limit} living shades per caster, one shade per death.`);
 return parts.join(' ');
}
function cardSummary(id){
 const c=CARDS[id],n=c.power;
 if(c.team){const counts=[...new Set(c.team)].map(k=>`${c.team.filter(v=>v===k).length} × ${U[k].name}`);return `Summon ${counts.join(' and ')}. ${[...new Set(c.team)].map(unitAbility).filter(Boolean).join(' ')}`.trim()}
 const trigger=c.trigger?(c.trigger==='boss'?(G?.pvp?'When an enemy hero is present: ':'Campaign: boss present; Multiplayer: enemy hero present. '):TRIGGERS[c.trigger]+': '):'';
 const text={
  fire:()=>`${n} damage to every living enemy unit on the battlefield; no direct castle damage.`,
  bolt:()=>`${n} damage to the enemy closest to your castle.`,
  heal:()=>`Restore up to ${pct(c.healFraction??RULES.healFraction)} of each living ally’s maximum HP (up to ${c.healCap} HP total across the army, shared proportionally) and ${n} HP to your castle.`,
  freeze:()=>`Freeze all current enemies for ${n}s, stopping movement and attacks.`,
  slow:()=>`Halve movement and attack speed of all current enemies for ${n}s.`,
  bossBolt:()=>G?.pvp?`${c.pvpPower} damage to the first living enemy hero.`:`${n} damage to the boss in Campaign; ${c.pvpPower} to the first living enemy hero in Multiplayer.`,
  meteor:()=>`${n} damage to enemies within ${c.radius} of the densest group; ties favor the closest threat.`,
  blizzard:()=>`All current enemies move ${pct(1-c.move)} slower and attack ${pct(1-c.attack)} slower for ${n}s.`,
  rage:()=>`All current allies move and attack ${pct(c.haste)} faster for ${n}s; refreshes duration.`,
  chain:()=>`${n} initial damage to the closest enemy, jumping up to ${c.targets} total targets within ${c.reach} per jump; loses ${pct(1-c.falloff)} damage each jump.`,
  prison:()=>`Freeze the closest enemy and enemies within ${c.radius} for ${n}s.`,
  ambush:()=>`Summon ${n} raiders at the trigger line.`,
  curse:()=>`All current enemies deal ${pct(c.weakness)} less attack damage for ${n}s.`,
  burn:()=>`Burn all current enemies for ${n} damage/s for ${c.seconds}s (${fmt(n*c.seconds)} raw total); stronger fire prevails.`,
  wall:()=>`Create a zone around the closest enemy (radius ${c.radius}) for ${c.seconds}s; each enemy inside or entering takes ${n} damage once.`,
  nova:()=>`Deal ${c.damage} damage and freeze for ${n}s within ${c.radius} of the closest enemy.`,
  ground:()=>`Create a zone around the closest enemy (radius ${c.radius}) for ${c.seconds}s; halve movement and attacks for ${n}s, refreshed while inside.`,
  bone:()=>`${n} damage to up to ${c.targets} enemies closest to your castle.`,
  grave:()=>`Summon ${n} skeletons at your gate.`,
  crystal:()=>`${n} damage within ${c.radius} of the enemy with the highest current HP.`,
  barrier:()=>`All allies, including new recruits, take ${pct(BARRIER)} less damage for ${n}s.`
 }[c.effect];
 if(!text)throw Error('Missing card description: '+id);
 return trigger+text();
}
function describe(id){
 const c=CARDS[id],lines=[cardSummary(id)];
 if(c.team)for(const k of new Set(c.team))lines.push(`${U[k].name} (each) · ${unitDescription(k)}`);
 if(id==='necromancer')lines.push(`Shade (each) · ${unitDescription('shade')}`);
 if(c.effect==='ambush')lines.push(`Raider (each) · ${unitDescription('raider')}`);
 if(c.effect==='grave')lines.push(`Skeleton (each) · ${unitDescription('skeleton')}`);
 lines.push(`Role: ${CARD_ROLES[id].role}. Counterplay: ${CARD_ROLES[id].counter}.`);
 return lines.join('<br>');
}
// Compatibility with the developer effect test selection.
function elementalText(id){return ['flame','mage','golem','arctic','bones','boneguard','sentinel','inferno','wall','nova','ground','stormbone','grave','crystal','barrier'].includes(id)?describe(id):''}
function advancedText(id){return advanced(id)?describe(id):''}
function initSound(){if(!NODE&&!checking)globalThis.ForgeAudio?.init()}
function tone(f){if(!NODE&&!checking&&f>=720)globalThis.ForgeAudio?.play('coin',.25)}
// Presentation-only cues share the public transient effects channel. Never emit on arming.
function cue(k,fields){
 if(!checking)G.fx.push({k,...fields,t:.45})
}



// Elapsed play time excludes pauses and is independent of developer speed.
// A held piece, open book or short period after input counts once per frame.
function newMetrics(){
 return {unaffordable:0,present:0,contact:null,wait:0,first:null,waves:[],bossAt:null,delays:[],taken:0,earned:0,longest:0,idleRun:0,elapsed:0,active:0,until:0,start:null,placements:0,books:0,hints:0,
  types:{hero:0,spell:0,trap:0},materials:{},unique:[],standard:0,advanced:0,manual:0,quick:0,advancedIds:[],manualTimes:[],durations:[],times:[],spent:{cards:0,units:0,income:0}};
}
function tickMetrics(dt){
 const m=G.metrics;
 if(G.units.some(u=>u.side==="E"&&u.hp>0)){m.present+=dt;m.idleRun=0}else{m.idleRun+=dt;m.longest=Math.max(m.longest,m.idleRun)}
 if(G.gold<G.lowest&&G.hand.includes(null))m.unaffordable+=dt;
 if(G.table.some(Boolean)&&G.hand.includes(null)){
  const id=matched();if(id&&G.gold<cardCost(id))m.wait+=dt;
 }
 m.active+=drag||panel==='book'?dt:Math.min(dt,Math.max(0,m.until-m.elapsed));
 m.elapsed+=dt;
}
function activity(){const m=G.metrics;m.until=m.elapsed+RULES.attentionWindow}
function report(){
 const m=G.metrics;
 return {profile:G.profile.label,quickEnabled:G.quickEnabled,result:G.result?(G.result.win?'Victory':'Defeat'):'In progress',
  first:m.first,contact:m.contact,unaffordable:Number.isFinite(G.lowest)?m.unaffordable:null,present:m.present,empty:Math.max(0,m.elapsed-m.present),longest:m.longest,wait:m.wait,
  waves:[...m.waves],intervals:m.waves.slice(1).map((t,i)=>t-m.waves[i]),patrols:G.patrols,
  bossAt:m.bossAt,cleanup:m.bossAt==null?null:m.elapsed-m.bossAt,
  enemyDamage:Math.min(G.eMax,G.eMax-G.eHp),playerDamage:m.taken,remaining:G.gold,earned:m.earned,
  soldiers:G.bought.soldier,deployed:m.delays.length,deployment:m.delays.length?m.delays.reduce((a,b)=>a+b,0)/m.delays.length:null,
  loadout:G.loadout,compatible:craftables(G.loadout).length,types:m.types,unique:m.unique.length,materials:m.materials,standard:m.standard,advanced:m.advanced,manual:m.manual,quick:m.quick,
  uniqueAdvanced:m.advancedIds.length,avgManual:m.manualTimes.length?m.manualTimes.reduce((a,b)=>a+b,0)/m.manualTimes.length:null,
  stage:G.stage,game:G.t,seconds:m.elapsed,active:m.active,crafted:G.crafted,played:G.used,
  avg:m.durations.length?m.durations.reduce((a,b)=>a+b,0)/m.durations.length:null,
  gaps:m.times.slice(1).map((t,i)=>t-m.times[i]),placements:m.placements,books:m.books,hints:m.hints,spent:{...m.spent}};
}
function metricView(r){
 const sec=n=>n==null?'—':n.toFixed(2)+' s';
 const avg=r.gaps.length?r.gaps.reduce((a,b)=>a+b,0)/r.gaps.length:null;
 const rows=[
  ['Profile',r.profile],['Quick Craft',r.quickEnabled?'On':'Off'],['Stage '+r.stage,r.result],['Battle duration',sec(r.seconds)],['Simulated game time',sec(r.game)],
  ['Enemies present',sec(r.present)],['No enemies',sec(r.empty)],['Longest empty interval',sec(r.longest)],
  ['First enemy arrival',sec(r.first)],['First attack by enemy',sec(r.contact)],
  ['Wave gaps',r.intervals.map(sec).join(' · ')||'—'],['Reinforcement groups',r.patrols],
  ['Boss defeated at',sec(r.bossAt)],['Time after boss kill',sec(r.cleanup)],
  ['Enemy castle damage',Math.round(r.enemyDamage)],['Own castle damage',Math.round(r.playerDamage)],
  ['Crafted / deployed',r.crafted+' / '+r.played],['Craft to play · '+r.deployed+' cards',sec(r.deployment)],['Mean time to craft',sec(r.avg)],
  ['Materials',r.loadout.map(k=>MAT[k].name).join(' · ')],['Compatible / unique crafted',r.compatible+' / '+r.unique],
  ['Monsters / spells / traps',[r.types.hero,r.types.spell,r.types.trap].join(' / ')],
  ['Pieces crafted',r.loadout.map(k=>k+' ×'+(r.materials[k]||0)).join(' · ')],
  ['Standard / advanced',r.standard+' / '+r.advanced],['Manual / Quick Craft',r.manual+' / '+r.quick],
  ['Unique advanced recipes',r.uniqueAdvanced],['Mean manual craft time',sec(r.avgManual)],
  ['Material placements',r.placements],['Hints shown / book opens',r.hints+' / '+r.books],
  ['Mean time between crafts',sec(avg)],['Active crafting',sec(r.active)+' · '+(r.seconds?100*r.active/r.seconds:0).toFixed(1)+'%'],
  ['Gold · cards',r.spent.cards],['Soldiers purchased',r.soldiers],['Gold · Soldiers',r.spent.units],['Gold · income',r.spent.income],
  ['Gold from kills',r.earned],['Gold left',Math.floor(r.remaining)],['Matched but short on Gold',sec(r.wait)],['Below cheapest craft',sec(r.unaffordable)]];
 return `<div class="summaryStats">${rows.map(([k,v])=>`<div class="between mute">${k}<b>${v}</b></div>`).join('')}
 ${r.gaps.length?`<details><summary>Intervals between crafts</summary>${mute(r.gaps.map(sec).join(' · '))}</details>`:''}
 ${mute(`Times are unpaused play seconds. Wave gaps run from announcement to announcement. Arrival means the first enemy spawn. Damage taken includes HP later healed. Craft to play excludes the starting hand. Gold waits count only when a slot is open. Craft time runs from the first successful drag or quick fill to Craft, including any wait for Gold. Emptying the grid discards that attempt. Manual placements include moves and replacements. Hints count manual pins.`)}
 ${mute(`Active time estimates interaction from dragging, the open recipe book and ${RULES.attentionWindow}s after crafting input. Overlaps count once. No eye tracking.`)}</div>`;
}
const unitPrice=k=>k!=="soldier"?Infinity:Math.max(1,U[k].cost+U[k].step*G.bought[k]-G.bonus.troops);
const goldRate=()=>G.profile.rate+G.inc*G.profile.gain+(G.bonus.income||0);
const live=()=>G&&!G.paused&&!G.over;
function spend(cost,bucket){
 if(!live()||!Number.isFinite(cost)||cost<0||G.gold<cost)return false;
 G.gold-=cost;G.metrics.spent[bucket]+=cost;return true;
}
function recruit(k){if(spend(unitPrice(k),'units')){G.bought[k]++;spawn(k,'P');tone(300);return true}return false}
function income(){if(G.inc<G.profile.inc.length&&spend(G.profile.inc[G.inc],'income')){G.inc++;tone(660);return true}return false}

 // Track filled pieces through swaps. A new pattern using even one of them
 // still spends the source charge and cannot earn a new one.
 function quickBlock(id){
  if(!live())return 'Quick Craft requires an active battle';
  if(!G.quickEnabled)return 'Quick Craft is off';
  if(drag)return 'Finish moving the material first';
  if(!ids.includes(id)||!known(id))return 'Recipe unavailable in this battle';
  if(!compatible(id,G.loadout))return 'Required materials are not equipped';
  const recipe=G.recent.find(r=>r.id===id);
  if(!recipe)return 'Recipe left the recent list · craft it manually';
  if(!recipe.ready)return 'No charge · craft manually to recharge';
  if(G.table.some(Boolean))return 'Clear the table first to use Quick Craft';
  return ''
 }
 function quickCraft(id,onReject){
  const reason=quickBlock(id);
  if(reason){
   if(!NODE)toast(reason,true);
   onReject?.(reason);
   return false
  }
  dismissQuickNote();G.table=shape(id);G.auto=G.table.map(Boolean);G.quick=id;G.pin=null;
  G.metrics.start=G.metrics.elapsed;activity();tone(510,.07);
  return true;
 }
 function rememberCraft(id){
  if(!G.quickEnabled)return;
  if(G.quick){
   G.recent.find(r=>r.id===G.quick).ready=false;
  }else{
   G.recent=[{id,ready:true},...G.recent.filter(r=>r.id!==id)].slice(0,RULES.recent);
   return;
  }
  // Assisted edits can reorder an existing entry, never unlock one.
  const i=G.recent.findIndex(r=>r.id===id);
  if(i>0)G.recent.unshift(G.recent.splice(i,1)[0]);
 }

function place(k,to,from=null,start=G.metrics.elapsed){
 if(!live()||!MAT[k]||!G.loadout.includes(k)||!Number.isInteger(to)||to<0||to>8)return false;
 const old=G.table[to];
 if(from!==null){
  if(G.table[from]!==k||to===from)return false;
  G.table[from]=old;
  [G.auto[from],G.auto[to]]=[G.auto[to],G.auto[from]];
 }else if(k==='X'&&G.table.includes(k))return false;
 if(from===null)G.auto[to]=false;
 if(G.quick&&!G.auto.some(Boolean))G.quick=null;
 G.table[to]=k;G.metrics.placements++;G.metrics.start??=start;
 activity();tone(420,.055);return true;
}
function removeCell(i){
 if(!live()||!G.table[i])return;
 G.auto[i]=false;if(G.quick&&!G.auto.some(Boolean))G.quick=null;
 G.table[i]=null;if(!G.table.some(Boolean)){G.metrics.start=null;dismissQuickNote()}
 activity();tone(260,.06);
}
function dismissQuickNote(){if(NODE)return;if($('toast').classList.contains('quick-note'))$('toast').style.display='none'}
function clearTable(){if(!live())return;dismissQuickNote();G.table.fill(null);G.auto.fill(false);G.quick=null;G.metrics.start=null;activity()}
// Trim empty borders and ignore one optional Soul. Only mirror left to right.
function matched(){
 if(G.table.some(m=>m&&!G.loadout.includes(m)))return null;
 const cells=[];G.table.forEach((m,i)=>{if(m&&m!=='X')cells.push({r:i/3|0,c:i%3,m})});
 if(!cells.length||G.table.filter(k=>k==='X').length>1)return null;
 const rs=cells.map(c=>c.r),cs=cells.map(c=>c.c),r0=Math.min(...rs),r1=Math.max(...rs),c0=Math.min(...cs),c1=Math.max(...cs);
 const rows=[];
 for(let r=r0;r<=r1;r++){let t='';for(let c=c0;c<=c1;c++)t+=(cells.find(x=>x.r===r&&x.c===c)||{m:'.'}).m;rows.push(t)}
 const key=rows.join('/'),mirror=rows.map(s=>[...s].reverse().join('')).join('/');
 return ids.find(id=>[key,mirror].includes(CARDS[id].recipe.join('/'))&&usable(id))||null;
}
function shape(id){
 const ghost=Array(9).fill(null);if(!id)return ghost;
 const rec=CARDS[id].recipe,h=rec.length,w=Math.max(...rec.map(r=>r.length)),r0=Math.floor((3-h)/2),c0=Math.floor((3-w)/2);
 rec.forEach((row,r)=>[...row].forEach((m,c)=>{if(MAT[m])ghost[(r0+r)*3+c0+c]=m}));
 return ghost;
}

function cardCost(id,soul=G.table.includes('X')){return Math.max(1,GOLD[id]-rank("discount")*SKILLS.discount[4])+(soul?RULES.soulFee:0)}
function craftCard(){
 if(!live())return false;
 const id=matched(),index=G.hand.indexOf(null);
 if(!id||index<0||drag)return false;
 if(G.quick&&!G.recent.some(r=>r.id===G.quick&&r.ready))return false;
 const soul=G.table.includes('X');
 if(!spend(cardCost(id,soul),'cards'))return false;
 G.hand[index]={id,craftedAt:G.metrics.elapsed,mult:soul?1+soulPct()/100:1};
 const m=G.metrics;
 m.types[CARDS[id].type]++;if(!m.unique.includes(id))m.unique.push(id);
 for(const k of G.table)if(k)m.materials[k]=(m.materials[k]||0)+1;
 m[CARDS[id].recipeVisibility]++;m[G.quick?'quick':'manual']++;
 if(advanced(id)&&!m.advancedIds.includes(id))m.advancedIds.push(id);
 if(!G.quick&&m.start!==null)m.manualTimes.push(m.elapsed-m.start);
 if(m.start!==null)m.durations.push(m.elapsed-m.start);
 m.times.push(m.elapsed);m.start=null;activity();
 rememberCraft(id);clearTable();G.pin=null;G.crafted++;G.lastSlot=index;
 if(!G.pvp){rollover();save.day.craft++;if(soul)save.soul=true;store()}
 tone(790,.16);return true;
}



// Lane simulation. Unit timers and timed effects use game time, including at 4×.
function createBattle(st){
 const profile=selectedProfile(),bonus=mods(),pMax=RULES.hp+(bonus.castle||0),map=pace(STAGES[st-1],profile),eMax=map.keep;
 return {map,lowest:Math.min(...craftables().map(id=>cardCost(id,false))),sequence:0,pending:0,profile,quickEnabled:save.quickEnabled!==false,nextPatrol:Infinity,patrols:0,stage:st,t:0,gold:map.start+bonus.start,loadout:Object.freeze([...save.loadout]),barrier:0,zones:[],inc:0,pHp:pMax,pMax,eHp:eMax,eMax,
  units:[],wave:0,queue:[],nextSpawn:0,nextWave:map.first,bonus,
  hand:Array.from({length:4},(_,i)=>deck()[i]?{id:deck()[i],mult:1}:null),
  recent:[],quick:null,auto:Array(9).fill(false),cooldowns:{},castleDefense:[{nextShot:0},{nextShot:0}],
  metrics:newMetrics(),table:Array(9).fill(null),pin:st===1&&save.hints&&compatible('knight')?'knight':null,
  bought:{soldier:0},kills:0,crafted:0,used:0,bossKills:0,armed:[],triggers:0,
  speed:1,paused:false,over:false,fx:[],flash:null,banner:null,shake:0,beat:0,handKey:'',lastSlot:-1};
}
const banner=(s,t=1.5)=>G.banner={s,t};
const friendly=()=>G.right?'E':'P',relativeX=u=>G.right?W-u.x:u.x;
const allies=()=>G.units.filter(u=>u.side===friendly()&&u.hp>0),enemies=()=>G.units.filter(u=>u.side!==friendly()&&u.hp>0);
const hasBoss=()=>enemies().some(u=>u.type==='boss');
function spawn(type,side,mult=1){
const foe=side==='E',stage=G.map,p=G.profile,base=type==='boss'?'boss':ranged(type)?'orb':'grunt';
 const d=foe?{...U[base],...(ranged(type)?{range:p.orbRange,splash:p.orbSplash}:{}),...(type==='boss'?stage.boss:stage.enemies[type])}:stats(type,mult);
 if(foe){
  d.hp*=stage.health;d.dmg*=stage.damage;if(type==='boss')d.hp*=p.bossScale??1;d.speed*=p.speed;
  d.gold=type==='swarm'?3:p.gold[base];
   G.metrics.first??=G.metrics.elapsed;
 }
 const u={type,side,mult,blizzard:0,rage:0,curse:0,x:foe?EB+(ranged(type)?0:G.profile.entry||0):PB,y:LANE[0]+(LANE[1]-LANE[0])*((.47+G.sequence++*.382+Math.random()*.035)%1),hp:d.hp,max:d.hp,dmg:d.dmg,cd:0,d,hits:0,shots:0,freeze:0,slow:0};
 u.pulse=d.ward ? .12 : d.summonEvery?1.25:Infinity;u.shield=0;
 if(G.pvp){u.uid=++G.match.uid;u.owner=G.owner;u.team=G.team;G.summons++;
  if(G.match.size>1)u.y=LANE[0]+(LANE[1]-LANE[0])*((.47+u.uid*.382)%1);u.side=friendly();u.x=G.right?EB:PB}
 G.units.push(u);
 if(type==='boss'){banner(stage.major?stage.boss.name+'!':'BOSS!',2.5);G.shake=.22;tone(70,.55,.08,'triangle')}
 return u;
}


function wave(){
 if(G.wave>=5)return;
 const p=G.map,groups=p.waves[G.wave++].split(' ');
 G.queue.push(...groups);
 G.metrics.waves.push(G.metrics.elapsed);
 G.nextWave=G.t+p.interval;G.nextSpawn=G.t;
 banner(G.wave===5?'Boss wave':`Wave ${G.wave} / 5`);
}
function arrivals(){
 const p=G.map;
 if(G.wave<5&&G.t+1e-8>=G.nextWave)wave();
 if(G.queue.length&&G.t+1e-8>=G.nextSpawn){
  for(const c of G.queue.shift())spawn(enemyType[c],'E');
  G.nextSpawn=G.t+p.gap;
  if(G.wave===5&&!G.queue.length&&p.reinforce)G.nextPatrol=G.t+p.reinforce;
 }
 if(G.eHp>0&&G.t+1e-8>=G.nextPatrol){
  const group=p.patrol[G.patrols++%p.patrol.length];
  for(const c of group)spawn(enemyType[c],'E');
  G.nextPatrol=G.t+p.reinforce;
 }
}
function number(x,y,s,c){G.fx.push({k:'text',x,y:y-16,s,c,t:.8})}
const ambushLine=()=>PB+(EB-PB)*CARDS.ambush.line;
function source(){return G.pvp?{owner:G.owner,team:G.team}:{}}
// Timed effects refresh only to a longer duration. Remember whose cast is active.
function refreshEffect(target,key,seconds){
 if(target[key]>seconds)return;
 target[key]=seconds;
 if(G.pvp)(target.sources??={})[key]=source();
}
function shelter(u){
 if(G.pvp&&!NODE)return u.protected?1:0;
 if(!G.pvp&&u.side!=='P')return 0;
 const shield=G.pvp?G.match.teams[+(u.side==='E')].barrier:G.barrier;
 let best=0;
 for(const g of G.units)if(g!==u&&g.side===u.side&&g.hp>0&&g.d.protect&&Math.abs(g.x-u.x)<=g.d.protect)
  best=Math.max(best,g.d.reduction);
 return 1-(1-best)*(1-(shield?BARRIER:0));
}
function raiseShade(dead){
 // One shade per casualty. Only the nearest eligible necromancer gets it.
 const friends=allies();
 const raiser=friends.filter(a=>a.d.raise&&Math.abs(a.x-dead.x)<=a.d.raise&&
  friends.filter(o=>o.raisedBy===a).length<a.d.limit)
  .sort((a,b)=>Math.abs(a.x-dead.x)-Math.abs(b.x-dead.x))[0];
 if(!raiser)return;
 const summon=()=>spawn('shade','P',raiser.mult);
 const s=G.pvp?withPlayer(G.match,raiser.owner,summon):summon();s.x=dead.x;s.raisedBy=raiser;
 cue('special',{x:raiser.x,y:raiser.y,uid:raiser.uid});number(s.x,s.y,'Rise','#e9d5ff');
}

function harm(u,dmg,attack=false,castleShot=false){
 if(u.hp<=0)return;
 if(attack&&u.d.parry&&++u.hits%4===0){number(u.x,u.y,'Parry','#fff');return}
 const n=Math.max(1,dmg*(1-shelter(u))-(u.d.armor||0)),blocked=Math.min(u.shield,n);u.shield-=blocked;
 if(G.pvp&&n>blocked){
  // Castle kills have no individual owner or kill reward in multiplayer.
  u.lastHit=castleShot?null:G.owner;
  if(!castleShot)G.damage+=Math.min(u.hp,n-blocked);
 }
 u.hp-=n-blocked;
 number(u.x,u.y,blocked?'◇':Math.round(n),u.side==='P'?'#dbeafe':'#ffe4e6');
}
function restore(u,hp){const n=Math.min(hp,u.max-u.hp);if(n>0){if(G.pvp)G.healed+=n;u.hp+=n;number(u.x,u.y,'+'+Math.ceil(n),'#a7f3d0')}}

function ignite(u,dps,duration){
 if(!u.fire||u.fire.dps<=dps)u.fire={...source(),dps,left:duration,tick:0};
}
function terrain(dt){
 if(!G.pvp||G.owner%G.match.size===0)G.barrier=Math.max(0,G.barrier-dt);
 const foes=enemies();
 for(const zone of G.zones){
  zone.left-=dt;
  for(const f of foes)if(Math.abs(zone.x-f.x)<=zone.radius){
   if(zone.kind==='ground')refreshEffect(f,'slow',zone.power);
   else if(!zone.hit.has(f)){harm(f,zone.power);zone.hit.add(f)}
  }
 }
 G.zones=G.zones.filter(z=>z.left>0);
 for(const g of allies())if(g.d.chill&&(!G.pvp||g.owner===G.owner))for(const o of foes)if(Math.abs(o.x-g.x)<=g.d.chill)refreshEffect(o,'slow',dt+.05);
 for(const f of G.pvp?foes:G.units)if(f.fire&&(!G.pvp||f.fire.owner===G.owner)){
  const a=f.fire,n=Math.min(dt,a.left);a.left-=n;a.tick+=n;
  while(a.tick>=.5-1e-8){harm(f,.5*a.dps);a.tick-=.5}
  if(a.left<1e-7&&a.tick>1e-7)harm(f,a.tick*a.dps);
  if(a.left<1e-7)f.fire=null;
 }
}

function effect({id,mult}){
 const c=CARDS[id],power=(G.pvp?(c.pvpPower??c.power):c.power)*mult,foes=enemies();
 let color='249,115,22',focus=null;
 switch(c.effect){
 case 'burn':for(const o of foes)ignite(o,power,c.seconds);break;
 case 'barrier':refreshEffect(G.pvp?G.match.teams[G.team]:G,'barrier',power);color='217,70,239';break;
 case 'grave':for(let i=0;i<c.power;i++)spawn('skeleton','P',mult);color='147,51,234';break;
 case 'bone':for(const o of foes.sort((a,b)=>relativeX(a)-relativeX(b)).slice(0,c.targets))harm(o,power);color='148,163,184';break;
 case 'nova':case 'crystal':{
  const a=foes.sort((a,b)=>c.effect==='nova'?relativeX(a)-relativeX(b):b.hp-a.hp)[0];
  if(a){
   focus=a;G.fx.push({k:'ring',x:a.x,y:a.y,t:.25});
   for(const o of foes)if(Math.abs(o.x-a.x)<=c.radius){
    if(c.effect==='nova'){refreshEffect(o,'freeze',power);harm(o,c.damage*mult)}
    else harm(o,power);
   }
  }
  color=c.effect==='nova'?'56,189,248':'217,70,239';break;
 }
 case 'wall':case 'ground':{
  const a=foes.sort((a,b)=>relativeX(a)-relativeX(b))[0];
  focus=a;if(a)G.zones.push({...source(),kind:c.effect,x:a.x,radius:c.radius,power,left:c.seconds,hit:new Set()});
  if(c.effect==='ground')color='56,189,248';break;
 }
 case 'meteor':{
  // Aim at the densest group, preferring the closest threat on ties.
  let cluster=[],center=null;
  for(const t of foes){
   const group=foes.filter(o=>Math.abs(o.x-t.x)<=c.radius);
   if(group.length>cluster.length||(group.length===cluster.length&&relativeX(t)<relativeX(center))){cluster=group;center=t}
  }
  if(center){
   focus=center;G.fx.push({k:'ring',x:center.x,y:center.y,t:.25},{...source(),k:'shot',x1:center.x+55,y1:0,x2:center.x,y2:center.y,t:.24,c:'#fb923c'});
   for(const o of cluster)harm(o,power);
  }
  break;
 }
 case 'chain':{
  let next=foes.sort((a,b)=>relativeX(a)-relativeX(b))[0],last=null;
  for(let i=0;next&&i<c.targets;i++){
   if(last)G.fx.push({...source(),k:'shot',x1:last.x,y1:last.y,x2:next.x,y2:next.y,t:.38,c:'#fef08a'});
   else G.fx.push({...source(),k:'bolt',x:next.x,y:next.y,t:.3});
   harm(next,power*c.falloff**i);foes.splice(foes.indexOf(next),1);last=next;
   next=foes.filter(o=>Math.abs(o.x-last.x)<=c.reach).sort((a,b)=>Math.abs(a.x-last.x)-Math.abs(b.x-last.x))[0];
  }
  color='250,204,21';break;
 }
 case 'prison':{
  const anchor=foes.sort((a,b)=>relativeX(a)-relativeX(b))[0];
  focus=anchor;if(anchor)for(const o of foes)if(Math.abs(o.x-anchor.x)<=c.radius)refreshEffect(o,'freeze',power);
  color='56,189,248';break;
 }
 case 'blizzard':case 'rage':case 'curse':
  for(const o of c.effect==='rage'?allies():foes)refreshEffect(o,c.effect,power);
  color={blizzard:'100,210,255',rage:'251,113,60',curse:'168,85,247'}[c.effect];break;
 case 'ambush':
  for(let i=0;i<c.power;i++)spawn('raider','P',mult).x=G.right?W-ambushLine():ambushLine();
  color='22,163,74';break;

 case 'fire':for(const u of foes)harm(u,power);break;
 case 'bolt':case 'bossBolt':{
  const t=c.effect==='bossBolt'?foes.find(u=>G.pvp?u.d.hero:u.type==='boss'):foes.sort((a,b)=>relativeX(a)-relativeX(b))[0];
  if(t){focus=t;harm(t,power);G.fx.push({...source(),k:'bolt',x:t.x,y:t.y,t:.35})}
  color='250,204,21';break;
 }
 case 'heal':{
  const wounded=allies().map(u=>({u,amount:Math.max(0,Math.min(u.max-u.hp,u.max*(c.healFraction??RULES.healFraction)*mult))}));
  const total=wounded.reduce((sum,w)=>sum+w.amount,0),factor=total>0?Math.min(1,c.healCap*mult/total):1;
  for(const {u,amount} of wounded)restore(u,amount*factor);
  }
  if(G.pvp)G.healed+=Math.min(G.pMax-G.pHp,power);
  G.pHp=Math.min(G.pMax,G.pHp+power);color='34,197,94';break;
 case 'freeze':case 'slow':for(const u of foes)refreshEffect(u,c.effect,power);color='56,189,248';break;
 }
 const home=G.right?EB:PB;
 const point=focus||(['heal','rebirth','barrier','ward','grave'].includes(id)?{x:home,y:207}:id==='ambush'?{x:G.right?W-ambushLine():ambushLine(),y:205}:foes[0]);
 cue('cast',{id,x:point?.x??200,y:point?.y??210,home});
 G.flash={c:`rgba(${color},A)`,t:.32};G.shake=.13;banner(c.name+(c.trigger?' triggered':'!'));tone(c.trigger?370:620,.28,.06,'triangle');
}
function triggers(fallen=false){
 const foes=enemies(),ready={ambush:foes.some(u=>relativeX(u)<=ambushLine()),middle:foes.some(u=>relativeX(u)<=W/2),group:foes.length>=RULES.cluster,fallen,gate:foes.some(u=>relativeX(u)<=PB+RULES.near),boss:G.pvp?foes.some(u=>u.d.hero):hasBoss()};
 const armed=G.armed;G.armed=[];
 for(const s of armed){if(ready[CARDS[s.id].trigger]){effect(s);G.triggers++}else G.armed.push(s)}
}
function casualties(){
 let fallen=false;
 for(const u of G.units)if(u.hp<=0){
  if(u.side==='P'){fallen=true;continue}
  raiseShade(u);
  const payout=u.summoned?0:u.d.gold+(G.bonus.bounty||0);G.gold+=payout;G.metrics.earned+=payout;G.kills++;rollover();save.day.kills++;
  if(payout)G.fx.push({k:'coin',x:u.x,y:u.y-29,s:'+'+payout,t:1});

  if(u.type==='boss'){G.bossKills++;G.metrics.bossAt??=G.metrics.elapsed;save.boss=true;banner(G.profile.breach>1?'Boss down · '+G.profile.breach+'× siege':'Boss defeated!')}
  store();
 }
 G.units=G.units.filter(u=>u.hp>0);
 if(fallen)triggers(true);
}
// Absolute simulation-time deadlines; per player and card id, never per slot.
function cooldownRemaining(id,g=G){return Math.max(0,(g?.cooldowns?.[id]||0)-(g?.t||0))}
function play(i,onReject){
 if(!live()||!G.hand[i])return false;
 const s=G.hand[i],c=CARDS[s.id],left=cooldownRemaining(s.id);
 if(left>1e-8){
  const reason=`${c.name} ready in ${Math.ceil(left)}s`;
  if(!NODE&&!checking)toast(reason,true);
  onReject?.(reason);return false;
 }
 (G.cooldowns??={})[s.id]=G.t+COOLDOWN[s.id];
 G.hand[i]=null;G.used++;
 if(s.craftedAt!=null)G.metrics.delays.push(G.metrics.elapsed-s.craftedAt);
 if(c.team){for(const k of c.team)spawn(k,'P',s.mult);banner(c.name);tone(330)}
 else if(c.trigger){G.armed.push({...s,...source()});banner(c.name+' armed');triggers()}
 else effect(s);
 if(!G.pvp)casualties();return true;
}
function hit(u,target){
 if(G.pvp&&G.owner!==u.owner)return withPlayer(G.match,u.owner,()=>hit(u,target));
 const isE=u.side==='E',x=target?.x??(isE?PB-15:EB+15),y=target?.y??207;
 const dmg=u.dmg*(1+(u.d.fury||0)*(1-u.hp/u.max))*(u.curse?1-CARDS.curse.weakness:1)*(u.d.volley&&++u.shots%3===0?2:1);
 if(isE)G.metrics.contact??=G.metrics.elapsed;
 if(u.d.range>30)G.fx.push({...source(),k:'shot',uid:u.uid,target:target?.uid,kind:u.type,x1:u.x,y1:u.y,x2:x,y2:y,t:.15,c:u.d.shot||'#1d4ed8'});
 if(u.type==='boss'){G.shake=.23;tone(65,.2,.07)}
 if(u.d.range<=30)cue('swing',{uid:u.uid,x1:u.x,y1:u.y,x2:x,y2:y,target:target?.uid,kind:u.type});
 if(!target&&G.pvp){
  const castle=G.match.teams[isE?0:1],amount=dmg*(1-castle.guard/100);
  G.siege+=Math.min(castle.pHp,amount);
  castle.pHp=Math.max(0,castle.pHp-amount);number(x,y,Math.round(amount),'#fff');return;
 }
 if(!target){const amount=isE?dmg*(1-G.bonus.guard/100):dmg*(G.bossKills?G.profile.breach:1);if(isE){G.metrics.taken+=Math.min(amount,G.pHp);G.pHp-=amount}else G.eHp-=amount;number(x,y,Math.round(amount),'#fff');return}
 harm(target,dmg,true);
 if(u.d.burn)ignite(target,u.d.burn*u.mult,u.d.seconds);
 if(u.d.weaken)refreshEffect(target,'curse',u.d.weaken);
 if(u.d.ice)refreshEffect(target,'freeze',u.d.ice);
 if(u.d.frost)refreshEffect(target,'slow',u.d.frost);
 if(u.d.splash){
  G.fx.push({k:'ring',x,y,t:.25});
  for(const o of G.units)if(o!==target&&o.side===target.side&&o.hp>0&&Math.abs(o.x-x)<u.d.splash){harm(o,dmg*.6,true);if(u.d.ice)refreshEffect(o,'freeze',u.d.ice*.6)}
 }
}
// Range is measured along the combat lane from the existing castle gate.
// A castle fires once at the nearest living hostile, even if several are in range.
function fireCastle(side,state,hp){
 if(hp<=0||G.t+1e-8<state.nextShot)return;
 const gate=side==='P'?PB:EB;
 let target=null,nearest=Infinity;
 for(const u of G.units){
  if(u.side===side||u.hp<=0)continue;
  const distance=Math.abs(u.x-gate);
  if(distance<=CASTLE_DEFENSE.range&&distance<nearest){target=u;nearest=distance}
 }
 if(!target)return;
 state.nextShot=G.t+CASTLE_DEFENSE.interval;
 // Reuse the existing bow projectile renderer, sound and mirrored network FX.
 G.fx.push({k:'shot',kind:'archer',castle:true,target:target.uid,
  x1:gate+(side==='P'?-18:18),y1:115,x2:target.x,y2:target.y,
  t:.22,c:side==='P'?'#2563eb':'#dc2626'});
 harm(target,!G.pvp&&side==='E'?CASTLE_DEFENSE.campaignEnemyDamage:CASTLE_DEFENSE.damage,true,true);
}
function update(dt){
 if(!live())return;
 tickMetrics(dt/G.speed);G.t+=dt;G.gold+=goldRate()*dt;
 arrivals();
 triggers();terrain(dt);
 fireCastle('P',G.castleDefense[0],G.pHp);
 fireCastle('E',G.castleDefense[1],G.eHp);
 advanceLane(dt);
 casualties();
 if(G.eHp<=0||G.pHp<=0){end(G.eHp<=0);return}
 G.fx=G.fx.filter(f=>(f.t-=dt)>0);
 if(G.flash&&(G.flash.t-=dt)<=0)G.flash=null;
 if(G.banner&&(G.banner.t-=dt)<=0)G.banner=null;
 G.shake=Math.max(0,G.shake-dt);
 if(G.t>=G.beat){const boss=hasBoss();G.beat=G.t+(boss?.38:.76);
  tone((boss?[98,110,98,73]:[196,247,294,247])[Math.floor(G.t/(boss?.38:.76))%4],.28,.014,'triangle')}
}
function end(win){
 if(G.over)return;
 G.over=true;cancelDrag();rollover();

 const {id,rewards}=G.map,next=STAGES[G.stage],cash=(win?rewards.win:rewards.lose)+G.kills*ECON.killCash;
 const first=win&&!save.awarded.includes(id),unlock=win&&next&&!available(next.n)?next.n:0;
 const rating=score(win);
 if(win){
  save.day.win++;
  if(!cleared(G.stage))save.completed.push(id);
  save.stars[id]=Math.max(save.stars[id]||0,rating.stars);
  if(first){save.awarded.push(id);save.chests+=rewards.chest}
 }
 save.cash+=cash;G.result={win,cash,first,unlock,...rating,doubled:false};
if(save.metrics)save.lastReport=report();store();results();if(!NODE&&!checking)globalThis.AV?.finish(win);
}


function advanceLane(dt){
 for(const u of G.units){
  if(u.hp<=0)continue;
  for(const k of ['blizzard','rage','curse'])u[k]=Math.max(0,u[k]-dt);
  u.freeze=Math.max(0,u.freeze-dt);u.slow=Math.max(0,u.slow-dt);if(u.freeze>0)continue;
  if((u.pulse-=dt)<=0){
   cue('special',{x:u.x,y:u.y});
   if(u.d.ward){
    for(const o of enemies())if(Math.abs(o.x-u.x)<=74)o.shield=Math.max(o.shield,u.d.ward);
    number(u.x,u.y,'Ward','#a5f3fc');u.pulse=u.d.pulse;
   }else{
    for(let j=0;j<u.d.brood&&enemies().filter(o=>o.summoned).length<6;j++){
     const spirit=spawn('swarm','E');spirit.x=Math.min(EB,u.x+8*j);spirit.summoned=true;
    }
    number(u.x,u.y,'Rise','#fde68a');u.pulse=u.d.summonEvery;
   }
  }
  const isE=u.side==='E',dir=isE?-1:1;
  // Use the strongest slow per property. Repeated casts refresh duration.
  const pace=dt*(u.rage?1+CARDS.rage.haste:1),cap=u.slow?.5:1;
  const step=pace*Math.min(cap,u.blizzard?CARDS.blizzard.move:1);
  u.cd-=pace*Math.min(cap,u.blizzard?CARDS.blizzard.attack:1);
  // March out of the gate before engaging. Otherwise a melee defender can
  // stop behind its castle, just beyond a besieger's reach.
  if(isE&&u.x>EB){u.x=Math.max(EB,u.x-u.d.speed*step);continue}
  let best=null,bd=Infinity;
  for(const o of G.units){if(o.side===u.side||o.hp<=0)continue;
   const dd=Math.abs(o.x-u.x);if(dd<bd){bd=dd;best=o}}
  const baseDist=isE?u.x-PB:EB-u.x;
  if(best&&bd<=u.d.range+best.d.r){if(u.cd<=0){u.cd=u.d.rate;hit(u,best)}}
  else if(baseDist<=u.d.range+4){if(u.cd<=0){u.cd=u.d.rate;hit(u,null)}}
  else u.x+=dir*u.d.speed*step;
  if(G.pvp?G.match.size===1&&G.match.teams.some(g=>g.pHp<=0):G.pHp<=0||G.eHp<=0)break;
 }
}


// Shared with the browser. Each server action or tick runs synchronously.
// G is scoped to one player's view for the duration of the call. Units always
// use absolute world coordinates and the same shared array on the server.
const DUEL={normal:180,overtime:60,extra:4,hz:12,reconnect:20,countdown:3,kill:5};
const TEAM={...DUEL,castleScale:2,castlePolicy:'average'};
const formatRules=size=>size===2?TEAM:DUEL;
function legalList(a,allowed,max=allowed.length,min=0){
 return Array.isArray(a)&&a.length>=min&&a.length<=max&&new Set(a).size===a.length&&a.every(k=>allowed.includes(k))
}
function acceptProgress(mode,data){
 if(mode==='competitive')return {pool:[...ids],mats:Object.keys(MAT),up:{}};
 if(mode!=='classic'||!data||!legalList(data.pool,ids)||!legalList(data.mats,Object.keys(MAT))||!data.up||Array.isArray(data.up)||typeof data.up!=='object')return null;
 for(const [k,n] of entries(data.up)){
  if(!Object.hasOwn(SKILLS,k)||!Number.isInteger(n)||n<0||n>SKILLS[k][6].length)return null;
  if(n&&SKILLS[k][7]&&!data.up[SKILLS[k][7]])return null;
 }
 return {pool:[...data.pool],mats:[...data.mats],up:{...data.up}}
}
function validBuild(p,build){
 return !!build&&legalList(build.deck,p.pool,4,1)&&legalList(build.kit,p.mats,4,4)
}
function withPlayer(m,i,fn){
 const old=G;G=m.players[i];try{return fn(G)}finally{G=old}
}
// A seat index is the stable player id for a round. Team ids are 0 (left) and 1 (right).
function duel(seats,options={}){
 const size=seats.length/2;
 if(size!==1&&size!==2)throw Error('Invalid team size');
 const rules={...formatRules(size),...options};
 const teams=[0,1].map(id=>({id,members:[],barrier:0,pHp:0,pMax:0,guard:0,nextShot:0}));
 const m={size,rules,teams,players:[],units:[],uid:0,tick:0,t:0,ot:false,result:null};
 seats.forEach(({progress,build},i)=>{
  if(!validBuild(progress,build))throw Error('Invalid loadout');
  const g=createBattle(1),team=teams[Math.floor(i/size)];
  Object.assign(g,{map:null,pvp:true,owner:i,team:team.id,right:!!team.id,match:m,units:m.units,
   loadout:[...build.kit],pool:[...progress.pool],up:{...progress.up},pin:null,profile:competitive,ack:0,quickEnabled:true,
   damage:0,healed:0,siege:0,summons:0,out:false,
   hand:Array.from({length:4},(_,j)=>build.deck[j]?{id:build.deck[j],mult:1}:null)});
  // Existing effects use these fields in both campaign and multiplayer.
  for(const k of ['pHp','pMax','barrier'])Object.defineProperty(g,k,{get:()=>team[k],set:v=>team[k]=v});
  m.players.push(g);team.members.push(i);
  withPlayer(m,i,()=>{g.bonus=mods();g.gold=RULES.start+g.bonus.start});
 });
 for(const t of teams){
  const aggregate=k=>{
   const values=t.members.map(i=>m.players[i].bonus[k]);
   return rules.castlePolicy==='max'?Math.max(...values):values.reduce((a,b)=>a+b,0)/size;
  };
  t.guard=aggregate('guard');
  t.pMax=t.pHp=Math.round(RULES.hp*(rules.castleScale??1))+aggregate('castle');
 }
 return m;
}
function losses(m){
 const dead=m.units.filter(u=>u.hp<=0);
 if(!dead.length)return;
 const fallen=[false,false];
 for(const u of dead){
  fallen[u.team]=true;
  const killer=m.players[u.lastHit];
  withPlayer(m,killer?.owner??m.teams[1-u.team].members[0],()=>{
   raiseShade(u);
   if(killer&&killer.team!==u.team){
    killer.kills++;
    if(!u.d.summon)killer.gold+=m.rules.kill+killer.bonus.bounty;
   }
  });
 }
 for(let j=m.units.length-1;j>=0;j--)if(m.units[j].hp<=0)m.units.splice(j,1);
 for(const g of m.players)if(fallen[g.team])withPlayer(m,g.owner,()=>triggers(true));
}
function intent(m,i,action,onReject){
 if(m.result||!m.players[i]||m.players[i].out||!action||!Number.isSafeInteger(action.seq)||action.seq!==m.players[i].ack+1)return false;
 const ok=withPlayer(m,i,g=>{
  g.ack=action.seq;
  if(Object.keys(action).some(k=>!['type','round','seq','op','k','to','from'].includes(k)))return false;
  const {op,k,to,from}=action,cell=x=>Number.isInteger(x)&&x>=0&&x<9;
  switch(op){
   case 'place':return typeof k==='string'&&cell(to)&&(from===null||cell(from))&&place(k,to,from);
   case 'remove':if(!cell(to)||!g.table[to])return false;removeCell(to);return true;
   case 'clear':clearTable();return true;
   case 'quick':return quickCraft(k,onReject);
   case 'craft':return craftCard();
   case 'unit':return recruit('soldier');
   case 'income':return income();
   case 'play':return Number.isInteger(k)&&k>=0&&k<4&&play(k,onReject);
   default:return false;
  }
 });
 losses(m);return !!ok;
}
function finishDuel(m,winner,reason){
 if(m.result)return;
 m.result={winner,reason,seconds:Math.round(m.t),castles:m.teams.map(t=>[Math.ceil(t.pHp),t.pMax]),
  stats:m.players.map(g=>({team:g.team,hp:Math.ceil(g.pHp),max:g.pMax,crafted:g.crafted,manual:g.metrics.manual,played:g.used,quick:g.metrics.quick,
   summoned:g.summons,kills:g.kills,damage:Math.round(g.damage),healed:Math.round(g.healed),siege:Math.round(g.siege)}))};
}
function stepDuel(m){
 if(m.result)return;
 const dt=RULES.tick;m.t=++m.tick*dt;
 const order=m.tick%2?[0,1]:[1,0];
 for(const side of order)for(const i of m.teams[side].members)withPlayer(m,i,g=>{
  g.t=g.metrics.elapsed=m.t;g.gold+=(goldRate()+(m.ot?m.rules.extra:0))*dt;
  triggers();terrain(dt);
 });
 losses(m);
 // Fire once per team, even in 2v2; the server owns targeting and timing.
 for(const side of order){
  const tower=m.teams[side];
  withPlayer(m,tower.members[0],()=>fireCastle(side?'E':'P',tower,tower.pHp));
 }
 losses(m);
 // Alternate tie priority for simultaneous melee contacts.
 if(m.tick%2)m.units.reverse();
 withPlayer(m,0,()=>advanceLane(dt));
 if(m.tick%2)m.units.reverse();
 losses(m);
 const [a,b]=m.teams;
 if(a.pHp<=0||b.pHp<=0)return finishDuel(m,a.pHp<=0&&b.pHp<=0?-1:a.pHp<=0?1:0,'castle');
 if(m.t>=m.rules.normal)m.ot=true;
 if(m.t>=m.rules.normal+m.rules.overtime){
  const gap=a.pHp/a.pMax-b.pHp/b.pMax;
  finishDuel(m,Math.abs(gap)<1e-10?-1:gap>0?0:1,'time');
 }
}
function publicFrame(m){
 const units=withPlayer(m,0,()=>m.units.map(u=>[u.uid,u.side,u.type,+u.x.toFixed(2),Math.round(u.y),Math.ceil(u.hp),Math.ceil(u.max),
  (u.freeze?1:0)|(u.fire?2:0)|(u.slow?4:0)|(u.rage?8:0)|(u.curse?16:0)|(u.blizzard?32:0)|(shelter(u)?64:0),u.owner]));
 const zones=m.players.flatMap(g=>g.zones.map(({kind,x,radius,owner,team})=>({kind,x,radius,owner,team})));
 return {type:'frame',tick:m.tick,t:m.t,ot:m.ot,units,zones,hp:m.teams.map(g=>[Math.ceil(g.pHp),g.pMax]),
  fx:m.players.flatMap(g=>g.fx).slice(-128)};
}
function snapshot(m,i,frame=publicFrame(m)){
 const g=m.players[i];
 return {...frame,
  self:{ack:g.ack,gold:+g.gold.toFixed(4),inc:g.inc,bought:g.bought,hand:g.hand,cooldowns:{...g.cooldowns},table:g.table,auto:g.auto,quick:g.quick,recent:g.recent,armed:g.armed,crafted:g.crafted,used:g.used,barrier:g.barrier}};
}
if(NODE)module.exports={CARD_ROLES,describe,cardSummary,rarityOf,MATCH_PROTOCOL,CASTLE_DEFENSE,CARD_BALANCE,GOLD,COOLDOWN,cooldownRemaining,TEAM,formatRules,publicFrame,DUEL,RULES,CARDS,SKILLS,MAT,ids,U,acceptProgress,validBuild,duel,intent,stepDuel,finishDuel,snapshot,withPlayer,spawn,harm,shape,losses};

