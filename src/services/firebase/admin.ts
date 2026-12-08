/**
 * Firebase Admin SDK access (server-only).
 *
 * The admin SDK is imported dynamically and only initialised when credentials
 * are present, so the application builds and runs without a Firebase project
 * (in clearly-labelled demo mode).
 */

type AdminApp = import('firebase-admin/app').App;
type AdminFirestore = import('firebase-admin/firestore').Firestore;
type AdminAuth = import('firebase-admin/auth').Auth;

let appPromise: Promise<AdminApp | null> | null = null;

function readServiceAccount() {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (json) {
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  }
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

export function isAdminConfigured(): boolean {
  return Boolean(readServiceAccount());
}

async function getApp(): Promise<AdminApp | null> {
  if (!appPromise) {
    appPromise = (async () => {
      const credential = readServiceAccount();
      if (!credential) return null;
      try {
        const appMod = await import('firebase-admin/app');
        if (appMod.getApps().length) return appMod.getApp();
        return appMod.initializeApp({ credential: appMod.cert(credential) });
      } catch {
        return null;
      }
    })();
  }
  return appPromise;
}

export async function getAdminFirestore(): Promise<AdminFirestore | null> {
  const app = await getApp();
  if (!app) return null;
  const { getFirestore } = await import('firebase-admin/firestore');
  return getFirestore(app);
}

export async function getAdminAuth(): Promise<AdminAuth | null> {
  const app = await getApp();
  if (!app) return null;
  const { getAuth } = await import('firebase-admin/auth');
  return getAuth(app);
}

/** Verify a Firebase ID token from an Authorization: Bearer header. */
export async function verifyIdToken(idToken: string) {
  const auth = await getAdminAuth();
  if (!auth) return null;
  try {
    return await auth.verifyIdToken(idToken);
  } catch {
    return null;
  }
}
