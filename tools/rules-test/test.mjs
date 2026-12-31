/* Testet database.rules.json im Firebase-Emulator.
   Start (im Projektordner):  firebase.cmd emulators:exec --only database --project demo-commander "node tools/rules-test/test.mjs"
   Testdaten: data/commander-tracker-import.json (nur lokal). Jeder Test startet mit frischen Daten. */
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const rules = readFileSync(root + 'database.rules.json', 'utf8');
const SEED = JSON.parse(readFileSync(root + 'data/commander-tracker-import.json', 'utf8'));
SEED.admins = { admin1: true };
const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000').split(':');

const env = await initializeTestEnvironment({ projectId: 'demo-commander', database: { rules, host, port: +port } });
const who = {
  gast: () => env.unauthenticatedContext().database(),
  user: () => env.authenticatedContext('user1').database(),
  admin: () => env.authenticatedContext('admin1').database()
};
const up = (db, o) => db.ref().update(o);
const clone = x => JSON.parse(JSON.stringify(x));
const deckOf = n => Object.keys(SEED.decks).find(id => SEED.decks[id].Owner === n);
const game = (over = {}) => Object.assign({
  Date: '2026-12-12', Players: 3, CreatedAt: '2026-12-12T20:00:00.000Z',
  parts: [
    { Player: 'Joel', DeckID: deckOf('Joel'), Seat: 1, Result: 'win', Place: 1 },
    { Player: 'Nino', DeckID: deckOf('Nino'), Seat: 2, Result: 'loss', Place: 2 },
    { Player: 'Gil', DeckID: deckOf('Gil'), Seat: 3, Result: 'loss', Place: 3 }]
}, over);
const GID = Object.keys(SEED.games)[0];
const OWN = deckOf('Joel'), FOREIGN = deckOf('Nino');

let ok = 0, bad = 0;
async function t(name, expect, fn) {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(c => c.database().ref().set(SEED));
  try {
    await (expect ? assertSucceeds(fn()) : assertFails(fn()));
    ok++; console.log('  ✓ ' + name);
  } catch (e) {
    bad++; console.log('  ✗ ' + name + ' → ' + (expect ? 'abgelehnt: ' : 'erlaubt, sollte abgelehnt werden') + (expect ? (e.message || e).toString().split('\n')[0] : ''));
  }
}
const yes = (n, f) => t(n, true, f), no = (n, f) => t(n, false, f);

console.log('\nLesen');
for (const p of ['players', 'decks', 'games', 'turns', 'damage', 'votes', 'lists', 'listmeta', 'meta'])
  await yes('Gast liest ' + p, () => who.gast().ref(p).get());
await no('Gast liest die ganze Datenbank', () => who.gast().ref().get());
await no('Gast liest admins', () => who.gast().ref('admins/admin1').get());
await no('Nicht-Admin liest fremden admins-Eintrag', () => who.user().ref('admins/admin1').get());
await yes('Nicht-Admin liest eigenen admins-Eintrag (leer)', () => who.user().ref('admins/user1').get());
await yes('Admin liest eigenen admins-Eintrag', () => who.admin().ref('admins/admin1').get());
await no('Nicht-Admin trägt sich selbst als Admin ein', () => up(who.user(), { 'admins/user1': true }));

