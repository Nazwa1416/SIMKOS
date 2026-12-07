'use strict';

function validasiDataKamar(dataInput, idKamarEdit) {
  const nomor = String(dataInput.nomor || '').trim();
  const tipe = String(dataInput.tipe || 'Standar');
  const hargaMentah = dataInput.harga;
  const statusInput = String(dataInput.status || 'Kosong');
  const errors = {};

  if (!nomor) {
    errors.nomor = 'Nomor kamar wajib diisi.';
  } else {
    const nomorDuplikat = DB.rooms.some(function (kamar) {
      return kamar.nomor.toLowerCase() === nomor.toLowerCase() && (!idKamarEdit || kamar.id !== idKamarEdit);
    });
    if (nomorDuplikat) {
      errors.nomor = 'Nomor kamar ini sudah dipakai.';
    }
  }

  if (!adalahBilanganBulatValid(hargaMentah, 1)) {
    errors.harga = 'Harga sewa harus berupa angka bulat lebih dari 0.';
  }

  const daftarFasilitas = String(dataInput.fasilitas || '')
    .split(',')
    .map(function (item) { return item.trim(); })
    .filter(function (item) { return item.length > 0; });

  return {
    valid: Object.keys(errors).length === 0,
    errors: errors,
    cleaned: {
      nomor: nomor,
      tipe: tipe,
      harga: Math.trunc(Number(hargaMentah) || 0),
      status: statusInput === 'Maintenance' ? 'Maintenance' : 'Kosong',
      fasilitas: daftarFasilitas
    }
  };
}

function renderKamar() {
  $('#content').innerHTML = `
    <div class="toolbar">
      <div class="search">${IKON.search}
        <input type="text" placeholder="Cari nomor atau tipe kamar" data-filter="kamar.q" value="${escapeHtml(ui.kamar.q)}" />
      </div>
      <select data-filter="kamar.status">
        <option value="all">Semua status</option>
        <option value="Kosong">Kosong</option>
        <option value="Terisi">Terisi</option>
        <option value="Maintenance">Maintenance</option>
      </select>
      <div class="toolbar__spacer"></div>
      <button class="btn btn--primary" type="button" data-action="kamar-tambah">${IKON.plus} Tambah kamar</button>
    </div>
    <div id="listArea"></div>`;

  $('[data-filter="kamar.status"]').value = ui.kamar.status;
  renderKamarList();
}

function filterKamar() {
  const kataKunci = ui.kamar.q.toLowerCase().trim();
  return DB.rooms.filter(function (kamar) {
    const nomor = String(kamar.nomor || '').toLowerCase();
    const tipe = String(kamar.tipe || '').toLowerCase();
    const cocokTeks = !kataKunci || nomor.indexOf(kataKunci) > -1 || tipe.indexOf(kataKunci) > -1;
    const cocokStatus = ui.kamar.status === 'all' || kamar.status === ui.kamar.status;
    return cocokTeks && cocokStatus;
  });
}

function renderKamarList() {
  const daftarKamar = filterKamar();
  const area = $('#listArea');
  if (!area) return;

  if (!daftarKamar.length) {
    area.innerHTML = `<div class="card">${htmlKosong('Kamar tidak ditemukan', 'Ubah kata kunci pencarian atau filter status.')}</div>`;
    return;
  }

  area.innerHTML = `<div class="rooms">${daftarKamar.map(function (kamar) {
    const penghuni = penghuniKamar(kamar.id);
    const daftarFasilitas = Array.isArray(kamar.fasilitas) ? kamar.fasilitas : [];
    return `<article class="room">
        <div class="room__top">
          <div>
            <div class="room__no">Kamar ${escapeHtml(kamar.nomor)}</div>
            <div class="room__type">${escapeHtml(kamar.tipe)}</div>
          </div>
          ${badge(kamar.status)}
        </div>
        <div class="room__price">${rupiah(kamar.harga)} <span>/ bulan</span></div>
        <div class="room__facs">${daftarFasilitas.slice(0, 4).map(function (fasilitas) {
          return `<span class="chip">${escapeHtml(fasilitas)}</span>`;
        }).join('')}</div>
        <div class="room__tenant">${penghuni
          ? 'Ditempati <b>' + escapeHtml(penghuni.nama) + '</b>'
          : (kamar.status === 'Maintenance' ? 'Sedang diperbaiki' : 'Belum ada penghuni')}</div>
        <div class="room__actions">
          <button class="btn btn--sm" type="button" data-action="kamar-detail" data-id="${escapeHtml(kamar.id)}">Detail</button>
          <button class="btn btn--sm" type="button" data-action="kamar-edit" data-id="${escapeHtml(kamar.id)}">Edit</button>
          <button class="btn btn--sm btn--ghost" type="button" data-action="kamar-hapus" data-id="${escapeHtml(kamar.id)}">Hapus</button>
        </div>
      </article>`;
  }).join('')}</div>`;
}

