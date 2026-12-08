import { isFirebaseConfigured } from '@/lib/config';
import { DemoUserDataBackend } from './demo';
import { FirebaseUserDataBackend } from './firebase';
import type { UserDataBackend } from './types';

export * from './types';

/**
 * Selects the user-data backend: Firestore when Firebase is configured, a
 * clearly-labelled localStorage demo backend otherwise.
 */
export function createUserDataBackend(): UserDataBackend {
  return isFirebaseConfigured ? new FirebaseUserDataBackend() : new DemoUserDataBackend();
}
