'use strict';

function validasiPembayaran(dataInput, idPembayaranEdit) {
  const tenantId = String(dataInput.tenantId || '').trim();
  const bulan = String(dataInput.bulan || '').trim();
  const jatuhTempo = String(dataInput.jatuhTempo || '').trim();
  const tagihanMentah = dataInput.tagihan;
  const dibayarMentah = dataInput.dibayar === '' || dataInput.dibayar === undefined || dataInput.dibayar === null
    ? 0
    : dataInput.dibayar;
  let tglBayar = String(dataInput.tglBayar || '').trim();
  const errors = {};

  if (!tenantId || !getTenant(tenantId)) {
    errors.tenantId = 'Penghuni wajib dipilih.';
  }

  if (!bulan || !REGEX_BULAN_ISO.test(bulan)) {
    errors.bulan = 'Bulan pembayaran wajib diisi.';
  }

  if (!jatuhTempo || !adalahTanggalIsoValid(jatuhTempo)) {
    errors.jatuhTempo = 'Tanggal jatuh tempo wajib diisi.';
  }

  const tagihanValid = adalahBilanganBulatValid(tagihanMentah, 1);
  const tagihan = tagihanValid ? Math.trunc(Number(tagihanMentah)) : 0;
  if (!tagihanValid) {
    errors.tagihan = 'Jumlah tagihan harus berupa angka bulat lebih dari 0.';
  }

  const angkaDibayar = Number(dibayarMentah);
  if (typeof dibayarMentah === 'string' && dibayarMentah.trim() !== '' && !Number.isFinite(angkaDibayar)) {
    errors.dibayar = 'Jumlah dibayar harus berupa angka bulat yang valid.';
  } else if (!Number.isFinite(angkaDibayar) || !Number.isInteger(angkaDibayar)) {
    errors.dibayar = 'Jumlah dibayar harus berupa angka bulat (tanpa desimal).';
  } else if (angkaDibayar < 0) {
    errors.dibayar = 'Jumlah dibayar tidak boleh negatif.';
  } else if (tagihanValid && angkaDibayar > tagihan) {
    errors.dibayar = 'Jumlah dibayar tidak boleh melebihi tagihan.';
  }

  if (tenantId && bulan && !errors.bulan) {
    const tagihanGanda = DB.payments.some(function (item) {
      return item.tenantId === tenantId && item.bulan === bulan && (!idPembayaranEdit || item.id !== idPembayaranEdit);
    });
    if (tagihanGanda) {
      errors.bulan = 'Penghuni ini sudah punya tagihan untuk bulan tersebut.';
    }
  }

  const dibayarBersih = Number.isFinite(angkaDibayar) ? Math.trunc(angkaDibayar) : 0;
  if (dibayarBersih > 0 && !tglBayar) tglBayar = todayISO();
  if (dibayarBersih === 0) tglBayar = '';

  return {
    valid: Object.keys(errors).length === 0,
    errors: errors,
    cleaned: {
      tenantId: tenantId,
      bulan: bulan,
      jatuhTempo: jatuhTempo,
      tagihan: tagihan,
      dibayar: dibayarBersih,
      tglBayar: tglBayar
    }
  };
}

function daftarBulanTersedia() {
  const himpunanBulan = {};
  DB.payments.forEach(function (pembayaran) {
    if (pembayaran.bulan) himpunanBulan[pembayaran.bulan] = true;
  });
  return Object.keys(himpunanBulan).sort().reverse();
}

