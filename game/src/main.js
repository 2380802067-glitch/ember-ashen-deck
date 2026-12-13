// Ashen Deck — a roguelike deckbuilder. Climb the Ashen Spire, build your deck, slay the Ashen King.
// Screens: title, map, combat, reward, shop, rest, event, upgrade, remove, victory, defeat.
import { CARDS, RELICS, POTIONS, cardById, cardStats, describeCard, makeCard, starterDeck } from './cards.js';
import { ENEMIES, encounterFor, intentLabel, intentText } from './enemies.js';
import { W, H, rr, text, wrap, drawBackground, drawEnemy, drawHero, drawCard, hpBar, statusChips, button, panel } from './art.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
let seed = parseInt(params.get('seed') || '0', 10) || (Date.now() % 100000);
function rand() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = arr => arr[Math.floor(rand() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let G = null;              // whole run state
let screen = 'title';
let regions = [];          // click targets rebuilt every frame
let mouse = { x: -99, y: -99 };
let floaters = [];
let message = '';
let showDeck = false, showHelp = false;
let startTime = performance.now();

function newRun() {
  G = {
    hp: 72, maxHp: 72, gold: 99, floor: 0, deck: starterDeck(), relics: [], potions: ['fire'],
    map: genMap(), node: null, kills: 0, cardsPlayed: 0, combat: null, reward: null, shop: null, event: null,
  };
  screen = 'map'; message = 'Choose your path up the Ashen Spire.';
}
function genMap() {
  const rows = [];
  for (let r = 0; r < 12; r++) {
    const n = r === 11 ? 3 : ri(3, 4), nodes = [];
    for (let i = 0; i < n; i++) {
      let type = 'combat';
      if (r === 0) type = 'combat';
      else if (r === 11) type = 'rest';
      else if (r === 5) type = pick(['rest', 'shop', 'combat']);
      else { const roll = rand(); type = roll < 0.52 ? 'combat' : roll < 0.66 ? 'elite' : roll < 0.78 ? 'event' : roll < 0.89 ? 'rest' : 'shop'; }
      nodes.push({ id: r + '-' + i, row: r, col: i, cols: n, type, next: [], visited: false });
    }
    rows.push(nodes);
  }
  rows.push([{ id: 'boss', row: 12, col: 0, cols: 1, type: 'boss', next: [], visited: false }]);
  for (let r = 0; r < 12; r++) for (const node of rows[r]) {
    const nx = rows[r + 1];
    const sorted = nx.slice().sort((a, b) => Math.abs(a.col / Math.max(1, a.cols - 1) - node.col / Math.max(1, node.cols - 1)) - Math.abs(b.col / Math.max(1, b.cols - 1) - node.col / Math.max(1, node.cols - 1)));
    node.next = [sorted[0].id];
    if (sorted[1] && rand() < 0.55) node.next.push(sorted[1].id);
  }
  // every node reachable from below
  for (let r = 1; r < 13; r++) for (const node of rows[r])
    if (!rows[r - 1].some(p => p.next.includes(node.id))) pick(rows[r - 1]).next.push(node.id);
  return rows;
}
const nodeById = id => G.map.flat().find(n => n.id === id);
function reachable() {
  if (!G.node) return G.map[0];
  return nodeById(G.node).next.map(nodeById);
}
const hasRelic = id => G.relics.includes(id);
function floater(x, y, txt, color = '#ffe1a8') { floaters.push({ x, y, txt, color, t: 0 }); }
function announce(s) { message = s; if (statusEl) statusEl.textContent = s; }

// ---------- combat ----------
function startCombat(type) {
  const ids = encounterFor(G.floor, type, rand);
  const scale = 1 + Math.max(0, G.floor - 4) * 0.045;
  const enemies = ids.map((id, i) => {
    const d = ENEMIES[id];
    const hp = Math.round(ri(d.hp[0], d.hp[1]) * (d.boss ? 1 : scale));
    return { ...d, id, hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
             moveIdx: ri(0, d.moves.length - 1), seed: i * 2.3 + G.floor, flash: 0 };
  });
  G.combat = {
    type, enemies, turn: 0, energy: 3, maxEnergy: 3, block: 0, str: 0, dex: 0, vuln: 0, weak: 0, poison: 0,
    drawPile: shuffle(G.deck.slice()), hand: [], discard: [], exhaust: [],
    selected: -1, potionMode: -1, firstAttack: true, over: false, heroHurt: 0,
  };
  if (hasRelic('emberstone')) G.combat.str += 1;
  if (hasRelic('ironhide')) G.combat.block += 8;
  if (hasRelic('warbanner')) G.combat.dex += 1;
  screen = 'combat';
  announce(type === 'boss' ? 'THE ASHEN KING rises from his throne of cinders!' :
           type === 'elite' ? 'An elite foe blocks the stair!' : 'Enemies approach!');
  startTurn(true);
}
function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) { if (!c.discard.length) break; c.drawPile = shuffle(c.discard); c.discard = []; }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop()); else c.discard.push(c.drawPile.pop());
  }
}
function startTurn(first = false) {
  const c = G.combat;
  c.turn++; c.energy = c.maxEnergy + (first && hasRelic('furnace') ? 1 : 0);
  if (!first) c.block = 0;
  if (c.poison > 0) { damagePlayer(c.poison, true); c.poison--; }
  drawCards(5 + (first && hasRelic('swiftboots') ? 1 : 0));
  c.selected = -1; c.potionMode = -1;
  if (!first) sfx.turn();
}
function damagePlayer(amount, pierce = false) {
  const c = G.combat;
  let dmg = amount;
  if (!pierce && c.block > 0) { const absorbed = Math.min(c.block, dmg); c.block -= absorbed; dmg -= absorbed; }
  if (dmg > 0) { G.hp -= dmg; c.heroHurt = 1; floater(250, 300, '-' + dmg, '#ff7a6b'); sfx.hurt(); }
  else floater(250, 300, 'Blocked', '#bfe0ff');
  if (G.hp <= 0) { G.hp = 0; c.over = true; screen = 'defeat'; sfx.defeat(); }
}
function damageEnemy(e, base, opts = {}) {
  const c = G.combat;
  let dmg = base + (opts.fromCard ? c.str : 0);
  if (opts.fromCard && c.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  if (e.block > 0) { const absorbed = Math.min(e.block, dmg); e.block -= absorbed; dmg -= absorbed; }
  e.hp -= dmg; e.flash = 1;
  const pos = enemyPos(c.enemies.indexOf(e));
  floater(pos.x, pos.y - 105, dmg > 0 ? '-' + dmg : 'Blocked', dmg > 0 ? '#ffd166' : '#bfe0ff');
  if (dmg > 0) sfx.hit();
  if (e.hp <= 0 && !e.dead) { e.dead = true; G.kills++; floater(pos.x, pos.y - 60, 'SLAIN', '#ff9d5c'); }
}
function enemyPos(i) {
  const n = G.combat.enemies.length;
  const spread = n === 1 ? [880] : n === 2 ? [760, 1010] : [660, 880, 1100];
  return { x: spread[i] ?? 880, y: 338 };
}
const aliveEnemies = () => G.combat.enemies.filter(e => !e.dead);
function needsTarget(stats) { return !stats.aoe && (stats.dmg || stats.vuln || stats.weak || stats.poison); }
function playCard(handIdx, target) {
  const c = G.combat, inst = c.hand[handIdx]; if (!inst || c.over) return;
  const s = cardStats(inst);
  if (s.cost > c.energy) { announce('Not enough Energy!'); return; }
  if (needsTarget(s) && !target) {
    const alive = aliveEnemies();
    if (alive.length === 1) target = alive[0];
    else { c.selected = handIdx; announce('Choose a target for ' + s.name + '.'); return; }
  }
  c.energy -= s.cost; c.hand.splice(handIdx, 1); c.selected = -1; G.cardsPlayed++;
  sfx.card();
  const targets = s.aoe ? aliveEnemies() : target ? [target] : [];
  if (s.dmg) for (const e of targets) for (let h = 0; h < (s.hits || 1); h++) {
    let d = s.dmg; if (s.execute && e.vuln > 0) d *= 2;
    damageEnemy(e, d, { fromCard: true });
  }
  if (c.firstAttack && s.dmg && hasRelic('venomfang') && targets[0]) targets[0].poison += 3;
  if (s.dmg) c.firstAttack = false;
  for (const e of targets) {
    if (s.vuln) e.vuln += s.vuln;
    if (s.weak) e.weak += s.weak;
    if (s.poison) { e.poison += s.poison; sfx.poison(); }
  }
  if (s.block) { c.block += s.block + c.dex; sfx.block(); floater(250, 270, '+' + (s.block + c.dex) + ' Block', '#bfe0ff'); }
  if (s.str) { c.str += s.str; sfx.power(); }
  if (s.dex) { c.dex += s.dex; sfx.power(); }
  if (s.energy) c.energy += s.energy;
  if (s.heal) { G.hp = Math.min(G.maxHp, G.hp + s.heal); floater(250, 240, '+' + s.heal + ' HP', '#8be28b'); sfx.heal(); }
  if (s.self) damagePlayer(s.self, true);
  if (s.draw) drawCards(s.draw);
  (s.exhaust || s.type === 'Power' ? c.exhaust : c.discard).push(inst);
  announce('Played ' + s.name + '.');
  checkCombatEnd();
}
function usePotion(idx, target) {
  const c = G.combat, id = G.potions[idx]; if (!id || c.over) return;
  const targeted = id === 'fire' || id === 'poison';
  if (targeted && !target) {
    const alive = aliveEnemies();
    if (alive.length === 1) target = alive[0];
    else { c.potionMode = idx; announce('Choose a target for the potion.'); return; }
  }
  G.potions.splice(idx, 1); c.potionMode = -1; sfx.power();
  if (id === 'fire') damageEnemy(target, 12);
  if (id === 'poison') target.poison += 6;
  if (id === 'block') c.block += 12;
  if (id === 'energy') c.energy += 2;
  if (id === 'heal') { G.hp = Math.min(G.maxHp, G.hp + 12); sfx.heal(); }
  if (id === 'strength') c.str += 2;
  checkCombatEnd();
}
function endTurn() {
  const c = G.combat; if (!c || c.over) return;
  c.selected = -1; c.potionMode = -1;
  const retained = [];
  for (const inst of c.hand) (cardStats(inst).retain ? retained : c.discard).push(inst);
  c.hand = retained;
  for (const e of aliveEnemies()) {
    if (e.poison > 0) { damageEnemy(e, e.poison); e.poison--; if (e.dead) continue; }
    const move = e.moves[e.moveIdx % e.moves.length];
    e.moveIdx++;
    if (move.k === 'atk') for (let h = 0; h < (move.h || 1); h++) {
      let d = move.d + e.str; if (e.weak > 0) d = Math.floor(d * 0.75); if (c.vuln > 0) d = Math.floor(d * 1.5);
      damagePlayer(d);
      if (hasRelic('thornmail')) damageEnemy(e, 3);
      if (G.hp <= 0) return;
    }
    else if (move.k === 'block') e.block += move.b;
    else if (move.k === 'buff') e.str += move.str;
    else if (move.k === 'poison') { c.poison += move.p; sfx.poison(); }
    else if (move.k === 'debuff') { if (move.weak) c.weak += move.weak; if (move.vuln) c.vuln += move.vuln; }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
  }
  if (c.vuln > 0) c.vuln--;
  if (c.weak > 0) c.weak--;
  if (!checkCombatEnd()) startTurn();
}
function checkCombatEnd() {
  const c = G.combat;
  if (!c || c.over || aliveEnemies().length) return false;
  c.over = true;
  if (hasRelic('bloodvial')) G.hp = Math.min(G.maxHp, G.hp + 3);
  if (c.type === 'boss') { screen = 'victory'; sfx.victory(); return true; }
  let gold = c.type === 'elite' ? ri(55, 80) : ri(18, 34);
  if (hasRelic('greedcoin')) gold = Math.round(gold * 1.25);
  G.gold += gold; sfx.coin();
  const pool = CARDS.filter(x => x.rarity !== 'starter');
  const choices = [];
  while (choices.length < 3) {
    const roll = rand();
    const rarity = roll < 0.62 ? 'common' : roll < 0.9 ? 'uncommon' : 'rare';
    const card = pick(pool.filter(x => x.rarity === rarity));
    if (!choices.includes(card.id)) choices.push(card.id);
  }
  let relic = null;
  if (c.type === 'elite') { const left = RELICS.filter(r => !hasRelic(r.id)); if (left.length) relic = pick(left).id; }
  let potion = null;
  if (rand() < 0.4 && G.potions.length < 3) potion = pick(POTIONS).id;
  G.reward = { gold, choices, relic, potion };
  screen = 'reward';
  announce('Victory! Choose a card reward.');
  return true;
}
function claimReward(cardId) {
  const r = G.reward;
  if (cardId) G.deck.push(makeCard(cardId));
  if (r.relic) { G.relics.push(r.relic); if (r.relic === 'souljar') { G.maxHp += 10; G.hp = Math.min(G.maxHp, G.hp + 10); } }
  if (r.potion && G.potions.length < 3) G.potions.push(r.potion);
  G.reward = null; screen = 'map';
  announce('The stair winds upward…');
}

// ---------- map nodes: shop, rest, event ----------
function enterNode(node) {
  node.visited = true; G.node = node.id; G.floor = node.row + 1;
  sfx.click();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'rest') { screen = 'rest'; announce('A quiet ember shrine. Rest, or forge a card?'); }
  else if (node.type === 'shop') openShop();
  else if (node.type === 'event') openEvent();
}
function openShop() {
  const pool = CARDS.filter(x => x.rarity !== 'starter');
  const cards = [];
  while (cards.length < 4) { const c = pick(pool); if (!cards.find(x => x.id === c.id))
    cards.push({ id: c.id, price: c.rarity === 'rare' ? ri(140, 175) : c.rarity === 'uncommon' ? ri(70, 95) : ri(40, 60), sold: false }); }
  const left = RELICS.filter(r => !hasRelic(r.id));
  G.shop = { cards, relic: left.length ? { id: pick(left).id, price: ri(130, 165), sold: false } : null,
             potion: { id: pick(POTIONS).id, price: 48, sold: false }, removePrice: 75, removed: false };
  screen = 'shop'; announce('The Ash Merchant grins. "Gold for power, friend?"');
}
function openEvent() {
  const events = [
    { title: 'The Weeping Statue', body: 'A stone queen weeps molten tears. Her outstretched hand begs an offering — or invites a theft.',
      options: [
        { label: 'Offer 40 gold — gain a random relic', ok: () => G.gold >= 40, run: () => { G.gold -= 40; const l = RELICS.filter(r => !hasRelic(r.id)); if (l.length) { const r = pick(l); G.relics.push(r.id); return 'The statue sighs. You gain ' + r.name + '.'; } G.hp = Math.min(G.maxHp, G.hp + 15); return 'Warm light heals 15 HP.'; } },
        { label: 'Steal the tears — gain 90 gold, lose 8 HP', run: () => { G.gold += 90; G.hp -= 8; return 'The tears burn, but gold is gold.'; } },
        { label: 'Walk away', run: () => 'You leave the queen to her sorrow.' } ] },
    { title: 'Furnace Spirit', body: 'A playful spirit of living flame circles your deck. "Feed me a card, and I shall make another blaze brighter!"',
      options: [
        { label: 'Upgrade a random card', run: () => { const c = pick(G.deck.filter(x => !x.upgraded)); if (c) { c.upgraded = true; return cardById(c.id).name + ' is upgraded!'; } return 'Your deck already blazes.'; } },
        { label: 'Bargain — heal 14 HP', run: () => { G.hp = Math.min(G.maxHp, G.hp + 14); return 'Warmth knits your wounds. +14 HP.'; } },
        { label: 'Refuse the spirit', run: () => 'The spirit pouts and vanishes.' } ] },
    { title: 'Abandoned Armory', body: 'Racks of ash-caked weapons line a forgotten vault. Something glints in the dark — and something breathes.',
      options: [
        { label: 'Search — gain a rare card, lose 6 HP', run: () => { const c = pick(CARDS.filter(x => x.rarity === 'rare')); G.deck.push(makeCard(c.id)); G.hp -= 6; return 'You claim ' + c.name + ', but a trap bites.'; } },
        { label: 'Take the coin purse — gain 70 gold', run: () => { G.gold += 70; return 'A heavy purse. +70 gold.'; } },
        { label: 'Leave quietly', run: () => 'Whatever breathes here can keep it.' } ] },
  ];
  G.event = pick(events); screen = 'event'; announce(G.event.title);
}
function restHeal() { const amt = Math.round(G.maxHp * 0.3); G.hp = Math.min(G.maxHp, G.hp + amt); sfx.heal(); screen = 'map'; announce('You rest. +' + amt + ' HP.'); }
function score() { return G.floor * 100 + G.gold + G.kills * 25 + G.deck.length * 5 + (screen === 'victory' ? 1000 : 0); }

