// Ashen Deck — card catalogue, relics and potions.
// Effect fields: dmg hits block draw energy vuln weak poison str dex heal aoe exhaust self retain
export const CARDS = [
  { id:'strike',    name:'Ember Strike',  cost:1, type:'Attack', rarity:'starter',  dmg:6,  up:{dmg:9},        text:'Deal 6 damage.' },
  { id:'guard',     name:'Ash Guard',     cost:1, type:'Skill',  rarity:'starter',  block:5, up:{block:8},    text:'Gain 5 Block.' },
  { id:'kindle',    name:'Kindle',        cost:0, type:'Skill',  rarity:'starter',  draw:1, energy:1, exhaust:1, up:{draw:2}, text:'Gain 1 Energy. Draw 1. Exhaust.' },
  { id:'twinfang',  name:'Twin Fang',     cost:1, type:'Attack', rarity:'common',   dmg:4, hits:2, up:{dmg:5}, text:'Deal 4 damage twice.' },
  { id:'cleave',    name:'Cinder Cleave', cost:1, type:'Attack', rarity:'common',   dmg:5, aoe:1, up:{dmg:8}, text:'Deal 5 damage to ALL enemies.' },
  { id:'bash',      name:'Anvil Bash',    cost:2, type:'Attack', rarity:'common',   dmg:8, vuln:2, up:{dmg:10,vuln:3}, text:'Deal 8 damage. Apply 2 Vulnerable.' },
  { id:'shrug',     name:'Shrug Off',     cost:1, type:'Skill',  rarity:'common',   block:8, draw:1, up:{block:11}, text:'Gain 8 Block. Draw 1.' },
  { id:'venom',     name:'Venom Dart',    cost:1, type:'Attack', rarity:'common',   dmg:3, poison:3, up:{poison:5}, text:'Deal 3 damage. Apply 3 Poison.' },
  { id:'sunder',    name:'Sunder',        cost:1, type:'Attack', rarity:'common',   dmg:7, weak:1, up:{dmg:9,weak:2}, text:'Deal 7 damage. Apply 1 Weak.' },
  { id:'bulwark',   name:'Bulwark',       cost:2, type:'Skill',  rarity:'common',   block:12, up:{block:16}, text:'Gain 12 Block.' },
  { id:'quickstep', name:'Quickstep',     cost:0, type:'Skill',  rarity:'common',   block:3, draw:1, up:{block:5}, text:'Gain 3 Block. Draw 1.' },
  { id:'reckless',  name:'Reckless Swing',cost:0, type:'Attack', rarity:'common',   dmg:7, self:2, up:{dmg:10}, text:'Deal 7 damage. Lose 2 HP.' },
  { id:'flurry',    name:'Flurry',        cost:1, type:'Attack', rarity:'uncommon', dmg:2, hits:3, up:{hits:4}, text:'Deal 2 damage 3 times.' },
  { id:'immolate',  name:'Immolate',      cost:2, type:'Attack', rarity:'uncommon', dmg:12, aoe:1, self:3, up:{dmg:16}, text:'Deal 12 damage to ALL. Lose 3 HP.' },
  { id:'toxic',     name:'Toxic Cloud',   cost:1, type:'Skill',  rarity:'uncommon', poison:4, aoe:1, up:{poison:6}, text:'Apply 4 Poison to ALL enemies.' },
  { id:'rally',     name:'Rally',         cost:1, type:'Power',  rarity:'uncommon', str:2, up:{str:3}, text:'Gain 2 Strength.' },
  { id:'footwork',  name:'Footwork',      cost:1, type:'Power',  rarity:'uncommon', dex:2, up:{dex:3}, text:'Gain 2 Dexterity.' },
  { id:'adrenal',   name:'Adrenaline',    cost:0, type:'Skill',  rarity:'uncommon', energy:2, draw:2, exhaust:1, up:{draw:3}, text:'Gain 2 Energy. Draw 2. Exhaust.' },
  { id:'pierce',    name:'Piercing Lance',cost:2, type:'Attack', rarity:'uncommon', dmg:14, up:{dmg:18}, text:'Deal 14 damage.' },
  { id:'aegis',     name:'Aegis Wall',    cost:1, type:'Skill',  rarity:'uncommon', block:7, retain:1, up:{block:10}, text:'Gain 7 Block. Retain.' },
  { id:'bloodlet',  name:'Blood Pact',    cost:0, type:'Skill',  rarity:'uncommon', draw:3, self:3, up:{draw:4}, text:'Lose 3 HP. Draw 3.' },
  { id:'hex',       name:'Withering Hex', cost:1, type:'Skill',  rarity:'uncommon', weak:2, vuln:1, up:{weak:3,vuln:2}, text:'Apply 2 Weak and 1 Vulnerable.' },
  { id:'mend',      name:'Ember Mend',    cost:1, type:'Skill',  rarity:'uncommon', heal:6, exhaust:1, up:{heal:9}, text:'Heal 6 HP. Exhaust.' },
  { id:'barrage',   name:'Arrow Barrage', cost:2, type:'Attack', rarity:'uncommon', dmg:3, hits:4, up:{dmg:4}, text:'Deal 3 damage 4 times.' },
  { id:'cataclysm', name:'Cataclysm',     cost:3, type:'Attack', rarity:'rare',     dmg:20, aoe:1, up:{dmg:26}, text:'Deal 20 damage to ALL enemies.' },
  { id:'execution', name:'Execution',     cost:2, type:'Attack', rarity:'rare',     dmg:10, execute:1, up:{dmg:14}, text:'Deal 10 damage. Double vs Vulnerable.' },
  { id:'phoenix',   name:'Phoenix Heart', cost:2, type:'Power',  rarity:'rare',     str:2, dex:2, heal:5, up:{str:3,dex:3}, text:'Gain 2 Strength, 2 Dexterity. Heal 5.' },
  { id:'inferno',   name:'Inferno',       cost:2, type:'Power',  rarity:'rare',     poison:6, aoe:1, str:1, up:{poison:9}, text:'Apply 6 Poison to ALL. Gain 1 Strength.' },
  { id:'fortress',  name:'Living Fortress',cost:3,type:'Skill',  rarity:'rare',     block:22, draw:2, up:{block:28}, text:'Gain 22 Block. Draw 2.' },
  { id:'soulrend',  name:'Soul Rend',     cost:1, type:'Attack', rarity:'rare',     dmg:5, hits:2, vuln:2, up:{dmg:7}, text:'Deal 5 damage twice. Apply 2 Vulnerable.' },
  { id:'overclock', name:'Overclock',     cost:1, type:'Power',  rarity:'rare',     energy:1, draw:2, exhaust:1, up:{energy:2}, text:'Gain 1 Energy. Draw 2. Exhaust.' },
  { id:'drain',     name:'Life Drain',    cost:2, type:'Attack', rarity:'rare',     dmg:9, heal:5, up:{dmg:12,heal:7}, text:'Deal 9 damage. Heal 5 HP.' },
];
export const cardById = id => CARDS.find(c => c.id === id);
export function makeCard(id, upgraded = false) { return { uid: Math.random().toString(36).slice(2, 9), id, upgraded }; }
export function cardStats(inst) {
  const base = cardById(inst.id);
  return inst.upgraded && base.up ? { ...base, ...base.up, name: base.name + '+' } : base;
}
// Rules text generated from the numbers, so upgraded cards always read correctly.
export function describeCard(s) {
  const parts = [];
  if (s.dmg) parts.push(`Deal ${s.dmg} damage${s.hits > 1 ? ' ' + s.hits + ' times' : ''}${s.aoe ? ' to ALL enemies' : ''}.`);
  if (s.execute) parts.push('Double vs Vulnerable.');
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.poison) parts.push(`Apply ${s.poison} Poison${s.aoe && !s.dmg ? ' to ALL enemies' : ''}.`);
  if (s.vuln) parts.push(`Apply ${s.vuln} Vulnerable.`);
  if (s.weak) parts.push(`Apply ${s.weak} Weak.`);
  if (s.str) parts.push(`Gain ${s.str} Strength.`);
  if (s.dex) parts.push(`Gain ${s.dex} Dexterity.`);
  if (s.energy) parts.push(`Gain ${s.energy} Energy.`);
  if (s.draw) parts.push(`Draw ${s.draw}.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.self) parts.push(`Lose ${s.self} HP.`);
  if (s.retain) parts.push('Retain.');
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}
export function starterDeck() {
  return ['strike','strike','strike','strike','strike','guard','guard','guard','guard','kindle'].map(id => makeCard(id));
}
export const RELICS = [
  { id:'emberstone', name:'Ember Stone', icon:'◆', text:'Start each combat with 1 Strength.' },
  { id:'ironhide',   name:'Ironhide Charm', icon:'⬢', text:'Start each combat with 8 Block.' },
  { id:'swiftboots', name:'Swift Boots', icon:'»', text:'Draw 1 extra card on turn 1.' },
  { id:'bloodvial',  name:'Blood Vial', icon:'♥', text:'Heal 3 HP after each combat.' },
  { id:'greedcoin',  name:'Greed Coin', icon:'●', text:'Gain 25% more gold.' },
  { id:'thornmail',  name:'Thornmail', icon:'✦', text:'Attackers take 3 damage.' },
  { id:'warbanner',  name:'War Banner', icon:'⚑', text:'Start each combat with 1 Dexterity.' },
  { id:'souljar',    name:'Soul Jar', icon:'◐', text:'+10 Max HP. Heal 10.' },
  { id:'furnace',    name:'Pocket Furnace', icon:'♨', text:'Gain 1 Energy on turn 1.' },
  { id:'venomfang',  name:'Venom Fang', icon:'☣', text:'Your first attack each combat applies 3 Poison.' },
];
export const POTIONS = [
  { id:'fire', name:'Fire Potion', icon:'♨', text:'Deal 12 damage to an enemy.' },
  { id:'block', name:'Block Potion', icon:'⬢', text:'Gain 12 Block.' },
  { id:'energy', name:'Energy Potion', icon:'⚡', text:'Gain 2 Energy.' },
  { id:'heal', name:'Healing Draught', icon:'♥', text:'Heal 12 HP.' },
  { id:'strength', name:'Strength Brew', icon:'◆', text:'Gain 2 Strength.' },
  { id:'poison', name:'Poison Flask', icon:'☣', text:'Apply 6 Poison to an enemy.' },
];
export const RARITY_COLORS = { starter:'#9aa3b2', common:'#c8cfdb', uncommon:'#4fc3f7', rare:'#ffb300' };
export const TYPE_COLORS = { Attack:'#e05252', Skill:'#4f9de0', Power:'#b06fe0' };
