import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase } from 'firebase/database'

// Paste your Firebase web app config here (Project settings → Your apps → Web).
// These values are NOT secrets – access is controlled by database.rules.json.
const firebaseConfig = {
  apiKey: 'AIzaSyAJ0PnwkVBpOJrnIA1oJtTu92YpkQxuJuI',
  authDomain: 'campfire-nights-bd852.firebaseapp.com',
  databaseURL: 'https://campfire-nights-bd852-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'campfire-nights-bd852',
  appId: '1:334301471293:web:ee77a296b38f78e4bf4054',
}

/** `npm run dev:emulator` runs against local Firebase emulators instead. */
const useEmulator = import.meta.env.VITE_USE_EMULATOR === 'true'

const config = useEmulator
  ? {
      apiKey: 'demo-key',
      authDomain: 'demo-campfire.firebaseapp.com',
      projectId: 'demo-campfire',
      databaseURL: 'http://127.0.0.1:9000?ns=demo-campfire-default-rtdb',
    }
  : firebaseConfig

export const isConfigured = useEmulator || !firebaseConfig.apiKey.startsWith('REPLACE')

const app = initializeApp(config)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
export const db = isConfigured ? getDatabase(app) : null

if (useEmulator && db) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectDatabaseEmulator(db, '127.0.0.1', 9000)
}
