'use strict';

function hitungRingkasanDashboard() {
  const bulanIni = monthKeyOf(new Date());
  const hariIni = todayISO();

  let terisi = 0;
  let kosong = 0;
  let maintenance = 0;
  DB.rooms.forEach(function (kamar) {
    if (kamar.status === 'Terisi') terisi++;
    else if (kamar.status === 'Maintenance') maintenance++;
    else kosong++;
  });

  const totalKamar = DB.rooms.length;
  const okupansi = totalKamar ? Math.round((terisi / totalKamar) * 100) : 0;

  const daftarPenghuniAktif = DB.tenants.filter(function (penghuni) {
    return penghuni.status === 'Aktif';
  });

  const bayarBulanIni = DB.payments.filter(function (pembayaran) {
    return pembayaran.bulan === bulanIni;
  });
  const pendapatan = bayarBulanIni.reduce(function (akumulasi, pembayaran) {
    return akumulasi + Math.round(Number(pembayaran.dibayar) || 0);
  }, 0);

  const belumLunas = DB.payments.filter(function (pembayaran) {
    const status = statusBayar(pembayaran, hariIni);
    return status !== 'Lunas' && (pembayaran.bulan <= bulanIni || status === 'Terlambat');
  });
  const terlambat = belumLunas.filter(function (pembayaran) {
    return statusBayar(pembayaran, hariIni) === 'Terlambat';
  });
  const tunggakan = belumLunas.reduce(function (akumulasi, pembayaran) {
    return akumulasi + sisaTagihan(pembayaran);
  }, 0);

  const akanJatuhTempo = DB.payments.filter(function (pembayaran) {
    return statusBayar(pembayaran, hariIni) !== 'Lunas' &&
           pembayaran.jatuhTempo >= hariIni &&
           selisihHari(hariIni, pembayaran.jatuhTempo) <= 30;
  }).sort(function (a, b) {
    return a.jatuhTempo < b.jatuhTempo ? -1 : 1;
  });

  const penghuniTerbaru = daftarPenghuniAktif
    .slice()
    .sort(function (a, b) { return a.tglMasuk < b.tglMasuk ? 1 : -1; })
    .slice(0, 5);

  const bulanGrafik = [];
  for (let mundur = 5; mundur >= 0; mundur--) {
    bulanGrafik.push(addMonths(bulanIni, -mundur));
  }
  const nilaiGrafik = bulanGrafik.map(function (kunciBulan) {
    return DB.payments
      .filter(function (pembayaran) { return pembayaran.bulan === kunciBulan; })
      .reduce(function (akumulasi, pembayaran) { return akumulasi + Math.round(Number(pembayaran.dibayar) || 0); }, 0);
  });

  return {
    bulanIni: bulanIni,
    hariIni: hariIni,
    totalKamar: totalKamar,
    terisi: terisi,
    kosong: kosong,
    maintenance: maintenance,
    penghuniAktif: daftarPenghuniAktif.length,
    okupansi: okupansi,
    bayarBulanIni: bayarBulanIni,
    pendapatan: pendapatan,
    belumLunas: belumLunas,
    terlambat: terlambat,
    tunggakan: tunggakan,
    akanJatuhTempo: akanJatuhTempo,
    penghuniTerbaru: penghuniTerbaru,
    bulanGrafik: bulanGrafik,
    nilaiGrafik: nilaiGrafik
  };
}

