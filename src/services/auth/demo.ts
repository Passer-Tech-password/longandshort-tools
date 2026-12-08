import { AuthError, type AuthService, type AuthUser, type RegisterInput } from './types';

/**
 * DEMO authentication.
 *
 * Used ONLY when Firebase credentials are not configured, so the interface is
 * usable and testable. It stores accounts in localStorage and clearly labels
 * itself as demo mode. It is never presented as a production auth backend and
 * performs no server-side verification.
 */

const USERS_KEY = 'lst.demo.users';
const SESSION_KEY = 'lst.demo.session';

interface StoredUser {
  uid: string;
  email: string;
  password: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
}

function readUsers(): StoredUser[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as StoredUser[];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function toAuthUser(u: StoredUser): AuthUser {
  return { uid: u.uid, email: u.email, displayName: u.displayName, photoURL: u.photoURL, emailVerified: u.emailVerified };
}

export class DemoAuthService implements AuthService {
  readonly mode = 'demo' as const;
  private listeners = new Set<(u: AuthUser | null) => void>();

  private current(): StoredUser | null {
    if (typeof window === 'undefined') return null;
    const uid = localStorage.getItem(SESSION_KEY);
    if (!uid) return null;
    return readUsers().find((u) => u.uid === uid) ?? null;
  }

  private emit() {
    const user = this.current();
    this.listeners.forEach((cb) => cb(user ? toAuthUser(user) : null));
  }

  onAuthStateChanged(cb: (user: AuthUser | null) => void): () => void {
    this.listeners.add(cb);
    cb(this.current() ? toAuthUser(this.current()!) : null);
    return () => this.listeners.delete(cb);
  }

  async register({ fullName, email, password }: RegisterInput): Promise<AuthUser> {
    const users = readUsers();
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new AuthError('auth/email-already-in-use', 'An account already exists with that email address.');
    }
    const user: StoredUser = {
      uid: `demo_${Math.random().toString(36).slice(2, 12)}`,
      email,
      password,
      displayName: fullName,
      photoURL: null,
      emailVerified: false,
    };
    users.push(user);
    writeUsers(users);
    localStorage.setItem(SESSION_KEY, user.uid);
    this.emit();
    return toAuthUser(user);
  }

  async login(email: string, password: string): Promise<AuthUser> {
    const user = readUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.password !== password) {
      throw new AuthError('auth/invalid-credential', 'Incorrect email or password.');
    }
    localStorage.setItem(SESSION_KEY, user.uid);
    this.emit();
    return toAuthUser(user);
  }

  async logout(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
    this.emit();
  }

  async sendVerificationEmail(): Promise<void> {
    const user = this.current();
    if (!user) throw new AuthError('auth/user-not-found', 'You must be signed in.');
    // Demo mode "verifies" immediately so protected flows can be exercised.
    const users = readUsers();
    const idx = users.findIndex((u) => u.uid === user.uid);
    users[idx].emailVerified = true;
    writeUsers(users);
    this.emit();
  }

  async sendPasswordReset(email: string): Promise<void> {
    if (!readUsers().some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new AuthError('auth/user-not-found', 'No account found for that email address.');
    }
    // No email is sent in demo mode.
  }

  async updateDisplayName(name: string): Promise<void> {
    this.update({ displayName: name });
  }

  async updatePhotoURL(url: string): Promise<void> {
    this.update({ photoURL: url });
  }

  private update(patch: Partial<StoredUser>) {
    const user = this.current();
    if (!user) throw new AuthError('auth/user-not-found', 'You must be signed in.');
    const users = readUsers();
    const idx = users.findIndex((u) => u.uid === user.uid);
    users[idx] = { ...users[idx], ...patch };
    writeUsers(users);
    this.emit();
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const user = this.current();
    if (!user || user.password !== currentPassword) {
      throw new AuthError('auth/wrong-password', 'Your current password is incorrect.');
    }
    this.update({ password: newPassword });
  }

  async deleteAccount(): Promise<void> {
    const user = this.current();
    if (!user) return;
    writeUsers(readUsers().filter((u) => u.uid !== user.uid));
    localStorage.removeItem(SESSION_KEY);
    this.emit();
  }

  async getIdToken(): Promise<string | null> {
    return this.current() ? `demo-token:${this.current()!.uid}` : null;
  }
}
