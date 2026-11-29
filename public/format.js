export function rupiah(value) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(BigInt(value))}`;
}
export function escapeHTML(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ],
  );
}
export function parseAmount(value) {
  const input = String(value).trim();
  if (!/^\d+$/.test(input) && !/^\d{1,3}(?:\.\d{3})+$/.test(input)) {
    throw new Error('Gunakan rupiah utuh, misalnya 10000 atau 10.000.');
  }
  const digits = input.replaceAll('.', '');
  if (!/^\d+$/.test(digits))
    throw new Error('Masukkan nominal rupiah tanpa pecahan.');
  const amount = Number(digits);
  if (!Number.isSafeInteger(amount) || amount < 1000)
    throw new Error('Nominal minimal Rp1.000 dan harus berupa rupiah utuh.');
  return amount;
}
export function dateLabel(value) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}
export function parseWalletId(value) {
  const id = String(value).trim();
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
    throw new Error(
      'ID dompet harus berupa angka yang valid. Salin dari halaman Profil penerima.',
    );
  }
  return id;
}
export function isIncome(entry) {
  return entry.type === 'TOPUP' || entry.type === 'TRANSFER_IN';
}
export function totals(entries) {
  return entries.reduce(
    (result, entry) => {
      result[isIncome(entry) ? 'income' : 'expense'] += BigInt(entry.amount);
      return result;
    },
    { income: 0n, expense: 0n },
  );
}