function formKamar(id) {
  const kamar = id ? getRoom(id) : null;
  const overlay = bukaModal({
    judul: kamar ? 'Edit kamar ' + kamar.nomor : 'Tambah kamar baru',
    sub: 'Nomor kamar tidak boleh sama dengan kamar lain.',
    isi: `
      <form id="formKamar" novalidate>
        <div class="form-grid">
          <label class="field">
            <span>Nomor kamar *</span>
            <input type="text" name="nomor" value="${escapeHtml(kamar ? kamar.nomor : '')}" placeholder="Contoh: A7" />
            <small class="err" data-err="nomor"></small>
          </label>
          <label class="field">
            <span>Tipe kamar *</span>
            <select name="tipe">
              <option value="Standar">Standar</option>
              <option value="Deluxe">Deluxe</option>
              <option value="Premium">Premium</option>
            </select>
            <small class="err" data-err="tipe"></small>
          </label>
          <label class="field">
            <span>Harga sewa per bulan *</span>
            <input type="number" name="harga" min="1" step="50000" value="${kamar ? kamar.harga : ''}" placeholder="700000" />
            <small class="err" data-err="harga"></small>
          </label>
          <label class="field">
            <span>Status kamar</span>
            <select name="status">
              <option value="Kosong">Kosong</option>
              <option value="Maintenance">Maintenance</option>
            </select>
            <small class="hint" id="hintStatusKamar" style="display:none">Kamar sedang ditempati, status dikunci menjadi Terisi.</small>
            <small class="err" data-err="status"></small>
          </label>
          <label class="field full">
            <span>Fasilitas</span>
            <input type="text" name="fasilitas" value="${escapeHtml(kamar && Array.isArray(kamar.fasilitas) ? kamar.fasilitas.join(', ') : '')}" placeholder="Kasur, Lemari, AC (pisahkan dengan koma)" />
            <small class="err" data-err="fasilitas"></small>
          </label>
        </div>
      </form>`,
    footer: `<button class="btn" type="button" data-close>Batal</button>
             <button class="btn btn--primary" type="button" data-simpan>${kamar ? 'Simpan perubahan' : 'Simpan kamar'}</button>`,
    lebar: 'wide'
  });

  const form = $('#formKamar');
  if (kamar) {
    form.tipe.value = kamar.tipe;
    form.status.value = kamar.status === 'Terisi' ? 'Kosong' : kamar.status;
    if (kamar.status === 'Terisi') {
      form.status.disabled = true;
      $('#hintStatusKamar').style.display = 'block';
    }
  }

  const simpan = function () {
    bersihkanErrorForm(form);
    const hasil = validasiDataKamar({
      nomor: form.nomor.value,
      tipe: form.tipe.value,
      harga: form.harga.value,
      status: form.status.value,
      fasilitas: form.fasilitas.value
    }, kamar ? kamar.id : null);

    if (!hasil.valid) {
      tampilkanErrorForm(form, hasil.errors);
      return;
    }

    if (kamar) {
      kamar.nomor = hasil.cleaned.nomor;
      kamar.tipe = hasil.cleaned.tipe;
      kamar.harga = hasil.cleaned.harga;
      kamar.fasilitas = hasil.cleaned.fasilitas;
      if (!form.status.disabled) kamar.status = hasil.cleaned.status;
    } else {
      DB.rooms.push({
        id: uid('KMR'),
        nomor: hasil.cleaned.nomor,
        tipe: hasil.cleaned.tipe,
        harga: hasil.cleaned.harga,
        fasilitas: hasil.cleaned.fasilitas,
        status: hasil.cleaned.status
      });
    }

    sinkronStatusKamar();
    simpanSemua();
    tutupModal();
    renderKamarList();
    toast(kamar ? 'Perubahan kamar tersimpan.' : 'Kamar baru ditambahkan.');
  };

  ikatAksiSimpanModal(overlay, form, simpan);
}