function renderDashboard() {
  const ringkasan = hitungRingkasanDashboard();

  let htmlNotifikasi = '';
  if (ringkasan.terlambat.length) {
    const contohTerlambat = ringkasan.terlambat[0];
    htmlNotifikasi += `<div class="notice notice--danger">${IKON.warn}
      <div><b>${ringkasan.terlambat.length} penghuni memiliki pembayaran terlambat.</b><br>
      ${escapeHtml(namaPenghuni(contohTerlambat.tenantId))} — pembayaran ${escapeHtml(labelBulan(contohTerlambat.bulan))} belum lunas,
      kurang ${rupiah(sisaTagihan(contohTerlambat))}.</div></div>`;
  }
  const jatuhTempoHariIni = ringkasan.akanJatuhTempo.filter(function (item) {
    return item.jatuhTempo === ringkasan.hariIni;
  });
  if (jatuhTempoHariIni.length) {
    htmlNotifikasi += `<div class="notice notice--warn">${IKON.info}
      <div><b>${jatuhTempoHariIni.length} tagihan jatuh tempo hari ini.</b> Segera ingatkan penghuni terkait.</div></div>`;
  }
  if (!ringkasan.terlambat.length && !jatuhTempoHariIni.length) {
    htmlNotifikasi = `<div class="notice notice--ok">${IKON.ok}
      <div>Tidak ada pembayaran yang terlambat. Semua tagihan dalam kondisi terkendali.</div></div>`;
  }

  const nilaiMaksimal = Math.max.apply(null, ringkasan.nilaiGrafik.concat([1]));
  const htmlGrafik = ringkasan.bulanGrafik.map(function (kunciBulan, indeks) {
    const nilaiBulan = ringkasan.nilaiGrafik[indeks];
    const persentaseTinggi = Math.round((nilaiBulan / nilaiMaksimal) * 100);
    return `<div class="chart__col">
        <span class="chart__val">${nilaiBulan ? Math.round(nilaiBulan / 1000) + 'rb' : '0'}</span>
        <div class="chart__bar ${kunciBulan === ringkasan.bulanIni ? 'is-current' : ''}" style="height:${Math.max(persentaseTinggi, 2)}%"></div>
        <span class="chart__lbl">${BULAN_SINGKAT[Number(kunciBulan.split('-')[1]) - 1]}</span>
      </div>`;
  }).join('');

  $('#content').innerHTML = `
    ${htmlNotifikasi}

    <div class="stats">
      <div class="stat stat--accent">
        <div class="stat__label">Pendapatan ${escapeHtml(labelBulan(ringkasan.bulanIni))}</div>
        <div class="stat__value is-money">${rupiah(ringkasan.pendapatan)}</div>
        <div class="stat__foot">Dari ${ringkasan.bayarBulanIni.length} tagihan bulan ini</div>
      </div>
      <div class="stat">
        <div class="stat__label">Okupansi kamar</div>
        <div class="stat__value">${ringkasan.okupansi}%</div>
        <div class="progress"><div class="progress__fill" style="width:${ringkasan.okupansi}%"></div></div>
        <div class="stat__foot">${ringkasan.terisi} dari ${ringkasan.totalKamar} kamar terisi</div>
      </div>
      <div class="stat">
        <div class="stat__label">Total kamar</div>
        <div class="stat__value">${ringkasan.totalKamar}</div>
        <div class="stat__foot">${ringkasan.kosong} kosong · ${ringkasan.maintenance} perbaikan</div>
      </div>
      <div class="stat">
        <div class="stat__label">Penghuni aktif</div>
        <div class="stat__value">${ringkasan.penghuniAktif}</div>
        <div class="stat__foot">Tercatat tinggal saat ini</div>
      </div>
      <div class="stat">
        <div class="stat__label">Pembayaran belum lunas</div>
        <div class="stat__value">${ringkasan.belumLunas.length}</div>
        <div class="stat__foot">Nilai tunggakan ${rupiah(ringkasan.tunggakan)}</div>
      </div>
      <div class="stat">
        <div class="stat__label">Pembayaran terlambat</div>
        <div class="stat__value">${ringkasan.terlambat.length}</div>
        <div class="stat__foot">Melewati tanggal jatuh tempo</div>
      </div>
    </div>

    <div class="grid-3 section">
      <div class="card">
        <div class="card__head">
          <div><h3>Pendapatan enam bulan terakhir</h3><p>Jumlah uang yang benar-benar diterima</p></div>
        </div>
        <div class="card__body"><div class="chart">${htmlGrafik}</div></div>
      </div>

      <div class="card">
        <div class="card__head"><div><h3>Akan jatuh tempo</h3><p>30 hari ke depan</p></div></div>
        ${ringkasan.akanJatuhTempo.length ? `<div class="list">${ringkasan.akanJatuhTempo.slice(0, 5).map(function (pembayaran) {
          return `<div class="list__item">
              <div class="list__main">
                <strong>${escapeHtml(namaPenghuni(pembayaran.tenantId))}</strong>
                <span>Kamar ${escapeHtml(nomorKamar(pembayaran.roomId))} · ${escapeHtml(labelBulan(pembayaran.bulan))}</span>
              </div>
              <div class="list__side">${rupiah(sisaTagihan(pembayaran))}<br><span class="sub muted">${escapeHtml(infoJatuhTempo(pembayaran))}</span></div>
            </div>`;
        }).join('')}</div>` : htmlKosong('Tidak ada tagihan mendekati jatuh tempo', 'Semua tagihan terdekat sudah dilunasi.')}
      </div>
    </div>

    <div class="grid2">
      <div class="card">
        <div class="card__head"><div><h3>Pembayaran terlambat</h3><p>Perlu segera ditagih</p></div></div>
        ${ringkasan.terlambat.length ? `<div class="list">${ringkasan.terlambat.slice(0, 5).map(function (pembayaran) {
          return `<div class="list__item">
              <div class="list__main">
                <strong>${escapeHtml(namaPenghuni(pembayaran.tenantId))}</strong>
                <span>Kamar ${escapeHtml(nomorKamar(pembayaran.roomId))} · ${escapeHtml(labelBulan(pembayaran.bulan))} · jatuh tempo ${escapeHtml(labelTanggal(pembayaran.jatuhTempo))}</span>
              </div>
              <div class="list__side">${badge('Terlambat')}<br><span class="sub muted">Sisa ${rupiah(sisaTagihan(pembayaran))}</span></div>
            </div>`;
        }).join('')}</div>` : htmlKosong('Tidak ada keterlambatan', 'Semua penghuni membayar tepat waktu.')}
      </div>

      <div class="card">
        <div class="card__head"><div><h3>Penghuni terbaru</h3><p>Lima penghuni yang paling akhir masuk</p></div></div>
        ${ringkasan.penghuniTerbaru.length ? `<div class="list">${ringkasan.penghuniTerbaru.map(function (penghuni) {
          return `<div class="list__item">
              <div class="list__main">
                <strong>${escapeHtml(penghuni.nama)}</strong>
                <span>Kamar ${escapeHtml(nomorKamar(penghuni.roomId))} · ${escapeHtml(penghuni.hp || '-')}</span>
              </div>
              <div class="list__side">${escapeHtml(labelTanggal(penghuni.tglMasuk))}</div>
            </div>`;
        }).join('')}</div>` : htmlKosong('Belum ada penghuni', 'Tambahkan penghuni melalui menu Data Penghuni.')}
      </div>
    </div>`;
}

HALAMAN.dashboard = { judul: 'Dashboard', sub: 'Ringkasan kondisi kos hari ini', render: renderDashboard };
