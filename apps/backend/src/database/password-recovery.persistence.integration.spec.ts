import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  createIntegrationDatabase,
  type IntegrationDatabase,
} from '../test-support/integration-test-support';

describe('PostgreSQL password recovery persistence', () => {
  let postgres: IntegrationDatabase | undefined;

  beforeEach(async () => {
    postgres = createIntegrationDatabase();
    await postgres.reset();
  });

  afterEach(async () => {
    await postgres?.reset();
  });

  it('replaces earlier reset links for the same owner only', async () => {
    await insertUser('recovery_owner_one');
    await insertUser('recovery_owner_two');
    await insertVerification('old_reset', 'reset-password:old', 'recovery_owner_one');
    await insertVerification('other_reset', 'reset-password:other', 'recovery_owner_two');
    await insertVerification('unrelated', 'email-verification:one', 'recovery_owner_one');

    await insertVerification('new_reset', 'reset-password:new', 'recovery_owner_one');

    const rows = await postgres!.query<{ id: string }>(
      'SELECT "id" FROM "verification" ORDER BY "id"',
    );
    expect(rows.map((row) => row.id)).toEqual(['new_reset', 'other_reset', 'unrelated']);
  });

  it('keeps only one reset link after concurrent requests for one owner', async () => {
    await insertUser('concurrent_recovery_owner');

    await Promise.all([
      insertVerification('concurrent_reset_a', 'reset-password:a', 'concurrent_recovery_owner'),
      insertVerification('concurrent_reset_b', 'reset-password:b', 'concurrent_recovery_owner'),
    ]);

    const rows = await postgres!.query<{ id: string }>(
      `SELECT "id" FROM "verification"
       WHERE "identifier" LIKE 'reset-password:%'
         AND "value" = 'concurrent_recovery_owner'`,
    );
    expect(rows).toHaveLength(1);
  });

  it('removes outstanding reset links when the credential password changes', async () => {
    await insertUser('password_changed_owner');
    await postgres!.query(
      `INSERT INTO "account" (
        "id", "account_id", "provider_id", "user_id", "password", "created_at", "updated_at"
      ) VALUES ($1, $2, 'credential', $2, 'old-hash', now(), now())`,
      ['credential_account', 'password_changed_owner'],
    );
    await insertVerification(
      'pending_reset',
      'reset-password:pending',
      'password_changed_owner',
    );

    await postgres!.query(
      `UPDATE "account" SET "password" = 'new-hash' WHERE "id" = 'credential_account'`,
    );

    const rows = await postgres!.query<{ id: string }>(
      'SELECT "id" FROM "verification" WHERE "value" = $1',
      ['password_changed_owner'],
    );
    expect(rows).toEqual([]);
  });

  async function insertUser(id: string): Promise<void> {
    await postgres!.query(
      `INSERT INTO "user" ("id", "name", "email", "email_verified", "created_at", "updated_at")
       VALUES ($1, 'Owner', $2, false, now(), now())`,
      [id, `${id}@example.com`],
    );
  }

  async function insertVerification(
    id: string,
    identifier: string,
    ownerId: string,
  ): Promise<void> {
    await postgres!.query(
      `INSERT INTO "verification" (
        "id", "identifier", "value", "expires_at", "created_at", "updated_at"
      ) VALUES ($1, $2, $3, now() + interval '1 hour', now(), now())`,
      [id, identifier, ownerId],
    );
  }
});