// ---------- rendering ----------
function region(x, y, w, h, fn) { regions.push({ x, y, w, h, fn }); return mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h; }
function topBar(t) {
  ctx.fillStyle = 'rgba(10,8,18,0.82)'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(255,170,80,0.5)'; ctx.fillRect(0, 46, W, 1.5);
  text(ctx, '♨ ASHEN DECK', 18, 24, 19, '#ffb86b', 'left', '800');
  text(ctx, `♥ ${G.hp} / ${G.maxHp}`, 215, 24, 17, '#ff8a7a', 'left', '700');
  text(ctx, `● ${G.gold} gold`, 330, 24, 17, '#ffd166', 'left', '700');
  text(ctx, `Floor ${G.floor} / 13`, 455, 24, 17, '#c8cfdb', 'left', '700');
  text(ctx, `Deck ${G.deck.length}`, 575, 24, 17, '#9fd0ff', 'left', '700');
  region(565, 4, 95, 38, () => { showDeck = !showDeck; });
  G.relics.forEach((id, i) => {
    const r = RELICS.find(x => x.id === id), x = 690 + i * 40;
    ctx.fillStyle = 'rgba(74,58,102,0.9)'; ctx.beginPath(); ctx.arc(x, 23, 16, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, r.icon, x, 24, 16, '#ffe1a8');
    if (mouse.x > x - 16 && mouse.x < x + 16 && mouse.y < 46) tooltip(r.name + ' — ' + r.text, x, 62);
  });
  G.potions.forEach((id, i) => {
    const p = POTIONS.find(x => x.id === id), x = 1096 + i * 44;
    const inCombat = screen === 'combat';
    ctx.fillStyle = G.combat && G.combat.potionMode === i ? '#a8551a' : 'rgba(46,34,71,0.95)';
    ctx.beginPath(); ctx.arc(x, 23, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, p.icon, x, 24, 16, '#bfe0ff');
    if (inCombat) region(x - 17, 4, 34, 38, () => usePotion(i));
    if (mouse.x > x - 17 && mouse.x < x + 17 && mouse.y < 46) tooltip(p.name + ' — ' + p.text + (inCombat ? ' (click to use)' : ''), x - 60, 62);
  });
  text(ctx, isMuted() ? '♪ off' : '♪ on', 1246, 24, 13.5, '#9aa3b2');
  region(1218, 4, 56, 38, () => toggleMute());
}
function tooltip(s, x, y) {
  ctx.font = '600 13.5px Georgia, serif';
  const w = ctx.measureText(s).width + 22;
  ctx.fillStyle = 'rgba(12,10,22,0.95)'; rr(ctx, Math.min(x, W - w - 8), y, w, 30, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,90,0.6)'; ctx.stroke();
  text(ctx, s, Math.min(x, W - w - 8) + w / 2, y + 16, 13.5, '#f0e8d8');
}
function drawTitle(t) {
  drawBackground(ctx, t, 'boss');
  text(ctx, 'ASHEN DECK', W / 2, 168, 92, '#ffb86b', 'center', '800');
  text(ctx, 'A ROGUELIKE DECKBUILDER', W / 2, 232, 24, '#e8dcc4', 'center', '700');
  wrap(ctx, 'Climb 13 floors of the Ashen Spire. Draft cards, hoard relics, read enemy intents — and dethrone the Ashen King before your deck, or your courage, runs out.',
       W / 2, 292, 760, 18, '#cfc6b4', 26);
  drawHero(ctx, 330, 455, t);
  drawEnemy(ctx, { kind: 'king', hue: 8, boss: 1, seed: 1 }, 950, 445, 1.25, t);
  const hov = region(490, 470, 300, 64, () => { newRun(); sfx.power(); });
  button(ctx, 490, 470, 300, 64, '▶  BEGIN THE CLIMB', { primary: true, hover: hov, size: 22 });
  text(ctx, 'Mouse: click cards, enemies & nodes   ·   Keys 1–9 play cards · E end turn · D deck · H help · M mute', W / 2, 585, 15.5, '#9aa3b2');
  text(ctx, 'Every run is different: branching map, 32 cards, 10 relics, elites, shops, shrines and a boss.', W / 2, 616, 15.5, '#9aa3b2');
}
const NODE_STYLE = {
  combat: { icon: '⚔', label: 'Combat', color: '#e05252' }, elite: { icon: '☠', label: 'Elite', color: '#ff7043' },
  rest: { icon: '♨', label: 'Rest', color: '#8be28b' }, shop: { icon: '●', label: 'Shop', color: '#ffd166' },
  event: { icon: '?', label: 'Event', color: '#b06fe0' }, boss: { icon: '♛', label: 'BOSS', color: '#ff3b30' },
};
function nodeXY(node) {
  const y = 662 - node.row * 38;
  const x = node.cols === 1 ? W / 2 : 370 + (node.col / (node.cols - 1)) * 540;
  return { x, y };
}
function drawMap(t) {
  drawBackground(ctx, t, 'map');
  text(ctx, 'THE ASHEN SPIRE', W / 2, 78, 34, '#ffb86b', 'center', '800');
  text(ctx, message, W / 2, 108, 16.5, '#e8dcc4');
  const reach = reachable();
  for (const row of G.map) for (const node of row) {
    const a = nodeXY(node);
    for (const nid of node.next) {
      const b = nodeXY(nodeById(nid));
      const active = G.node === node.id || (!G.node && node.row === 0);
      ctx.strokeStyle = node.visited && nodeById(nid).visited ? 'rgba(255,184,107,0.9)' :
                        active && reach.some(r => r.id === nid) ? 'rgba(255,210,130,0.85)' : 'rgba(150,160,190,0.28)';
      ctx.lineWidth = active ? 3 : 2;
      ctx.setLineDash(active ? [] : [5, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const row of G.map) for (const node of row) {
    const { x, y } = nodeXY(node), st = NODE_STYLE[node.type];
    const isReach = reach.includes(node), isHere = G.node === node.id;
    const r = node.type === 'boss' ? 30 : 21;
    if (isReach) { ctx.shadowColor = st.color; ctx.shadowBlur = 18 + Math.sin(t * 5) * 7; }
    ctx.fillStyle = node.visited ? '#57431f' : isReach ? '#3d2c56' : 'rgba(30,32,48,0.92)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = isHere ? '#fff' : st.color; ctx.lineWidth = isHere || isReach ? 3.4 : 2; ctx.stroke();
    text(ctx, st.icon, x, y + 1, node.type === 'boss' ? 30 : 20, node.visited ? '#ffd9a0' : st.color, 'center', '800');
    if (isReach || node.type === 'boss') text(ctx, st.label, x, y - r - 13, 13.5, '#f0e8d8', 'center', '700');
    if (isReach) region(x - r, y - r, r * 2, r * 2, () => enterNode(node));
  }
  panel(ctx, 28, 150, 218, 330);
  text(ctx, 'YOUR DECK', 137, 178, 17, '#ffb86b', 'center', '800');
  const counts = {};
  for (const c of G.deck) { const n = cardStats(c).name; counts[n] = (counts[n] || 0) + 1; }
  Object.entries(counts).slice(0, 11).forEach(([n, k], i) =>
    text(ctx, `${n} ×${k}`, 48, 208 + i * 21, 14, '#d8d2c4', 'left'));
  text(ctx, `Relics: ${G.relics.length}   Potions: ${G.potions.length}`, 137, 458, 14, '#9fd0ff');
  panel(ctx, 1034, 150, 218, 330);
  text(ctx, 'LEGEND', 1143, 178, 17, '#ffb86b', 'center', '800');
  Object.values(NODE_STYLE).forEach((st, i) => {
    text(ctx, st.icon, 1075, 214 + i * 34, 20, st.color, 'center', '800');
    text(ctx, st.label + (st.label === 'Elite' ? ' — relic!' : st.label === 'Rest' ? ' — heal/forge' : ''), 1102, 214 + i * 34, 15, '#d8d2c4', 'left');
  });
  text(ctx, 'Glowing nodes are', 1143, 420, 14, '#9aa3b2');
  text(ctx, 'reachable. Plan a', 1143, 442, 14, '#9aa3b2');
  text(ctx, 'route past elites!', 1143, 464, 14, '#9aa3b2');
}

function drawCombat(t) {
  const c = G.combat;
  drawBackground(ctx, t, c.type === 'boss' ? 'boss' : 'ember');
  text(ctx, c.type === 'boss' ? '♛ THE ASHEN KING ♛' : `Floor ${G.floor} — ${c.type === 'elite' ? 'Elite Battle' : 'Battle'} · Turn ${c.turn}`,
       W / 2, 74, 25, '#ffb86b', 'center', '800');
  text(ctx, message, W / 2, 102, 15.5, '#e8dcc4');
  // hero
  drawHero(ctx, 250, 345, t, c.heroHurt);
  text(ctx, 'YOU — Ember Knight', 250, 452, 16, '#fff3dd', 'center', '700');
  hpBar(ctx, 165, 466, 170, G.hp, G.maxHp, c.block);
  statusChips(ctx, [['Str', c.str, '#ffb86b'], ['Dex', c.dex, '#8be28b'], ['Weak', c.weak, '#c8a2e0'],
                    ['Vuln', c.vuln, '#ff8a7a'], ['Poison', c.poison, '#7ee787']], 250, 490);
  // enemies with intents
  c.enemies.forEach((e, i) => {
    if (e.dead) return;
    const { x, y } = enemyPos(i);
    const scale = e.boss ? 1.45 : e.elite ? 1.18 : 1.0;
    const move = e.moves[e.moveIdx % e.moves.length];
    const targeted = c.selected >= 0 || c.potionMode >= 0;
    if (targeted) { ctx.strokeStyle = 'rgba(255,80,60,' + (0.6 + Math.sin(t * 6) * 0.35) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y + 82, 78 * scale, 17, 0, 0, 7); ctx.stroke(); }
    drawEnemy(ctx, e, x, y, scale, t, e.flash);
    // intent bubble
    const label = intentLabel(move, e);
    ctx.font = '800 17px Georgia, serif';
    const bw = ctx.measureText(label).width + 30;
    ctx.fillStyle = move.k === 'atk' ? 'rgba(120,20,20,0.92)' : 'rgba(30,40,80,0.92)';
    rr(ctx, x - bw / 2, y - 152 * scale, bw, 32, 15); ctx.fill();
    ctx.strokeStyle = move.k === 'atk' ? '#ff8a7a' : '#9fd0ff'; ctx.lineWidth = 2; rr(ctx, x - bw / 2, y - 152 * scale, bw, 32, 15); ctx.stroke();
    text(ctx, label, x, y - 152 * scale + 17, 17, '#fff', 'center', '800');
    text(ctx, e.name, x, y + 104, 16.5, '#fff3dd', 'center', '700');
    hpBar(ctx, x - 82, y + 116, 164, e.hp, e.maxHp, e.block);
    statusChips(ctx, [['Str', e.str, '#ffb86b'], ['Vuln', e.vuln, '#ff8a7a'], ['Weak', e.weak, '#c8a2e0'],
                      ['Poison', e.poison, '#7ee787']], x, y + 140);
    const hov = region(x - 80 * scale, y - 120 * scale, 160 * scale, 215 * scale, () => {
      if (c.selected >= 0) playCard(c.selected, e);
      else if (c.potionMode >= 0) usePotion(c.potionMode, e);
    });
    if (hov) tooltip(intentText(move, e), x - 90, y - 196 * scale);
  });
  // energy orb
  const eg = ctx.createRadialGradient(92, 612, 6, 92, 612, 52);
  eg.addColorStop(0, '#ffe9b0'); eg.addColorStop(0.55, '#ffb300'); eg.addColorStop(1, '#a8551a');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(92, 612, 50, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffe1a8'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, 92, 606, 30, '#3a2000', 'center', '800');
  text(ctx, 'ENERGY', 92, 634, 12.5, '#5a3800', 'center', '800');
  // piles
  pileIcon(185, 612, c.drawPile.length, 'DRAW', '#4f9de0');
  pileIcon(1105, 612, c.discard.length, 'DISCARD', '#9aa3b2');
  pileIcon(1195, 612, c.exhaust.length, 'EXHAUST', '#b06fe0');
  // hand of cards
  const n = c.hand.length, cw = 148, ch = 205;
  const step = n > 1 ? Math.min(cw - 4, 700 / (n - 1)) : cw;
  const totalW = cw + (n - 1) * step;
  const startX = W / 2 - totalW / 2 + 30;
  c.hand.forEach((inst, i) => {
    const s = cardStats(inst);
    const x = startX + i * step;
    const hover = mouse.x >= x && mouse.x <= x + cw && mouse.y >= 500 && mouse.y <= 500 + ch;
    const y = 512 - (hover || c.selected === i ? 42 : 0) - Math.abs(i - (n - 1) / 2) * -4;
    drawCard(ctx, s, x, y, cw, ch, { dim: s.cost > c.energy, selected: c.selected === i, hover });
    text(ctx, String(i + 1), x + cw - 13, y + 15, 13, 'rgba(255,255,255,0.75)', 'center', '700');
    region(x, y, cw, ch, () => playCard(i));
  });
  const hovEnd = region(1062, 470, 168, 54, () => endTurn());
  button(ctx, 1062, 470, 168, 54, 'END TURN  ⏎', { primary: true, hover: hovEnd, size: 19 });
  if (c.selected >= 0) text(ctx, 'Click an enemy to strike! (Esc to cancel)', W / 2, 492, 17, '#ffd166', 'center', '700');
}
function pileIcon(x, y, count, label, color) {
  ctx.fillStyle = 'rgba(16,12,28,0.9)'; rr(ctx, x - 34, y - 44, 68, 88, 10); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; rr(ctx, x - 34, y - 44, 68, 88, 10); ctx.stroke();
  text(ctx, '▭', x, y - 14, 30, color);
  text(ctx, String(count), x, y + 14, 20, '#fff', 'center', '800');
  text(ctx, label, x, y + 58, 11.5, color, 'center', '700');
}
function drawReward(t) {
  drawBackground(ctx, t, 'ember');
  const r = G.reward;
  text(ctx, 'VICTORY!', W / 2, 105, 52, '#ffb86b', 'center', '800');
  let sub = `You gain ${r.gold} gold`;
  if (r.relic) sub += `  ·  Relic: ${RELICS.find(x => x.id === r.relic).name}`;
  if (r.potion) sub += `  ·  Potion: ${POTIONS.find(x => x.id === r.potion).name}`;
  text(ctx, sub, W / 2, 152, 20, '#ffd166', 'center', '700');
  text(ctx, 'Choose 1 card to add to your deck:', W / 2, 196, 19, '#e8dcc4');
  r.choices.forEach((id, i) => {
    const x = 330 + i * 230, y = 232, w = 190, h = 265;
    const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    drawCard(ctx, cardStats(makeCard(id)), x, y - (hover ? 14 : 0), w, h, { hover });
    region(x, y - 14, w, h + 14, () => { sfx.power(); claimReward(id); });
  });
  const hov = region(565, 545, 150, 50, () => claimReward(null));
  button(ctx, 565, 545, 150, 50, 'Skip card', { hover: hov });
}
function drawShop(t) {
  drawBackground(ctx, t, 'ember');
  const s = G.shop;
  text(ctx, '● THE ASH MERCHANT ●', W / 2, 92, 38, '#ffd166', 'center', '800');
  text(ctx, message, W / 2, 128, 16, '#e8dcc4');
  s.cards.forEach((item, i) => {
    const x = 150 + i * 200, y = 160, w = 172, h = 240;
    const afford = G.gold >= item.price && !item.sold;
    drawCard(ctx, cardStats(makeCard(item.id)), x, y, w, h, { dim: !afford });
    if (item.sold) text(ctx, 'SOLD', x + w / 2, y + h / 2, 30, '#ff8a7a', 'center', '800');
    else text(ctx, `● ${item.price}`, x + w / 2, y + h + 24, 19, afford ? '#ffd166' : '#ff8a7a', 'center', '800');
    if (afford) region(x, y, w, h + 40, () => { G.gold -= item.price; item.sold = true; G.deck.push(makeCard(item.id)); sfx.coin(); announce('Bought ' + cardById(item.id).name + '.'); });
  });
  // relic + potion + removal column
  const bx = 990;
  panel(ctx, bx, 160, 240, 300);
  if (s.relic) {
    const r = RELICS.find(x => x.id === s.relic.id);
    text(ctx, r.icon + ' ' + r.name, bx + 120, 196, 18, '#ffe1a8', 'center', '700');
    wrap(ctx, r.text, bx + 120, 228, 210, 14.5, '#d8d2c4', 19);
    const afford = G.gold >= s.relic.price && !s.relic.sold;
    const hov = region(bx + 30, 262, 180, 42, () => { if (afford) { G.gold -= s.relic.price; s.relic.sold = true; G.relics.push(r.id);
      if (r.id === 'souljar') { G.maxHp += 10; G.hp = Math.min(G.maxHp, G.hp + 10); } sfx.coin(); announce('Bought ' + r.name + '.'); } });
    button(ctx, bx + 30, 262, 180, 42, s.relic.sold ? 'SOLD' : `Buy ● ${s.relic.price}`, { hover: hov, disabled: !afford });
  }
  const p = POTIONS.find(x => x.id === s.potion.id);
  text(ctx, p.icon + ' ' + p.name, bx + 120, 340, 17, '#bfe0ff', 'center', '700');
  const pAfford = G.gold >= s.potion.price && !s.potion.sold && G.potions.length < 3;
  const hovP = region(bx + 30, 362, 180, 42, () => { if (pAfford) { G.gold -= s.potion.price; s.potion.sold = true; G.potions.push(p.id); sfx.coin(); } });
  button(ctx, bx + 30, 362, 180, 42, s.potion.sold ? 'SOLD' : `Buy ● ${s.potion.price}`, { hover: hovP, disabled: !pAfford });
  const rAfford = G.gold >= s.removePrice && !s.removed;
  const hovR = region(150, 520, 330, 52, () => { if (rAfford) screen = 'remove'; });
  button(ctx, 150, 520, 330, 52, s.removed ? 'Card removed ✓' : `Remove a card from deck — ● ${s.removePrice}`, { hover: hovR, disabled: !rAfford, size: 16.5 });
  const hovL = region(880, 520, 250, 56, () => { screen = 'map'; announce('You leave the merchant to his ashes.'); });
  button(ctx, 880, 520, 250, 56, 'Leave shop →', { primary: true, hover: hovL, size: 19 });
}
function drawRest(t) {
  drawBackground(ctx, t, 'ember');
  text(ctx, '♨ EMBER SHRINE ♨', W / 2, 130, 44, '#8be28b', 'center', '800');
  text(ctx, message, W / 2, 182, 18, '#e8dcc4');
  drawHero(ctx, W / 2, 350, t);
  const healAmt = Math.round(G.maxHp * 0.3);
  const hov1 = region(300, 500, 300, 66, () => restHeal());
  button(ctx, 300, 500, 300, 66, `Rest — heal ${healAmt} HP`, { primary: true, hover: hov1, size: 20 });
  const canForge = G.deck.some(c => !c.upgraded);
  const hov2 = region(680, 500, 300, 66, () => { if (canForge) screen = 'upgrade'; });
  button(ctx, 680, 500, 300, 66, 'Forge — upgrade a card', { hover: hov2, disabled: !canForge, size: 20 });
}
function drawEvent(t) {
  drawBackground(ctx, t, 'map');
  const ev = G.event;
  panel(ctx, 290, 110, 700, 470);
  text(ctx, '?', W / 2, 168, 54, '#b06fe0', 'center', '800');
  text(ctx, ev.title, W / 2, 226, 34, '#ffb86b', 'center', '800');
  wrap(ctx, ev.body, W / 2, 286, 600, 17.5, '#e8dcc4', 25);
  ev.options.forEach((opt, i) => {
    const y = 360 + i * 66, ok = !opt.ok || opt.ok();
    const hov = region(390, y, 500, 54, () => {
      if (!ok) return;
      const result = opt.run(); sfx.power();
      if (G.hp <= 0) { G.hp = 0; screen = 'defeat'; sfx.defeat(); return; }
      screen = 'map'; announce(result);
    });
    button(ctx, 390, y, 500, 54, opt.label, { hover: hov, disabled: !ok, size: 16.5 });
  });
}
function drawDeckGrid(t, mode) {
  drawBackground(ctx, t, 'map');
  text(ctx, mode === 'upgrade' ? 'FORGE — choose a card to upgrade' : 'REMOVE — choose a card to remove (● ' + G.shop.removePrice + ')',
       W / 2, 88, 30, '#ffb86b', 'center', '800');
  const perRow = 7, cw = 150, ch = 208;
  G.deck.forEach((inst, i) => {
    const x = 105 + (i % perRow) * 162, y = 125 + Math.floor(i / perRow) * 222;
    if (y + ch > 700) return;
    const eligible = mode === 'remove' || !inst.upgraded;
    const hover = mouse.x >= x && mouse.x <= x + cw && mouse.y >= y && mouse.y <= y + ch;
    drawCard(ctx, cardStats(inst), x, y, cw, ch, { dim: !eligible, hover: hover && eligible });
    if (eligible) region(x, y, cw, ch, () => {
      if (mode === 'upgrade') { inst.upgraded = true; sfx.power(); screen = 'map'; announce(cardById(inst.id).name + ' upgraded at the shrine!'); }
      else { G.gold -= G.shop.removePrice; G.shop.removed = true; G.deck.splice(i, 1); sfx.coin(); screen = 'shop'; announce('Card removed from your deck.'); }
    });
  });
  const hov = region(565, 648, 150, 48, () => { screen = mode === 'upgrade' ? 'rest' : 'shop'; });
  button(ctx, 565, 648, 150, 48, '← Back', { hover: hov });
}
function drawEnd(t, won) {
  drawBackground(ctx, t, won ? 'ember' : 'boss');
  text(ctx, won ? '♛ THE KING HAS FALLEN ♛' : 'YOU DIED', W / 2, 170, won ? 56 : 76, won ? '#ffd166' : '#ff5040', 'center', '800');
  wrap(ctx, won ? 'Dawn breaks over the Ashen Spire for the first time in a hundred years. Your deck is legend now, Ember Knight.'
                : `The spire claims another knight on floor ${G.floor}. Your deck scatters like ash on the wind…`,
       W / 2, 245, 720, 19, '#e8dcc4', 27);
  if (won) drawHero(ctx, W / 2, 390, t); else drawEnemy(ctx, { kind: 'king', hue: 8, boss: 1, seed: 2 }, W / 2, 390, 1.3, t);
  text(ctx, `Score ${score()}   ·   Floors ${G.floor}/13   ·   Kills ${G.kills}   ·   Deck ${G.deck.length} cards   ·   Relics ${G.relics.length}   ·   Gold ${G.gold}`,
       W / 2, 520, 18, '#ffd166', 'center', '700');
  const hov = region(490, 560, 300, 60, () => { newRun(); sfx.power(); });
  button(ctx, 490, 560, 300, 60, '↻  NEW RUN', { primary: true, hover: hov, size: 21 });
}
function drawDeckOverlay() {
  ctx.fillStyle = 'rgba(5,4,10,0.82)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 70, 900, 580);
  text(ctx, `YOUR DECK — ${G.deck.length} cards  (D or click Deck to close)`, W / 2, 108, 24, '#ffb86b', 'center', '800');
  const counts = {};
  for (const c of G.deck) { const s = cardStats(c); counts[s.name] = counts[s.name] || { n: 0, s }; counts[s.name].n++; }
  Object.values(counts).forEach(({ n, s }, i) => {
    const x = 250 + (i % 3) * 300, y = 150 + Math.floor(i / 3) * 44;
    text(ctx, `${s.cost}⚡ ${s.name} ×${n}`, x, y, 16.5, '#f0e8d8', 'left', '700');
    text(ctx, describeCard(s), x, y + 20, 12.5, '#9aa3b2', 'left');
  });
}
function drawHelp() {
  ctx.fillStyle = 'rgba(5,4,10,0.85)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 90, 700, 540);
  text(ctx, 'HOW TO PLAY', W / 2, 140, 34, '#ffb86b', 'center', '800');
  const lines = [
    'Climb the branching map to floor 13 and slay the Ashen King.',
    'Combat: you have 3 Energy and draw 5 cards each turn.',
    'Click a card (or press 1–9) to play it; targeted cards then',
    'ask you to click an enemy. Press E / Enter to end your turn.',
    'Enemy intent bubbles show exactly what they will do next —',
    'block big attacks, race damage when they buff or debuff.',
    'Vulnerable: +50% damage taken. Weak: −25% damage dealt.',
    'Poison ticks at the start of the victim\'s turn. Block resets.',
    'Win fights to draft cards; elites drop relics; shops sell',
    'cards, relics, potions and card removal; shrines heal or forge.',
    'Keys: 1–9 cards · E end turn · D deck · H help · M mute · Esc cancel',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 196 + i * 34, 17.5, '#e8dcc4'));
  const hov = region(565, 560, 150, 48, () => { showHelp = false; });
  button(ctx, 565, 560, 150, 48, 'Close', { primary: true, hover: hov });
}

// ---------- input & main loop ----------
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', ev => { mouse = toGame(ev); });
canvas.addEventListener('click', ev => {
  const p = toGame(ev); mouse = p;
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { r.fn(); return; }
  }
});
window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'm') toggleMute();
  else if (k === 'h') showHelp = !showHelp;
  else if (k === 'd' && G) showDeck = !showDeck;
  else if (k === 'escape') { showDeck = showHelp = false; if (G && G.combat) { G.combat.selected = -1; G.combat.potionMode = -1; } }
  else if (screen === 'title' && (k === 'enter' || k === ' ')) { newRun(); sfx.power(); }
  else if ((screen === 'victory' || screen === 'defeat') && k === 'enter') newRun();
  else if (screen === 'combat' && G.combat && !G.combat.over) {
    if (k === 'e' || k === 'enter') endTurn();
    else if (/^[1-9]$/.test(k)) { const i = +k - 1; if (i < G.combat.hand.length) playCard(i); }
  }
});
function frame(now) {
  const t = (now - startTime) / 1000;
  regions = [];
  if (screen === 'title') drawTitle(t);
  else {
    if (screen === 'map') drawMap(t);
    else if (screen === 'combat') drawCombat(t);
    else if (screen === 'reward') drawReward(t);
    else if (screen === 'shop') drawShop(t);
    else if (screen === 'rest') drawRest(t);
    else if (screen === 'event') drawEvent(t);
    else if (screen === 'upgrade') drawDeckGrid(t, 'upgrade');
    else if (screen === 'remove') drawDeckGrid(t, 'remove');
    else if (screen === 'victory') drawEnd(t, true);
    else if (screen === 'defeat') drawEnd(t, false);
    topBar(t);
  }
  if (showDeck && G) drawDeckOverlay();
  if (showHelp) drawHelp();
  // floating combat text
  floaters = floaters.filter(f => f.t < 1.15);
  for (const f of floaters) {
    f.t += 1 / 60;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.15);
    text(ctx, f.txt, f.x, f.y - f.t * 52, 25, f.color, 'center', '800');
    ctx.globalAlpha = 1;
  }
  if (G && G.combat) { G.combat.heroHurt = Math.max(0, G.combat.heroHurt - 0.04);
    for (const e of G.combat.enemies) e.flash = Math.max(0, e.flash - 0.05); }
  requestAnimationFrame(frame);
}
// ---------- deterministic screenshot scenes (?shot=1..4) ----------
function setupShot(n) {
  seed = 20261213;
  newRun();
  G.hp = 54; G.gold = 187; G.relics = ['emberstone', 'ironhide', 'swiftboots', 'bloodvial'];
  G.potions = ['fire', 'block', 'energy'];
  G.deck.push(makeCard('twinfang'), makeCard('bash', true), makeCard('rally'), makeCard('toxic'), makeCard('flurry'), makeCard('aegis'));
  if (n === 1) {           // combat mid-turn: hand, energy, intents
    G.floor = 6; startCombat('elite');
    const c = G.combat;
    c.enemies = [
      { ...ENEMIES.emberKnight, id: 'emberKnight', hp: 31, maxHp: 48, block: 0, str: 2, vuln: 2, weak: 0, poison: 3, moveIdx: 0, seed: 1, flash: 0 },
      { ...ENEMIES.venomWitch, id: 'venomWitch', hp: 22, maxHp: 29, block: 6, str: 0, vuln: 0, weak: 1, poison: 0, moveIdx: 0, seed: 3, flash: 0 },
    ];
    c.hand = [makeCard('bash', true), makeCard('twinfang'), makeCard('guard'), makeCard('toxic'), makeCard('kindle')];
    c.energy = 3; c.block = 9; c.str = 2; c.turn = 3;
    c.drawPile = G.deck.slice(0, 7); c.discard = G.deck.slice(7, 11); c.exhaust = [makeCard('kindle')];
    announce('The Ember Knight winds up a crushing blow — block, or finish him first?');
  } else if (n === 2) {    // branching map mid-run
    const path = [G.map[0][1], G.map[1][1], G.map[2][2], G.map[3][1], G.map[4][2]];
    path.forEach((node, i) => { node.visited = true; if (i < path.length - 1 && !node.next.includes(path[i + 1].id)) node.next.push(path[i + 1].id); });
    G.node = path[path.length - 1].id; G.floor = 5; screen = 'map';
    announce('Floor 5 cleared. An elite guards a relic to the east — dare you?');
  } else if (n === 3) {    // card reward draft
    G.floor = 7;
    G.reward = { gold: 68, choices: ['soulrend', 'adrenal', 'cataclysm'], relic: 'thornmail', potion: 'strength' };
    screen = 'reward';
  } else if (n === 4) {    // boss fight
    G.floor = 13; G.hp = 61;
    startCombat('boss');
    const c = G.combat;
    c.enemies[0].hp = 118; c.enemies[0].vuln = 1; c.enemies[0].poison = 5; c.enemies[0].str = 3; c.enemies[0].moveIdx = 1;
    c.hand = [makeCard('soulrend'), makeCard('aegis', true), makeCard('flurry'), makeCard('rally'), makeCard('strike', true)];
    c.energy = 3; c.block = 12; c.str = 3; c.dex = 1; c.turn = 5;
    c.drawPile = G.deck.slice(0, 6); c.discard = G.deck.slice(6, 12);
    announce('The Ashen King raises his burning blade — 11×3 incoming!');
  }
}
const shot = parseInt(params.get('shot') || '0', 10);
if (shot >= 1 && shot <= 4) setupShot(shot);
requestAnimationFrame(frame);
