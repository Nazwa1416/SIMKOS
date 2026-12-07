'use strict';

function olahDataLaporan(daftarPembayaran) {
  let totalTagihan = 0;
  let totalBayar = 0;
  let totalTunggakan = 0;
  let jumlahLunas = 0;
  let jumlahTerlambat = 0;

  daftarPembayaran.forEach(function (pembayaran) {
    const status = statusBayar(pembayaran);
    totalTagihan += Math.round(Number(pembayaran.tagihan) || 0);
    totalBayar += Math.round(Number(pembayaran.dibayar) || 0);
    totalTunggakan += sisaTagihan(pembayaran);
    if (status === 'Lunas') jumlahLunas++;
    if (status === 'Terlambat') jumlahTerlambat++;
  });

  return {
    totalTagihan: totalTagihan,
    totalBayar: totalBayar,
    totalTunggakan: totalTunggakan,
    jumlahLunas: jumlahLunas,
    jumlahBelumLunas: daftarPembayaran.length - jumlahLunas,
    jumlahTerlambat: jumlahTerlambat
  };
}

function renderLaporan() {
  const himpunanTahun = {};
  DB.payments.forEach(function (pembayaran) {
    if (pembayaran.bulan && REGEX_BULAN_ISO.test(pembayaran.bulan)) {
      himpunanTahun[pembayaran.bulan.split('-')[0]] = true;
    }
  });
  const daftarTahun = Object.keys(himpunanTahun).sort().reverse();
  if (ui.laporan.tahun !== 'all' && daftarTahun.indexOf(ui.laporan.tahun) === -1) {
    ui.laporan.tahun = 'all';
  }

  $('#content').innerHTML = `
    <div class="toolbar no-print">
      <select data-filter="laporan.bulan">
        <option value="all">Semua bulan</option>
        ${BULAN.map(function (namaBulan, indeks) { return `<option value="${pad2(indeks + 1)}">${namaBulan}</option>`; }).join('')}
      </select>
      <select data-filter="laporan.tahun">
        <option value="all">Semua tahun</option>
        ${daftarTahun.map(function (tahun) { return `<option value="${escapeHtml(tahun)}">${escapeHtml(tahun)}</option>`; }).join('')}
      </select>
      <select data-filter="laporan.status">
        <option value="all">Semua status</option>
        <option value="Lunas">Lunas</option>
        <option value="Sebagian">Sebagian</option>
        <option value="Belum Bayar">Belum bayar</option>
        <option value="Terlambat">Terlambat</option>
      </select>
      <div class="toolbar__spacer"></div>
      <button class="btn btn--primary" type="button" data-action="cetak">${IKON.print} Cetak laporan</button>
    </div>
    <div id="listArea"></div>`;

  $('[data-filter="laporan.bulan"]').value = ui.laporan.bulan;
  $('[data-filter="laporan.tahun"]').value = ui.laporan.tahun;
  $('[data-filter="laporan.status"]').value = ui.laporan.status;
  renderLaporanIsi();
}

function filterLaporan() {
  return DB.payments.filter(function (pembayaran) {
    const bagian = String(pembayaran.bulan || '').split('-');
    const cocokBulan = ui.laporan.bulan === 'all' || bagian[1] === ui.laporan.bulan;
    const cocokTahun = ui.laporan.tahun === 'all' || bagian[0] === ui.laporan.tahun;
    const cocokStatus = ui.laporan.status === 'all' || statusBayar(pembayaran) === ui.laporan.status;
    return cocokBulan && cocokTahun && cocokStatus;
  }).sort(function (a, b) {
    return a.bulan < b.bulan ? 1 : -1;
  });
}

