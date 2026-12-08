import { isFirebaseConfigured } from '@/lib/config';
import { DemoAuthService } from './demo';
import { FirebaseAuthService } from './firebase';
import type { AuthService } from './types';

export * from './types';

/**
 * Auth provider selection. Falls back to a clearly-labelled demo implementation
 * when Firebase credentials are absent so the product remains testable.
 */
export function createAuthService(): AuthService {
  return isFirebaseConfigured ? new FirebaseAuthService() : new DemoAuthService();
}
