'use strict';

const $  = (selector, root = document) => root.querySelector(selector);

const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function rupiah(nominal) {
  const angka = Number(nominal);
  const nilaiBersih = Number.isFinite(angka) ? Math.round(angka) : 0;
  return 'Rp' + nilaiBersih.toLocaleString('id-ID');
}

function pad2(angka) {
  return String(Math.trunc(Number(angka) || 0)).padStart(2, '0');
}

function todayISO() {
  const sekarang = new Date();
  return sekarang.getFullYear() + '-' + pad2(sekarang.getMonth() + 1) + '-' + pad2(sekarang.getDate());
}

function monthKeyOf(tanggalObjek) {
  return tanggalObjek.getFullYear() + '-' + pad2(tanggalObjek.getMonth() + 1);
}

function addMonths(monthKey, selisihBulan) {
  if (!monthKey || !REGEX_BULAN_ISO.test(String(monthKey))) return monthKeyOf(new Date());
  const bagian = String(monthKey).split('-');
  const tanggalGeser = new Date(Number(bagian[0]), Number(bagian[1]) - 1 + Number(selisihBulan), 1);
  return monthKeyOf(tanggalGeser);
}

function labelBulan(monthKey) {
  if (!monthKey || !REGEX_BULAN_ISO.test(String(monthKey))) return '-';
  const bagian = String(monthKey).split('-');
  return BULAN[Number(bagian[1]) - 1] + ' ' + bagian[0];
}

function labelBulanSingkat(monthKey) {
  if (!monthKey || !REGEX_BULAN_ISO.test(String(monthKey))) return '-';
  const bagian = String(monthKey).split('-');
  return BULAN_SINGKAT[Number(bagian[1]) - 1] + ' ' + bagian[0];
}

function labelTanggal(tanggalIso) {
  if (!tanggalIso || !adalahTanggalIsoValid(tanggalIso)) return '-';
  const bagian = String(tanggalIso).split('-');
  return Number(bagian[2]) + ' ' + BULAN_SINGKAT[Number(bagian[1]) - 1] + ' ' + bagian[0];
}

function tanggalJatuhTempo(monthKey, hariJatuhTempo) {
  const kunciBulan = REGEX_BULAN_ISO.test(String(monthKey || '')) ? String(monthKey) : monthKeyOf(new Date());
  const bagian = kunciBulan.split('-');
  const tahun = Number(bagian[0]);
  const bulan = Number(bagian[1]);
  const hariTerakhirBulan = new Date(tahun, bulan, 0).getDate();
  const angkaHari = Math.trunc(Number(hariJatuhTempo));
  const hariValid = Number.isFinite(angkaHari) && angkaHari >= 1 ? angkaHari : 5;
  const hariTerbatas = Math.min(Math.max(hariValid, 1), hariTerakhirBulan);
  return kunciBulan + '-' + pad2(hariTerbatas);
}

function selisihHari(tanggalAwalIso, tanggalAkhirIso) {
  if (!adalahTanggalIsoValid(tanggalAwalIso) || !adalahTanggalIsoValid(tanggalAkhirIso)) {
    return 0;
  }
  const awal = new Date(tanggalAwalIso + 'T00:00:00');
  const akhir = new Date(tanggalAkhirIso + 'T00:00:00');
  const selisih = Math.round((akhir - awal) / 86400000);
  return Number.isFinite(selisih) ? selisih : 0;
}