console.log('\nSpiele');
await yes('Gast speichert neues Spiel', () => up(who.gast(), { 'games/neu12345': game({ Rounds: 9, Notes: 'Test' }) }));
await yes('Spiel mit Spieldauer', () => up(who.gast(), { 'games/dur12345': game({ Duration: 3725 }) }));
await no('Spieldauer zu lang', () => up(who.gast(), { 'games/dur23456': game({ Duration: 90000 }) }));
await no('Spieldauer als Text', () => up(who.gast(), { 'games/dur34567': game({ Duration: '10' }) }));
await no('Gast überschreibt bestehendes Spiel', () => up(who.gast(), { ['games/' + GID]: game() }));
await no('Gast löscht Spiel', () => up(who.gast(), { ['games/' + GID]: null }));
await no('Nicht-Admin löscht Spiel', () => up(who.user(), { ['games/' + GID]: null }));
await no('Spiel mit unbekanntem Spieler', () => up(who.gast(), { 'games/neu12345': game({ parts: [{ Player: 'Fremd', DeckID: OWN, Seat: 1, Result: 'win', Place: 1 }, game().parts[1]] }) }));
await no('Spiel mit unbekanntem Deck', () => up(who.gast(), { 'games/neu12345': game({ parts: [{ Player: 'Joel', DeckID: 'zzzz9999', Seat: 1, Result: 'win', Place: 1 }, game().parts[1]] }) }));
await no('Spiel mit ungültigem Ergebnis', () => up(who.gast(), { 'games/neu12345': game({ parts: [Object.assign({}, game().parts[0], { Result: 'sieg' }), game().parts[1]] }) }));
await no('Spiel mit falschem Datum', () => up(who.gast(), { 'games/neu12345': game({ Date: '12.12.2026' }) }));
await no('Spiel mit 9 Spielern', () => up(who.gast(), { 'games/neu12345': game({ Players: 9 }) }));
await no('Spiel mit Zusatzfeld', () => up(who.gast(), { 'games/neu12345': game({ Hack: 1 }) }));
await no('Spiel mit ungültiger ID', () => up(who.gast(), { 'games/NEU-1': game() }));
await yes('Admin bearbeitet Spiel und entfernt Zugzeiten/Schaden', () => {
  const g = clone(SEED.games[GID]); g.Notes = 'geändert';
  return up(who.admin(), { ['games/' + GID]: g, ['turns/' + GID]: (SEED.turns[GID] || []).slice(0, 2), ['damage/' + GID]: null });
});
await yes('Admin löscht Spiel mit Zugzeiten und Schaden', () => up(who.admin(), { ['games/' + GID]: null, ['turns/' + GID]: null, ['damage/' + GID]: null }));
await yes('Alle importierten Spiele sind gültig (Admin speichert sie neu)', () => up(who.admin(), Object.fromEntries(Object.keys(SEED.games).map(id => ['games/' + id, SEED.games[id]]))));

console.log('\nZugzeiten und Schaden');
const withGame = async (db, extra) => { await up(who.gast(), { 'games/neu12345': game() }); return up(db, extra); };
await yes('Gast speichert Zugzeiten zum neuen Spiel', () => withGame(who.gast(), { 'turns/neu12345': [['Joel', 1, 30], ['Nino', 1, 45]] }));
await no('Zugzeiten ohne Spiel', () => up(who.gast(), { 'turns/neu12345': [['Joel', 1, 30]] }));
await no('Zugzeiten überschreiben', () => up(who.gast(), { ['turns/' + Object.keys(SEED.turns)[0]]: [['Joel', 1, 30]] }));
await no('Zugzeit anhängen', () => up(who.gast(), { ['turns/' + Object.keys(SEED.turns)[0] + '/999']: ['Joel', 1, 30] }));
await no('Schaden überschreiben', () => up(who.gast(), { ['damage/' + Object.keys(SEED.damage)[0]]: [['Joel', 'Nino', 'dmg', 3]] }));
await no('Zugzeit mit 0 Sekunden', () => withGame(who.gast(), { 'turns/neu12345': [['Joel', 1, 0]] }));
await yes('Gast speichert Schaden zum neuen Spiel', () => withGame(who.gast(), { 'damage/neu12345': [['Joel', 'Nino', 'cmd', 21], ['Gil', 'Nino', 'kill', 1]] }));
await yes('Gast speichert Interaktionen (Counter, Groll, Rache)', () => withGame(who.gast(), { 'damage/neu12345': [['Joel', 'Nino', 'ctr', 2], ['Gil', 'Nino', 'grl', 1], ['Nino', 'Gil', 'rev', 1]] }));
await yes('Gast speichert Lifelink-Gewinn', () => withGame(who.gast(), { 'damage/neu12345': [['Joel', 'Joel', 'll', 4], ['Joel', 'Nino', 'poi', 2]] }));
await no('Schaden mit ungültigem Typ', () => withGame(who.gast(), { 'damage/neu12345': [['Joel', 'Nino', 'gift', 3]] }));
await no('Gast löscht Schaden', () => up(who.gast(), { ['damage/' + Object.keys(SEED.damage)[0]]: null }));
await yes('Spiel mit Startspieler', () => up(who.gast(), { 'games/fst12345': game({ First: 2 }) }));
await no('Startspieler 0', () => up(who.gast(), { 'games/fst23456': game({ First: 0 }) }));
await no('Startspieler als Text', () => up(who.gast(), { 'games/fst34567': game({ First: 'Joel' }) }));
const LL = { p: 'Joel|Nino', r: [[0, 40, 40], [1, 35, 40], [2, 35, 0]] };
await yes('Gast speichert Lebensverlauf zum neuen Spiel', () => withGame(who.gast(), { 'lifelog/neu12345': LL }));
await no('Lebensverlauf ohne Spiel', () => up(who.gast(), { 'lifelog/neu99999': LL }));
await no('Lebensverlauf mit Text als Leben', () => withGame(who.gast(), { 'lifelog/neu12345': { p: 'Joel|Nino', r: [[0, 'x', 40]] } }));
await no('Lebensverlauf mit Zusatzfeld', () => withGame(who.gast(), { 'lifelog/neu12345': Object.assign({ z: 1 }, LL) }));
await no('Lebensverlauf ohne Namen', () => withGame(who.gast(), { 'lifelog/neu12345': { r: LL.r } }));
await no('Lebensverlauf überschreiben', async () => { await withGame(who.gast(), { 'lifelog/neu12345': LL }); return up(who.gast(), { 'lifelog/neu12345': LL }); });
await yes('Admin löscht Lebensverlauf', async () => { await withGame(who.gast(), { 'lifelog/neu12345': LL }); return up(who.admin(), { 'lifelog/neu12345': null }); });
await yes('Alle importierten Zugzeiten und Schäden sind gültig', () => up(who.admin(), Object.assign(
  Object.fromEntries(Object.keys(SEED.turns).map(id => ['turns/' + id, SEED.turns[id]])),
  Object.fromEntries(Object.keys(SEED.damage).map(id => ['damage/' + id, SEED.damage[id]])))));

