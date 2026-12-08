import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';

import {
  account,
  customerConstraints,
  customers,
  debtConstraints,
  debtScheduleItems,
  debts,
  ownerLanguageEnum,
  ownerProfiles,
  paymentConstraints,
  paymentIndexes,
  payments,
  session,
  user,
  verification,
} from './schema';

function columnNames(table: PgTable): string[] {
  return getTableConfig(table).columns.map((column) => column.name);
}

describe('database schema', () => {
  it('declares the supported owner profile languages', () => {
    expect(ownerLanguageEnum.enumValues).toEqual(['en', 'tr', 'ar']);
  });

  it('defines the Better Auth persistence tables', () => {
    expect(getTableConfig(user).name).toBe('user');
    expect(columnNames(user)).toEqual([
      'id',
      'name',
      'email',
      'email_verified',
      'image',
      'created_at',
      'updated_at',
    ]);

    expect(getTableConfig(session).name).toBe('session');
    expect(columnNames(session)).toContain('token');
    expect(columnNames(session)).toContain('user_id');

    expect(getTableConfig(account).name).toBe('account');
    expect(columnNames(account)).toContain('provider_id');
    expect(columnNames(account)).toContain('password');

    expect(getTableConfig(verification).name).toBe('verification');
    expect(columnNames(verification)).toContain('identifier');
    expect(columnNames(verification)).toContain('expires_at');
    expect(
      getTableConfig(verification).indexes.map((index) => index.config.name),
    ).toEqual([
      'verification_identifier_idx',
      'verification_value_idx',
    ]);
  });

  it('defines one owner profile per Better Auth user', () => {
    const ownerProfileConfig = getTableConfig(ownerProfiles);

    expect(ownerProfileConfig.name).toBe('owner_profiles');
    expect(columnNames(ownerProfiles)).toEqual([
      'id',
      'user_id',
      'preferred_language',
      'default_currency',
      'created_at',
      'updated_at',
    ]);
    expect(ownerProfileConfig.foreignKeys).toHaveLength(1);
    expect(
      ownerProfileConfig.columns.find((column) => column.name === 'user_id')?.isUnique,
    ).toBe(true);
  });

  it('defines owner-scoped customers with case-insensitive code uniqueness', () => {
    const customerConfig = getTableConfig(customers);

    expect(customerConfig.name).toBe('customers');
    expect(columnNames(customers)).toEqual([
      'id',
      'owner_profile_id',
      'name',
      'code',
      'phone_number',
      'address',
      'created_at',
      'updated_at',
    ]);
    expect(customerConfig.foreignKeys).toHaveLength(1);
    expect(customerConfig.indexes.map((index) => index.config.name)).toContain(
      customerConstraints.ownerProfileLowerCodeUnique,
    );
  });

  it('defines debts with ordered schedule items', () => {
    const debtConfig = getTableConfig(debts);
    const scheduleConfig = getTableConfig(debtScheduleItems);

    expect(debtConfig.name).toBe('debts');
    expect(columnNames(debts)).toEqual([
      'id',
      'customer_id',
      'description',
      'total_amount',
      'currency',
      'created_at',
      'updated_at',
      'version',
    ]);
    expect(debtConfig.foreignKeys).toHaveLength(1);
    expect(debtConfig.indexes.map((index) => index.config.name)).toContain(
      debtConstraints.customerIdIndex,
    );

    expect(scheduleConfig.name).toBe('debt_schedule_items');
    expect(columnNames(debtScheduleItems)).toEqual([
      'id',
      'debt_id',
      'position',
      'amount',
      'due_date',
      'created_at',
      'updated_at',
    ]);
    expect(scheduleConfig.foreignKeys).toHaveLength(1);
    expect(scheduleConfig.indexes.map((index) => index.config.name)).toContain(
      debtConstraints.scheduleDueDateIndex,
    );
    expect(
      scheduleConfig.uniqueConstraints.map((constraint) => constraint.name),
    ).toContain(debtConstraints.debtPositionUnique);
  });

  it('defines durable payments with stable database names', () => {
    const paymentConfig = getTableConfig(payments);

    expect(paymentConfig.name).toBe('payments');
    expect(columnNames(payments)).toEqual([
      'id',
      'schedule_item_id',
      'amount',
      'payment_date',
      'note',
      'idempotency_key',
      'request_fingerprint',
      'created_at',
      'updated_at',
    ]);
    expect(paymentConfig.foreignKeys).toHaveLength(1);
    expect(paymentConfig.indexes.map((index) => index.config.name)).toContain(
      paymentIndexes.scheduleItemHistory,
    );
    expect(
      paymentConfig.uniqueConstraints.map((constraint) => constraint.name),
    ).toContain(paymentConstraints.idempotencyKeyUnique);
  });
});
