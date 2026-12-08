import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * Server-side administrator authorisation.
 *
 * The role check is the only thing standing between an ordinary user and the
 * admin API, so these tests pin the deny-by-default behaviour: with no backend
 * nothing is granted, configured bootstrap UIDs become Super Admin, and every
 * other user resolves to the plain `user` role.
 */

describe('admin authorisation', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('reports administration as unconfigured instead of granting access', async () => {
    // Force the credential-free state even if the host machine has env vars set.
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT_JSON', '');
    vi.stubEnv('FIREBASE_ADMIN_PROJECT_ID', '');
    vi.stubEnv('FIREBASE_ADMIN_CLIENT_EMAIL', '');
    vi.stubEnv('FIREBASE_ADMIN_PRIVATE_KEY', '');
    vi.resetModules();

    const { requireAdmin, isAdminBackendConfigured } = await import('@/services/admin');
    expect(isAdminBackendConfigured()).toBe(false);

    const guard = await requireAdmin(new Request('https://app.test/api/admin/me'));
    if (guard.ok) throw new Error('Administration must not be granted without a backend.');
    expect(guard.status).toBe(503);
    expect(guard.configured).toBe(false);
  });

  it('treats a configured bootstrap uid as Super Admin', async () => {
    vi.stubEnv('ADMIN_BOOTSTRAP_UIDS', 'uid-boot-1, uid-boot-2');
    vi.resetModules();

    const { isBootstrapUid, getRoleForUid, isAdminUid } = await import('@/services/admin');
    expect(isBootstrapUid('uid-boot-1')).toBe(true);
    expect(isBootstrapUid('uid-boot-2')).toBe(true);
    expect(isBootstrapUid('uid-other')).toBe(false);

    expect(await getRoleForUid('uid-boot-1')).toBe('super_admin');
    expect(await isAdminUid('uid-boot-1')).toBe(true);
  });

  it('denies administrator access to every other user', async () => {
    vi.stubEnv('ADMIN_BOOTSTRAP_UIDS', 'uid-boot-1');
    vi.resetModules();

    const { getRoleForUid, isAdminUid } = await import('@/services/admin');
    expect(await getRoleForUid('ordinary-user')).toBe('user');
    expect(await isAdminUid('ordinary-user')).toBe(false);
  });

  it('cannot persist a role change without a configured backend', async () => {
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT_JSON', '');
    vi.stubEnv('FIREBASE_ADMIN_PROJECT_ID', '');
    vi.resetModules();

    const { setUserRole } = await import('@/services/admin');
    expect(await setUserRole('uid-x', 'super_admin')).toBe(false);
  });
});
