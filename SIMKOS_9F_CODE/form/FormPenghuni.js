'use strict';

const OPSI_AKTIVITAS = ['Kuliah', 'Sekolah', 'Bekerja (Karyawan)', 'Wiraswasta', 'Magang', 'Freelancer', 'Belum Bekerja', 'Lainnya'];

const OPSI_AGAMA = ['Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Kepercayaan lainnya'];

const OPSI_STATUS_NIKAH = ['Belum Menikah', 'Menikah', 'Cerai Hidup', 'Cerai Mati'];

const OPSI_IDENTITAS = ['KTP', 'SIM', 'KTM', 'Kartu Pelajar'];

const OPSI_HUBUNGAN = ['Ayah', 'Ibu', 'Wali', 'Kakak', 'Saudara', 'Lainnya'];

function kompresGambar(file, sisiMaks, kualitas) {
  return new Promise(function (resolve, reject) {
    const pembaca = new FileReader();
    pembaca.onerror = function () { reject(new Error('Gagal membaca file.')); };
    pembaca.onload = function () {
      const gambar = new Image();
      gambar.onerror = function () { reject(new Error('File bukan gambar yang valid.')); };
      gambar.onload = function () {
        const skala = Math.min(1, sisiMaks / Math.max(gambar.width, gambar.height));
        const kanvas = document.createElement('canvas');
        kanvas.width = Math.max(1, Math.round(gambar.width * skala));
        kanvas.height = Math.max(1, Math.round(gambar.height * skala));
        const ctx = kanvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, kanvas.width, kanvas.height);
        ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
        resolve(kanvas.toDataURL('image/jpeg', kualitas));
      };
      gambar.src = pembaca.result;
    };
    pembaca.readAsDataURL(file);
  });
}