console.log('\nSpieler');
await no('Gast legt Spieler an', () => up(who.gast(), { 'players/Test': { Name: 'Test', Order: 7 } }));
await no('Nicht-Admin legt Spieler an', () => up(who.user(), { 'players/Test': { Name: 'Test', Order: 7 } }));
await yes('Admin legt Spieler an', () => up(who.admin(), { 'players/Test Spieler': { Name: 'Test Spieler', Order: 7 } }));
await no('Admin: Schlüssel ≠ Name', () => up(who.admin(), { 'players/Test': { Name: 'Anders', Order: 7 } }));
await no('Admin: Name mit |', () => up(who.admin(), { 'players/A|B': { Name: 'A|B' } }));
await yes('Admin benennt Gil → Gilbert um (alle Verweise)', () => up(who.admin(), renameUpdates('Gil', 'Gilbert')));
await no('Umbenennen ohne Admin', () => up(who.user(), renameUpdates('Gil', 'Gilbert')));
await yes('Admin löscht Spieler ohne Spiele', async () => {
  await up(who.admin(), { 'players/Test': { Name: 'Test', Order: 7 } });
  return up(who.admin(), { 'players/Test': null });
});

console.log('\nDecks');
const deck = { Owner: 'Timo', Name: 'Testdeck', Commander: 'Atraxa', Colors: 'WUBG' };
await yes('Gast legt Deck an', () => up(who.gast(), { 'decks/abcd1234': deck }));
await no('Deck mit unbekanntem Besitzer', () => up(who.gast(), { 'decks/abcd1234': Object.assign({}, deck, { Owner: 'Fremd' }) }));
await no('Deck mit ungültigen Farben', () => up(who.gast(), { 'decks/abcd1234': Object.assign({}, deck, { Colors: 'XY' }) }));
await no('Deck ohne Name', () => up(who.gast(), { 'decks/abcd1234': { Owner: 'Timo' } }));
await no('Gast überschreibt bestehendes Deck', () => up(who.gast(), { ['decks/' + OWN]: deck }));
await no('Gast ändert Deckname', () => up(who.gast(), { ['decks/' + OWN + '/Name']: 'Neu' }));
await no('Gast löscht Deck', () => up(who.gast(), { ['decks/' + OWN]: null }));
await yes('Gast ändert Commander/Farben (Deckliste)', () => up(who.gast(), { ['decks/' + OWN + '/Commander']: 'Davros', ['decks/' + OWN + '/Colors']: 'UB' }));
await yes('Gast entfernt Farben (Deckliste ohne Farben)', () => up(who.gast(), { ['decks/' + OWN + '/Colors']: null }));
await no('Commander bei nicht vorhandenem Deck', () => up(who.gast(), { 'decks/zzzz9999/Commander': 'X' }));
await yes('Admin bearbeitet Deck', () => up(who.admin(), { ['decks/' + OWN]: { Owner: 'Nino', Name: 'Neu' } }));
await yes('Admin löscht Deck samt Liste und Bewertungen', () => up(who.admin(), { ['decks/' + FOREIGN]: null, ['lists/' + FOREIGN]: null, ['listmeta/' + FOREIGN]: null, ['votes/' + FOREIGN]: null }));
await yes('Alle importierten Decks sind gültig', () => up(who.admin(), Object.fromEntries(Object.keys(SEED.decks).map(id => ['decks/' + id, SEED.decks[id]]))));

