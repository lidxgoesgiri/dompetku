import { describe, expect, it } from 'vitest';
import {
  rupiah,
  parseAmount,
  parseWalletId,
  escapeHTML,
  totals,
} from '../../public/format.js';
describe('wallet display and amount input', () => {
  it('formats database BIGINT amounts without rounding', () => {
    expect(rupiah('9223372036854775807')).toBe('Rp 9.223.372.036.854.775.807');
    expect(rupiah('0')).toBe('Rp 0');
  });
  it('accepts whole rupiah with valid Indonesian thousands grouping', () => {
    expect(parseAmount('1.000')).toBe(1000);
    expect(parseAmount(' 10000 ')).toBe(10000);
    for (const input of [
      '999',
      '-1000',
      '1000.5',
      '1,000',
      '1e5',
      '9007199254740992',
      '1.00.000',
      '',
    ]) {
      expect(() => parseAmount(input)).toThrow();
    }
  });
  it('escapes account names and user-entered labels before HTML rendering', () => {
    expect(escapeHTML('<img src=x onerror="alert(1)"> & \'')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;',
    );
  });
  it('accepts numeric wallet IDs according to the API BIGINT contract', () => {
    expect(parseWalletId(' 1024 ')).toBe('1024');
    expect(parseWalletId('9223372036854775807')).toBe('9223372036854775807');
    for (const id of [
      '0',
      '01',
      '-1',
      '1.000',
      '9223372036854775808',
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    ]) {
      expect(() => parseWalletId(id)).toThrow();
    }
  });
  it('aggregates ledger income and expenses precisely', () => {
    expect(
      totals([
        { type: 'TOPUP', amount: '9007199254740993' },
        { type: 'TRANSFER_IN', amount: '1000' },
        { type: 'TRANSFER_OUT', amount: '2000' },
      ]),
    ).toEqual({ income: 9007199254741993n, expense: 2000n });
  });
});