function renderPembayaran() {
  const bulanTersedia = daftarBulanTersedia();
  if (ui.bayar.bulan !== 'all' && bulanTersedia.indexOf(ui.bayar.bulan) === -1) {
    ui.bayar.bulan = 'all';
  }

  const opsiBulan = bulanTersedia.map(function (kunciBulan) {
    return `<option value="${escapeHtml(kunciBulan)}">${escapeHtml(labelBulan(kunciBulan))}</option>`;
  }).join('');

  $('#content').innerHTML = `
    <div class="toolbar">
      <div class="search">${IKON.search}
        <input type="text" placeholder="Cari nama penghuni atau kamar" data-filter="bayar.q" value="${escapeHtml(ui.bayar.q)}" />
      </div>
      <select data-filter="bayar.bulan"><option value="all">Semua bulan</option>${opsiBulan}</select>
      <select data-filter="bayar.status">
        <option value="all">Semua status</option>
        <option value="Lunas">Lunas</option>
        <option value="Sebagian">Sebagian</option>
        <option value="Belum Bayar">Belum bayar</option>
        <option value="Terlambat">Terlambat</option>
      </select>
      <div class="toolbar__spacer"></div>
      <button class="btn btn--primary" type="button" data-action="bayar-tambah">${IKON.plus} Tambah pembayaran</button>
    </div>
    <div class="card card__body--flush" id="listArea"></div>`;

  $('[data-filter="bayar.bulan"]').value = ui.bayar.bulan;
  $('[data-filter="bayar.status"]').value = ui.bayar.status;
  renderBayarList();
}

function filterBayar() {
  const kataKunci = ui.bayar.q.toLowerCase().trim();
  return DB.payments.filter(function (pembayaran) {
    const nama = namaPenghuni(pembayaran.tenantId).toLowerCase();
    const kamar = nomorKamar(pembayaran.roomId).toLowerCase();
    const cocokTeks = !kataKunci || nama.indexOf(kataKunci) > -1 || kamar.indexOf(kataKunci) > -1;
    const cocokBulan = ui.bayar.bulan === 'all' || pembayaran.bulan === ui.bayar.bulan;
    const cocokStatus = ui.bayar.status === 'all' || statusBayar(pembayaran) === ui.bayar.status;
    return cocokTeks && cocokBulan && cocokStatus;
  }).sort(function (a, b) {
    if (a.bulan !== b.bulan) return a.bulan < b.bulan ? 1 : -1;
    return namaPenghuni(a.tenantId).localeCompare(namaPenghuni(b.tenantId));
  });
}

