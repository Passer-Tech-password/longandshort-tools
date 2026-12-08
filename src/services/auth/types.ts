/** Authentication abstraction shared by the Firebase and demo implementations. */

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthService {
  /** Which backend is active — surfaced in the UI so demo mode is never mistaken for production. */
  readonly mode: 'firebase' | 'demo';
  onAuthStateChanged(cb: (user: AuthUser | null) => void): () => void;
  register(input: RegisterInput): Promise<AuthUser>;
  login(email: string, password: string): Promise<AuthUser>;
  logout(): Promise<void>;
  sendVerificationEmail(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  updateDisplayName(name: string): Promise<void>;
  updatePhotoURL(url: string): Promise<void>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  deleteAccount(): Promise<void>;
  getIdToken(): Promise<string | null>;
}

export class AuthError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

/** Map provider error codes into human-readable messages. */
export function describeAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'That email address does not look valid.',
    'auth/user-disabled': 'This account has been disabled. Contact support.',
    'auth/user-not-found': 'No account found for that email address.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/email-already-in-use': 'An account already exists with that email address.',
    'auth/weak-password': 'Please choose a stronger password (at least 8 characters).',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/requires-recent-login': 'Please sign in again before making this change.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
  };
  if (code && map[code]) return map[code];
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}
