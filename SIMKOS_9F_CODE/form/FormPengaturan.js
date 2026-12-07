'use strict';

function validasiPengaturan(dataInput) {
  const namaKos = String(dataInput.namaKos || '').trim();
  const alamat = String(dataInput.alamat || '').trim();
  const telepon = String(dataInput.telepon || '').trim();
  const jatuhTempoMentah = dataInput.jatuhTempo;
  const username = String(dataInput.username || '').trim();
  const passwordMentah = String(dataInput.password || '');
  const errors = {};

  if (!namaKos) {
    errors.namaKos = 'Nama kos wajib diisi.';
  }

  if (!telepon) {
    errors.telepon = 'Nomor telepon wajib diisi.';
  } else if (!validasiNomorTelepon(telepon, false)) {
    errors.telepon = 'Format nomor telepon tidak valid.';
  }

  if (!adalahBilanganBulatValid(jatuhTempoMentah, BATAS_MIN_JATUH_TEMPO) ||
      Number(jatuhTempoMentah) > BATAS_MAKS_JATUH_TEMPO) {
    errors.jatuhTempo = 'Tanggal jatuh tempo harus berupa bilangan bulat antara 1 dan 28.';
  }

  if (!username) {
    errors.username = 'Username wajib diisi.';
  } else if (username.length < PANJANG_MIN_USERNAME || /\s/.test(username)) {
    errors.username = 'Username minimal 3 karakter dan tidak boleh mengandung spasi.';
  }

  if (passwordMentah.length > 0) {
    if (passwordMentah.trim().length === 0 || passwordMentah.trim().length < PANJANG_MIN_PASSWORD) {
      errors.password = 'Password minimal 5 karakter dan tidak boleh hanya berisi spasi.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors: errors,
    cleaned: {
      namaKos: namaKos,
      alamat: alamat,
      telepon: telepon,
      jatuhTempo: Math.trunc(Number(jatuhTempoMentah) || 5),
      username: username,
      password: passwordMentah.length > 0 ? passwordMentah : ''
    }
  };
}

function renderPengaturan() {
  const pengaturan = DB.settings;
  $('#content').innerHTML = `
    <div class="grid2">
      <div class="card">
        <div class="card__head"><div><h3>Identitas kos</h3><p>Dipakai pada sidebar dan kepala laporan</p></div></div>
        <div class="card__body">
          <form id="formPengaturan" novalidate>
            <label class="field">
              <span>Nama kos *</span>
              <input type="text" name="namaKos" value="${escapeHtml(pengaturan.namaKos)}" />
              <small class="err" data-err="namaKos"></small>
            </label>
            <label class="field">
              <span>Alamat kos</span>
              <textarea name="alamat">${escapeHtml(pengaturan.alamat)}</textarea>
              <small class="err" data-err="alamat"></small>
            </label>
            <label class="field">
              <span>Nomor telepon *</span>
              <input type="text" name="telepon" value="${escapeHtml(pengaturan.telepon)}" />
              <small class="err" data-err="telepon"></small>
            </label>
            <label class="field">
              <span>Tanggal jatuh tempo default *</span>
              <input type="number" name="jatuhTempo" min="1" max="28" step="1" value="${escapeHtml(pengaturan.jatuhTempo)}" />
              <small class="hint">Dipakai saat membuat tagihan baru (1–28).</small>
              <small class="err" data-err="jatuhTempo"></small>
            </label>
            <label class="field">
              <span>Username admin *</span>
              <input type="text" name="username" value="${escapeHtml(pengaturan.username)}" />
              <small class="err" data-err="username"></small>
            </label>
            <label class="field">
              <span>Password baru</span>
              <input type="password" name="password" placeholder="Kosongkan bila tidak diubah" />
              <small class="err" data-err="password"></small>
            </label>
            <button class="btn btn--primary" type="submit">Simpan pengaturan</button>
          </form>
        </div>
      </div>

      <div>
        <div class="card section">
          <div class="card__head"><div><h3>Data demo</h3><p>Kembalikan sistem ke data contoh</p></div></div>
          <div class="card__body">
            <p class="muted" style="margin-bottom:14px">Semua kamar, penghuni, dan pembayaran yang Anda buat akan diganti dengan data contoh bawaan sistem.</p>
            <button class="btn btn--danger" type="button" data-action="reset-demo">Reset data demo</button>
          </div>
        </div>

        <div class="card">
          <div class="card__head"><div><h3>Penyimpanan</h3><p>Data tersimpan di browser ini</p></div></div>
          <div class="card__body">
            <dl class="detail">
              <dt>Jumlah kamar</dt><dd>${DB.rooms.length}</dd>
              <dt>Jumlah penghuni</dt><dd>${DB.tenants.length}</dd>
              <dt>Data pembayaran</dt><dd>${DB.payments.length}</dd>
              <dt>Media simpan</dt><dd>localStorage</dd>
            </dl>
            <p class="muted" style="margin-top:14px;font-size:13.5px">Menghapus data browser (clear site data) akan menghapus seluruh data SIMKOS.</p>
          </div>
        </div>
      </div>
    </div>`;

  $('#formPengaturan').addEventListener('submit', simpanPengaturan);
}

function simpanPengaturan(event) {
  event.preventDefault();
  const form = event.target;

  bersihkanErrorForm(form);
  const hasil = validasiPengaturan({
    namaKos: form.namaKos.value,
    alamat: form.alamat.value,
    telepon: form.telepon.value,
    jatuhTempo: form.jatuhTempo.value,
    username: form.username.value,
    password: form.password.value
  });

  if (!hasil.valid) {
    tampilkanErrorForm(form, hasil.errors);
    return;
  }

  DB.settings.namaKos = hasil.cleaned.namaKos;
  DB.settings.alamat = hasil.cleaned.alamat;
  DB.settings.telepon = hasil.cleaned.telepon;
  DB.settings.jatuhTempo = hasil.cleaned.jatuhTempo;
  DB.settings.username = hasil.cleaned.username;
  if (hasil.cleaned.password) {
    DB.settings.password = hasil.cleaned.password;
  }

  simpanSemua();
  sinkronProfilHeader();
  form.password.value = '';
  toast('Pengaturan tersimpan.');
}

function resetDataDemo() {
  konfirmasi({
    judul: 'Reset ke data demo?',
    pesan: 'Seluruh data yang ada sekarang akan dihapus dan diganti data contoh (15 kamar, 10 penghuni aktif, 5 riwayat, serta pembayaran beberapa bulan).',
    tombol: 'Reset sekarang',
    bahaya: true
  }).then(function (dikonfirmasi) {
    if (!dikonfirmasi) return;
    isiDataDemo();
    simpanSemua();
    sinkronProfilHeader();
    navigasi('dashboard');
    toast('Data demo berhasil dikembalikan.');
  });
}

HALAMAN.pengaturan = { judul: 'Pengaturan', sub: 'Identitas kos dan preferensi sistem', render: renderPengaturan };
AKSI['reset-demo'] = function () { resetDataDemo(); };