console.log('\nProfilbilder');
const av = v => ({ v, t: '2026-12-12T20:00:00.000Z' });
const JPG = 'data:image/jpeg;base64,' + 'A'.repeat(4000);
await yes('Gast setzt Deck-Bild', () => up(who.gast(), { 'avatars/Joel': av("art:Atraxa, Praetors' Voice") }));
await yes('Gast setzt Vorlage', () => up(who.gast(), { 'avatars/Nino': av('gen:ub-2') }));
await yes('Gast lädt Foto hoch', () => up(who.gast(), { 'avatars/Gil': av(JPG) }));
await yes('Gast entfernt Bild', () => up(who.gast(), { 'avatars/Gil': null }));
await no('Bild für unbekannten Spieler', () => up(who.gast(), { 'avatars/Fremd': av('gen:ub-2') }));
await no('Bild zu gross', () => up(who.gast(), { 'avatars/Dome': av('data:image/jpeg;base64,' + 'A'.repeat(61000)) }));
await no('Bild als fremde Adresse', () => up(who.gast(), { 'avatars/Dome': av('https://example.com/x.jpg') }));
await no('SVG-Bild hochladen', () => up(who.gast(), { 'avatars/Dome': av('data:image/svg+xml;base64,' + 'A'.repeat(100)) }));
console.log('\nPacks und Rahmen');
const TS = { '.sv': 'timestamp' }, pack = (o = {}) => Object.assign({ t: TS, a: 'stahl', b: 'eis' }, o);
await yes('Gast liest packs', () => who.gast().ref('packs').get());
await yes('Gast liest frames', () => who.gast().ref('frames').get());
await yes('Gast öffnet Pack', () => up(who.gast(), { 'packs/Joel/abcd1234': pack() }));
await no('Pack überschreiben', async () => { await up(who.gast(), { 'packs/Joel/abcd1234': pack() }); await up(who.gast(), { 'packs/Joel/abcd1234': pack({ b: 'krone' }) }); });
await no('Pack löschen', async () => { await up(who.gast(), { 'packs/Joel/abcd1234': pack() }); await up(who.gast(), { 'packs/Joel/abcd1234': null }); });
await no('Alle Packs eines Spielers löschen', async () => { await up(who.gast(), { 'packs/Joel/abcd1234': pack() }); await up(who.gast(), { 'packs/Joel': null }); });
await yes('Admin löscht Packs', async () => { await up(who.gast(), { 'packs/Joel/abcd1234': pack() }); await up(who.admin(), { 'packs/Joel': null }); });
await no('Pack für unbekannten Spieler', () => up(who.gast(), { 'packs/Fremd/abcd1234': pack() }));
await no('Pack mit nur einem Rahmen', () => up(who.gast(), { 'packs/Joel/abcd1234': { t: TS, a: 'stahl' } }));
await no('Pack mit zweimal demselben Rahmen', () => up(who.gast(), { 'packs/Joel/abcd1234': pack({ b: 'stahl' }) }));
await yes('Pack mit drei Inhalten', () => up(who.gast(), { 'packs/Joel/abcd1234': pack({ c: 'krone' }) }));
await no('Pack: dritter Inhalt gleich dem ersten', () => up(who.gast(), { 'packs/Joel/abcd1234': pack({ c: 'stahl' }) }));
await no('Pack: dritter Inhalt gleich dem zweiten', () => up(who.gast(), { 'packs/Joel/abcd1234': pack({ c: 'eis' }) }));
await no('Pack: dritter Inhalt ungültig', () => up(who.gast(), { 'packs/Joel/abcd1234': pack({ c: 'Nicht gut!' }) }));
await no('Pack mit vier Inhalten', () => up(who.gast(), { 'packs/Joel/abcd1234': pack({ c: 'krone', d: 'fwink' }) }));
await no('Pack aus der Zukunft', () => up(who.gast(), { 'packs/Joel/abcd1234': pack({ t: Date.now() + 1e7 }) }));
await yes('Gast liest bonus', () => who.gast().ref('bonus').get());
await no('Gast schenkt sich Münzen', () => up(who.gast(), { 'bonus/Joel': 400 }));
await yes('Admin schenkt Münzen', () => up(who.admin(), { 'bonus/Joel': 400 }));
await no('Admin schenkt Unsinn', () => up(who.admin(), { 'bonus/Joel': 'viel' }));
await yes('Gast liest gifts', () => who.gast().ref('gifts').get());
await yes('Gast packt Gratis-Emote aus', () => up(who.gast(), { 'gifts/Joel': 'fwink' }));
await no('Gratis-Emote tauschen', async () => { await up(who.gast(), { 'gifts/Joel': 'fwink' }); await up(who.gast(), { 'gifts/Joel': 'fexz' }); });
await no('Gratis-Emote zurückgeben', async () => { await up(who.gast(), { 'gifts/Joel': 'fwink' }); await up(who.gast(), { 'gifts/Joel': null }); });
await yes('Admin löscht Gratis-Emote', async () => { await up(who.gast(), { 'gifts/Joel': 'fwink' }); await up(who.admin(), { 'gifts/Joel': null }); });
await no('Gratis-Emote für unbekannten Spieler', () => up(who.gast(), { 'gifts/Fremd': 'fwink' }));
await no('Ungültiges Gratis-Emote', () => up(who.gast(), { 'gifts/Joel': '<b>x</b>' }));
const pres = (x) => ({ 'presents/Joel/abc12345': { t: Date.now() - 5000, ...x } });
await yes('Gast liest presents', () => who.gast().ref('presents').get());
await yes('Admin schenkt Emote', () => up(who.admin(), pres({ i: 'sjoel', m: 'Nur für dich' })));
await yes('Admin schenkt Münzen als Geschenk', () => up(who.admin(), pres({ c: 300 })));
await no('Gast schenkt sich ein Geschenk', () => up(who.gast(), pres({ c: 300 })));
await no('Geschenk mit Emote und Münzen', () => up(who.admin(), pres({ i: 'sjoel', c: 300 })));
await no('Leeres Geschenk', () => up(who.admin(), pres({})));
await no('Geschenk mit negativen Münzen', () => up(who.admin(), pres({ c: -5 })));
await yes('Gast packt Geschenk aus', async () => { await up(who.admin(), pres({ c: 300 })); await up(who.gast(), { 'presents/Joel/abc12345/o': Date.now() - 1000 }); });
await no('Geschenk zweimal auspacken', async () => { await up(who.admin(), pres({ c: 300 })); await up(who.gast(), { 'presents/Joel/abc12345/o': Date.now() - 1000 }); await up(who.gast(), { 'presents/Joel/abc12345/o': Date.now() - 500 }); });
await no('Geschenk wieder einpacken', async () => { await up(who.admin(), pres({ c: 300 })); await up(who.gast(), { 'presents/Joel/abc12345/o': Date.now() - 1000 }); await up(who.gast(), { 'presents/Joel/abc12345/o': null }); });
await no('Gast ändert die Münzen im Geschenk', async () => { await up(who.admin(), pres({ c: 300 })); await up(who.gast(), { 'presents/Joel/abc12345/c': 9000 }); });
await no('Gast packt ein Geschenk aus, das es nicht gibt', () => up(who.gast(), { 'presents/Joel/zzz99999/o': Date.now() - 1000 }));
await no('Gast löscht Geschenk', async () => { await up(who.admin(), pres({ c: 300 })); await up(who.gast(), { 'presents/Joel/abc12345': null }); });
await yes('Gast legt Rahmen an', () => up(who.gast(), { 'frames/Joel': 'krone' }));
await yes('Gast legt Rahmen ab', () => up(who.gast(), { 'frames/Joel': null }));
await no('Rahmen für unbekannten Spieler', () => up(who.gast(), { 'frames/Fremd': 'krone' }));
await yes('Admin legt Rahmen des Testspielers an', () => up(who.admin(), { 'frames/Testspieler': 'krone' }));
await yes('Admin setzt Bild des Testspielers', () => up(who.admin(), { 'avatars/Testspieler': av('gen:ub-2') }));
await no('Gast legt Rahmen des Testspielers an', () => up(who.gast(), { 'frames/Testspieler': 'krone' }));
await no('Ungültiger Rahmen', () => up(who.gast(), { 'frames/Joel': '<b>x</b>' }));

