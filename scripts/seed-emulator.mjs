// Fills the LOCAL emulator with fake guildies so you can click around.
// Usage: npm run emulators   (in one terminal)
//        npm run seed        (in another)
//        npm run dev:emulator
const DB = 'http://127.0.0.1:9000/.json?ns=demo-campfire-default-rtdb'

const classes = ['Warrior', 'Hunter', 'Rogue', 'Priest', 'Shaman', 'Mage', 'Warlock', 'Druid']
const names = ['Grommash', 'Zuljin', 'Mortred', 'Hoofsworth', 'Skullcrush', 'Vexia', 'Thrallina', 'Bonechew',
  'Ashkara', 'Grimtusk', 'Nightbane', 'Roka', 'Zaruk', 'Mulgore', 'Felric', 'Tazdo']
const levels = [60, 60, 60, 58, 52, 47, 44, 39, 36, 31, 28, 25, 24, 22, 60, 55]

const players = {}
names.forEach((name, i) => {
  players[`p${i}`] = { name, cls: classes[i % classes.length], level: levels[i], createdAt: Date.now() - 1e6 + i }
})

const t0 = Date.now() - 7 * 864e5
const events = {
  e1: {
    name: 'Campfire Brawl #1',
    date: new Date(t0).toISOString().slice(0, 10),
    status: 'done',
    createdAt: t0,
    participants: Object.fromEntries(Object.keys(players).slice(0, 12).map((id) => [id, true])),
  },
  e2: {
    name: 'Campfire Brawl #2',
    date: new Date().toISOString().slice(0, 10),
    status: 'live',
    createdAt: Date.now(),
    participants: Object.fromEntries(Object.keys(players).map((id) => [id, true])),
  },
}

const matches = {}
let n = 0
const duel = (eventId, round, a, b, winner, t) => {
  matches[`m${n++}`] = {
    eventId, round, p1: a, p2: b, createdAt: t,
    ...(winner ? { winner, playedAt: t, p1Level: players[a].level, p2Level: players[b].level } : {}),
  }
}
duel('e1', 1, 'p0', 'p1', 'p0', t0 + 1)
duel('e1', 1, 'p4', 'p5', 'p5', t0 + 2) // upset: 47 beats 52
duel('e1', 1, 'p7', 'p8', 'p7', t0 + 3)
duel('e1', 1, 'p10', 'p11', 'p11', t0 + 4)
duel('e1', 2, 'p0', 'p2', 'p2', t0 + 5)
duel('e1', 2, 'p5', 'p6', 'p5', t0 + 6)
duel('e1', 2, 'p9', 'p10', 'p9', t0 + 7)
duel('e2', 1, 'p0', 'p14', 'p14', Date.now() - 5000)
duel('e2', 1, 'p12', 'p13', null, Date.now() - 4000)
duel('e2', 1, 'p5', 'p4', null, Date.now() - 3000)

const res = await fetch(DB, {
  method: 'PUT',
  headers: { Authorization: 'Bearer owner' },
  body: JSON.stringify({ players, events, matches, admins: {} }),
})
console.log(res.ok ? 'Seeded emulator ✔' : `Failed: ${res.status} ${await res.text()}`)
console.log('Tip: sign in on the site, copy your UID from "How it works", then run:')
console.log('  npm run seed -- --admin <uid>')

const adminIdx = process.argv.indexOf('--admin')
if (adminIdx > 0) {
  const uid = process.argv[adminIdx + 1]
  await fetch(`http://127.0.0.1:9000/admins/${uid}.json?ns=demo-campfire-default-rtdb`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner' },
    body: 'true',
  })
  console.log(`Made ${uid} an admin ✔`)
}
