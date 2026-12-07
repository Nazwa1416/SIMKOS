'use strict';

function renderRiwayat() {
  $('#content').innerHTML = `
    <div class="toolbar">
      <div class="search">${IKON.search}
        <input type="text" placeholder="Cari nama, nomor HP, atau kamar terakhir" data-filter="riwayat.q" value="${escapeHtml(ui.riwayat.q)}" />
      </div>
    </div>
    <div class="card card__body--flush" id="listArea"></div>`;
  renderRiwayatList();
}

function filterRiwayat() {
  const kataKunci = ui.riwayat.q.toLowerCase().trim();
  return DB.tenants.filter(function (penghuni) {
    if (penghuni.status !== 'Tidak Aktif') return false;
    if (!kataKunci) return true;
    const nama = String(penghuni.nama || '').toLowerCase();
    const hp = String(penghuni.hp || '').toLowerCase();
    const kamarTerakhir = nomorKamar(penghuni.roomId).toLowerCase();
    return nama.indexOf(kataKunci) > -1 || hp.indexOf(kataKunci) > -1 || kamarTerakhir.indexOf(kataKunci) > -1;
  }).sort(function (a, b) {
    return String(a.tglKeluar || '') < String(b.tglKeluar || '') ? 1 : -1;
  });
}

function renderRiwayatList() {
  const daftarRiwayat = filterRiwayat();
  const area = $('#listArea');
  if (!area) return;

  if (!daftarRiwayat.length) {
    area.innerHTML = htmlKosong('Belum ada riwayat penghuni', 'Penghuni yang dinonaktifkan akan muncul di halaman ini.');
    return;
  }

  area.innerHTML = `
    <div class="tablewrap">
      <table class="tbl">
        <thead><tr>
          <th>Nama</th><th>Nomor HP</th><th>Kamar terakhir</th><th>Tanggal masuk</th>
          <th>Tanggal keluar</th><th>Lama tinggal</th><th>Status</th><th></th>
        </tr></thead>
        <tbody>${daftarRiwayat.map(function (penghuni) {
          const estimasiBulan = hitungDurasiTinggalBulan(penghuni.tglMasuk, penghuni.tglKeluar);
          return `<tr>
            <td class="name">${escapeHtml(penghuni.nama)}</td>
            <td>${escapeHtml(penghuni.hp || '—')}</td>
            <td>${escapeHtml(nomorKamar(penghuni.roomId))}</td>
            <td class="nowrap">${escapeHtml(labelTanggal(penghuni.tglMasuk))}</td>
            <td class="nowrap">${escapeHtml(labelTanggal(penghuni.tglKeluar))}</td>
            <td class="nowrap">${estimasiBulan ? '± ' + estimasiBulan + ' bulan' : '—'}</td>
            <td>${badge(penghuni.status)}</td>
            <td><div class="rowact">
              <button class="btn btn--sm" type="button" data-action="penghuni-detail" data-id="${escapeHtml(penghuni.id)}">Detail</button>
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>`;
}

HALAMAN.riwayat = { judul: 'Riwayat Penghuni', sub: 'Penghuni yang sudah keluar dari kos', render: renderRiwayat };
RENDER_ULANG.riwayat = function () { renderRiwayatList(); };