await no('Zusatzfeld im Bild', () => up(who.gast(), { 'avatars/Dome': Object.assign(av('gen:ub-2'), { x: 1 }) }));

console.log('\nBewertungen');
const vote = (p, v = 'like') => ({ p, v, t: '2026-12-12T20:00:00.000Z' });
await yes('Gast bewertet fremdes Deck', () => up(who.gast(), { ['votes/' + OWN + '/Nino']: vote('Nino', 'ban') }));
await no('Eigenes Deck bewerten', () => up(who.gast(), { ['votes/' + OWN + '/Joel']: vote('Joel') }));
await no('Bewertung mit Schlüssel ≠ Spieler', () => up(who.gast(), { ['votes/' + OWN + '/Nino']: vote('Gil') }));
await no('Bewertung von unbekanntem Spieler', () => up(who.gast(), { ['votes/' + OWN + '/Fremd']: vote('Fremd') }));
await no('Ungültige Bewertung', () => up(who.gast(), { ['votes/' + OWN + '/Nino']: vote('Nino', 'super') }));
await no('Bewertung für unbekanntes Deck', () => up(who.gast(), { 'votes/zzzz9999/Nino': vote('Nino') }));
await yes('Bewertung zurücknehmen', async () => {
  await up(who.gast(), { ['votes/' + OWN + '/Nino']: vote('Nino') });
  return up(who.gast(), { ['votes/' + OWN + '/Nino']: null });
});
await yes('Alle importierten Bewertungen sind gültig', () => up(who.admin(), Object.fromEntries(Object.keys(SEED.votes).map(id => ['votes/' + id, SEED.votes[id]]))));

