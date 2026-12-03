import { GIANT_SLAYER_GAP, RATING } from '../config'
import { api, useData } from '../data'
import { expectedScore } from '../lib/elo'

const pct = (x: number) => `${Math.round(x * 100)}%`

export default function About() {
  const { user, isAdmin } = useData()
  const ex = (gap: number) => expectedScore(RATING.start, 60, RATING.start, 60 - gap)

  return (
    <section className="prose">
      <h1>How it works</h1>

      <h2>Ratings</h2>
      <p>
        Everyone starts at <strong>{RATING.start}</strong>. After each duel the winner takes points from the loser, using
        the classic Elo formula with one twist: <strong>level counts</strong>. Each level is worth{' '}
        {RATING.pointsPerLevel} rating points when predicting who should win.
      </p>
      <table className="mini">
        <thead>
          <tr>
            <th>Level gap</th>
            <th>Higher level expected to win</th>
            <th>Points if they win</th>
            <th>Points if they lose</th>
          </tr>
        </thead>
        <tbody>
          {[0, 2, 5, 10, 20].map((g) => (
            <tr key={g}>
              <td>{g}</td>
              <td>{pct(ex(g))}</td>
              <td className="up">+{Math.round(RATING.k * (1 - ex(g)))}</td>
              <td className="down">−{Math.round(RATING.k * ex(g))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        So your rating measures <em>how well you fight for your level</em>. A level 24 who keeps beating 30s will
        out-rank a 60 who only farms lowbies. The first {RATING.provisionalGames} duels move ratings faster (
        {RATING.provisionalK} instead of {RATING.k}) so newcomers find their spot quickly.
      </p>
      <p>
        Each duel remembers both fighters' levels at the moment the result was recorded, so leveling up later never
        changes how old duels were scored. Ratings are recalculated from that full history every time, so fixing a
        misclicked result corrects everyone downstream.
      </p>

      <h2>Matchmaking</h2>
      <p>
        <strong>⚖️ Balanced</strong> pairs fighters so each duel is as close to a coin flip as possible, using both
        rating and level, and avoids rematches within the same event. With an odd number of fighters, whoever has duelled
        most that night sits out. <strong>🎲 Chaos</strong> is random. Good luck, lowbies.
      </p>

      <h2>Badges</h2>
      <ul>
        <li>👑 Champion: highest rating</li>
        <li>🔥 On fire: 3+ wins in a row</li>
        <li>🗡️ Giant slayer: beat someone {GIANT_SLAYER_GAP}+ levels above you</li>
        <li>🏕️ Regular: fought at 3+ events</li>
        <li>🪦 Rough night: 3+ losses in a row</li>
        <li>🐣 Fresh: still on a provisional rating</li>
      </ul>

      <h2>Organizers</h2>
      {user ? (
        <>
          <p>
            Signed in as <strong>{user.displayName ?? user.email}</strong>{' '}
            {isAdmin ? '(admin ✅)' : '(not an admin yet)'}.
          </p>
          {!isAdmin && (
            <p>
              To become an admin, ask the site owner to add your user ID under <code>admins</code> in the Firebase
              Realtime Database:
              <br />
              <code className="uid">{user.uid}</code>
            </p>
          )}
          <button className="btn" onClick={() => api.signOut()}>
            Sign out
          </button>
        </>
      ) : (
        <button className="btn" onClick={() => api.signIn()}>
          Organizer sign-in
        </button>
      )}
    </section>
  )
}