function escapeHtml(nilai) {
  return String(nilai === undefined || nilai === null ? '' : nilai)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uid(prefix) {
  return prefix + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
}

function badgeClass(status) {
  const petaKelas = {
    'Terisi': 'terisi',
    'Kosong': 'kosong',
    'Maintenance': 'maintenance',
    'Lunas': 'lunas',
    'Sebagian': 'sebagian',
    'Belum Bayar': 'belum',
    'Terlambat': 'terlambat',
    'Aktif': 'aktif',
    'Tidak Aktif': 'nonaktif'
  };
  return petaKelas[status] || 'belum';
}

function badge(status) {
  return '<span class="badge badge--' + badgeClass(status) + '">' + escapeHtml(status) + '</span>';
}

function adalahBilanganBulatValid(nilaiMentah, batasMinimum) {
  if (nilaiMentah === '' || nilaiMentah === null || nilaiMentah === undefined) return false;
  if (typeof nilaiMentah === 'string' && nilaiMentah.trim() === '') return false;
  const angka = Number(nilaiMentah);
  return Number.isFinite(angka) && Number.isInteger(angka) && angka >= batasMinimum;
}

function validasiNomorTelepon(nomor, khususSeluler) {
  const nomorBersih = String(nomor || '').replace(/[\s-]/g, '');
  if (!nomorBersih) return false;
  return khususSeluler ? REGEX_HP_SELULER.test(nomorBersih) : REGEX_TELEPON_KOS.test(nomorBersih);
}

const IKON = {
  ok:     '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>',
  warn:   '<svg viewBox="0 0 24 24"><path d="M12 8v5"/><path d="M12 16.5h.01"/><path d="M10.3 3.9 2.6 17.4A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3.1L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
  err:    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
  info:   '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
  plus:   '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  print:  '<svg viewBox="0 0 24 24"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 15h12v6H6z"/></svg>'
};

function toast(pesan, tipe) {
  const root = $('#toastRoot');
  if (!root) return;
  const elemen = document.createElement('div');
  const jenis = tipe || 'ok';
  elemen.className = 'toast toast--' + jenis;
  elemen.innerHTML = (jenis === 'err' ? IKON.err : jenis === 'warn' ? IKON.warn : IKON.ok) +
                     '<span>' + escapeHtml(pesan) + '</span>';
  root.appendChild(elemen);
  setTimeout(function () { elemen.remove(); }, 3200);
}

function tutupModal() {
  const root = $('#modalRoot');
  if (root) root.innerHTML = '';
}

function bukaModal(opsi) {
  const kelasLebar = opsi.lebar ? ' modal__box--' + opsi.lebar : '';
  $('#modalRoot').innerHTML = `
    <div class="modal" id="modalOverlay">
      <div class="modal__box${kelasLebar}" role="dialog" aria-modal="true">
        <div class="modal__head">
          <div>
            <h3>${escapeHtml(opsi.judul)}</h3>
            ${opsi.sub ? `<p>${escapeHtml(opsi.sub)}</p>` : ''}
          </div>
          <button class="iconbtn" type="button" data-close aria-label="Tutup">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
        <div class="modal__body">${opsi.isi}</div>
        <div class="modal__foot">${opsi.footer || ''}</div>
      </div>
    </div>`;

  const overlay = $('#modalOverlay');
  overlay.addEventListener('click', function (event) {
    if (event.target === overlay || event.target.closest('[data-close]')) tutupModal();
  });
  const elemenFokus = overlay.querySelector('input, select, textarea, button');
  if (elemenFokus) elemenFokus.focus();
  return overlay;
}

function konfirmasi(opsi) {
  return new Promise(function (resolve) {
    const overlay = bukaModal({
      judul: opsi.judul,
      isi: `<p style="color:var(--ink-2)">${escapeHtml(opsi.pesan)}</p>`,
      footer: `
        <button class="btn" type="button" data-no>Batal</button>
        <button class="btn ${opsi.bahaya ? 'btn--danger' : 'btn--primary'}" type="button" data-yes>${escapeHtml(opsi.tombol || 'Ya, lanjutkan')}</button>`,
      lebar: 'narrow'
    });
    overlay.addEventListener('click', function (event) {
      if (event.target.closest('[data-yes]')) {
        tutupModal();
        resolve(true);
      } else if (event.target.closest('[data-no]') || event.target.closest('[data-close]') || event.target === overlay) {
        tutupModal();
        resolve(false);
      }
    });
  });
}

function bersihkanErrorForm(form, kecualiField) {
  const pengecualian = Array.isArray(kecualiField) ? kecualiField : [];
  $$('[data-err]', form).forEach(function (elemen) {
    if (pengecualian.indexOf(elemen.dataset.err) === -1) {
      elemen.textContent = '';
    }
  });
}

function tampilkanErrorForm(form, petaError) {
  Object.keys(petaError).forEach(function (namaField) {
    const elemenError = form.querySelector('[data-err="' + namaField + '"]');
    if (elemenError) elemenError.textContent = petaError[namaField];
  });
}

function ikatAksiSimpanModal(overlay, form, fungsiSimpan) {
  overlay.addEventListener('click', function (event) {
    if (event.target.closest('[data-simpan]')) fungsiSimpan();
  });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    fungsiSimpan();
  });
}

function sinkronProfilHeader() {
  const elNamaKos = $('#sidebarKosName');
  const elInisial = $('#avatarInitial');
  if (elNamaKos) elNamaKos.textContent = DB.settings.namaKos || 'Kos';
  if (elInisial) elInisial.textContent = (DB.settings.username || 'A').charAt(0).toUpperCase();
}

function htmlPager(grup, totalData, halamanAktif) {
  const totalHalaman = Math.max(1, Math.ceil(totalData / PER_PAGE));
  if (totalData === 0) return '';
  const indeksAwal = (halamanAktif - 1) * PER_PAGE + 1;
  const indeksAkhir = Math.min(halamanAktif * PER_PAGE, totalData);

  let daftarTombol = `<button type="button" data-action="pager" data-grup="${escapeHtml(grup)}" data-hal="${halamanAktif - 1}" ${halamanAktif === 1 ? 'disabled' : ''}>‹</button>`;
  for (let nomor = 1; nomor <= totalHalaman; nomor++) {
    daftarTombol += `<button type="button" data-action="pager" data-grup="${escapeHtml(grup)}" data-hal="${nomor}" class="${nomor === halamanAktif ? 'is-active' : ''}">${nomor}</button>`;
  }
  daftarTombol += `<button type="button" data-action="pager" data-grup="${escapeHtml(grup)}" data-hal="${halamanAktif + 1}" ${halamanAktif === totalHalaman ? 'disabled' : ''}>›</button>`;

  return `<div class="pager">
      <span class="pager__info">Menampilkan ${indeksAwal}–${indeksAkhir} dari ${totalData} data</span>
      <div class="pager__btns">${daftarTombol}</div>
    </div>`;
}

function potongHalaman(daftarData, halamanAktif) {
  const indeksMulai = (halamanAktif - 1) * PER_PAGE;
  return daftarData.slice(indeksMulai, indeksMulai + PER_PAGE);
}

function htmlKosong(judul, pesan) {
  return `<div class="empty"><strong>${escapeHtml(judul)}</strong>${escapeHtml(pesan)}</div>`;
}
