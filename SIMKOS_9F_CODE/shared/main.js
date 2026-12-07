'use strict';

function navigasi(namaHalaman) {
  const halamanTujuan = HALAMAN[namaHalaman] ? namaHalaman : 'dashboard';
  ui.page = halamanTujuan;

  $$('#mainNav .navitem').forEach(function (tombolNav) {
    tombolNav.classList.toggle('is-active', tombolNav.dataset.page === halamanTujuan);
  });
  $('#pageTitle').textContent = HALAMAN[halamanTujuan].judul;
  $('#pageSub').textContent = HALAMAN[halamanTujuan].sub;

  $('#content').innerHTML = '';
  HALAMAN[halamanTujuan].render();

  tutupSidebar();
  window.scrollTo({ top: 0 });
}

function bukaSidebar() {
  $('#sidebar').classList.add('is-open');
  $('#backdrop').classList.add('is-open');
}

function tutupSidebar() {
  $('#sidebar').classList.remove('is-open');
  $('#backdrop').classList.remove('is-open');
}

function tanganiKlikKonten(event) {
  const tombol = event.target.closest('[data-action]');
  if (!tombol) return;

  if (tombol.dataset.action === 'pager') {
    const grup = tombol.dataset.grup;
    ui[grup].page = Number(tombol.dataset.hal);
    RENDER_ULANG[grup]();
    return;
  }

  const handler = AKSI[tombol.dataset.action];
  if (handler) handler(tombol.dataset.id, tombol);
}

function tanganiFilter(event) {
  const elemenFilter = event.target.closest('[data-filter]');
  if (!elemenFilter) return;
  const bagian = elemenFilter.dataset.filter.split('.');
  const grup = bagian[0];
  const kunci = bagian[1];

  if (ui[grup][kunci] === elemenFilter.value) return;

  ui[grup][kunci] = elemenFilter.value;
  if (Object.prototype.hasOwnProperty.call(ui[grup], 'page')) {
    ui[grup].page = 1;
  }
  RENDER_ULANG[grup]();
}

function init() {
  muatData();

  $('#loginForm').addEventListener('submit', prosesLogin);

  $('#mainNav').addEventListener('click', function (event) {
    const item = event.target.closest('.navitem');
    if (item) navigasi(item.dataset.page);
  });
  $('#btnLogoutSide').addEventListener('click', logout);
  $('#btnMenu').addEventListener('click', bukaSidebar);
  $('#backdrop').addEventListener('click', tutupSidebar);

  const konten = $('#content');
  konten.addEventListener('click', tanganiKlikKonten);
  konten.addEventListener('input', tanganiFilter);
  konten.addEventListener('change', tanganiFilter);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && $('#modalOverlay')) tutupModal();
  });

  if (sedangLogin()) tampilkanAplikasi();
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
}
