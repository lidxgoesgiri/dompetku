import { icon, installIcons, mountIcons } from './icons.js';
import {
  rupiah,
  escapeHTML as esc,
  parseAmount,
  parseWalletId,
  dateLabel,
  isIncome,
  totals,
} from './format.js';
import { api } from './api.js';
import { demoEntries, demoGoals } from './demo.js';

const $ = (selector, root = document) => root.querySelector(selector);
const state = {
  preview: true,
  token: null,
  account: { name: 'Budi Santoso', email: '' },
  balance: '14850000',
  walletId: '',
  entries: structuredClone(demoEntries),
  goals: structuredClone(demoGoals),
  hidden: false,
  filter: 'all',
  query: '',
  expanded: false,
  pagination: {},
  loading: false,
  error: '',
  view: 'beranda',
};
const dialog = $('#app-dialog');
let dialogBusy = false;
let toastTimer;
let pendingPayment = null;
let dialogOpener = null;

function toast(message) {
  clearTimeout(toastTimer);
  $('#toast-region').textContent = message;
  toastTimer = setTimeout(() => {
    $('#toast-region').textContent = '';
  }, 5500);
}
function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
function setHeader() {
  $('#greeting-name').textContent = state.account.name.split(' ')[0];
  $('#avatar-button').textContent = initials(state.account.name);
  $('#session-button').innerHTML =
    `${state.preview ? 'Mode preview' : 'Akun aktif'} ${icon('chevron-down')}`;
  $('#login-shortcut').innerHTML = state.preview
    ? `${icon('log-in')} Masuk ke dompetmu ${icon('arrow-up-right')}`
    : `${icon('refresh')} Perbarui saldo`;
}
function balanceCard(concept = false) {
  const amount = state.loading
    ? 'Memuat…'
    : state.error
      ? '—'
      : state.hidden
        ? '••••••••'
        : rupiah(state.balance).replace(
            'Rp ',
            '<span class="currency">Rp</span> ',
          );
  return `<div class="card-stack"><section class="balance-card" aria-label="${concept ? 'Konsep kartu virtual' : 'Ringkasan saldo'}">
    <div class="card-orbit"></div>
    <div class="balance-top"><div class="balance-label">${concept ? 'Kartu virtual' : 'Total Saldo'}<button class="balance-eye" data-action="privacy" aria-label="${state.hidden ? 'Tampilkan' : 'Sembunyikan'} saldo" aria-pressed="${state.hidden}">${icon(state.hidden ? 'eye-off' : 'eye')}</button></div><span class="card-type">${icon('sparkles')} ${state.preview ? 'Preview' : 'Dompet virtual'}</span></div>
    <p class="balance-amount" aria-live="polite">${amount}</p>
    <p class="balance-status">${icon('shield-check')} ${concept ? 'Konsep tampilan · belum diterbitkan' : state.preview ? 'Data contoh, bukan saldo akun' : 'Saldo virtual · rupiah Indonesia'}</p>
    <div class="balance-bottom"><span class="card-owner">${esc(state.account.name)}</span><span class="card-brand">${icon('contactless')} dompetku.</span></div>
  </section></div>`;
}
function quickActions() {
  return `<div class="quick-actions" aria-label="Aksi dompet">${[
    ['topup', 'plus', 'Isi Saldo'],
    ['transfer', 'arrow-up-right', 'Transfer'],
    ['qris', 'scan', 'Scan QRIS'],
    ['bills', 'receipt', 'Tagihan'],
  ]
    .map(
      ([action, glyph, label]) =>
        `<button class="quick-action" data-action="${action}"><span class="action-circle">${icon(glyph)}</span><span>${label}</span></button>`,
    )
    .join('')}</div>`;
}
function cashChart() {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.now() - (6 - index) * 86400000);
    const key = date.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const entries = state.entries.filter(
      (entry) =>
        new Date(entry.createdAt).toLocaleDateString('en-CA', {
          timeZone: 'Asia/Jakarta',
        }) === key,
    );
    return { date, ...totals(entries) };
  });
  const max = days.reduce(
    (value, day) =>
      [day.income, day.expense].reduce((a, b) => (a > b ? a : b), value),
    1n,
  );
  return `<div class="cash-chart" role="img" aria-label="Grafik arus kas tujuh hari terakhir. Nilai lengkap tersedia di daftar transaksi.">${days
    .map((day) => {
      const incoming = Number((day.income * 100n) / max);
      const outgoing = Number((day.expense * 100n) / max);
      return `<div class="chart-column"><div class="bar-pair"><div class="bar" style="height:${incoming}%"></div><div class="bar out" style="height:${outgoing}%"></div></div><span class="chart-label">${new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }).format(day.date)}</span></div>`;
    })
    .join('')}</div>`;
}
function overview() {
  const summary = totals(state.entries);
  return `<section class="overview-card" aria-labelledby="cashflow-title"><div class="section-heading"><h2 id="cashflow-title">Arus kas kamu</h2><span class="period-pill">${state.preview ? 'Bulan ini' : 'Transaksi dimuat'}</span></div>
    <div class="overview-totals"><div><p class="overview-label">${icon('arrow-down-left', 'income')} Pemasukan</p><p class="overview-value">${state.loading ? '—' : rupiah(summary.income)}</p></div><div><p class="overview-label">${icon('arrow-up-right', 'expense')} Pengeluaran</p><p class="overview-value">${state.loading ? '—' : rupiah(summary.expense)}</p></div></div>
    ${cashChart()}<div class="overview-footer"><span>7 hari terakhir${state.preview ? ' · contoh' : ''}</span><div class="chart-legend"><span class="legend-item"><i class="legend-dot"></i>Masuk</span><span class="legend-item"><i class="legend-dot coral"></i>Keluar</span></div></div></section>`;
}
function pockets() {
  return `<section class="pockets-section" aria-labelledby="pockets-title"><div class="section-heading"><div><h2 id="pockets-title">Kantong Saya</h2><p class="section-description">${state.preview ? 'Sedikit demi sedikit, jadi sesuatu yang berarti.' : 'Rencana pribadi, tidak memisahkan saldo dompet.'}</p></div><button class="text-button" data-action="add-goal">${icon('plus')} Buat kantong</button></div>
    ${
      state.goals.length
        ? `<div class="pocket-grid">${state.goals
            .map((goal) => {
              const progress = Math.min(
                100,
                Number((BigInt(goal.current) * 100n) / BigInt(goal.target)),
              );
              return `<button class="pocket-card ${goal.color}" data-action="edit-goal" data-id="${esc(goal.id)}" aria-label="Atur kantong ${esc(goal.name)}"><div class="pocket-top"><span class="category-icon ${goal.color}">${icon(goal.icon)}</span>${icon('arrow-up-right')}</div><p class="pocket-name">${esc(goal.name)}</p><p class="pocket-value">${rupiah(goal.current)}</p><div class="progress-track" role="progressbar" aria-label="Target ${esc(goal.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><div class="progress-fill" style="width:${progress}%"></div></div><div class="pocket-bottom"><span>dari ${rupiah(goal.target)}</span><strong>${progress}%</strong></div></button>`;
            })
            .join('')}</div>`
        : '<p class="empty-state muted">Belum ada rencana. Mulai dengan membuat kantong pertamamu.</p>'
    }</section>`;
}
function entryMeta(entry) {
  return {
    ...entry,
    title:
      entry.title ||
      {
        TOPUP: 'Isi saldo',
        TRANSFER_IN: 'Transfer masuk',
        TRANSFER_OUT: 'Transfer keluar',
      }[entry.type] ||
      'Transaksi',
    detail:
      entry.detail ||
      (entry.type === 'TOPUP' ? 'Top-up virtual' : 'Transfer antar dompet'),
    icon:
      entry.icon || (isIncome(entry) ? 'arrow-down-left' : 'arrow-up-right'),
    color: entry.color || (isIncome(entry) ? 'mint' : 'lavender'),
  };
}
function transactionRows() {
  if (state.loading)
    return Array.from(
      { length: 3 },
      () =>
        '<li class="skeleton-row" aria-hidden="true"><div class="skeleton"></div><div><div class="skeleton"></div><div class="skeleton"></div></div></li>',
    ).join('');
  if (state.error)
    return `<li class="empty-state"><span class="category-icon sand">${icon('refresh')}</span><h3>Data belum dapat dimuat</h3><p>${esc(state.error)}</p><button class="secondary-button" data-action="refresh">Coba lagi</button></li>`;
  const entries = filteredEntries();
  if (!entries.length)
    return `<li class="empty-state"><span class="category-icon">${icon(state.entries.length ? 'search' : 'receipt')}</span><h3>${state.entries.length ? 'Transaksi tidak ditemukan' : 'Cerita dompetmu dimulai di sini'}</h3><p>${state.entries.length ? 'Coba kata kunci atau filter yang berbeda.' : 'Isi saldo pertamamu, lalu kirim saldo virtual ke teman.'}</p>${!state.entries.length ? '<button class="secondary-button" data-action="topup">Isi saldo pertama</button>' : ''}</li>`;
  return entries
    .slice(0, state.expanded ? entries.length : 5)
    .map(entryMeta)
    .map(
      (entry) =>
        `<li><button class="transaction-row" data-action="transaction" data-id="${esc(entry.id)}" aria-label="Detail ${esc(entry.title)}, ${isIncome(entry) ? 'masuk' : 'keluar'} ${rupiah(entry.amount)}"><span class="category-icon ${entry.color}">${icon(entry.icon)}</span><span class="transaction-info"><span class="transaction-title">${esc(entry.title)}</span><span class="transaction-detail"><span class="merchant-detail">${esc(entry.detail)}</span><span class="detail-separator merchant-detail"></span><span>${dateLabel(entry.createdAt)}</span></span></span><span class="transaction-date">${esc(entry.detail)}</span><span class="transaction-right"><span class="transaction-amount ${isIncome(entry) ? 'income' : 'expense'}">${isIncome(entry) ? '+' : '−'} ${rupiah(entry.amount)}</span><span class="status-tag">Berhasil</span></span></button></li>`,
    )
    .join('');
}
function filteredEntries() {
  return state.entries.filter((entry) => {
    const meta = entryMeta(entry);
    return (
      (state.filter === 'all' ||
        (state.filter === 'in' ? isIncome(entry) : !isIncome(entry))) &&
      `${meta.title} ${meta.detail} ${entry.amount}`
        .toLocaleLowerCase('id-ID')
        .includes(state.query.toLocaleLowerCase('id-ID'))
    );
  });
}
function transactions() {
  const summary = totals(state.entries);
  return `<section class="transactions-section" aria-labelledby="transactions-title" aria-busy="${state.loading}"><div class="transactions-header"><div class="section-heading"><h2 id="transactions-title">Transaksi Terakhir</h2><button class="text-button" data-action="all-transactions">${state.expanded ? 'Ringkas' : 'Lihat semua'} ${icon('arrow-right')}</button></div>
    <div class="cashflow-pill"><span>${icon('arrow-down-left', 'income')} Masuk <strong>${state.loading ? '—' : rupiah(summary.income)}</strong></span><span class="pill-divider"></span><span>${icon('arrow-up-right', 'expense')} Keluar <strong>${state.loading ? '—' : rupiah(summary.expense)}</strong></span></div>
    <div class="transaction-toolbar"><div class="filter-tabs" aria-label="Filter transaksi">${[
      ['all', 'Semua'],
      ['in', 'Masuk'],
      ['out', 'Keluar'],
    ]
      .map(
        ([value, label]) =>
          `<button class="filter-tab${state.filter === value ? ' active' : ''}" data-action="filter" data-filter="${value}" aria-pressed="${state.filter === value}">${label}</button>`,
      )
      .join(
        '',
      )}</div><label class="search-field">${icon('search')}<span class="sr-only">Cari transaksi</span><input id="transaction-search" type="search" placeholder="Cari transaksi…" value="${esc(state.query)}" autocomplete="off" /></label></div></div>
    <ul class="transaction-list" id="transaction-list">${transactionRows()}</ul><div class="transactions-footer"><span class="secure-note">${icon('shield-check')} ${state.preview ? 'Riwayat contoh untuk preview' : 'Riwayat saldo virtual'}</span><span id="transaction-count">${state.entries.length} transaksi dimuat</span>${state.pagination.hasMore ? '<button class="text-button" data-action="load-more">Muat lainnya</button>' : ''}</div></section>`;
}
function statsView() {
  const summary = totals(state.entries);
  return `<div class="view-intro"><h2>Setiap rupiah, lebih terarah.</h2><p>${state.preview ? 'Gambaran arus kas dari data contoh bulan ini.' : 'Ringkasan dari transaksi yang sudah dimuat. Muat riwayat lainnya untuk memperluas ringkasan.'}</p></div><div class="view-grid">${overview()}<section class="panel"><h3>Selisih arus kas</h3><p>Pemasukan dikurangi pengeluaran dari ${state.entries.length} transaksi.</p><div class="stat-box"><div><p>Saldo arus kas</p><div class="number ${summary.income >= summary.expense ? 'income' : 'expense'}">${rupiah(summary.income - summary.expense)}</div></div>${icon('chart', 'income')}</div><p class="section-description">${state.preview ? 'Angka ini merupakan ilustrasi, bukan laporan keuangan akun.' : 'Ini adalah selisih transaksi yang dimuat, bukan saldo tersedia atau laporan seluruh periode.'}</p></section></div>${transactions()}`;
}
function cardView() {
  return `<div class="view-intro"><h2>Satu dompet, banyak rencana.</h2><p>Ruang untuk kartu virtual Dompetku di masa mendatang.</p></div><div class="view-grid"><section class="panel"><span class="feature-badge">${icon('sparkles')} Konsep tampilan</span><div class="card-preview-wrap">${balanceCard(true)}</div><p class="card-preview-note">Belum ada kartu yang diterbitkan. Tidak dapat dipakai untuk pembayaran.</p></section><section class="panel"><h3>Kenali dompet virtualmu</h3><ul class="info-list"><li>${icon('wallet')}<div>Saldo virtual untuk belajar<small>Top-up dan transfer merupakan simulasi di aplikasi.</small></div></li><li>${icon('shield-check')}<div>Riwayat yang transparan<small>Setiap transaksi mencatat saldo sebelum dan sesudah.</small></div></li><li>${icon('credit-card')}<div>Kartu pembayaran belum tersedia<small>Nomor kartu, jaringan pembayaran, dan penerbitan belum terhubung.</small></div></li></ul><button class="text-button" data-action="go-home">Kembali ke beranda ${icon('arrow-right')}</button></section></div>`;
}
function profileView() {
  return `<div class="view-intro"><h2>Ruang pribadimu.</h2><p>Informasi akun dan preferensi tampilan dompet.</p></div><div class="view-grid"><section class="panel"><div class="profile-header"><div class="profile-avatar">${esc(initials(state.account.name))}</div><div><h3>${esc(state.account.name)}</h3><p>${state.preview ? 'Profil contoh · mode preview' : esc(state.account.email)}</p></div></div><div class="profile-detail"><div><small>ID dompet</small><span class="wallet-id">${state.preview ? 'Tersedia setelah masuk' : esc(state.walletId || 'Memuat…')}</span></div>${!state.preview && state.walletId ? `<button class="icon-button" data-action="copy-wallet" aria-label="Salin ID dompet">${icon('copy')}</button>` : ''}</div><div class="profile-detail"><div><small>Privasi saldo</small><span>${state.hidden ? 'Saldo disembunyikan' : 'Saldo ditampilkan'}</span></div><button class="icon-button" data-action="privacy" aria-label="${state.hidden ? 'Tampilkan' : 'Sembunyikan'} saldo">${icon(state.hidden ? 'eye-off' : 'eye')}</button></div><div class="profile-detail"><div><small>Jenis akun</small><span>Dompet simulasi · IDR</span></div><span class="category-icon">${icon('shield-check')}</span></div><button class="${state.preview ? 'primary' : 'secondary'}-button full-width" data-action="${state.preview ? 'login' : 'logout'}">${icon(state.preview ? 'log-in' : 'log-out')} ${state.preview ? 'Masuk ke akunmu' : 'Keluar dari akun'}</button></section><section class="panel"><h3>Lebih tenang, lebih teratur.</h3><ul class="info-list"><li>${icon('lock')}<div>Sesi hanya di tab ini<small>Masuk kembali setelah memuat ulang atau menutup halaman.</small></div></li><li>${icon('target')}<div>Kantong sebagai catatan rencana<small>Tersimpan di browser ini, tanpa memindahkan saldo dompet.</small></div></li><li>${icon('help')}<div>Proyek pembelajaran Dompetku<small>Aplikasi ini bukan layanan uang elektronik berizin dan tidak memproses uang sungguhan.</small></div></li></ul></section></div>`;
}
function render() {
  const focused = document.activeElement;
  const focusAction = focused?.closest('#view-content')
    ? focused.dataset.action
    : null;
  const focusId = focused?.dataset.id;
  setHeader();
  $('#view-content').innerHTML =
    state.view === 'beranda'
      ? `<div class="hero-grid"><div class="wallet-area">${balanceCard()}${quickActions()}</div>${overview()}</div>${pockets()}${transactions()}`
      : state.view === 'statistik'
        ? statsView()
        : state.view === 'kartu'
          ? cardView()
          : profileView();
  if (state.error && state.view !== 'beranda' && state.view !== 'statistik')
    $('#view-content').insertAdjacentHTML(
      'afterbegin',
      `<div class="inline-alert" role="alert">${icon('help')}${esc(state.error)}<button class="text-button" data-action="refresh">Coba lagi</button></div>`,
    );
  document.querySelectorAll('[data-view]').forEach((link) => {
    const active = link.dataset.view === state.view;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = `Dompetku — ${{ beranda: 'Beranda', statistik: 'Statistik', kartu: 'Kartu', profil: 'Profil' }[state.view]}`;
  mountIcons();
  if (focusAction && !dialog.open) {
    const replacement = [
      ...document.querySelectorAll('#view-content [data-action]'),
    ].find(
      (element) =>
        element.dataset.action === focusAction &&
        element.dataset.id === focusId,
    );
    replacement?.focus({ preventScroll: true });
  }
}
function updateTransactions() {
  $('#transaction-list').innerHTML = transactionRows();
  document.querySelectorAll('[data-filter]').forEach((button) => {
    const active = button.dataset.filter === state.filter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const count = $('#transaction-count');
  if (count)
    count.textContent = `${filteredEntries().length} dari ${state.entries.length} transaksi`;
}
function navigate() {
  const view = location.hash.slice(1);
  if (!['beranda', 'statistik', 'kartu', 'profil'].includes(view)) {
    if (view === 'main-content') return;
    state.view = 'beranda';
  } else state.view = view;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
  $('#main-content').focus({ preventScroll: true });
}
function goalStorageKey() {
  return `dompetku:plans:${state.account.id}`;
}
function readGoals() {
  try {
    const saved = JSON.parse(localStorage.getItem(goalStorageKey()) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .slice(0, 12)
      .filter(
        (goal) =>
          typeof goal.id === 'string' &&
          typeof goal.name === 'string' &&
          goal.name.length <= 50 &&
          /^[0-9]{1,16}$/.test(goal.current) &&
          /^[0-9]{1,16}$/.test(goal.target) &&
          BigInt(goal.current) <= BigInt(Number.MAX_SAFE_INTEGER) &&
          BigInt(goal.target) <= BigInt(Number.MAX_SAFE_INTEGER) &&
          BigInt(goal.target) > 0n &&
          ['mint', 'lavender', 'peach'].includes(goal.color) &&
          ['umbrella', 'plane', 'bag', 'target'].includes(goal.icon),
      );
  } catch {
    return [];
  }
}
function saveGoals() {
  if (!state.preview) {
    try {
      localStorage.setItem(goalStorageKey(), JSON.stringify(state.goals));
    } catch {
      toast(
        'Browser tidak mengizinkan penyimpanan. Rencana hanya tersimpan di tab ini.',
      );
    }
  }
}
async function loadWallet({ append = false } = {}) {
  if (state.preview) {
    render();
    toast('Kamu sedang melihat data contoh. Masuk untuk melihat saldo akun.');
    return;
  }
  if (state.loading) return;
  const activeToken = state.token;
  const previousCursor = state.pagination.nextCursor;
  state.loading = true;
  state.error = '';
  render();
  try {
    const [wallet, ledger] = await Promise.all([
      api('/api/balance', { token: activeToken }),
      api(
        `/api/ledger?limit=50${append && previousCursor ? `&before=${encodeURIComponent(previousCursor)}` : ''}`,
        { token: activeToken },
      ),
    ]);
    if (state.token !== activeToken) return;
    state.balance = wallet.balance;
    state.walletId = wallet.walletId;
    state.entries = append
      ? [
          ...new Map(
            [...state.entries, ...ledger.transactions].map((entry) => [
              entry.id,
              entry,
            ]),
          ).values(),
        ]
      : ledger.transactions;
    state.pagination = ledger.pagination;
  } catch (error) {
    if (state.token !== activeToken) return;
    if (error.status === 401) {
      endSession();
      toast('Sesi berakhir. Masuk kembali untuk melanjutkan.');
      return;
    }
    state.error = error.message;
  } finally {
    if (state.token === activeToken) {
      state.loading = false;
      render();
    }
  }
}
function endSession() {
  state.preview = true;
  state.token = null;
  state.account = { name: 'Budi Santoso', email: '' };
  state.balance = '14850000';
  state.walletId = '';
  state.entries = structuredClone(demoEntries);
  state.goals = structuredClone(demoGoals);
  state.pagination = {};
  state.error = '';
  state.loading = false;
  state.query = '';
  state.filter = 'all';
  state.expanded = false;
  pendingPayment = null;
  render();
}
function openDialog(content) {
  if (!dialog.open) {
    const opener = document.activeElement;
    dialogOpener = {
      element: opener,
      action: opener?.dataset.action,
      id: opener?.dataset.id,
    };
  }
  $('#dialog-content').innerHTML = `<div class="dialog-body">${content}</div>`;
  if (!dialog.open) dialog.showModal();
  document.body.classList.add('dialog-open');
  mountIcons(dialog);
  $('#dialog-title').focus();
}
function closeDialog() {
  if (dialogBusy) return;
  dialog.close();
}
function dialogHeader(title, subtitle = '', kicker = 'Dompetku') {
  return `<div class="dialog-header"><div><span class="dialog-kicker">${kicker}</span><h2 id="dialog-title" tabindex="-1">${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div><button class="icon-button" data-action="close-dialog" aria-label="Tutup dialog">${icon('close')}</button></div>`;
}
function formError(message) {
  const element = $('#form-error', dialog);
  if (element) {
    element.textContent = message;
    element.focus();
  }
}
function errorSlot() {
  return '<div id="form-error" class="form-error" role="alert" tabindex="-1"></div>';
}
function authDialog(register = false) {
  openDialog(`${dialogHeader(register ? 'Mulai rencana besarmu.' : 'Senang bertemu lagi.', register ? 'Buat akun dompet virtual. Saldo awal Rp0.' : 'Masuk untuk melihat saldo dan transaksi akunmu.', register ? 'Buat akun' : 'Selamat datang')}
    <form id="auth-form" data-register="${register}">${register ? '<div class="form-field"><label for="auth-name">Nama lengkap</label><input id="auth-name" name="name" autocomplete="name" maxlength="100" placeholder="Nama lengkapmu" required /></div>' : ''}<div class="form-field"><label for="auth-email">Email</label><input id="auth-email" name="email" type="email" autocomplete="email" maxlength="254" placeholder="nama@email.com" required /></div><div class="form-field"><label for="auth-password">Password</label><input id="auth-password" name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" ${register ? 'minlength="8"' : ''} maxlength="72" placeholder="${register ? 'Minimal 8 karakter' : 'Masukkan password'}" required /><small>${register ? '8–72 byte. Gunakan kombinasi karakter yang sulit ditebak.' : 'Sesi masuk hanya berlaku di tab ini.'}</small></div>${errorSlot()}<button class="primary-button full-width" type="submit">${register ? 'Buat akun' : 'Masuk ke dompetku'} ${icon('arrow-right')}</button></form><p class="form-switch">${register ? 'Sudah punya akun?' : 'Belum punya akun?'} <button data-action="${register ? 'login' : 'register'}">${register ? 'Masuk' : 'Buat akun'}</button></p><p class="form-note">Dompetku adalah simulasi untuk pembelajaran.<br />Tidak ada uang sungguhan yang diproses.</p>`);
}
async function submitAuth(form) {
  const button = $('button[type=submit]', form);
  const original = button.innerHTML;
  const data = Object.fromEntries(new FormData(form));
  const register = form.dataset.register === 'true';
  if (register && new TextEncoder().encode(data.password).length > 72) {
    formError('Password maksimal 72 byte. Kurangi jumlah karakter.');
    return;
  }
  dialogBusy = true;
  button.disabled = true;
  button.textContent = register ? 'Membuat akun…' : 'Sedang masuk…';
  try {
    if (register) {
      await api('/api/register', { method: 'POST', body: data });
      dialogBusy = false;
      authDialog(false);
      $('#auth-email').value = data.email;
      $('#auth-password').focus();
      toast('Akun berhasil dibuat. Masuk dengan password yang baru kamu buat.');
    } else {
      const result = await api('/api/login', { method: 'POST', body: data });
      state.token = result.accessToken;
      state.preview = false;
      state.account = result.account;
      state.balance = '0';
      state.walletId = '';
      state.entries = [];
      state.pagination = {};
      state.query = '';
      state.filter = 'all';
      state.goals = readGoals();
      pendingPayment = null;
      dialogBusy = false;
      closeDialog();
      location.hash = 'beranda';
      await loadWallet();
      toast('Berhasil masuk. Selamat datang di dompetmu.');
    }
  } catch (error) {
    formError(error.message);
  } finally {
    dialogBusy = false;
    button.disabled = false;
    button.innerHTML = original;
  }
}
function paymentDialog(kind) {
  if (!state.preview && (state.loading || state.error || !state.walletId)) {
    toast('Perbarui data dompet terlebih dahulu sebelum bertransaksi.');
    return;
  }
  if (pendingPayment) {
    confirmPayment();
    return;
  }
  const transfer = kind === 'transfer';
  openDialog(`${dialogHeader(transfer ? 'Kirim ke teman.' : 'Isi saldo, lanjutkan rencana.', transfer ? 'Transfer antar dompet Dompetku.' : 'Tambahkan saldo virtual ke dompetmu.', transfer ? 'Transfer' : 'Isi saldo')}${state.preview ? '<p class="dialog-demo-note">Mode preview · transaksi hanya mengubah data contoh di tab ini.</p>' : '<p class="dialog-demo-note">Simulasi top-up dan transfer. Tidak memproses uang sungguhan.</p>'}
    <form id="payment-form" data-kind="${kind}">${transfer ? '<div class="form-field"><label for="receiver-id">ID dompet penerima</label><input id="receiver-id" name="receiverWalletId" autocomplete="off" placeholder="Contoh: 1024" inputmode="numeric" maxlength="19" required /><small>Minta ID dompet dari halaman Profil penerima.</small></div>' : ''}<div class="form-field"><label for="payment-amount">Nominal ${transfer ? 'transfer' : 'isi saldo'}</label><div class="amount-input-wrap"><span class="amount-prefix">Rp</span><input id="payment-amount" name="amount" inputmode="numeric" autocomplete="off" placeholder="0" maxlength="20" required /></div><small>Minimal Rp1.000${transfer ? ' · Batas transfer Rp2.000.000 per hari (WIB)' : ' · Langsung menambah saldo virtual'}.</small></div><div class="amount-presets">${[50000, 100000, 200000].map((amount) => `<button class="preset-button" type="button" data-action="preset" data-amount="${amount}">${rupiah(amount)}</button>`).join('')}</div>${errorSlot()}<button class="primary-button full-width" type="submit">Lanjutkan ${icon('arrow-right')}</button><p class="form-note">Saldo tersedia ${state.hidden ? 'disembunyikan' : rupiah(state.balance)}</p></form>`);
}
function submitPayment(form) {
  try {
    const amount = parseAmount(form.elements.amount.value);
    const kind = form.dataset.kind;
    const receiverWalletId =
      kind === 'transfer'
        ? parseWalletId(form.elements.receiverWalletId.value)
        : undefined;
    if (kind === 'transfer') {
      if (receiverWalletId === state.walletId)
        throw new Error('Pilih dompet penerima yang berbeda dari dompetmu.');
      if (BigInt(amount) > BigInt(state.balance))
        throw new Error('Saldo belum cukup untuk transfer ini.');
      if (amount > 2000000)
        throw new Error('Nominal transfer maksimal Rp2.000.000 per hari.');
    }
    pendingPayment = {
      kind,
      amount,
      receiverWalletId,
      key: crypto.randomUUID(),
      uncertain: false,
      preview: state.preview,
    };
    confirmPayment();
  } catch (error) {
    formError(error.message);
  }
}
function confirmPayment() {
  const payment = pendingPayment;
  if (!payment) return;
  openDialog(
    `${dialogHeader('Periksa, lalu lanjutkan.', 'Pastikan detail transaksi sudah sesuai.', 'Konfirmasi transaksi')}${payment.preview ? '<p class="dialog-demo-note">Transaksi preview · tidak mengubah saldo akun.</p>' : ''}<div class="confirmation-amount"><p>${payment.kind === 'transfer' ? 'Nominal transfer' : 'Nominal isi saldo'}</p><strong>${rupiah(payment.amount)}</strong></div><div class="confirmation-detail"><span>Jenis transaksi</span><strong>${payment.kind === 'transfer' ? 'Transfer antar dompet' : 'Isi saldo virtual'}</strong></div>${payment.receiverWalletId ? `<div class="confirmation-detail"><span>ID penerima</span><strong>${esc(payment.receiverWalletId)}</strong></div>` : ''}<div class="confirmation-detail"><span>Biaya</span><strong>Rp 0</strong></div><div class="confirmation-detail"><span>Total</span><strong>${rupiah(payment.amount)}</strong></div><div id="payment-feedback">${errorSlot()}</div><div class="confirmation-actions"><button class="secondary-button" data-action="cancel-payment">Batal</button><button class="primary-button" data-action="confirm-payment">${payment.uncertain ? 'Coba transaksi yang sama' : 'Konfirmasi'} ${icon('arrow-right')}</button></div><p class="form-note">${payment.uncertain ? 'Hasil sebelumnya belum diketahui. Percobaan ulang memakai kunci transaksi yang sama. Jangan membuat transaksi baru sebelum memeriksa riwayat.' : 'Transaksi yang berhasil tidak dapat dibatalkan.'}</p>`,
  );
  $('#dialog-title').focus();
}
async function executePayment(button) {
  if (!pendingPayment || dialogBusy) return;
  const payment = pendingPayment;
  dialogBusy = true;
  button.disabled = true;
  button.textContent = 'Memproses…';
  try {
    let result;
    if (payment.preview) {
      const before = BigInt(state.balance);
      const after =
        payment.kind === 'transfer'
          ? before - BigInt(payment.amount)
          : before + BigInt(payment.amount);
      if (after < 0n) throw new Error('Saldo preview belum cukup.');
      result = {
        balanceBefore: before.toString(),
        balanceAfter: after.toString(),
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      state.balance = result.balanceAfter;
      state.entries.unshift({
        ...result,
        amount: String(payment.amount),
        type: payment.kind === 'transfer' ? 'TRANSFER_OUT' : 'TOPUP',
      });
      render();
    } else {
      const response = await api(
        payment.kind === 'transfer' ? '/api/transfers' : '/api/topups',
        {
          token: state.token,
          method: 'POST',
          key: payment.key,
          body:
            payment.kind === 'transfer'
              ? {
                  amount: payment.amount,
                  receiverWalletId: payment.receiverWalletId,
                }
              : { amount: payment.amount },
        },
      );
      result = response.transaction || response;
      state.balance = result.balanceAfter;
      await loadWallet();
    }
    pendingPayment = null;
    dialogBusy = false;
    openDialog(
      `<div class="success-body"><div class="success-icon">${icon('check')}</div><h2 id="dialog-title" tabindex="-1">${payment.kind === 'transfer' ? 'Transfer berhasil.' : 'Saldo berhasil ditambahkan.'}</h2><p>${payment.preview ? 'Simulasi selesai. Hanya data contoh yang berubah.' : 'Transaksi saldo virtual tercatat di riwayatmu.'}</p><div class="number">${rupiah(payment.amount)}</div><div class="confirmation-detail"><span>Saldo setelah transaksi</span><strong>${state.hidden ? 'Disembunyikan' : rupiah(result.balanceAfter)}</strong></div><button class="primary-button full-width" data-action="close-dialog">Selesai ${icon('check')}</button></div>`,
    );
    $('#dialog-title').focus();
  } catch (error) {
    payment.uncertain =
      error.network || error.status >= 500 || payment.uncertain;
    dialogBusy = false;
    confirmPayment();
    formError(error.message);
  } finally {
    dialogBusy = false;
  }
}
function goalDialog(id) {
  const goal = state.goals.find((item) => item.id === id);
  if (!goal && state.goals.length >= 12) {
    toast('Maksimal 12 kantong rencana per akun di browser ini.');
    return;
  }
  openDialog(
    `${dialogHeader(goal ? 'Satu langkah lebih dekat.' : 'Beri ruang untuk rencanamu.', 'Catatan rencana pribadi, tanpa memindahkan saldo.', goal ? 'Atur kantong' : 'Kantong baru')}<form id="goal-form" data-id="${goal ? esc(goal.id) : ''}"><div class="form-field"><label for="goal-name">Nama kantong</label><input id="goal-name" name="name" maxlength="50" placeholder="Contoh: Dana Darurat" value="${goal ? esc(goal.name) : ''}" required /></div><div class="form-field"><label for="goal-target">Target (Rp)</label><input id="goal-target" name="target" inputmode="numeric" value="${goal ? goal.target : ''}" placeholder="5.000.000" required /></div><div class="form-field"><label for="goal-current">Progres rencana (Rp)</label><input id="goal-current" name="current" inputmode="numeric" value="${goal ? goal.current : '0'}" required /><small>Diisi manual. Angka ini tidak diambil atau dipisahkan dari saldo dompet.</small></div><div class="form-field"><label for="goal-color">Warna kantong</label><select id="goal-color" name="color">${[
      ['mint', 'Hijau sage'],
      ['lavender', 'Lavender'],
      ['peach', 'Peach'],
    ]
      .map(
        ([value, label]) =>
          `<option value="${value}" ${goal?.color === value ? 'selected' : ''}>${label}</option>`,
      )
      .join(
        '',
      )}</select></div>${errorSlot()}<button class="primary-button full-width" type="submit">Simpan rencana ${icon('check')}</button>${goal ? '<button class="text-button full-width" type="button" data-action="delete-goal">Hapus kantong</button>' : ''}<p class="form-note">${state.preview ? 'Mode preview · perubahan hanya tersimpan di tab ini.' : 'Rencana tersimpan di browser ini. Tidak disinkronkan ke perangkat lain.'}</p></form>`,
  );
}
function saveGoal(form) {
  try {
    const data = Object.fromEntries(new FormData(form));
    const target = parseAmount(data.target);
    const current = /^0+$/.test(data.current.trim())
      ? 0
      : parseAmount(data.current);
    if (current > target)
      throw new Error('Progres rencana tidak boleh lebih besar dari target.');
    if (!data.name.trim()) throw new Error('Isi nama kantong terlebih dahulu.');
    const existing = state.goals.find((goal) => goal.id === form.dataset.id);
    const goal = {
      id: existing?.id || crypto.randomUUID(),
      name: data.name.trim(),
      target: String(target),
      current: String(current),
      color: data.color,
      icon: existing?.icon || 'target',
    };
    state.goals = existing
      ? state.goals.map((item) => (item.id === goal.id ? goal : item))
      : [...state.goals, goal];
    saveGoals();
    closeDialog();
    render();
    toast('Rencana kantong berhasil disimpan. Saldo dompet tidak berubah.');
  } catch (error) {
    formError(error.message);
  }
}
function featureDialog(kind) {
  const qris = kind === 'qris';
  openDialog(
    `${dialogHeader(qris ? 'Scan QRIS' : 'Tagihan', 'Fitur ini belum tersedia.', 'Dalam rencana')}<div class="empty-state"><span class="category-icon lavender">${icon(qris ? 'scan' : 'receipt')}</span><h3>${qris ? 'Pembayaran QRIS belum terhubung' : 'Pembayaran tagihan belum terhubung'}</h3><p>${qris ? 'Dompetku saat ini mendukung top-up virtual dan transfer antar akun. Belum ada pemindaian atau pembayaran QRIS.' : 'Belum ada penyedia tagihan yang terhubung. Kamu tetap bisa mengatur rencana belanja lewat Kantong Saya.'}</p></div><button class="secondary-button full-width" data-action="close-dialog">Mengerti</button>`,
  );
}
function transactionDetail(id) {
  const raw = state.entries.find((entry) => entry.id === id);
  if (!raw) return;
  const entry = entryMeta(raw);
  openDialog(
    `${dialogHeader('Detail transaksi', dateLabel(entry.createdAt), state.preview ? 'Riwayat contoh' : 'Riwayat dompet')}<div class="confirmation-amount"><p>${esc(entry.title)}</p><strong class="${isIncome(entry) ? 'income' : 'expense'}">${isIncome(entry) ? '+' : '−'} ${rupiah(entry.amount)}</strong></div><div class="confirmation-detail"><span>Status</span><strong>Berhasil${state.preview ? ' · contoh' : ''}</strong></div><div class="confirmation-detail"><span>ID transaksi</span><strong>${esc(entry.id)}</strong></div>${entry.balanceBefore !== undefined ? `<div class="confirmation-detail"><span>Saldo sebelum</span><strong>${state.hidden ? 'Disembunyikan' : rupiah(entry.balanceBefore)}</strong></div><div class="confirmation-detail"><span>Saldo sesudah</span><strong>${state.hidden ? 'Disembunyikan' : rupiah(entry.balanceAfter)}</strong></div>` : '<p class="form-note">Entri ini adalah ilustrasi aktivitas dalam mode preview.</p>'}<button class="secondary-button full-width" data-action="close-dialog">Tutup detail</button>`,
  );
}
function notifications() {
  $('#notification-dot').hidden = true;
  openDialog(
    `${dialogHeader('Kabar untukmu.', 'Informasi aplikasi, tanpa distraksi.', 'Notifikasi')}<div class="notification-item"><span class="category-icon">${icon('wallet')}</span><div><p>${state.preview ? 'Selamat datang di Dompetku' : 'Dompet virtualmu siap digunakan'}</p><small>${state.preview ? 'Jelajahi contoh tampilan, lalu masuk untuk mulai menggunakan akunmu.' : 'Top-up dan transfer virtual tersedia. Periksa setiap perubahan di riwayat transaksi.'}</small></div></div><div class="notification-item"><span class="category-icon lavender">${icon('target')}</span><div><p>Rencana kecil, langkah berarti</p><small>Buat kantong untuk mencatat target pribadimu. Kantong tidak memindahkan saldo dompet.</small></div></div><p class="form-note">Informasi tetap aplikasi · bukan notifikasi transaksi langsung.</p>`,
  );
}
const actions = {
  privacy() {
    state.hidden = !state.hidden;
    render();
  },
  login() {
    authDialog();
  },
  register() {
    authDialog(true);
  },
  topup() {
    paymentDialog('topup');
  },
  transfer() {
    paymentDialog('transfer');
  },
  qris() {
    featureDialog('qris');
  },
  bills() {
    featureDialog('bills');
  },
  'close-dialog': closeDialog,
  'confirm-payment': executePayment,
  'cancel-payment'() {
    if (pendingPayment?.uncertain) {
      closeDialog();
      toast(
        'Hasil transaksi belum diketahui. Buka aksi yang sama untuk mencoba ulang, lalu periksa riwayat.',
      );
      return;
    }
    pendingPayment = null;
    closeDialog();
  },
  preset(button) {
    $('#payment-amount').value = new Intl.NumberFormat('id-ID').format(
      Number(button.dataset.amount),
    );
    $('#payment-amount').focus();
  },
  filter(button) {
    state.filter = button.dataset.filter;
    updateTransactions();
  },
  'all-transactions'() {
    state.expanded = !state.expanded;
    render();
    $('#transactions-title').scrollIntoView({ block: 'start' });
  },
  refresh() {
    return loadWallet();
  },
  'load-more'() {
    state.expanded = true;
    return loadWallet({ append: true });
  },
  'add-goal'() {
    goalDialog();
  },
  'edit-goal'(button) {
    goalDialog(button.dataset.id);
  },
  'delete-goal'() {
    const id = $('#goal-form').dataset.id;
    openDialog(
      `${dialogHeader('Hapus kantong ini?', 'Catatan rencana ini akan dihapus dari browser ini.', 'Konfirmasi')}<p class="form-note">Saldo dan riwayat dompet tidak berubah.</p><div class="confirmation-actions"><button class="secondary-button" data-action="close-dialog">Batal</button><button class="primary-button" data-action="confirm-delete-goal" data-id="${esc(id)}">Hapus kantong</button></div>`,
    );
  },
  'confirm-delete-goal'(button) {
    state.goals = state.goals.filter((goal) => goal.id !== button.dataset.id);
    saveGoals();
    closeDialog();
    render();
    toast('Kantong dihapus. Saldo dompet tidak berubah.');
  },
  transaction(button) {
    transactionDetail(button.dataset.id);
  },
  'go-home'() {
    location.hash = 'beranda';
  },
  logout() {
    closeDialog();
    endSession();
    toast('Kamu sudah keluar. Halaman kembali ke mode preview.');
  },
  async 'copy-wallet'() {
    try {
      await navigator.clipboard.writeText(state.walletId);
      toast(
        'ID dompet disalin. Bagikan kepada pengirim untuk menerima transfer.',
      );
    } catch {
      toast(
        'ID belum dapat disalin otomatis. Pilih dan salin ID di halaman Profil.',
      );
    }
  },
};
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || dialogBusy) return;
  actions[button.dataset.action]?.(button);
});
document.addEventListener('submit', (event) => {
  event.preventDefault();
  if (dialogBusy) return;
  if (event.target.id === 'auth-form') submitAuth(event.target);
  if (event.target.id === 'payment-form') submitPayment(event.target);
  if (event.target.id === 'goal-form') saveGoal(event.target);
});
document.addEventListener('input', (event) => {
  if (event.target.id === 'transaction-search') {
    state.query = event.target.value;
    updateTransactions();
  }
});
$('#session-button').addEventListener('click', () =>
  state.preview ? authDialog() : (location.hash = 'profil'),
);
$('#login-shortcut').addEventListener('click', () =>
  state.preview ? authDialog() : loadWallet(),
);
$('#notification-button').addEventListener('click', notifications);
$('#avatar-button').addEventListener('click', () => {
  location.hash = 'profil';
});
dialog.addEventListener('cancel', (event) => {
  if (dialogBusy) event.preventDefault();
});
dialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  if (dialogOpener?.element?.isConnected)
    dialogOpener.element.focus({ preventScroll: true });
  else {
    const replacement =
      dialogOpener?.action &&
      [...document.querySelectorAll('#view-content [data-action]')].find(
        (element) =>
          element.dataset.action === dialogOpener.action &&
          element.dataset.id === dialogOpener.id,
      );
    (replacement || $('#main-content')).focus({ preventScroll: true });
  }
  dialogOpener = null;
});
window.addEventListener('hashchange', navigate);
$('#greeting-date').textContent = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
}).format(new Date());
installIcons();
const initialView = location.hash.slice(1);
if (['beranda', 'statistik', 'kartu', 'profil'].includes(initialView))
  state.view = initialView;
render();