function renderLaporanIsi() {
  const daftarPembayaran = filterLaporan();
  const area = $('#listArea');
  if (!area) return;

  const rekap = olahDataLaporan(daftarPembayaran);
  const labelPeriode = (ui.laporan.bulan === 'all' ? 'Semua bulan' : BULAN[Number(ui.laporan.bulan) - 1]) +
                       ' ' + (ui.laporan.tahun === 'all' ? '(semua tahun)' : ui.laporan.tahun) +
                       (ui.laporan.status === 'all' ? '' : ' — status ' + ui.laporan.status);

  area.innerHTML = `
    <div class="printhead">
      <h2>Laporan Pembayaran — ${escapeHtml(DB.settings.namaKos)}</h2>
      <p>${escapeHtml(DB.settings.alamat)} · ${escapeHtml(DB.settings.telepon)}</p>
      <p>Periode: ${escapeHtml(labelPeriode)} · Dicetak ${escapeHtml(labelTanggal(todayISO()))}</p>
    </div>

    <div class="section">
      <dl class="report-sum">
        <div><dt>Total tagihan</dt><dd>${rupiah(rekap.totalTagihan)}</dd></div>
        <div><dt>Total pembayaran</dt><dd>${rupiah(rekap.totalBayar)}</dd></div>
        <div><dt>Total tunggakan</dt><dd>${rupiah(rekap.totalTunggakan)}</dd></div>
        <div><dt>Lunas</dt><dd>${rekap.jumlahLunas} tagihan</dd></div>
        <div><dt>Belum lunas</dt><dd>${rekap.jumlahBelumLunas} tagihan</dd></div>
        <div><dt>Terlambat</dt><dd>${rekap.jumlahTerlambat} tagihan</dd></div>
      </dl>
    </div>

    <div class="card card__body--flush">
      <div class="card__head no-print">
        <div><h3>Rincian pembayaran</h3><p>${daftarPembayaran.length} baris data pada periode terpilih</p></div>
      </div>
      ${daftarPembayaran.length ? `<div class="tablewrap"><table class="tbl">
        <thead><tr>
          <th>No</th><th>Penghuni</th><th>Kamar</th><th>Bulan</th><th>Jatuh tempo</th>
          <th class="right">Tagihan</th><th class="right">Dibayar</th><th class="right">Sisa</th><th>Status</th>
        </tr></thead>
        <tbody>${daftarPembayaran.map(function (pembayaran, indeks) {
          const nominalSisa = sisaTagihan(pembayaran);
          return `<tr>
            <td>${indeks + 1}</td>
            <td>${escapeHtml(namaPenghuni(pembayaran.tenantId))}</td>
            <td>${escapeHtml(nomorKamar(pembayaran.roomId))}</td>
            <td class="nowrap">${escapeHtml(labelBulanSingkat(pembayaran.bulan))}</td>
            <td class="nowrap">${escapeHtml(labelTanggal(pembayaran.jatuhTempo))}</td>
            <td class="right nowrap">${rupiah(pembayaran.tagihan)}</td>
            <td class="right nowrap">${rupiah(pembayaran.dibayar)}</td>
            <td class="right nowrap">${nominalSisa ? rupiah(nominalSisa) : '—'}</td>
            <td>${badge(statusBayar(pembayaran))}</td>
          </tr>`;
        }).join('')}</tbody>
        <tfoot><tr>
          <th colspan="5">Total</th>
          <th class="right">${rupiah(rekap.totalTagihan)}</th>
          <th class="right">${rupiah(rekap.totalBayar)}</th>
          <th class="right">${rupiah(rekap.totalTunggakan)}</th>
          <th></th>
        </tr></tfoot>
      </table></div>` : htmlKosong('Tidak ada data pada periode ini', 'Ubah filter bulan, tahun, atau status.')}
    </div>`;
}

HALAMAN.laporan = { judul: 'Laporan', sub: 'Rekap tagihan dan penerimaan per periode', render: renderLaporan };
RENDER_ULANG.laporan = function () { renderLaporanIsi(); };
AKSI['cetak'] = function () { window.print(); };
