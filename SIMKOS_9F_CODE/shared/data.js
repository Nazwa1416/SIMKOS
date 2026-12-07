'use strict';

const LS = {
  rooms:    'simkos_rooms',
  tenants:  'simkos_tenants',
  payments: 'simkos_payments',
  settings: 'simkos_settings',
  session:  'simkos_session'
};

const DB = { rooms: [], tenants: [], payments: [], settings: {} };

const ui = {
  page:      'dashboard',
  kamar:     { q: '', status: 'all' },
  penghuni:  { q: '', status: 'Aktif', page: 1 },
  bayar:     { q: '', bulan: 'all', status: 'all', page: 1 },
  laporan:   { bulan: 'all', tahun: 'all', status: 'all' },
  riwayat:   { q: '' }
};

const PER_PAGE = 8;

const BATAS_MIN_JATUH_TEMPO = 1;

const BATAS_MAKS_JATUH_TEMPO = 28;

const PANJANG_MIN_PASSWORD = 5;

const PANJANG_MIN_USERNAME = 3;

const REGEX_BULAN_ISO = /^\d{4}-(0[1-9]|1[0-2])$/;

const REGEX_TANGGAL_ISO = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function adalahTanggalIsoValid(teks) {
  const nilai = String(teks || '');
  if (!REGEX_TANGGAL_ISO.test(nilai)) return false;
  const tahun = Number(nilai.slice(0, 4));
  const bulan = Number(nilai.slice(5, 7));
  const hari = Number(nilai.slice(8, 10));
  const kabisat = (tahun % 4 === 0 && tahun % 100 !== 0) || tahun % 400 === 0;
  const hariPerBulan = [31, kabisat ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return hari <= hariPerBulan[bulan - 1];
}

const REGEX_HP_SELULER = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

const REGEX_TELEPON_KOS = /^(\+62|62|0)[0-9]{8,13}$/;

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const HALAMAN = {};
const RENDER_ULANG = {};
const AKSI = {};

function simpanSemua() {
  try {
    localStorage.setItem(LS.rooms, JSON.stringify(DB.rooms));
    localStorage.setItem(LS.tenants, JSON.stringify(DB.tenants));
    localStorage.setItem(LS.payments, JSON.stringify(DB.payments));
    localStorage.setItem(LS.settings, JSON.stringify(DB.settings));
    return true;
  } catch (galat) {
    console.error('Gagal menyimpan ke localStorage', galat);
    toast('Penyimpanan penuh. Hapus sebagian foto identitas atau gunakan foto berukuran lebih kecil.', 'err');
    return false;
  }
}

function bacaJSON(kunciStorage) {
  try {
    const mentah = localStorage.getItem(kunciStorage);
    return mentah ? JSON.parse(mentah) : null;
  } catch (galat) {
    console.warn('Data ' + kunciStorage + ' rusak, akan dibuat ulang.', galat);
    return null;
  }
}

function muatData() {
  const daftarKamar = bacaJSON(LS.rooms);
  const daftarPenghuni = bacaJSON(LS.tenants);
  const daftarPembayaran = bacaJSON(LS.payments);
  const pengaturan = bacaJSON(LS.settings);

  if (!Array.isArray(daftarKamar) || !Array.isArray(daftarPenghuni) || !Array.isArray(daftarPembayaran) || !pengaturan) {
    isiDataDemo();
    simpanSemua();
    return;
  }

  DB.rooms = daftarKamar;
  DB.tenants = daftarPenghuni;
  DB.payments = daftarPembayaran;
  DB.settings = pengaturan;
  sinkronStatusKamar();
}

function cariBerdasarkanId(koleksi, id) {
  if (!Array.isArray(koleksi) || !id) return null;
  return koleksi.find(function (item) { return item.id === id; }) || null;
}

function getRoom(id)    { return cariBerdasarkanId(DB.rooms, id); }

function getTenant(id)  { return cariBerdasarkanId(DB.tenants, id); }

function getPayment(id) { return cariBerdasarkanId(DB.payments, id); }

function isiDataDemo() {
  const bulanIni = monthKeyOf(new Date());
  const hariJatuhTempoDefault = 5;

  DB.settings = {
    namaKos: 'Kos Melati Asri',
    alamat: 'Jl. Kenanga No. 21, Margahayu, Bekasi Timur',
    telepon: '081234567890',
    jatuhTempo: hariJatuhTempoDefault,
    username: 'admin',
    password: 'admin123'
  };

  const katalogTipeKamar = {
    Standar: { harga: 700000,  fasilitas: ['Kasur', 'Lemari', 'Meja', 'Kamar mandi luar'] },
    Deluxe:  { harga: 950000,  fasilitas: ['Kasur', 'Lemari', 'AC', 'Kamar mandi dalam'] },
    Premium: { harga: 1250000, fasilitas: ['Kasur', 'Lemari', 'AC', 'Kamar mandi dalam', 'WiFi', 'Meja kerja'] }
  };

  const spesifikasiKamar = [
    ['A1', 'Standar'], ['A2', 'Standar'], ['A3', 'Standar'], ['A4', 'Standar'], ['A5', 'Standar'], ['A6', 'Standar'],
    ['B1', 'Deluxe'],  ['B2', 'Deluxe'],  ['B3', 'Deluxe'],  ['B4', 'Deluxe'],  ['B5', 'Deluxe'],
    ['C1', 'Premium'], ['C2', 'Premium'], ['C3', 'Premium'], ['C4', 'Premium']
  ];

  DB.rooms = spesifikasiKamar.map(function (spesifikasi, indeks) {
    const namaTipe = spesifikasi[1];
    return {
      id: 'KMR-' + pad2(indeks + 1),
      nomor: spesifikasi[0],
      tipe: namaTipe,
      harga: katalogTipeKamar[namaTipe].harga,
      fasilitas: katalogTipeKamar[namaTipe].fasilitas.slice(),
      status: 'Kosong'
    };
  });
  DB.rooms[5].status = 'Maintenance';

  const cariKamarDariNomor = function (nomor) {
    return DB.rooms.find(function (kamar) { return kamar.nomor === nomor; }) || null;
  };

  const dataPenghuniAktif = [
    ['Rani Puspita',   '081234567801', 'Perempuan', 'A1', -14, 'Jl. Mawar No. 3, Bekasi'],
    ['Dimas Prakoso',  '081234567802', 'Laki-laki', 'A2', -11, 'Jl. Anggrek No. 12, Cikarang'],
    ['Ayu Lestari',    '081234567803', 'Perempuan', 'A3',  -9, 'Jl. Melati No. 7, Tambun'],
    ['Bagas Saputra',  '081234567804', 'Laki-laki', 'A4',  -8, 'Jl. Merdeka No. 45, Bogor'],
    ['Nur Aini',       '081234567805', 'Perempuan', 'B1',  -6, 'Jl. Cempaka No. 9, Depok'],
    ['Fajar Ramadhan', '081234567806', 'Laki-laki', 'B2',  -5, 'Jl. Kenari No. 18, Jakarta Timur'],
    ['Intan Permata',  '081234567807', 'Perempuan', 'B3',  -4, 'Jl. Flamboyan No. 2, Bekasi'],
    ['Rizky Maulana',  '081234567808', 'Laki-laki', 'C1',  -3, 'Jl. Pahlawan No. 31, Karawang'],
    ['Dewi Anggraini', '081234567809', 'Perempuan', 'C2',  -2, 'Jl. Dahlia No. 5, Bekasi'],
    ['Yoga Pratama',   '081234567810', 'Laki-laki', 'C4',  -1, 'Jl. Sudirman No. 88, Bandung']
  ];

  const dataPenghuniKeluar = [
    ['Andi Kurniawan', '081298765401', 'Laki-laki', 'A5', -12, -1, 'Jl. Gatot Subroto No. 4, Bekasi'],
    ['Melati Safitri', '081298765402', 'Perempuan', 'B4', -10, -2, 'Jl. Teratai No. 16, Cibitung'],
    ['Hendra Gunawan', '081298765403', 'Laki-laki', 'C3',  -9, -3, 'Jl. Diponegoro No. 22, Bekasi'],
    ['Tika Ramadhani', '081298765404', 'Perempuan', 'B5', -13, -4, 'Jl. Kartini No. 11, Tangerang'],
    ['Bayu Saputro',   '081298765405', 'Laki-laki', 'A6', -15, -5, 'Jl. Veteran No. 27, Bekasi']
  ];

  const daftarAktivitasDemo = ['Kuliah', 'Bekerja (Karyawan)', 'Kuliah', 'Wiraswasta', 'Bekerja (Karyawan)', 'Freelancer', 'Kuliah', 'Bekerja (Karyawan)', 'Bekerja (Karyawan)', 'Bekerja (Karyawan)'];
  const daftarHubunganDemo = ['Ibu', 'Ayah', 'Ibu', 'Ayah', 'Ibu', 'Ayah', 'Wali', 'Ayah', 'Ibu', 'Ayah'];
  const daftarAgamaDemo = ['Islam', 'Islam', 'Kristen Protestan', 'Islam', 'Islam', 'Katolik', 'Islam', 'Hindu', 'Buddha', 'Islam'];
  const buatKontakDaruratDemo = function (nomorUrut, namaPenghuni, hubungan) {
    const namaBelakang = String(namaPenghuni).split(' ').pop();
    return {
      kdNama: (hubungan === 'Ibu' ? 'Ibu ' : 'Bpk. ') + namaBelakang,
      kdHubungan: hubungan,
      kdHp: '08569900' + String(1000 + nomorUrut)
    };
  };

  DB.tenants = [];
  dataPenghuniAktif.forEach(function (baris, indeks) {
    const kamar = cariKamarDariNomor(baris[3]);
    DB.tenants.push(Object.assign({
      id: 'PGH-' + pad2(indeks + 1),
      nama: baris[0],
      hp: baris[1],
      jk: baris[2],
      roomId: kamar.id,
      tglMasuk: addMonths(bulanIni, baris[4]) + '-' + pad2(3 + (indeks % 5) * 4),
      tglKeluar: '',
      alamat: baris[5],
      status: 'Aktif',
      aktivitas: daftarAktivitasDemo[indeks],
      agama: daftarAgamaDemo[indeks],
      statusNikah: indeks === 7 ? 'Menikah' : 'Belum Menikah',
      jenisIdentitas: 'KTP',
      fotoIdentitas: ''
    }, buatKontakDaruratDemo(indeks + 1, baris[0], daftarHubunganDemo[indeks])));
  });

  dataPenghuniKeluar.forEach(function (baris, indeks) {
    const kamar = cariKamarDariNomor(baris[3]);
    DB.tenants.push({
      id: 'PGH-' + pad2(11 + indeks),
      nama: baris[0],
      hp: baris[1],
      jk: baris[2],
      roomId: kamar.id,
      tglMasuk: addMonths(bulanIni, baris[4]) + '-' + pad2(2 + indeks * 3),
      tglKeluar: addMonths(bulanIni, baris[5]) + '-' + pad2(25 - indeks * 2),
      alamat: baris[6],
      aktivitas: ['Bekerja (Karyawan)', 'Kuliah', 'Wiraswasta', 'Kuliah', 'Bekerja (Karyawan)'][indeks],
      agama: ['Islam', 'Islam', 'Kristen Protestan', 'Islam', 'Islam'][indeks],
      statusNikah: 'Belum Menikah',
      jenisIdentitas: 'KTP',
      fotoIdentitas: '',
      kdNama: 'Bpk. ' + baris[0].split(' ').pop(),
      kdHubungan: 'Ayah',
      kdHp: '08569901' + String(100 + indeks),
      status: 'Tidak Aktif'
    });
  });

  DB.payments = [];
  let urutanTagihan = 1;

  const tambahTagihanDemo = function (penghuni, kunciBulan, nominalDibayar, tanggalBayar) {
    const kamar = getRoom(penghuni.roomId);
    const nominalTagihan = kamar ? kamar.harga : 700000;
    DB.payments.push({
      id: 'BYR-' + pad2(urutanTagihan++),
      tenantId: penghuni.id,
      roomId: penghuni.roomId,
      bulan: kunciBulan,
      jatuhTempo: tanggalJatuhTempo(kunciBulan, hariJatuhTempoDefault),
      tagihan: nominalTagihan,
      dibayar: nominalDibayar === 'penuh' ? nominalTagihan : Number(nominalDibayar),
      tglBayar: tanggalBayar || ''
    });
  };

  const rentangEnamBulan = [];
  for (let mundur = 5; mundur >= 0; mundur--) {
    rentangEnamBulan.push(addMonths(bulanIni, -mundur));
  }
  const bulanDepan = addMonths(bulanIni, 1);
  const bulanLalu = addMonths(bulanIni, -1);

  const polaBulanIni = ['penuh', 'penuh', 'penuh', 500000, 0, 0, 'penuh', 600000, 'penuh', 0];
  const polaBulanDepan = ['penuh', 0, 0, 500000, 0, 0, 0, 600000, 0, 0];

  DB.tenants.filter(function (penghuni) { return penghuni.status === 'Aktif'; }).forEach(function (penghuni, indeks) {
    const bulanMasuk = penghuni.tglMasuk.slice(0, 7);

    rentangEnamBulan.forEach(function (kunciBulan) {
      if (kunciBulan < bulanMasuk) return;

      if (kunciBulan === bulanIni) {
        const pola = polaBulanIni[indeks];
        const tglBayar = pola === 0 ? '' : kunciBulan + '-' + pad2(2 + (indeks % 4));
        tambahTagihanDemo(penghuni, kunciBulan, pola, tglBayar);
      } else if (kunciBulan === bulanLalu && (indeks === 4 || indeks === 5)) {
        tambahTagihanDemo(penghuni, kunciBulan, 0, '');
      } else {
        tambahTagihanDemo(penghuni, kunciBulan, 'penuh', kunciBulan + '-' + pad2(2 + (indeks % 4)));
      }
    });

    const polaDepan = polaBulanDepan[indeks];
    tambahTagihanDemo(penghuni, bulanDepan, polaDepan, polaDepan === 0 ? '' : todayISO());
  });

  DB.tenants.filter(function (penghuni) { return penghuni.status === 'Tidak Aktif'; }).forEach(function (penghuni, indeks) {
    const bulanMasuk = penghuni.tglMasuk.slice(0, 7);
    const bulanKeluar = penghuni.tglKeluar.slice(0, 7);
    rentangEnamBulan.forEach(function (kunciBulan) {
      if (kunciBulan < bulanMasuk || kunciBulan > bulanKeluar) return;
      tambahTagihanDemo(penghuni, kunciBulan, 'penuh', kunciBulan + '-' + pad2(3 + (indeks % 3)));
    });
  });

  sinkronStatusKamar();
}

function sinkronStatusKamar() {
  DB.rooms.forEach(function (kamar) {
    const ditempatiPenghuniAktif = DB.tenants.some(function (penghuni) {
      return penghuni.status === 'Aktif' && penghuni.roomId === kamar.id;
    });
    if (ditempatiPenghuniAktif) {
      kamar.status = 'Terisi';
    } else if (kamar.status !== 'Maintenance') {
      kamar.status = 'Kosong';
    }
  });
}

function nomorKamar(roomId) {
  const kamar = getRoom(roomId);
  return kamar ? kamar.nomor : '—';
}

function namaPenghuni(tenantId) {
  const penghuni = getTenant(tenantId);
  return penghuni ? penghuni.nama : '(penghuni dihapus)';
}

function penghuniKamar(roomId) {
  return DB.tenants.find(function (penghuni) {
    return penghuni.status === 'Aktif' && penghuni.roomId === roomId;
  }) || null;
}

function sisaTagihan(pembayaran) {
  const tagihan = Math.round(Number(pembayaran.tagihan) || 0);
  const dibayar = Math.round(Number(pembayaran.dibayar) || 0);
  return Math.max(0, tagihan - dibayar);
}

function statusBayar(pembayaran, tanggalAcuan) {
  const tagihan = Math.round(Number(pembayaran.tagihan) || 0);
  const dibayar = Math.round(Number(pembayaran.dibayar) || 0);
  const acuan = tanggalAcuan || todayISO();

  if (dibayar >= tagihan) return 'Lunas';
  if (pembayaran.jatuhTempo && acuan > pembayaran.jatuhTempo) return 'Terlambat';
  return dibayar > 0 ? 'Sebagian' : 'Belum Bayar';
}

function infoJatuhTempo(pembayaran, tanggalAcuan) {
  const acuan = tanggalAcuan || todayISO();
  if (!adalahTanggalIsoValid(pembayaran.jatuhTempo)) return 'Tanggal jatuh tempo tidak valid';
  const selisih = selisihHari(acuan, pembayaran.jatuhTempo);
  if (selisih > 0) return 'Akan jatuh tempo ' + selisih + ' hari lagi';
  if (selisih === 0) return 'Jatuh tempo hari ini';
  return 'Terlambat ' + Math.abs(selisih) + ' hari';
}

function hitungDurasiTinggalBulan(tglMasuk, tglKeluar) {
  if (!tglMasuk || !tglKeluar) return 0;
  const jumlahHari = selisihHari(tglMasuk, tglKeluar);
  if (jumlahHari < 0) return 0;
  return Math.max(1, Math.round(jumlahHari / 30));
}
