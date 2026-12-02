import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { DataProvider, api, useData } from './data'
import { isConfigured } from './firebase'
import About from './pages/About'
import EventPage from './pages/EventPage'
import Events from './pages/Events'
import Leaderboard from './pages/Leaderboard'
import PlayerPage from './pages/PlayerPage'
import Players from './pages/Players'

function Shell() {
  const { loading, user, isAdmin } = useData()
  return (
    <>
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span className="fire">🔥</span> Campfire Brawl
        </NavLink>
        <nav>
          <NavLink to="/" end>
            Leaderboard
          </NavLink>
          <NavLink to="/events">Events</NavLink>
          <NavLink to="/players">Roster</NavLink>
          <NavLink to="/about">How it works</NavLink>
        </nav>
        <div className="auth">
          {user ? (
            <button className="link" onClick={() => api.signOut()} title={user.email ?? ''}>
              {isAdmin ? '🛡️ Admin' : 'Signed in'} · sign out
            </button>
          ) : (
            <button className="link" onClick={() => api.signIn()}>
              Organizer sign-in
            </button>
          )}
        </div>
      </header>
      <main>
        {!isConfigured ? (
          <div className="card">
            <h2>Almost there</h2>
            <p>
              Firebase isn't configured yet. Paste your web app config into <code>src/firebase.ts</code>. See the
              README for the 5-minute setup.
            </p>
          </div>
        ) : loading ? (
          <p className="empty">Gathering around the fire…</p>
        ) : (
          <Routes>
            <Route path="/" element={<Leaderboard />} />
            <Route path="/events" element={<Events />} />
            <Route path="/event/:id" element={<EventPage />} />
            <Route path="/players" element={<Players />} />
            <Route path="/player/:id" element={<PlayerPage />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<p className="empty">Nothing here.</p>} />
          </Routes>
        )}
      </main>
      <footer>For Horde, for honor, for bragging rights. EU · Normal</footer>
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <DataProvider>
        <Shell />
      </DataProvider>
    </HashRouter>
  )
}
