/**
 * Firestore security-rules tests.
 *
 * Runs against the Firestore emulator via @firebase/rules-unit-testing. These
 * tests prove the two properties that must never regress: a user can only touch
 * their own data, and every financial/role record is backend-only.
 *
 * Run with:  npm run test:rules
 * (starts the Firestore emulator, loads firestore.rules and executes this file)
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-lst-rules';

const OWNER = 'user-owner';
const OTHER = 'user-other';
const ADMIN = 'user-admin';
const SUPER = 'user-super';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8'),
    },
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  // Seed baseline data with rules bypassed, exactly as the backend would.
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', OWNER), { uid: OWNER, fullName: 'Owner', role: 'user' });
    await setDoc(doc(db, 'users', OTHER), { uid: OTHER, fullName: 'Other', role: 'user' });
    await setDoc(doc(db, 'users', ADMIN), { uid: ADMIN, role: 'admin' });
    await setDoc(doc(db, 'users', SUPER), { uid: SUPER, role: 'super_admin' });
    await setDoc(doc(db, 'users', OWNER, 'notifications', 'n1'), { read: false, title: 'Price alert' });
    await setDoc(doc(db, 'subscriptions', OWNER), { status: 'active', expiresAt: 4_000_000_000_000 });
    await setDoc(doc(db, 'payments', 'ref-1'), { userId: OWNER, amountMinor: 500_000 });
    await setDoc(doc(db, 'subscription_plans', 'monthly'), { name: 'Monthly', amountMinor: 500_000 });
    await setDoc(doc(db, 'audit_logs', 'log-1'), { action: 'role.changed' });
  });
});

const asUser = (uid: string) => testEnv.authenticatedContext(uid).firestore();
const anonymous = () => testEnv.unauthenticatedContext().firestore();

// ── users/{userId} ───────────────────────────────────────────────────────────
describe('users/{userId}', () => {
  it('lets a user read their own profile', async () => {
    await assertSucceeds(getDoc(doc(asUser(OWNER), 'users', OWNER)));
  });

  it('denies reading someone else’s profile', async () => {
    await assertFails(getDoc(doc(asUser(OTHER), 'users', OWNER)));
  });

  it('denies unauthenticated reads', async () => {
    await assertFails(getDoc(doc(anonymous(), 'users', OWNER)));
  });

  it('lets an admin read any profile', async () => {
    await assertSucceeds(getDoc(doc(asUser(ADMIN), 'users', OWNER)));
  });

  it('lets a user create their own profile without a role', async () => {
    await assertSucceeds(setDoc(doc(asUser('user-new'), 'users', 'user-new'), { uid: 'user-new', fullName: 'New' }));
  });

  it('denies self-assigning a role at creation', async () => {
    await assertFails(
      setDoc(doc(asUser('user-new'), 'users', 'user-new'), { uid: 'user-new', role: 'super_admin' })
    );
  });

  it('denies creating a profile for a different uid', async () => {
    await assertFails(setDoc(doc(asUser(OWNER), 'users', 'someone-else'), { uid: 'someone-else' }));
  });

  it('lets a user edit their own profile when the role is unchanged', async () => {
    await assertSucceeds(updateDoc(doc(asUser(OWNER), 'users', OWNER), { fullName: 'Renamed' }));
  });

  it('denies a user changing their own role', async () => {
    await assertFails(updateDoc(doc(asUser(OWNER), 'users', OWNER), { role: 'admin' }));
  });

  it('denies a normal admin changing a role', async () => {
    await assertFails(updateDoc(doc(asUser(ADMIN), 'users', OWNER), { role: 'admin' }));
  });

  it('lets a super admin change a role', async () => {
    await assertSucceeds(updateDoc(doc(asUser(SUPER), 'users', OWNER), { role: 'admin' }));
  });

  it('lets a user delete their own profile but not someone else’s', async () => {
    await assertFails(deleteDoc(doc(asUser(OWNER), 'users', OTHER)));
    await assertSucceeds(deleteDoc(doc(asUser(OWNER), 'users', OWNER)));
  });
});

// ── owner-only subcollections ────────────────────────────────────────────────
describe('journal_trades and alerts are owner-only', () => {
  it('lets the owner create, read, update and delete a journal trade', async () => {
    const db = asUser(OWNER);
    const ref = doc(db, 'users', OWNER, 'journal_trades', 't1');
    await assertSucceeds(setDoc(ref, { symbol: 'EURUSD', pnl: 100 }));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(updateDoc(ref, { pnl: 120 }));
    await assertSucceeds(deleteDoc(ref));
  });

  it('denies another user reading or writing the owner’s journal', async () => {
    await assertFails(setDoc(doc(asUser(OTHER), 'users', OWNER, 'journal_trades', 't2'), { pnl: 1 }));
    await assertFails(getDoc(doc(asUser(OTHER), 'users', OWNER, 'journal_trades', 't2')));
  });

  it('lets the owner manage alerts and denies everyone else', async () => {
    const ref = doc(asUser(OWNER), 'users', OWNER, 'alerts', 'a1');
    await assertSucceeds(setDoc(ref, { symbol: 'BTCUSDT', target: 60000, active: true }));
    await assertFails(getDoc(doc(asUser(OTHER), 'users', OWNER, 'alerts', 'a1')));
  });
});

// ── notifications ────────────────────────────────────────────────────────────
describe('notifications', () => {
  it('lets the owner read and mark a notification read', async () => {
    const ref = doc(asUser(OWNER), 'users', OWNER, 'notifications', 'n1');
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(updateDoc(ref, { read: true }));
  });

  it('denies updating any field other than read', async () => {
    await assertFails(updateDoc(doc(asUser(OWNER), 'users', OWNER, 'notifications', 'n1'), { title: 'hacked' }));
  });

  it('denies client-side creation (backend only)', async () => {
    await assertFails(
      setDoc(doc(asUser(OWNER), 'users', OWNER, 'notifications', 'forged'), { read: false, title: 'x' })
    );
    await assertFails(setDoc(doc(collection(asUser(OWNER), 'users', OWNER, 'notifications')), { title: 'x' }));
  });

  it('denies another user reading the owner’s notifications', async () => {
    await assertFails(getDoc(doc(asUser(OTHER), 'users', OWNER, 'notifications', 'n1')));
  });
});

// ── backend-authoritative collections ────────────────────────────────────────
describe('subscriptions, payments, plans and audit logs are backend-authoritative', () => {
  it('lets the owner read their subscription but never write it', async () => {
    await assertSucceeds(getDoc(doc(asUser(OWNER), 'subscriptions', OWNER)));
    await assertFails(setDoc(doc(asUser(OWNER), 'subscriptions', OWNER), { status: 'active', expiresAt: 9e15 }));
  });

  it('denies reading someone else’s subscription', async () => {
    await assertFails(getDoc(doc(asUser(OTHER), 'subscriptions', OWNER)));
  });

  it('lets an admin read any subscription', async () => {
    await assertSucceeds(getDoc(doc(asUser(ADMIN), 'subscriptions', OWNER)));
  });

  it('lets a payer read their payment record but never write it', async () => {
    await assertSucceeds(getDoc(doc(asUser(OWNER), 'payments', 'ref-1')));
    await assertFails(setDoc(doc(asUser(OWNER), 'payments', 'ref-2'), { userId: OWNER, amountMinor: 1 }));
  });

  it('denies reading a payment that belongs to someone else', async () => {
    await assertFails(getDoc(doc(asUser(OTHER), 'payments', 'ref-1')));
  });

  it('lets any signed-in user read the plan catalogue but never write it', async () => {
    await assertSucceeds(getDoc(doc(asUser(OWNER), 'subscription_plans', 'monthly')));
    await assertFails(setDoc(doc(asUser(OWNER), 'subscription_plans', 'monthly'), { amountMinor: 1 }));
    await assertFails(getDoc(doc(anonymous(), 'subscription_plans', 'monthly')));
  });

  it('lets an admin read audit logs and denies non-admins', async () => {
    await assertSucceeds(getDoc(doc(asUser(ADMIN), 'audit_logs', 'log-1')));
    await assertFails(getDoc(doc(asUser(OWNER), 'audit_logs', 'log-1')));
    await assertFails(setDoc(doc(asUser(ADMIN), 'audit_logs', 'log-2'), { action: 'forged' }));
  });
});

// ── default deny ─────────────────────────────────────────────────────────────
describe('default deny', () => {
  it('denies access to collections with no matching rule', async () => {
    await assertFails(getDoc(doc(asUser(OWNER), 'secrets', 'x')));
    await assertFails(setDoc(doc(asUser(OWNER), 'secrets', 'x'), { a: 1 }));
  });
});