console.log('\nDecklisten');
const list = { Text: '1 Sol Ring', Updated: '2026-12-12T20:00:00.000Z', Bracket: 3, Desc: 'Regeltext', Src: 'regel' };
await yes('Gast speichert Deckliste (mit Bracket und Commander)', () => up(who.gast(), { ['lists/' + OWN]: list, ['listmeta/' + OWN]: 3, ['decks/' + OWN + '/Commander']: 'Davros' }));
await no('Deckliste für unbekanntes Deck', () => up(who.gast(), { 'lists/zzzz9999': list, 'listmeta/zzzz9999': 3 }));
await no('Deckliste zu lang', () => up(who.gast(), { ['lists/' + OWN]: Object.assign({}, list, { Text: 'x'.repeat(30001) }) }));
await no('Deckliste mit Bracket 6', () => up(who.gast(), { ['lists/' + OWN]: Object.assign({}, list, { Bracket: 6 }) }));
await yes('Eigene Einstufung setzen', () => up(who.gast(), { ['lists/' + OWN + '/Own']: 5, ['listmeta/' + OWN]: 5 }));
await yes('Eigene Einstufung zurücksetzen', () => up(who.gast(), { ['lists/' + OWN + '/Own']: null, ['listmeta/' + OWN]: 2 }));
await yes('Bracket nachziehen (syncDeckMeta)', () => up(who.gast(), { ['lists/' + OWN + '/Bracket']: 4, ['listmeta/' + OWN]: 4 }));
await yes('KI-Beschreibung speichern (Helfer)', () => { const L = Object.keys(SEED.lists)[0]; return up(who.gast(), { ['lists/' + L + '/Desc']: 'Strategie: …', ['lists/' + L + '/Src']: 'ki', ['lists/' + L + '/Bracket']: 3, ['listmeta/' + L]: 3 }); });
await no('Beschreibung zu lang', () => { const L = Object.keys(SEED.lists)[0]; return up(who.gast(), { ['lists/' + L + '/Desc']: 'x'.repeat(2001) }); });
await no('Beschreibung ohne Deckliste', () => { const D = Object.keys(SEED.decks).find(k => !SEED.lists[k]); return up(who.gast(), { ['lists/' + D + '/Desc']: 'x', ['lists/' + D + '/Src']: 'ki' }); });
await no('Gast löscht Deckliste', () => up(who.gast(), { ['lists/' + OWN]: null }));
await no('listmeta = 7', () => up(who.gast(), { ['listmeta/' + OWN]: 7 }));
await yes('Alle importierten Decklisten sind gültig', () => up(who.admin(), Object.fromEntries(Object.keys(SEED.lists).map(id => ['lists/' + id, SEED.lists[id]]))));