function detailKamar(id) {
  const kamar = getRoom(id);
  if (!kamar) return;
  const penghuni = penghuniKamar(kamar.id);
  const riwayatKamar = DB.tenants.filter(function (item) {
    return item.roomId === kamar.id && item.status === 'Tidak Aktif';
  });
  const daftarFasilitas = Array.isArray(kamar.fasilitas) ? kamar.fasilitas : [];

  bukaModal({
    judul: 'Kamar ' + kamar.nomor,
    sub: 'Kode kamar ' + kamar.id,
    isi: `<dl class="detail">
        <dt>Tipe</dt><dd>${escapeHtml(kamar.tipe)}</dd>
        <dt>Harga sewa</dt><dd>${rupiah(kamar.harga)} / bulan</dd>
        <dt>Status</dt><dd>${badge(kamar.status)}</dd>
        <dt>Fasilitas</dt><dd>${daftarFasilitas.length ? escapeHtml(daftarFasilitas.join(', ')) : '—'}</dd>
        <dt>Penghuni saat ini</dt><dd>${penghuni ? escapeHtml(penghuni.nama) + ' · ' + escapeHtml(penghuni.hp || '-') : '—'}</dd>
        <dt>Pernah dihuni</dt><dd>${riwayatKamar.length ? escapeHtml(riwayatKamar.map(function (item) { return item.nama; }).join(', ')) : '—'}</dd>
      </dl>`,
    footer: `<button class="btn" type="button" data-close>Tutup</button>`
  });
}

function hapusKamar(id) {
  const kamar = getRoom(id);
  if (!kamar) return;
  const penghuni = penghuniKamar(kamar.id);

  const pesanKonfirmasi = penghuni
    ? 'Kamar ' + kamar.nomor + ' sedang ditempati ' + penghuni.nama + '. Jika dilanjutkan, penghuni tersebut ikut dinonaktifkan dan masuk ke riwayat penghuni.'
    : 'Kamar ' + kamar.nomor + ' akan dihapus permanen dari daftar kamar. Tindakan ini tidak bisa dibatalkan.';

  konfirmasi({
    judul: 'Hapus kamar ' + kamar.nomor + '?',
    pesan: pesanKonfirmasi,
    tombol: 'Hapus kamar',
    bahaya: true
  }).then(function (dikonfirmasi) {
    if (!dikonfirmasi) return;
    if (penghuni) {
      penghuni.status = 'Tidak Aktif';
      const hariIni = todayISO();
      penghuni.tglKeluar = penghuni.tglMasuk && hariIni < penghuni.tglMasuk ? penghuni.tglMasuk : hariIni;
    }
    DB.rooms = DB.rooms.filter(function (item) { return item.id !== id; });
    sinkronStatusKamar();
    simpanSemua();
    renderKamarList();
    toast('Kamar ' + kamar.nomor + ' dihapus.', 'warn');
  });
}

HALAMAN.kamar = { judul: 'Data Kamar', sub: 'Kelola kamar, harga, dan ketersediaan', render: renderKamar };
RENDER_ULANG.kamar = function () { renderKamarList(); };
Object.assign(AKSI, {
  'kamar-tambah': function () { formKamar(); },
  'kamar-edit':   function (id) { formKamar(id); },
  'kamar-detail': function (id) { detailKamar(id); },
  'kamar-hapus':  function (id) { hapusKamar(id); }
});
