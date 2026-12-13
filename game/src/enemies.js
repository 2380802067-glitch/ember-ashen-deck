// Ashen Deck — enemy roster, move patterns and encounter tables.
// Move kinds: atk (dmg x hits), block, buff (str), debuff (weak/vuln on player), poison, summon-less specials.
export const ENEMIES = {
  cinderImp:  { name:'Cinder Imp',   hp:[18,24], kind:'imp',    hue:18,  moves:[{k:'atk',d:6},{k:'atk',d:4,h:2},{k:'buff',str:2}] },
  ashHound:   { name:'Ash Hound',    hp:[24,30], kind:'hound',  hue:30,  moves:[{k:'atk',d:8},{k:'atk',d:5,h:2},{k:'debuff',weak:1}] },
  slagGolem:  { name:'Slag Golem',   hp:[38,46], kind:'golem',  hue:210, moves:[{k:'atk',d:11},{k:'block',b:10},{k:'atk',d:7,h:2}] },
  venomWitch: { name:'Venom Witch',  hp:[26,32], kind:'witch',  hue:120, moves:[{k:'poison',p:3},{k:'atk',d:7},{k:'debuff',vuln:1}] },
  boneArcher: { name:'Bone Archer',  hp:[22,28], kind:'archer', hue:45,  moves:[{k:'atk',d:6,h:2},{k:'atk',d:10},{k:'buff',str:1}] },
  emberKnight:{ name:'Ember Knight', hp:[44,52], kind:'knight', hue:0,   moves:[{k:'atk',d:12},{k:'block',b:12},{k:'atk',d:6,h:3}] },
  voidCultist:{ name:'Void Cultist', hp:[30,36], kind:'cultist',hue:275, moves:[{k:'buff',str:3},{k:'atk',d:9},{k:'debuff',weak:2}] },
  magmaBrute: { name:'Magma Brute',  hp:[52,62], kind:'brute',  hue:12,  moves:[{k:'atk',d:15},{k:'atk',d:8,h:2},{k:'buff',str:2}] },
  frostWraith:{ name:'Frost Wraith', hp:[34,40], kind:'wraith', hue:195, moves:[{k:'atk',d:9},{k:'debuff',weak:1,vuln:1},{k:'atk',d:5,h:3}] },
  // Elites
  pyreChampion:{ name:'Pyre Champion', hp:[78,88], kind:'knight', hue:350, elite:1, moves:[{k:'atk',d:14},{k:'atk',d:7,h:3},{k:'block',b:16},{k:'buff',str:2}] },
  broodMother: { name:'Brood Mother',  hp:[70,80], kind:'witch',  hue:300, elite:1, moves:[{k:'poison',p:4},{k:'atk',d:10,h:2},{k:'debuff',weak:2}] },
  obsidianTitan:{ name:'Obsidian Titan',hp:[95,110],kind:'golem',  hue:260, elite:1, moves:[{k:'atk',d:18},{k:'block',b:20},{k:'atk',d:9,h:2}] },
  // Boss
  ashenKing:   { name:'THE ASHEN KING', hp:[175,175], kind:'king', hue:8, boss:1,
                 moves:[{k:'atk',d:16},{k:'atk',d:8,h:3},{k:'buff',str:3},{k:'debuff',weak:2,vuln:1},{k:'block',b:24},{k:'atk',d:22}] },
};
const EARLY = [['cinderImp'],['ashHound'],['cinderImp','cinderImp'],['boneArcher'],['venomWitch'],['ashHound','cinderImp']];
const MID   = [['slagGolem'],['emberKnight'],['venomWitch','boneArcher'],['voidCultist'],['ashHound','ashHound'],['frostWraith'],['magmaBrute']];
const LATE  = [['magmaBrute','cinderImp'],['emberKnight','venomWitch'],['frostWraith','boneArcher'],['voidCultist','slagGolem'],['magmaBrute'],['emberKnight','emberKnight']];
const ELITES = ['pyreChampion','broodMother','obsidianTitan'];
export function encounterFor(floor, type, rand) {
  if (type === 'boss') return ['ashenKing'];
  if (type === 'elite') return [ELITES[Math.floor(rand() * ELITES.length)]];
  const table = floor <= 3 ? EARLY : floor <= 7 ? MID : LATE;
  return table[Math.floor(rand() * table.length)].slice();
}
export function intentLabel(move, enemy) {
  if (!move) return '';
  const str = enemy.str || 0;
  if (move.k === 'atk') return `⚔ ${move.d + str}${move.h > 1 ? '×' + move.h : ''}`;
  if (move.k === 'block') return `⬢ Block ${move.b}`;
  if (move.k === 'buff') return `▲ +${move.str} Str`;
  if (move.k === 'poison') return `☣ Poison ${move.p}`;
  if (move.k === 'debuff') return '▼ Debuff';
  return '?';
}
export function intentText(move, enemy) {
  if (!move) return '';
  const str = enemy.str || 0;
  if (move.k === 'atk') return `Intends to attack for ${move.d + str}${move.h > 1 ? ' × ' + move.h : ''}`;
  if (move.k === 'block') return `Intends to gain ${move.b} Block`;
  if (move.k === 'buff') return `Intends to gain ${move.str} Strength`;
  if (move.k === 'poison') return `Intends to poison you (${move.p})`;
  if (move.k === 'debuff') return 'Intends to weaken you';
  return '';
}