console.log('\nRäume (Handy-Verbindung)');
const TSV = { '.sv': 'timestamp' };
const room = (over = {}) => Object.assign({ c: Date.now() }, over);
const withRoom = async (db, extra) => { await up(who.gast(), { 'rooms/AB23': room() }); return up(db, extra); };
await yes('Gast erstellt Raum', () => who.gast().ref('rooms/AB23').transaction(cur => cur === null ? room() : undefined));
await no('Raum mit ungültigem Code', () => up(who.gast(), { 'rooms/ab1': room() }));
await no('Raum ohne Erstellzeit', () => up(who.gast(), { 'rooms/AB23/s': { v: 1, j: '{}', ts: TSV } }));
await no('Raum mit falscher Erstellzeit', () => up(who.gast(), { 'rooms/AB23': room({ c: 5 }) }));
await yes('Anzeige-Gerät schreibt Spielstand', () => withRoom(who.gast(), { 'rooms/AB23/s': { v: 1, j: '{"p":[]}', ts: TSV } }));
await yes('Herzschlag (nur ts)', async () => { await withRoom(who.gast(), { 'rooms/AB23/s': { v: 1, j: '{}', ts: TSV } }); return up(who.gast(), { 'rooms/AB23/s/ts': TSV }); });
await no('Spielstand mit falscher Zeit', () => withRoom(who.gast(), { 'rooms/AB23/s': { v: 1, j: '{}', ts: 123 } }));
await no('Spielstand zu gross', () => withRoom(who.gast(), { 'rooms/AB23/s': { v: 1, j: 'x'.repeat(100001), ts: TSV } }));
await yes('Handy schreibt Aktionen', () => withRoom(who.gast(), { 'rooms/AB23/q/2': { dev: 'abc123', ts: TSV, a: '[{"id":1,"t":"life","d":-1}]' } }));
await no('Aktionen für Sitz 9', () => withRoom(who.gast(), { 'rooms/AB23/q/9': { dev: 'abc123', ts: TSV, a: '[]' } }));
await no('Aktionen ohne Raum', () => up(who.gast(), { 'rooms/ZZ99/q/0': { dev: 'abc123', ts: TSV, a: '[]' } }));
const wt = (over = {}) => Object.assign({ n: 'Timo', ts: TSV, id: 1, s: 2 }, over);
await yes('Handy wählt Platz in der Lobby', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt() }));
await yes('Handy wählt Deck in der Lobby', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt({ d: '7f6f1f9e' }) }));
await no('Deck in der Lobby zu lang', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt({ d: 'x'.repeat(41) }) }));
await yes('Handy steht vom Platz auf', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt({ s: -1 }) }));
await yes('Handy verlässt die Lobby', async () => { await withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt() }); return up(who.gast(), { 'rooms/AB23/w/abc123': null }); });
await no('Platz 9 in der Lobby', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt({ s: 8 }) }));
await no('Lobby-Handy ohne Name', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt({ n: '' }) }));
await no('Lobby-Handy mit Zusatzfeld', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt({ x: 1 }) }));
await no('Lobby-Handy mit falscher Zeit', () => withRoom(who.gast(), { 'rooms/AB23/w/abc123': wt({ ts: 5 }) }));
await no('Erstellzeit ändern', () => withRoom(who.gast(), { 'rooms/AB23/c': Date.now() + 1000 }));
await no('Gast löscht laufenden Raum', () => withRoom(who.gast(), { 'rooms/AB23': null }));
await yes('Gast löscht abgelaufenen Raum (> 6 h)', async () => {
  await env.withSecurityRulesDisabled(c => c.database().ref('rooms/OLD2').set({ c: Date.now() - 7 * 3600000 }));
  return up(who.gast(), { 'rooms/OLD2': null });
});
await yes('Aufräum-Abfrage alter Räume', () => who.gast().ref('rooms').orderByChild('c').endAt(Date.now() - 21600000).once('value'));
await yes('Admin löscht laufenden Raum', () => withRoom(who.admin(), { 'rooms/AB23': null }));