function validasiDataPenghuni(dataInput, idPenghuniEdit) {
  const nama = String(dataInput.nama || '').trim();
  const hp = String(dataInput.hp || '').trim();
  const jk = String(dataInput.jk || 'Laki-laki');
  const roomId = String(dataInput.roomId || '').trim();
  const tglMasuk = String(dataInput.tglMasuk || '').trim();
  const status = String(dataInput.status || 'Aktif');
  const tglKeluar = String(dataInput.tglKeluar || '').trim();
  const alamat = String(dataInput.alamat || '').trim();
  const aktivitas = String(dataInput.aktivitas || '').trim();
  const agama = String(dataInput.agama || '').trim();
  const statusNikah = String(dataInput.statusNikah || '').trim();
  const jenisIdentitas = OPSI_IDENTITAS.indexOf(dataInput.jenisIdentitas) > -1 ? dataInput.jenisIdentitas : 'KTP';
  const fotoIdentitas = String(dataInput.fotoIdentitas || '');
  const kdNama = String(dataInput.kdNama || '').trim();
  const kdHubungan = String(dataInput.kdHubungan || '').trim();
  const kdHp = String(dataInput.kdHp || '').trim();
  const errors = {};

  if (!nama) {
    errors.nama = 'Nama wajib diisi.';
  }

  if (!aktivitas) {
    errors.aktivitas = 'Status aktivitas wajib diisi.';
  }

  if (!agama) {
    errors.agama = 'Agama wajib dipilih.';
  }
  if (!statusNikah) {
    errors.statusNikah = 'Status pernikahan wajib dipilih.';
  }

  if (!fotoIdentitas) {
    errors.fotoIdentitas = 'Foto identitas (KTP/SIM/KTM/Kartu Pelajar) wajib diunggah.';
  }

  if (!kdNama) {
    errors.kdNama = 'Nama kontak darurat wajib diisi.';
  }
  if (!kdHubungan) {
    errors.kdHubungan = 'Hubungan wajib diisi.';
  }
  if (!kdHp) {
    errors.kdHp = 'Nomor telepon kontak darurat wajib diisi.';
  } else if (!validasiNomorTelepon(kdHp, false) && !validasiNomorTelepon(kdHp, true)) {
    errors.kdHp = 'Format nomor telepon tidak valid. Contoh: 081234567890.';
  }

  if (!hp) {
    errors.hp = 'Nomor HP wajib diisi.';
  } else if (!validasiNomorTelepon(hp, true)) {
    errors.hp = 'Format nomor HP tidak valid. Contoh: 081234567890.';
  }

  if (!roomId) {
    errors.roomId = 'Kamar wajib dipilih.';
  } else if (status === 'Aktif') {
    const kamarTujuan = getRoom(roomId);
    if (!kamarTujuan) {
      errors.roomId = 'Kamar yang dipilih sudah tidak tersedia.';
    } else if (kamarTujuan.status === 'Maintenance') {
      errors.roomId = 'Kamar sedang dalam perbaikan (Maintenance) dan tidak dapat ditempati.';
    } else {
      const ditempatiPenghuniLain = DB.tenants.some(function (penghuni) {
        return penghuni.status === 'Aktif' && penghuni.roomId === roomId && (!idPenghuniEdit || penghuni.id !== idPenghuniEdit);
      });
      if (ditempatiPenghuniLain) {
        errors.roomId = 'Kamar ini sudah memiliki penghuni aktif.';
      }
    }
  }

  if (!tglMasuk || !adalahTanggalIsoValid(tglMasuk)) {
    errors.tglMasuk = 'Tanggal masuk wajib diisi.';
  }

  if (status === 'Tidak Aktif') {
    if (!tglKeluar || !adalahTanggalIsoValid(tglKeluar)) {
      errors.tglKeluar = 'Tanggal keluar wajib diisi.';
    } else if (tglMasuk && tglKeluar < tglMasuk) {
      errors.tglKeluar = 'Tanggal keluar tidak boleh sebelum tanggal masuk.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors: errors,
    cleaned: {
      nama: nama,
      hp: hp,
      jk: jk,
      roomId: roomId,
      tglMasuk: tglMasuk,
      tglKeluar: status === 'Tidak Aktif' ? tglKeluar : '',
      alamat: alamat,
      status: status,
      aktivitas: aktivitas,
      agama: agama,
      statusNikah: statusNikah,
      jenisIdentitas: jenisIdentitas,
      fotoIdentitas: fotoIdentitas,
      kdNama: kdNama,
      kdHubungan: kdHubungan,
      kdHp: kdHp
    }
  };
}

function validasiKeluarPenghuni(tglMasuk, tglKeluarInput) {
  const tglKeluar = String(tglKeluarInput || '').trim();
  if (!tglKeluar || !adalahTanggalIsoValid(tglKeluar)) {
    return { valid: false, pesan: 'Tanggal keluar wajib diisi.' };
  }
  if (tglKeluar < tglMasuk) {
    return { valid: false, pesan: 'Tanggal keluar tidak boleh sebelum tanggal masuk.' };
  }
  return { valid: true, pesan: '' };
}

function renderPenghuni() {
  $('#content').innerHTML = `
    <div class="toolbar">
      <div class="search">${IKON.search}
        <input type="text" placeholder="Cari nama, nomor HP, atau kamar" data-filter="penghuni.q" value="${escapeHtml(ui.penghuni.q)}" />
      </div>
      <select data-filter="penghuni.status">
        <option value="all">Semua status</option>
        <option value="Aktif">Aktif</option>
        <option value="Tidak Aktif">Tidak aktif</option>
      </select>
      <div class="toolbar__spacer"></div>
      <button class="btn btn--primary" type="button" data-action="penghuni-tambah">${IKON.plus} Tambah penghuni</button>
    </div>
    <div class="card card__body--flush" id="listArea"></div>`;

  $('[data-filter="penghuni.status"]').value = ui.penghuni.status;
  renderPenghuniList();
}

function filterPenghuni() {
  const kataKunci = ui.penghuni.q.toLowerCase().trim();
  return DB.tenants.filter(function (penghuni) {
    const nama = String(penghuni.nama || '').toLowerCase();
    const hp = String(penghuni.hp || '').toLowerCase();
    const kamar = nomorKamar(penghuni.roomId).toLowerCase();
    const cocokTeks = !kataKunci || nama.indexOf(kataKunci) > -1 || hp.indexOf(kataKunci) > -1 || kamar.indexOf(kataKunci) > -1;
    const cocokStatus = ui.penghuni.status === 'all' || penghuni.status === ui.penghuni.status;
    return cocokTeks && cocokStatus;
  }).sort(function (a, b) {
    return String(a.nama || '').localeCompare(String(b.nama || ''));
  });
}

function renderPenghuniList() {
  const semuaPenghuni = filterPenghuni();
  const totalHalaman = Math.max(1, Math.ceil(semuaPenghuni.length / PER_PAGE));
  if (ui.penghuni.page > totalHalaman) ui.penghuni.page = totalHalaman;
  const dataHalaman = potongHalaman(semuaPenghuni, ui.penghuni.page);

  const area = $('#listArea');
  if (!area) return;

  if (!semuaPenghuni.length) {
    area.innerHTML = htmlKosong('Penghuni tidak ditemukan', 'Coba ubah kata kunci atau filter status.');
    return;
  }

  area.innerHTML = `
    <div class="tablewrap">
      <table class="tbl">
        <thead><tr>
          <th>Penghuni</th><th>Aktivitas</th><th>Jenis kelamin</th><th>Kamar</th><th>Tanggal masuk</th><th>Status</th><th></th>
        </tr></thead>
        <tbody>${dataHalaman.map(function (penghuni) {
          return `<tr>
            <td><div class="name">${escapeHtml(penghuni.nama)}</div><div class="sub">${escapeHtml(penghuni.hp || '-')}</div></td>
            <td>${escapeHtml(penghuni.aktivitas || '-')}${penghuni.fotoIdentitas ? ' <span class="chip" title="Foto ' + escapeHtml(penghuni.jenisIdentitas || 'identitas') + ' terlampir">' + escapeHtml(penghuni.jenisIdentitas || 'ID') + '</span>' : ''}</td>
            <td>${escapeHtml(penghuni.jk || '-')}</td>
            <td>${escapeHtml(nomorKamar(penghuni.roomId))}</td>
            <td class="nowrap">${escapeHtml(labelTanggal(penghuni.tglMasuk))}</td>
            <td>${badge(penghuni.status)}</td>
            <td><div class="rowact">
              <button class="btn btn--sm" type="button" data-action="penghuni-detail" data-id="${escapeHtml(penghuni.id)}">Detail</button>
              <button class="btn btn--sm" type="button" data-action="penghuni-edit" data-id="${escapeHtml(penghuni.id)}">Edit</button>
              ${penghuni.status === 'Aktif'
                ? `<button class="btn btn--sm btn--ghost" type="button" data-action="penghuni-nonaktif" data-id="${escapeHtml(penghuni.id)}">Nonaktifkan</button>`
                : `<button class="btn btn--sm btn--ghost" type="button" data-action="penghuni-hapus" data-id="${escapeHtml(penghuni.id)}">Hapus</button>`}
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>
    ${htmlPager('penghuni', semuaPenghuni.length, ui.penghuni.page)}`;
}

function opsiKamar(kamarTerpilihId, modeEdit) {
  const daftarOpsi = DB.rooms.filter(function (kamar) {
    if (kamar.id === kamarTerpilihId) return true;
    return kamar.status === 'Kosong';
  }).map(function (kamar) {
    const keteranganTambahan = kamar.id === kamarTerpilihId && kamar.status !== 'Kosong'
      ? ' [' + kamar.status + ']'
      : '';
    return `<option value="${escapeHtml(kamar.id)}" ${kamar.id === kamarTerpilihId ? 'selected' : ''}>Kamar ${escapeHtml(kamar.nomor)} — ${escapeHtml(kamar.tipe)} (${rupiah(kamar.harga)})${escapeHtml(keteranganTambahan)}</option>`;
  });

  if (modeEdit && kamarTerpilihId && !getRoom(kamarTerpilihId)) {
    daftarOpsi.unshift(`<option value="${escapeHtml(kamarTerpilihId)}" selected>Kamar lama (${escapeHtml(kamarTerpilihId)} — sudah dihapus)</option>`);
  }

  return daftarOpsi.join('');
}

function formPenghuni(id) {
  const penghuni = id ? getTenant(id) : null;
  const pilihanKamar = opsiKamar(penghuni ? penghuni.roomId : '', Boolean(penghuni));

  if (!pilihanKamar) {
    toast('Tidak ada kamar kosong. Tambah kamar dulu.', 'warn');
    return;
  }

  const overlay = bukaModal({
    judul: penghuni ? 'Edit data ' + penghuni.nama : 'Tambah penghuni baru',
    sub: 'Satu kamar hanya boleh ditempati satu penghuni aktif.',
    isi: `
      <form id="formPenghuni" novalidate>
        <div class="form-grid">
          <label class="field">
            <span>Nama lengkap *</span>
            <input type="text" name="nama" value="${escapeHtml(penghuni ? penghuni.nama : '')}" placeholder="Contoh: Rani Puspita" />
            <small class="err" data-err="nama"></small>
          </label>
          <label class="field">
            <span>Nomor HP *</span>
            <input type="text" name="hp" value="${escapeHtml(penghuni ? penghuni.hp : '')}" placeholder="08xxxxxxxxxx" />
            <small class="err" data-err="hp"></small>
          </label>
          <label class="field">
            <span>Status aktivitas *</span>
            <select name="aktivitasPilih">
              <option value="">— Pilih aktivitas —</option>
              ${OPSI_AKTIVITAS.map(function (opsi) { return `<option value="${escapeHtml(opsi)}">${escapeHtml(opsi)}</option>`; }).join('')}
            </select>
            <small class="err" data-err="aktivitas"></small>
          </label>
          <label class="field" id="wrapAktivitasLain" style="display:none">
            <span>Sebutkan aktivitas</span>
            <input type="text" name="aktivitasLain" placeholder="Contoh: Magang di kantor" />
          </label>
          <label class="field">
            <span>Jenis kelamin *</span>
            <select name="jk">
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
            <small class="err" data-err="jk"></small>
          </label>
          <label class="field">
            <span>Agama *</span>
            <select name="agama">
              <option value="">— Pilih agama —</option>
              ${OPSI_AGAMA.map(function (opsi) { return `<option value="${escapeHtml(opsi)}">${escapeHtml(opsi)}</option>`; }).join('')}
            </select>
            <small class="err" data-err="agama"></small>
          </label>
          <label class="field">
            <span>Status pernikahan *</span>
            <select name="statusNikah">
              <option value="">— Pilih status —</option>
              ${OPSI_STATUS_NIKAH.map(function (opsi) { return `<option value="${escapeHtml(opsi)}">${escapeHtml(opsi)}</option>`; }).join('')}
            </select>
            <small class="err" data-err="statusNikah"></small>
          </label>
          <label class="field">
            <span>Kamar *</span>
            <select name="roomId">${pilihanKamar}</select>
            <small class="err" data-err="roomId"></small>
          </label>
          <label class="field">
            <span>Tanggal masuk *</span>
            <input type="date" name="tglMasuk" value="${escapeHtml(penghuni ? penghuni.tglMasuk : todayISO())}" />
            <small class="err" data-err="tglMasuk"></small>
          </label>
          <label class="field">
            <span>Status penghuni</span>
            <select name="status">
              <option value="Aktif">Aktif</option>
              <option value="Tidak Aktif">Tidak aktif (sudah keluar)</option>
            </select>
            <small class="err" data-err="status"></small>
          </label>
          <label class="field full" id="wrapKeluar" style="display:none">
            <span>Tanggal keluar *</span>
            <input type="date" name="tglKeluar" value="${escapeHtml(penghuni ? penghuni.tglKeluar : '')}" />
            <small class="err" data-err="tglKeluar"></small>
          </label>
          <label class="field full">
            <span>Alamat asal</span>
            <textarea name="alamat" placeholder="Alamat rumah penghuni">${escapeHtml(penghuni ? penghuni.alamat : '')}</textarea>
            <small class="err" data-err="alamat"></small>
          </label>
          <div class="field full">
            <span>Foto identitas (KTP / SIM / KTM / Kartu Pelajar) *</span>
            <div class="identitas-upload">
              <div class="identitas-upload__preview" id="identitasPreview"><span class="muted">Belum ada foto</span></div>
              <div class="identitas-upload__act">
                <select name="jenisIdentitas" aria-label="Jenis identitas">
                  ${OPSI_IDENTITAS.map(function (opsi) { return `<option value="${escapeHtml(opsi)}">${escapeHtml(opsi)}</option>`; }).join('')}
                </select>
                <input type="file" id="identitasFile" accept="image/png,image/jpeg,image/webp" hidden />
                <button class="btn btn--sm" type="button" id="identitasPilih">Pilih foto…</button>
                <button class="btn btn--sm btn--ghost" type="button" id="identitasHapus" style="display:none">Hapus foto</button>
                <small class="hint">Unggah KTP / SIM / KTM / Kartu Pelajar. JPG/PNG/WebP, maks 5 MB; otomatis dikecilkan.</small>
                <small class="err" data-err="fotoIdentitas"></small>
              </div>
            </div>
          </div>
          <div class="field full">
            <h4 class="form-section">Kontak darurat (orang tua / wali)</h4>
          </div>
          <label class="field">
            <span>Nama *</span>
            <input type="text" name="kdNama" value="${escapeHtml(penghuni ? penghuni.kdNama : '')}" placeholder="Nama orang tua / wali" />
            <small class="err" data-err="kdNama"></small>
          </label>
          <label class="field">
            <span>Hubungan *</span>
            <select name="kdHubunganPilih">
              <option value="">— Pilih hubungan —</option>
              ${OPSI_HUBUNGAN.map(function (opsi) { return `<option value="${escapeHtml(opsi)}">${escapeHtml(opsi)}</option>`; }).join('')}
            </select>
            <small class="err" data-err="kdHubungan"></small>
          </label>
          <label class="field" id="wrapHubunganLain" style="display:none">
            <span>Sebutkan hubungan</span>
            <input type="text" name="kdHubunganLain" placeholder="Contoh: Paman" />
          </label>
          <label class="field">
            <span>Nomor telepon *</span>
            <input type="text" name="kdHp" value="${escapeHtml(penghuni ? penghuni.kdHp : '')}" placeholder="08xxxxxxxxxx" />
            <small class="err" data-err="kdHp"></small>
          </label>
        </div>
      </form>`,
    footer: `<button class="btn" type="button" data-close>Batal</button>
             <button class="btn btn--primary" type="button" data-simpan>${penghuni ? 'Simpan perubahan' : 'Simpan penghuni'}</button>`,
    lebar: 'wide'
  });

  const form = $('#formPenghuni');
  if (penghuni) {
    form.jk.value = penghuni.jk || 'Laki-laki';
    form.status.value = penghuni.status;
  }

  if (penghuni) {
    form.agama.value = penghuni.agama || '';
    form.statusNikah.value = penghuni.statusNikah || '';
  }

  const aktivitasTersimpan = penghuni ? String(penghuni.aktivitas || '') : '';
  if (aktivitasTersimpan) {
    if (OPSI_AKTIVITAS.indexOf(aktivitasTersimpan) > -1) {
      form.aktivitasPilih.value = aktivitasTersimpan;
    } else {
      form.aktivitasPilih.value = 'Lainnya';
      form.aktivitasLain.value = aktivitasTersimpan;
    }
  }
  const aturAktivitasLain = function () {
    $('#wrapAktivitasLain').style.display = form.aktivitasPilih.value === 'Lainnya' ? 'block' : 'none';
  };
  form.aktivitasPilih.addEventListener('change', aturAktivitasLain);
  aturAktivitasLain();

  const hubunganTersimpan = penghuni ? String(penghuni.kdHubungan || '') : '';
  if (hubunganTersimpan) {
    if (OPSI_HUBUNGAN.indexOf(hubunganTersimpan) > -1) {
      form.kdHubunganPilih.value = hubunganTersimpan;
    } else {
      form.kdHubunganPilih.value = 'Lainnya';
      form.kdHubunganLain.value = hubunganTersimpan;
    }
  }
  const aturHubunganLain = function () {
    $('#wrapHubunganLain').style.display = form.kdHubunganPilih.value === 'Lainnya' ? 'block' : 'none';
  };
  form.kdHubunganPilih.addEventListener('change', aturHubunganLain);
  aturHubunganLain();

  form.jenisIdentitas.value = penghuni && penghuni.jenisIdentitas ? penghuni.jenisIdentitas : 'KTP';
  let fotoIdentitasBaru = penghuni ? (penghuni.fotoIdentitas || '') : '';
  const tampilkanPratinjauIdentitas = function () {
    $('#identitasPreview').innerHTML = fotoIdentitasBaru
      ? '<img src="' + fotoIdentitasBaru + '" alt="Pratinjau foto identitas" />'
      : '<span class="muted">Belum ada foto</span>';
    $('#identitasHapus').style.display = fotoIdentitasBaru ? 'inline-flex' : 'none';
    $('#identitasPilih').textContent = fotoIdentitasBaru ? 'Ganti foto…' : 'Pilih foto…';
  };
  tampilkanPratinjauIdentitas();
  $('#identitasPilih').addEventListener('click', function () { $('#identitasFile').click(); });
  $('#identitasHapus').addEventListener('click', function () {
    fotoIdentitasBaru = '';
    $('#identitasFile').value = '';
    tampilkanPratinjauIdentitas();
  });
  $('#identitasFile').addEventListener('change', function (event) {
    const berkas = event.target.files && event.target.files[0];
    const penandaError = form.querySelector('[data-err="fotoIdentitas"]');
    penandaError.textContent = '';
    if (!berkas) return;
    if (!/^image\/(jpeg|png|webp)$/.test(berkas.type)) {
      penandaError.textContent = 'Format harus JPG, PNG, atau WebP.';
      event.target.value = '';
      return;
    }
    if (berkas.size > 5 * 1024 * 1024) {
      penandaError.textContent = 'Ukuran file maksimal 5 MB.';
      event.target.value = '';
      return;
    }
    kompresGambar(berkas, 1000, 0.72).then(function (hasilKompres) {
      fotoIdentitasBaru = hasilKompres;
      tampilkanPratinjauIdentitas();
    }).catch(function (galat) {
      penandaError.textContent = galat.message;
    });
  });

  const aturTampilanKeluar = function () {
    $('#wrapKeluar').style.display = form.status.value === 'Tidak Aktif' ? 'block' : 'none';
  };
  form.status.addEventListener('change', aturTampilanKeluar);
  aturTampilanKeluar();

  const simpan = function () {
    bersihkanErrorForm(form);
    const hasil = validasiDataPenghuni({
      nama: form.nama.value,
      hp: form.hp.value,
      jk: form.jk.value,
      roomId: form.roomId.value,
      tglMasuk: form.tglMasuk.value,
      status: form.status.value,
      tglKeluar: form.tglKeluar.value,
      alamat: form.alamat.value,
      agama: form.agama.value,
      statusNikah: form.statusNikah.value,
      kdNama: form.kdNama.value,
      kdHubungan: form.kdHubunganPilih.value === 'Lainnya'
        ? (form.kdHubunganLain.value.trim() || 'Lainnya')
        : form.kdHubunganPilih.value,
      kdHp: form.kdHp.value,
      jenisIdentitas: form.jenisIdentitas.value,
      aktivitas: form.aktivitasPilih.value === 'Lainnya'
        ? (form.aktivitasLain.value.trim() || 'Lainnya')
        : form.aktivitasPilih.value,
      fotoIdentitas: fotoIdentitasBaru
    }, penghuni ? penghuni.id : null);

    if (!hasil.valid) {
      tampilkanErrorForm(form, hasil.errors);
      return;
    }

    const salinanLama = penghuni ? Object.assign({}, penghuni) : null;
    let entriBaru = null;
    if (penghuni) {
      Object.assign(penghuni, hasil.cleaned);
    } else {
      entriBaru = Object.assign({ id: uid('PGH') }, hasil.cleaned);
      DB.tenants.push(entriBaru);
    }

    sinkronStatusKamar();
    if (!simpanSemua()) {
      if (penghuni) Object.assign(penghuni, salinanLama);
      else DB.tenants = DB.tenants.filter(function (item) { return item !== entriBaru; });
      sinkronStatusKamar();
      return;
    }
    tutupModal();
    renderPenghuniList();
    toast(penghuni ? 'Data penghuni diperbarui.' : 'Penghuni baru ditambahkan.');
  };

  ikatAksiSimpanModal(overlay, form, simpan);
}

function detailPenghuni(id) {
  const penghuni = getTenant(id);
  if (!penghuni) return;
  const daftarTagihan = DB.payments
    .filter(function (item) { return item.tenantId === penghuni.id; })
    .sort(function (a, b) { return a.bulan < b.bulan ? 1 : -1; });
  const totalTunggakan = daftarTagihan
    .filter(function (item) { return statusBayar(item) !== 'Lunas'; })
    .reduce(function (akumulasi, item) { return akumulasi + sisaTagihan(item); }, 0);

  const overlayDetail = bukaModal({
    judul: penghuni.nama,
    sub: 'Kode penghuni ' + penghuni.id,
    isi: `
      <dl class="detail">
        <dt>Agama</dt><dd>${escapeHtml(penghuni.agama || '—')}</dd>
        <dt>Status pernikahan</dt><dd>${escapeHtml(penghuni.statusNikah || '—')}</dd>
        <dt>Status aktivitas</dt><dd>${escapeHtml(penghuni.aktivitas || '—')}</dd>
        <dt>Nomor HP</dt><dd>${escapeHtml(penghuni.hp || '—')}</dd>
        <dt>Jenis kelamin</dt><dd>${escapeHtml(penghuni.jk || '—')}</dd>
        <dt>Kamar</dt><dd>${escapeHtml(nomorKamar(penghuni.roomId))}</dd>
        <dt>Tanggal masuk</dt><dd>${escapeHtml(labelTanggal(penghuni.tglMasuk))}</dd>
        ${penghuni.tglKeluar ? `<dt>Tanggal keluar</dt><dd>${escapeHtml(labelTanggal(penghuni.tglKeluar))}</dd>` : ''}
        <dt>Alamat asal</dt><dd>${penghuni.alamat ? escapeHtml(penghuni.alamat) : '—'}</dd>
        <dt>Status</dt><dd>${badge(penghuni.status)}</dd>
        <dt>Tunggakan</dt><dd>${totalTunggakan ? rupiah(totalTunggakan) : 'Tidak ada'}</dd>
        <dt>Kontak darurat</dt><dd>${penghuni.kdNama
          ? escapeHtml(penghuni.kdNama) + ' <span class="muted" style="font-weight:400">(' + escapeHtml(penghuni.kdHubungan || '—') + ')</span><br>' + escapeHtml(penghuni.kdHp || '—')
          : '<span class="muted" style="font-weight:400">Belum diisi</span>'}</dd>
        <dt>Foto ${escapeHtml(penghuni.jenisIdentitas || 'identitas')}</dt><dd>${penghuni.fotoIdentitas
          ? `<button type="button" class="identitas-thumbbtn" data-action="identitas-lihat" data-id="${escapeHtml(penghuni.id)}" title="Klik untuk memperbesar"><img class="identitas-thumb" src="${penghuni.fotoIdentitas}" alt="Foto ${escapeHtml(penghuni.jenisIdentitas || 'identitas')} ${escapeHtml(penghuni.nama)}" /></button>`
          : '<span class="muted" style="font-weight:400">Belum diunggah</span>'}</dd>
      </dl>
      <h4 style="margin:18px 0 8px;font-size:14.5px">Riwayat pembayaran</h4>
      ${daftarTagihan.length ? `<div class="tablewrap"><table class="tbl">
        <thead><tr><th>Bulan</th><th>Tagihan</th><th>Dibayar</th><th>Status</th></tr></thead>
        <tbody>${daftarTagihan.slice(0, 8).map(function (item) {
          return `<tr><td class="nowrap">${escapeHtml(labelBulan(item.bulan))}</td><td>${rupiah(item.tagihan)}</td>
                  <td>${rupiah(item.dibayar)}</td><td>${badge(statusBayar(item))}</td></tr>`;
        }).join('')}</tbody></table></div>`
      : '<p class="muted">Belum ada data pembayaran.</p>'}`,
    footer: `<button class="btn" type="button" data-close>Tutup</button>`,
    lebar: 'wide'
  });
  const tombolIdentitas = overlayDetail.querySelector('[data-action="identitas-lihat"]');
  if (tombolIdentitas) tombolIdentitas.addEventListener('click', function () { lihatFotoIdentitas(penghuni.id); });
}

function lihatFotoIdentitas(id) {
  const penghuni = getTenant(id);
  if (!penghuni || !penghuni.fotoIdentitas) return;
  const overlay = bukaModal({
    judul: 'Foto ' + (penghuni.jenisIdentitas || 'identitas') + ' — ' + penghuni.nama,
    sub: 'Kamar ' + nomorKamar(penghuni.roomId),
    isi: `<img class="identitas-full" src="${penghuni.fotoIdentitas}" alt="Foto ${escapeHtml(penghuni.jenisIdentitas || 'identitas')} ${escapeHtml(penghuni.nama)}" />`,
    footer: `<button class="btn" type="button" data-kembali>Kembali</button>`,
    lebar: 'wide'
  });
  overlay.querySelector('[data-kembali]').addEventListener('click', function () { detailPenghuni(id); });
}

function nonaktifkanPenghuni(id) {
  const penghuni = getTenant(id);
  if (!penghuni) return;

  const overlay = bukaModal({
    judul: 'Nonaktifkan ' + penghuni.nama + '?',
    sub: 'Data penghuni tetap tersimpan dan pindah ke Riwayat Penghuni.',
    isi: `
      <form id="formKeluar" novalidate>
        <label class="field">
          <span>Tanggal keluar *</span>
          <input type="date" name="tglKeluar" value="${todayISO()}" />
          <small class="err" data-err="tglKeluar"></small>
        </label>
        <p class="muted" style="font-size:13.5px">Kamar ${escapeHtml(nomorKamar(penghuni.roomId))} otomatis berubah menjadi kosong.</p>
      </form>`,
    footer: `<button class="btn" type="button" data-close>Batal</button>
             <button class="btn btn--primary" type="button" data-simpan>Nonaktifkan</button>`,
    lebar: 'narrow'
  });

  const form = $('#formKeluar');
  const simpan = function () {
    bersihkanErrorForm(form);
    const cekKeluar = validasiKeluarPenghuni(penghuni.tglMasuk, form.tglKeluar.value);
    if (!cekKeluar.valid) {
      tampilkanErrorForm(form, { tglKeluar: cekKeluar.pesan });
      return;
    }

    penghuni.status = 'Tidak Aktif';
    penghuni.tglKeluar = form.tglKeluar.value.trim();
    sinkronStatusKamar();
    simpanSemua();
    tutupModal();
    renderPenghuniList();
    toast(penghuni.nama + ' dipindahkan ke riwayat penghuni.');
  };

  ikatAksiSimpanModal(overlay, form, simpan);
}

function hapusPenghuni(id) {
  const penghuni = getTenant(id);
  if (!penghuni) return;
  const jumlahBayar = DB.payments.filter(function (item) { return item.tenantId === penghuni.id; }).length;

  konfirmasi({
    judul: 'Hapus data ' + penghuni.nama + '?',
    pesan: 'Data penghuni beserta ' + jumlahBayar + ' catatan pembayarannya akan hilang permanen. Untuk penghuni yang sekadar pindah keluar, gunakan tombol Nonaktifkan agar riwayat tetap tersimpan.',
    tombol: 'Hapus permanen',
    bahaya: true
  }).then(function (dikonfirmasi) {
    if (!dikonfirmasi) return;
    DB.tenants = DB.tenants.filter(function (item) { return item.id !== id; });
    DB.payments = DB.payments.filter(function (item) { return item.tenantId !== id; });
    sinkronStatusKamar();
    simpanSemua();
    if (ui.page === 'riwayat') renderRiwayatList();
    else renderPenghuniList();
    toast('Data penghuni dihapus.', 'warn');
  });
}

HALAMAN.penghuni = { judul: 'Data Penghuni', sub: 'Data penyewa yang tinggal di kos', render: renderPenghuni };
RENDER_ULANG.penghuni = function () { renderPenghuniList(); };
Object.assign(AKSI, {
  'penghuni-tambah':   function () { formPenghuni(); },
  'penghuni-edit':     function (id) { formPenghuni(id); },
  'penghuni-detail':   function (id) { detailPenghuni(id); },
  'identitas-lihat':   function (id) { lihatFotoIdentitas(id); },
  'penghuni-nonaktif': function (id) { nonaktifkanPenghuni(id); },
  'penghuni-hapus':    function (id) { hapusPenghuni(id); }
});
