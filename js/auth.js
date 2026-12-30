import { DEMO_USERS } from './seed.js';
import { getFirebaseState, handleFirestoreError, OperationType } from './firebase.js';

const DEMO_SESSION_KEY = 'vescio_demo_user_v1';

export const ROLE_ROUTES = Object.freeze({
  ceo: ['/', '/approvals', '/team', '/campaigns', '/crm', '/field'],
  salesman: ['/crm', '/field']
});

let authState = {
  ready: false,
  user: null,
  error: null,
  busy: false
};

const listeners = new Set();
let authUnsubscribe = null;

function emit() {
  for (const fn of listeners) {
    try {
      fn(authState);
    } catch (err) {
      console.error('Auth listener error:', err);
    }
  }
}

export function subscribeAuth(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAuthState() {
  return authState;
}

export function isRouteAllowed(user, path) {
  if (!user) return false;
  const allowed = ROLE_ROUTES[user.role] || ROLE_ROUTES.salesman;
  return allowed.includes(path);
}

export function getDefaultRoute(user) {
  if (!user) return '/';
  return user.role === 'ceo' ? '/' : '/field';
}

export function canPerformCeoAction(user) {
  return Boolean(user && user.role === 'ceo');
}

export function isLeadUnassigned(lead) {
  if (!lead) return false;
  const noUid = !lead.ownerUid;
  const noOwner = !lead.owner || lead.owner === 'UN';
  const noRep = !lead.rep || String(lead.rep).toLowerCase() === 'unassigned';
  return noUid && (noOwner || noRep);
}

export function canEditLead(user, lead) {
  if (!user || !lead) return false;
  if (user.role === 'ceo') return true;
  if (isLeadUnassigned(lead)) return true;
  if (lead.ownerUid && user.uid && lead.ownerUid === user.uid) return true;
  if (lead.owner && user.repCode && lead.owner === user.repCode) return true;
  if (lead.rep && user.name && lead.rep.toLowerCase() === user.name.toLowerCase()) return true;
  return false;
}

function initialsFromName(name) {
  return String(name || 'VU')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

async function resolveFirebaseProfile(fbUser) {
  const fb = getFirebaseState();
  const email = (fbUser.email || '').toLowerCase();
  let role = email === 'georges@vescio.ai' || email === 'geogo3@gmail.com' ? 'ceo' : 'salesman';
  let name = fbUser.displayName || (role === 'ceo' ? 'Georges Khoury' : email.split('@')[0] || 'Field Rep');
  let roleLabel = role === 'ceo' ? 'CEO · Workspace owner' : 'Field sales rep';
  let repCode = initialsFromName(name);

  if (fb.db && fb.sdk) {
    try {
      const fsMod = fb.sdk.fsMod;
      const userRef = fsMod.doc(fb.db, 'users', fbUser.uid);
      const snap = await fsMod.getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data();
        if (data.role === 'ceo' || data.role === 'salesman') role = data.role;
        if (data.name) name = String(data.name);
        if (data.roleLabel) roleLabel = String(data.roleLabel);
        if (data.repCode) repCode = String(data.repCode);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
    }
  }

  return {
    uid: fbUser.uid,
    name,
    email: fbUser.email || '',
    role,
    roleLabel,
    initials: initialsFromName(name),
    repCode,
    provider: 'firebase'
  };
}

export async function initAuth() {
  if (authUnsubscribe) {
    try {
      authUnsubscribe();
    } catch {
      // ignore
    }
    authUnsubscribe = null;
  }

  const fb = getFirebaseState();

  if (fb.mode === 'firebase' && fb.auth && fb.sdk) {
    return new Promise((resolve) => {
      let resolved = false;
      authUnsubscribe = fb.sdk.authMod.onAuthStateChanged(fb.auth, async (fbUser) => {
        if (fbUser) {
          const profile = await resolveFirebaseProfile(fbUser);
          authState = { ready: true, user: profile, error: null, busy: false };
        } else {
          authState = { ready: true, user: null, error: null, busy: false };
        }
        emit();
        if (!resolved) {
          resolved = true;
          resolve(authState);
        }
      });
    });
  }

  // Local Persistence Mode: restore selected demo profile if previously chosen
  let restored = null;
  try {
    const savedUid = localStorage.getItem(DEMO_SESSION_KEY);
    if (savedUid) {
      restored = DEMO_USERS.find((u) => u.uid === savedUid) || null;
    }
  } catch {
    restored = null;
  }

  authState = {
    ready: true,
    user: restored ? { ...restored, provider: 'demo' } : null,
    error: null,
    busy: false
  };
  emit();
  return authState;
}

export async function signInWithEmailPassword(email, password) {
  const fb = getFirebaseState();
  if (fb.mode !== 'firebase' || !fb.auth || !fb.sdk) {
    authState = {
      ...authState,
      error: 'Connect Firebase first to sign in with Email/Password, or use Quick Demo Access below.'
    };
    emit();
    return null;
  }

  const cleanEmail = String(email || '').trim();
  const cleanPassword = String(password || '');
  if (!cleanEmail || !cleanPassword) {
    authState = { ...authState, error: 'Enter both your email address and password.' };
    emit();
    return null;
  }

  authState = { ...authState, busy: true, error: null };
  emit();

  try {
    const cred = await fb.sdk.authMod.signInWithEmailAndPassword(fb.auth, cleanEmail, cleanPassword);
    const profile = await resolveFirebaseProfile(cred.user);
    authState = { ready: true, user: profile, error: null, busy: false };
    emit();
    return profile;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sign-in failed. Check your credentials.';
    authState = { ...authState, busy: false, error: message };
    emit();
    return null;
  }
}

export function signInDemoUser(demoUid) {
  const target = DEMO_USERS.find((u) => u.uid === demoUid) || DEMO_USERS[0];
  try {
    localStorage.setItem(DEMO_SESSION_KEY, target.uid);
  } catch {
    // ignore storage errors
  }
  authState = {
    ready: true,
    user: { ...target, provider: 'demo' },
    error: null,
    busy: false
  };
  emit();
  return authState.user;
}

export async function signOutUser() {
  try {
    localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
  const fb = getFirebaseState();
  if (fb.mode === 'firebase' && fb.auth && fb.sdk) {
    try {
      await fb.sdk.authMod.signOut(fb.auth);
    } catch (err) {
      console.warn('Firebase signOut error:', err);
    }
  }
  authState = {
    ready: true,
    user: null,
    error: null,
    busy: false
  };
  emit();
}

export function clearAuthError() {
  if (authState.error) {
    authState.error = null;
  }
}

export function renderSignInGate({ esc, icon, firebaseState }) {
  const isFirebase = firebaseState.mode === 'firebase';
  return `
    <div class="auth-gate">
      <section class="auth-card" role="dialog" aria-modal="true" aria-labelledby="authTitle">
        <div class="auth-card-brand">
          <div class="logo-crop" style="width:168px;height:40px">
            <img class="brand-logo" src="/assets/images/vescio-logo-cropped.webp" alt="Vescio AI" />
          </div>
          <span class="auth-mode-badge ${isFirebase ? 'live' : ''}">
            ${isFirebase ? 'Firebase Connected' : 'Local Persistence Mode'}
          </span>
        </div>

        <div class="auth-card-body">
          <div class="eyebrow">ACCESS CONTROL · RBAC</div>
          <h1 class="auth-title" id="authTitle">Sign in to Vescio Growth OS</h1>
          <p class="auth-subtitle">
            ${
              isFirebase
                ? 'Authenticate with your Vescio Firebase account. Access is scoped by role (CEO or Field Sales).'
                : 'Sign in with Firebase Email/Password after connecting a project, or choose a Quick Demo Access role below to test RBAC with full local persistence.'
            }
          </p>

          ${
            authState.error
              ? `<div class="auth-error" role="alert">${esc(authState.error)}</div>`
              : ''
          }

          <form class="auth-form" id="firebaseSignInForm">
            <div>
              <label class="small-note" for="authEmail">Work email</label>
              <input class="form-control" id="authEmail" type="email" autocomplete="email" placeholder="georges@vescio.ai" ${isFirebase ? 'required' : ''} />
            </div>
            <div>
              <label class="small-note" for="authPassword">Password</label>
              <input class="form-control" id="authPassword" type="password" autocomplete="current-password" placeholder="Enter your password" ${isFirebase ? 'required' : ''} />
            </div>
            <button class="btn btn-primary" type="submit" style="width:100%" ${authState.busy ? 'disabled' : ''}>
              ${icon('check', 13)} ${authState.busy ? 'Signing in...' : 'Sign in with Email & Password'}
            </button>
          </form>

          ${
            !isFirebase
              ? `
            <div class="divider"></div>
            <div class="auth-demo-head">
              <span class="eyebrow" style="margin:0">QUICK DEMO ACCESS</span>
              <span class="small-note">Persists changes locally</span>
            </div>
            <div class="auth-demo-grid">
              ${DEMO_USERS.map(
                (u) => `
                <button type="button" class="auth-demo-btn" data-demo-login="${esc(u.uid)}">
                  <span class="user-avatar">${esc(u.initials)}</span>
                  <span class="auth-demo-copy">
                    <strong>${esc(u.name)}</strong>
                    <small>${esc(u.role === 'ceo' ? 'CEO · Super Admin (All 6 views)' : `Salesman · ${u.roleLabel} (/crm & /field)`)}</small>
                  </span>
                  <span class="brand-label ${u.role === 'ceo' ? '' : 'sports'}">${esc(u.role.toUpperCase())}</span>
                </button>
              `
              ).join('')}
            </div>
          `
              : ''
          }

          <div class="auth-footer-bar">
            <span class="small-note">
              ${
                isFirebase
                  ? `Project: ${esc(firebaseState.config?.projectId || '')}`
                  : 'Have a Firebase web config JSON?'
              }
            </span>
            <button type="button" class="text-link" data-modal="firebase-config">
              ${isFirebase ? 'Manage Firebase config' : 'Connect Firebase'}
            </button>
          </div>
        </div>
      </section>
    </div>
  `;
}