console.log('\nLobbys (Banner)');
const lob = (over = {}) => Object.assign({ c: TSV, p: 'Joel|Nino|Gil', h: 'Joel' }, over);
await yes('Anzeige-Gerät meldet Lobby', () => withRoom(who.gast(), { 'lobbies/AB23': lob() }));
await yes('Lobby ohne Ersteller', () => withRoom(who.gast(), { 'lobbies/AB23': lob({ h: null }) }));
await no('Lobby ohne Raum', () => up(who.gast(), { 'lobbies/ZZ99': lob() }));
await no('Lobby mit falscher Zeit', () => withRoom(who.gast(), { 'lobbies/AB23': lob({ c: Date.now() - 5000 }) }));
await no('Lobby ohne Spieler', () => withRoom(who.gast(), { 'lobbies/AB23': lob({ p: '' }) }));
await no('Lobby mit Zusatzfeld', () => withRoom(who.gast(), { 'lobbies/AB23': lob({ x: 1 }) }));
await no('Lobby mit ungültigem Code', () => up(who.gast(), { 'lobbies/ab1': lob() }));
await yes('Lobby entfernen (Spielstart)', async () => { await withRoom(who.gast(), { 'lobbies/AB23': lob() }); return up(who.gast(), { 'lobbies/AB23': null }); });
await yes('Lobbys abfragen', () => who.gast().ref('lobbies').orderByChild('c').startAt(Date.now() - 10800000).once('value'));

console.log('\nPush-Anmeldung');
const TOK = 'fcmtoken:' + 'x'.repeat(140);
await yes('Gerät meldet sich für Push an', () => up(who.gast(), { 'push/Joel/kabc123def': { t: TOK, ts: TSV } }));
await no('Push für unbekannten Spieler', () => up(who.gast(), { 'push/Niemand/kabc123def': { t: TOK, ts: TSV } }));
await no('Push mit ungültigem Schlüssel', () => up(who.gast(), { 'push/Joel/ABC': { t: TOK, ts: TSV } }));
await no('Push-Token zu kurz', () => up(who.gast(), { 'push/Joel/kabc123def': { t: 'kurz', ts: TSV } }));
await no('Push mit falscher Zeit', () => up(who.gast(), { 'push/Joel/kabc123def': { t: TOK, ts: 5 } }));
await no('Push mit Zusatzfeld', () => up(who.gast(), { 'push/Joel/kabc123def': { t: TOK, ts: TSV, x: 1 } }));
await yes('Push abmelden', async () => { await up(who.gast(), { 'push/Joel/kabc123def': { t: TOK, ts: TSV } }); return up(who.gast(), { 'push/Joel/kabc123def': null }); });
await no('Push-Tokens lesen (nur der Helfer)', () => who.gast().ref('push').once('value'));

console.log('\nSonstiges');
await no('Gast schreibt meta', () => up(who.gast(), { 'meta/schema': 2 }));
await no('Gast schreibt unbekannten Bereich', () => up(who.gast(), { 'hack/x': 1 }));
await yes('Admin schreibt meta', () => up(who.admin(), { 'meta/backup': '2026-12-12' }));

/* Gleiche Logik wie App.api.renamePlayer in js/AppData.js */
function renameUpdates(oldName, newName) {
  const R = SEED, u = {};
  u['players/' + oldName] = null;
  u['players/' + newName] = { Name: newName, Order: R.players[oldName].Order };
  for (const id in R.decks) if (R.decks[id].Owner === oldName) u['decks/' + id + '/Owner'] = newName;
  for (const id in R.games) R.games[id].parts.forEach((p, i) => { if (p.Player === oldName) u['games/' + id + '/parts/' + i + '/Player'] = newName; });
  for (const id in R.votes) for (const k in R.votes[id]) if (R.votes[id][k].p === oldName) {
    u['votes/' + id + '/' + k] = null; u['votes/' + id + '/' + newName] = Object.assign({}, R.votes[id][k], { p: newName });
  }
  for (const id in R.turns) R.turns[id].forEach((r, i) => { if (r[0] === oldName) u['turns/' + id + '/' + i + '/0'] = newName; });
  for (const id in R.damage) R.damage[id].forEach((r, i) => {
    if (r[0] === oldName) u['damage/' + id + '/' + i + '/0'] = newName;
    if (r[1] === oldName) u['damage/' + id + '/' + i + '/1'] = newName;
  });
  return u;
}

await env.cleanup();
console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`);
process.exit(bad ? 1 : 0);
