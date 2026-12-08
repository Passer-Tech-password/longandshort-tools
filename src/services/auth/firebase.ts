import { firebaseClientConfig, recaptchaSiteKey } from '@/lib/config';
import type { AuthService, AuthUser, RegisterInput } from './types';

/**
 * Firebase Authentication implementation.
 * Firebase SDKs are imported dynamically so the initial bundle stays lean and
 * server rendering is unaffected.
 */

type FB = typeof import('firebase/app');
type FBAuth = typeof import('firebase/auth');

export class FirebaseAuthService implements AuthService {
  readonly mode = 'firebase' as const;
  private appPromise: Promise<import('firebase/app').FirebaseApp> | null = null;
  private authPromise: Promise<import('firebase/auth').Auth> | null = null;

  private async auth(): Promise<import('firebase/auth').Auth> {
    if (!this.authPromise) {
      this.authPromise = (async () => {
        const fb: FB = await import('firebase/app');
        const authMod: FBAuth = await import('firebase/auth');
        const app = fb.getApps().length ? fb.getApp() : fb.initializeApp(firebaseClientConfig);
        this.appPromise = Promise.resolve(app);

        // Optional App Check — only when a reCAPTCHA v3 site key is configured.
        if (recaptchaSiteKey) {
          try {
            const appCheckMod = await import('firebase/app-check');
            appCheckMod.initializeAppCheck(app, {
              provider: new appCheckMod.ReCaptchaV3Provider(recaptchaSiteKey),
              isTokenAutoRefreshEnabled: true,
            });
          } catch {
            // App Check is best-effort; a failure must not block authentication.
          }
        }

        return authMod.getAuth(app);
      })();
    }
    return this.authPromise;
  }

  private static toUser(u: import('firebase/auth').User | null): AuthUser | null {
    if (!u) return null;
    return {
      uid: u.uid,
      email: u.email,
      displayName: u.displayName,
      photoURL: u.photoURL,
      emailVerified: u.emailVerified,
    };
  }

  onAuthStateChanged(cb: (user: AuthUser | null) => void): () => void {
    let unsub = () => {};
    let cancelled = false;
    this.auth().then(async (auth) => {
      const authMod: FBAuth = await import('firebase/auth');
      if (cancelled) return;
      unsub = authMod.onAuthStateChanged(auth, (u) => cb(FirebaseAuthService.toUser(u)));
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }

  async register({ fullName, email, password }: RegisterInput): Promise<AuthUser> {
    const authMod: FBAuth = await import('firebase/auth');
    const auth = await this.auth();
    const cred = await authMod.createUserWithEmailAndPassword(auth, email, password);
    await authMod.updateProfile(cred.user, { displayName: fullName });
    await authMod.sendEmailVerification(cred.user);
    return FirebaseAuthService.toUser(cred.user)!;
  }

  async login(email: string, password: string): Promise<AuthUser> {
    const authMod: FBAuth = await import('firebase/auth');
    const auth = await this.auth();
    const cred = await authMod.signInWithEmailAndPassword(auth, email, password);
    return FirebaseAuthService.toUser(cred.user)!;
  }

  async logout(): Promise<void> {
    const authMod: FBAuth = await import('firebase/auth');
    await authMod.signOut(await this.auth());
  }

  async sendVerificationEmail(): Promise<void> {
    const authMod: FBAuth = await import('firebase/auth');
    const auth = await this.auth();
    if (!auth.currentUser) return;
    await authMod.sendEmailVerification(auth.currentUser);
  }

  async sendPasswordReset(email: string): Promise<void> {
    const authMod: FBAuth = await import('firebase/auth');
    await authMod.sendPasswordResetEmail(await this.auth(), email);
  }

  async updateDisplayName(name: string): Promise<void> {
    const authMod: FBAuth = await import('firebase/auth');
    const auth = await this.auth();
    if (!auth.currentUser) return;
    await authMod.updateProfile(auth.currentUser, { displayName: name });
  }

  async updatePhotoURL(url: string): Promise<void> {
    const authMod: FBAuth = await import('firebase/auth');
    const auth = await this.auth();
    if (!auth.currentUser) return;
    await authMod.updateProfile(auth.currentUser, { photoURL: url });
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const authMod: FBAuth = await import('firebase/auth');
    const auth = await this.auth();
    const user = auth.currentUser;
    if (!user?.email) return;
    const cred = authMod.EmailAuthProvider.credential(user.email, currentPassword);
    await authMod.reauthenticateWithCredential(user, cred);
    await authMod.updatePassword(user, newPassword);
  }

  async deleteAccount(): Promise<void> {
    const authMod: FBAuth = await import('firebase/auth');
    const auth = await this.auth();
    if (!auth.currentUser) return;
    await authMod.deleteUser(auth.currentUser);
  }

  async getIdToken(): Promise<string | null> {
    const auth = await this.auth();
    return auth.currentUser ? auth.currentUser.getIdToken() : null;
  }
}
