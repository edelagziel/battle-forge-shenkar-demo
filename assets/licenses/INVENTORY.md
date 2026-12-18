# Battle Forge original asset register

## Source and reuse

All artwork, effects, sounds and scores listed below were created for this project from original drawing primitives, procedural synthesis and original sequences. No imported image packs, fonts, recorded samples, game rips, external music, third-party art licenses or credit lines are involved. These are project assets for use, modification and redistribution with Battle Forge and its future ports. No external attribution is required. No public license for the rest of the project is implied. The existing ws runtime has its own MIT license in node_modules/ws/LICENSE, included with the package.

These source and attribution terms cover each row below. The exported copies in ../exports/ are derived locally by tests/export-art.js. The browser loads the compact source assets only. There is no online asset service.

## Character sheets

Source: ../characters/company.js. Original vector layers are posed, rasterized and packed at 128 × 128 pixels per cell. Each row uses up to eight columns. In order, the rows are idle (3), walk (8), melee (6), shooting (6), spellcasting (6) and hit (1). Only the applicable attacks are used in play. Spawn, death, mirroring, team colors, health, special pulses and status overlays are applied at runtime. The baseline export uses blue accents.

| Sheet | Character or variant · weapon / head |
| --- | --- |
| soldier.png | soldier · blade / cap |
| knight.png | knight · sword / visor |
| flame.png | flame · brand / visor |
| mage.png | mage · sun / hat |
| wizard.png | wizard · star / hat |
| archer.png | archer · bow / hood |
| arctic.png | arctic · icebow / hood |
| viking.png | viking · axe / horn |
| berserker.png | berserker · great / mane |
| guardian.png | guardian · hammer / crest |
| sentinel.png | sentinel · prism / gem |
| golem.png | golem · fist / ice |
| skeleton.png | skeleton · blade / skull |
| boneguard.png | boneguard · axe / skull |
| necromancer.png | necromancer · death / cowl |
| shade.png | shade · claw / ghost |
| raider.png | raider · knife / mask |
| grunt.png | grunt · club / tusk |
| runner.png | runner · knife / ears |
| swarm.png | swarm · claw / bat |
| guard.png | guard · hammer / horn |
| orb.png | orb · orb / eye |
| longbow.png | longbow · bow / mask |
| warlock.png | warlock · orb / cowl |
| captain.png | captain · great / horn |
| green.png | green · hammer / antler |
| fire.png | fire · breath / drake |
| ice.png | ice · frost / queen |
| ruins.png | ruins · death / lich |
| gem.png | gem · prism / regent |

The ordinary campaign boss uses captain. Green, fire, ice, ruins and gem correspond to Briar King, Cinder Drake, Winter Queen, Hollow King and Prism Regent. Campaign specialty casters use longbow or warlock. The friendly Fire Mage uses mage. Skeleton Army, Grave Trap and raised shades use skeleton and shade. Patrol uses knight and archer. Ambush uses raider.

## Environments

Source: ../environments/kingdoms.js. Original layered landscapes rasterized at 800 × 832 for reuse. Animated elements and damage are separate from the plates.

| File | Use |
| --- | --- |
| green-landscape.png | Greenlands, forest valley and default multiplayer lane |
| fire-landscape.png | Firelands, basalt and lava |
| ice-landscape.png | Frozen Kingdom, snow and ice |
| ruins-landscape.png | Forgotten Realm, graves and moonlight |
| gem-landscape.png | Crystal Empire, crystal spires |
| castle-0.png | Friendly blue keep |
| castle-1.png | Opposing red keep |

## Spell and trap effects

Source: ../effects/magic.js. Original runtime paths, gradients, pooled particles and projectile trails. Effects reuse local samples with pitch and gain variations. Traps have a separate activation sound. The same module draws status, melee, projectile and shield impacts.

| Card ID | Visual motif | Sound |
| --- | --- | --- |
| fireball | comet | fire.wav |
| lightning | thunder | bolt.wav |
| heal | cross | heal.wav |
| freeze | shards | frost.wav |
| slow | clock | frost.wav |
| snare | net | trap.wav |
| burst | blast | fire.wav |
| rebirth | wings | heal.wav |
| ward | shield | shield.wav |
| storm | storm | bolt.wav |
| meteor | meteor | fire.wav |
| blizzard | snow | frost.wav |
| rage | up | rage.wav |
| chain | chain | bolt.wav |
| prison | cage | frost.wav |
| ambush | blades | blade.wav |
| curse | moon | dark.wav |
| inferno | flames | fire.wav |
| grave | grave | dark.wav |
| crystal | prism | magic.wav |
| barrier | shield | shield.wav |
| wall | flames | fire.wav |
| nova | nova | frost.wav |
| ground | floor | frost.wav |
| stormbone | bones | dark.wav |

## Music and sounds

Source: ../audio/forge.js with arrangement and mixer in ../../audio.js. Original waveforms are rendered to mono 24 kHz, 16-bit PCM WAV for export. The score.json file gives tempo, eight bass roots and melody offsets for home, map, lobby, battle, boss, overtime, victory and defeat. Browser playback uses the same samples with local scheduling, world transposition, crossfades and voice limits.

| WAV stems | Association |
| --- | --- |
| W, S, I, X, F, D, B, C | Wood, Stone, Iron, Soul, Fire, Ice, Bone and Crystal pickup and placement |
| ui, pick, remove, clear | Navigation and material handling |
| valid, craft, soul, quick | Recognition, forging, enhancement and Quick Craft |
| invalid, poor, full, coin | Invalid recipe, low Gold, full slots and rewards |
| spawn, blade, shield, bow, arrow, death | Characters and physical impacts |
| magic, fire, bolt, frost, heal, dark, rage | Elemental abilities and spell impacts |
| arm, trap | Local placement and public activation |
| wall, collapse, boss, wave, wind | Castle damage, destruction, boss, waves and ambience |
| lute, flute, viol, harp, drum | Music instruments. Stone also doubles as percussion. |
