const messages = {
  INVALID_CREDENTIALS: 'Email atau password belum cocok. Silakan coba lagi.',
  EMAIL_TAKEN: 'Email ini sudah terdaftar. Silakan masuk ke akunmu.',
  INVALID_INPUT: 'Periksa kembali data yang kamu masukkan.',
  INVALID_AMOUNT: 'Nominal minimal Rp1.000 dalam rupiah utuh.',
  INVALID_RECIPIENT: 'Kamu tidak dapat mengirim ke dompet sendiri.',
  WALLET_NOT_FOUND: 'Dompet tujuan tidak ditemukan. Periksa ID penerima.',
  INSUFFICIENT_BALANCE: 'Saldo belum cukup untuk transfer ini.',
  DAILY_LIMIT_EXCEEDED: 'Batas transfer Rp2.000.000 per hari sudah tercapai.',
  IDEMPOTENCY_CONFLICT:
    'Aksi ini memiliki detail berbeda. Periksa riwayat sebelum mencoba aksi baru.',
  BALANCE_LIMIT: 'Nominal melewati batas saldo yang didukung.',
  TOO_MANY_REQUESTS:
    'Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba lagi.',
  UNAUTHORIZED: 'Sesi berakhir. Masuk kembali untuk melanjutkan.',
  INTERNAL_SERVER_ERROR: 'Ada gangguan di server. Silakan coba lagi.',
};
export async function api(path, { token, method = 'GET', body, key } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    if (key) headers['Idempotency-Key'] = key;
    const response = await fetch(path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      const error = new Error(
        messages[result.error?.code] ||
          'Permintaan belum berhasil. Silakan coba kembali.',
      );
      error.code = result.error?.code;
      error.status = response.status;
      throw error;
    }
    return result.data;
  } catch (error) {
    if (error.status) throw error;
    const network = new Error(
      'Koneksi terputus. Coba lagi dengan aksi yang sama agar transaksi tidak terduplikasi.',
    );
    network.network = true;
    throw network;
  } finally {
    clearTimeout(timeout);
  }
}
