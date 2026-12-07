'use strict';

function validasiLogin(usernameInput, passwordInput) {
  const username = String(usernameInput || '').trim();
  const password = String(passwordInput || '');
  const errors = {};

  if (!username) errors.username = 'Username wajib diisi.';
  if (!password) errors.password = 'Password wajib diisi.';
  if (Object.keys(errors).length > 0) {
    return { valid: false, errors: errors };
  }

  if (username !== DB.settings.username || password !== DB.settings.password) {
    errors.password = 'Username atau password salah.';
    return { valid: false, errors: errors };
  }

  return { valid: true, errors: {} };
}

function sedangLogin() {
  return localStorage.getItem(LS.session) === 'aktif' || sessionStorage.getItem(LS.session) === 'aktif';
}

function prosesLogin(event) {
  event.preventDefault();
  const form = $('#loginForm');
  const username = $('#loginUser').value;
  const password = $('#loginPass').value;

  bersihkanErrorForm(form);
  const hasil = validasiLogin(username, password);
  if (!hasil.valid) {
    tampilkanErrorForm(form, hasil.errors);
    if (username.trim() && password) {
      toast('Login gagal. Periksa kembali data Anda.', 'err');
    }
    return;
  }

  if ($('#loginRemember').checked) {
    localStorage.setItem(LS.session, 'aktif');
  } else {
    sessionStorage.setItem(LS.session, 'aktif');
  }

  $('#loginPass').value = '';
  tampilkanAplikasi();
  toast('Selamat datang kembali, pengelola.');
}

function tampilkanAplikasi() {
  $('#loginScreen').classList.add('hidden');
  $('#app').classList.remove('hidden');
  sinkronProfilHeader();

  $('#todayLabel').textContent = 'Pemilik Kos';
  navigasi(ui.page);
}