function renderBayarList() {
  const semuaTagihan = filterBayar();
  const totalHalaman = Math.max(1, Math.ceil(semuaTagihan.length / PER_PAGE));
  if (ui.bayar.page > totalHalaman) ui.bayar.page = totalHalaman;
  const dataHalaman = potongHalaman(semuaTagihan, ui.bayar.page);

  const area = $('#listArea');
  if (!area) return;

  if (!semuaTagihan.length) {
    area.innerHTML = htmlKosong('Data pembayaran tidak ditemukan', 'Ubah filter, atau tambahkan tagihan baru.');
    return;
  }

  area.innerHTML = `
    <div class="tablewrap">
      <table class="tbl">
        <thead><tr>
          <th>Penghuni</th><th>Bulan</th><th>Jatuh tempo</th>
          <th class="right">Tagihan</th><th class="right">Dibayar</th><th class="right">Sisa</th>
          <th>Status</th><th></th>
        </tr></thead>
        <tbody>${dataHalaman.map(function (pembayaran) {
          const status = statusBayar(pembayaran);
          const nominalSisa = sisaTagihan(pembayaran);
          return `<tr>
            <td><div class="name">${escapeHtml(namaPenghuni(pembayaran.tenantId))}</div>
                <div class="sub">Kamar ${escapeHtml(nomorKamar(pembayaran.roomId))}</div></td>
            <td class="nowrap">${escapeHtml(labelBulanSingkat(pembayaran.bulan))}</td>
            <td class="nowrap">${escapeHtml(labelTanggal(pembayaran.jatuhTempo))}</td>
            <td class="right nowrap">${rupiah(pembayaran.tagihan)}</td>
            <td class="right nowrap">${rupiah(pembayaran.dibayar)}</td>
            <td class="right nowrap">${nominalSisa ? rupiah(nominalSisa) : '—'}</td>
            <td>${badge(status)}</td>
            <td><div class="rowact">
              ${status !== 'Lunas' ? `<button class="btn btn--sm" type="button" data-action="bayar-lunas" data-id="${escapeHtml(pembayaran.id)}">Tandai lunas</button>` : ''}
              <button class="btn btn--sm" type="button" data-action="bayar-edit" data-id="${escapeHtml(pembayaran.id)}">Edit</button>
              <button class="btn btn--sm btn--ghost" type="button" data-action="bayar-hapus" data-id="${escapeHtml(pembayaran.id)}">Hapus</button>
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>
    ${htmlPager('bayar', semuaTagihan.length, ui.bayar.page)}`;
}

function formPembayaran(id) {
  const pembayaran = id ? getPayment(id) : null;

  const daftarKandidatPenghuni = DB.tenants.filter(function (penghuni) {
    return penghuni.status === 'Aktif' || (pembayaran && penghuni.id === pembayaran.tenantId);
  });
  if (!daftarKandidatPenghuni.length) {
    toast('Belum ada penghuni aktif untuk ditagih.', 'warn');
    return;
  }

  const opsiPenghuni = daftarKandidatPenghuni.map(function (penghuni) {
    const atributTerpilih = pembayaran && pembayaran.tenantId === penghuni.id ? 'selected' : '';
    return `<option value="${escapeHtml(penghuni.id)}" ${atributTerpilih}>${escapeHtml(penghuni.nama)} — Kamar ${escapeHtml(nomorKamar(penghuni.roomId))}</option>`;
  }).join('');

  const bulanAwal = pembayaran ? pembayaran.bulan : monthKeyOf(new Date());

  const overlay = bukaModal({
    judul: pembayaran ? 'Edit pembayaran' : 'Tambah pembayaran',
    sub: 'Sisa dan status dihitung otomatis oleh sistem.',
    isi: `
      <form id="formBayar" novalidate>
        <div class="form-grid">
          <label class="field full">
            <span>Penghuni *</span>
            <select name="tenantId">${opsiPenghuni}</select>
            <small class="err" data-err="tenantId"></small>
          </label>
          <label class="field">
            <span>Bulan pembayaran *</span>
            <input type="month" name="bulan" value="${escapeHtml(bulanAwal)}" />
            <small class="err" data-err="bulan"></small>
          </label>
          <label class="field">
            <span>Tanggal jatuh tempo *</span>
            <input type="date" name="jatuhTempo" value="${escapeHtml(pembayaran ? pembayaran.jatuhTempo : tanggalJatuhTempo(bulanAwal, DB.settings.jatuhTempo))}" />
            <small class="err" data-err="jatuhTempo"></small>
          </label>
          <label class="field">
            <span>Jumlah tagihan *</span>
            <input type="number" name="tagihan" min="1" step="50000" value="${pembayaran ? pembayaran.tagihan : ''}" />
            <small class="err" data-err="tagihan"></small>
          </label>
          <label class="field">
            <span>Jumlah dibayar</span>
            <input type="number" name="dibayar" min="0" step="50000" value="${pembayaran ? pembayaran.dibayar : 0}" />
            <small class="err" data-err="dibayar"></small>
          </label>
          <label class="field">
            <span>Sisa pembayaran</span>
            <input type="text" id="sisaInfo" readonly value="Rp0" />
            <small class="err"></small>
          </label>
          <label class="field">
            <span>Tanggal pembayaran</span>
            <input type="date" name="tglBayar" value="${escapeHtml(pembayaran ? pembayaran.tglBayar : '')}" />
            <small class="hint">Kosongkan bila belum ada pembayaran.</small>
            <small class="err" data-err="tglBayar"></small>
          </label>
        </div>
      </form>`,
    footer: `<button class="btn" type="button" data-close>Batal</button>
             <button class="btn btn--primary" type="button" data-simpan>${pembayaran ? 'Simpan perubahan' : 'Simpan pembayaran'}</button>`,
    lebar: 'wide'
  });

  const form = $('#formBayar');

  const perbaruiInfoSisa = function () {
    const nominalSisa = Math.max(0, (Number(form.tagihan.value) || 0) - (Number(form.dibayar.value) || 0));
    $('#sisaInfo').value = rupiah(nominalSisa);
  };

  const isiHargaOtomatis = function () {
    const penghuni = getTenant(form.tenantId.value);
    const kamar = penghuni ? getRoom(penghuni.roomId) : null;
    if (kamar) form.tagihan.value = kamar.harga;
    perbaruiInfoSisa();
  };

  if (!pembayaran) isiHargaOtomatis();
  perbaruiInfoSisa();

  form.tenantId.addEventListener('change', isiHargaOtomatis);
  form.bulan.addEventListener('change', function () {
    if (form.bulan.value) {
      form.jatuhTempo.value = tanggalJatuhTempo(form.bulan.value, DB.settings.jatuhTempo);
    }
  });
  form.tagihan.addEventListener('input', perbaruiInfoSisa);
  form.dibayar.addEventListener('input', perbaruiInfoSisa);

  const simpan = function () {
    bersihkanErrorForm(form);
    const hasil = validasiPembayaran({
      tenantId: form.tenantId.value,
      bulan: form.bulan.value,
      jatuhTempo: form.jatuhTempo.value,
      tagihan: form.tagihan.value,
      dibayar: form.dibayar.value,
      tglBayar: form.tglBayar.value
    }, pembayaran ? pembayaran.id : null);

    if (!hasil.valid) {
      tampilkanErrorForm(form, hasil.errors);
      return;
    }

    const penghuni = getTenant(hasil.cleaned.tenantId);
    const roomId = penghuni ? penghuni.roomId : (pembayaran ? pembayaran.roomId : '');

    if (pembayaran) {
      Object.assign(pembayaran, hasil.cleaned, { roomId: roomId });
    } else {
      DB.payments.push(Object.assign({ id: uid('BYR'), roomId: roomId }, hasil.cleaned));
    }

    simpanSemua();
    tutupModal();
    renderPembayaran();
    toast(pembayaran ? 'Data pembayaran diperbarui.' : 'Pembayaran tersimpan.');
  };

  ikatAksiSimpanModal(overlay, form, simpan);
}

function tandaiLunas(id) {
  const pembayaran = getPayment(id);
  if (!pembayaran) return;
  konfirmasi({
    judul: 'Tandai lunas?',
    pesan: namaPenghuni(pembayaran.tenantId) + ' — ' + labelBulan(pembayaran.bulan) + '. Sisa ' + rupiah(sisaTagihan(pembayaran)) + ' akan dicatat sebagai diterima hari ini.',
    tombol: 'Tandai lunas'
  }).then(function (dikonfirmasi) {
    if (!dikonfirmasi) return;
    pembayaran.dibayar = pembayaran.tagihan;
    pembayaran.tglBayar = todayISO();
    simpanSemua();
    renderBayarList();
    toast('Pembayaran ditandai lunas.');
  });
}

function hapusPembayaran(id) {
  const pembayaran = getPayment(id);
  if (!pembayaran) return;
  konfirmasi({
    judul: 'Hapus data pembayaran?',
    pesan: 'Tagihan ' + labelBulan(pembayaran.bulan) + ' atas nama ' + namaPenghuni(pembayaran.tenantId) + ' akan dihapus permanen.',
    tombol: 'Hapus',
    bahaya: true
  }).then(function (dikonfirmasi) {
    if (!dikonfirmasi) return;
    DB.payments = DB.payments.filter(function (item) { return item.id !== id; });
    simpanSemua();
    renderPembayaran();
    toast('Data pembayaran dihapus.', 'warn');
  });
}

HALAMAN.pembayaran = { judul: 'Pembayaran', sub: 'Tagihan sewa bulanan dan pelunasannya', render: renderPembayaran };
RENDER_ULANG.bayar = function () { renderBayarList(); };
Object.assign(AKSI, {
  'bayar-tambah': function () { formPembayaran(); },
  'bayar-edit':   function (id) { formPembayaran(id); },
  'bayar-lunas':  function (id) { tandaiLunas(id); },
  'bayar-hapus':  function (id) { hapusPembayaran(id); }
});
