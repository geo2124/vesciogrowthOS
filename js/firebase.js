const FIREBASE_VERSION = '11.4.0';
const CONFIG_STORAGE_KEY = 'vescio_firebase_config';

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
});

let firebaseState = {
  mode: 'local', // 'local' | 'firebase'
  app: null,
  auth: null,
  db: null,
  sdk: null,
  config: null,
  configSource: null, // 'window' | 'localStorage' | null
  error: null
};

export function validateFirebaseConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Firebase config must be a valid JSON object.');
  }
  const apiKey = String(raw.apiKey || '').trim();
  const projectId = String(raw.projectId || '').trim();
  const authDomain = String(raw.authDomain || `${projectId}.firebaseapp.com`).trim();
  const appId = String(raw.appId || '').trim();

  if (!apiKey || !projectId) {
    throw new Error('Firebase config requires at least "apiKey" and "projectId".');
  }

  const normalized = {
    apiKey,
    authDomain,
    projectId
  };
  if (appId) normalized.appId = appId;
  if (raw.storageBucket) normalized.storageBucket = String(raw.storageBucket).trim();
  if (raw.messagingSenderId) normalized.messagingSenderId = String(raw.messagingSenderId).trim();
  if (raw.firestoreDatabaseId) normalized.firestoreDatabaseId = String(raw.firestoreDatabaseId).trim();
  return normalized;
}

export function getStoredFirebaseConfig() {
  if (typeof window !== 'undefined' && window.__FIREBASE_CONFIG__) {
    try {
      return {
        config: validateFirebaseConfig(window.__FIREBASE_CONFIG__),
        source: 'window'
      };
    } catch {
      // Ignore malformed global config and fall back to localStorage / local mode
    }
  }
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { config: null, source: null };
    return {
      config: validateFirebaseConfig(JSON.parse(raw)),
      source: 'localStorage'
    };
  } catch {
    return { config: null, source: null };
  }
}

export function handleFirestoreError(error, operationType, path) {
  const user = firebaseState.auth?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid || null,
      email: user?.email || null
    }
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

async function loadFirebaseSdk() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ]);
  return { appMod, authMod, fsMod };
}

async function testFirestoreConnection(db, fsMod) {
  try {
    await fsMod.getDocFromServer(fsMod.doc(db, 'test', 'connection'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      console.warn('Firebase Firestore appears offline. Verify project config and network access.');
    }
    // Permission errors on test/connection are expected when rules restrict unauthenticated reads
  }
}

export async function initFirebase() {
  const { config, source } = getStoredFirebaseConfig();
  if (!config) {
    firebaseState = {
      mode: 'local',
      app: null,
      auth: null,
      db: null,
      sdk: null,
      config: null,
      configSource: null,
      error: null
    };
    return firebaseState;
  }

  try {
    const sdk = await loadFirebaseSdk();
    const { initializeApp, getApps, deleteApp } = sdk.appMod;
    const { getAuth } = sdk.authMod;
    const { getFirestore } = sdk.fsMod;

    // Cleanly replace any previously initialized named/default app when reconnecting
    for (const existing of getApps()) {
      await deleteApp(existing);
    }

    const app = initializeApp(config);
    const auth = getAuth(app);
    const db = config.firestoreDatabaseId
      ? getFirestore(app, config.firestoreDatabaseId)
      : getFirestore(app);

    firebaseState = {
      mode: 'firebase',
      app,
      auth,
      db,
      sdk,
      config,
      configSource: source,
      error: null
    };

    if (typeof window !== 'undefined') {
      testFirestoreConnection(db, sdk.fsMod);
    }
    return firebaseState;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to initialize Firebase SDK.';
    console.warn('Falling back to Local Persistence Mode:', message);
    firebaseState = {
      mode: 'local',
      app: null,
      auth: null,
      db: null,
      sdk: null,
      config: null,
      configSource: null,
      error: message
    };
    return firebaseState;
  }
}

export async function saveFirebaseConfig(input) {
  let parsed;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Paste your Firebase web config JSON first.');
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('Config must be valid JSON (use double quotes around keys and string values).');
    }
  } else {
    parsed = input;
  }

  const normalized = validateFirebaseConfig(parsed);
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  const result = await initFirebase();
  if (result.mode !== 'firebase') {
    localStorage.removeItem(CONFIG_STORAGE_KEY);
    throw new Error(result.error || 'Could not initialize Firebase with the supplied config.');
  }
  return result;
}

export async function clearFirebaseConfig() {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
  if (firebaseState.sdk?.appMod) {
    try {
      for (const existing of firebaseState.sdk.appMod.getApps()) {
        await firebaseState.sdk.appMod.deleteApp(existing);
      }
    } catch {
      // ignore teardown errors
    }
  }
  firebaseState = {
    mode: 'local',
    app: null,
    auth: null,
    db: null,
    sdk: null,
    config: null,
    configSource: null,
    error: null
  };
  return firebaseState;
}

export function getFirebaseState() {
  return firebaseState;
}
