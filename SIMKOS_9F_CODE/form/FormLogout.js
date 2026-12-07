'use strict';

function logout() {
  konfirmasi({
    judul: 'Keluar dari sistem?',
    pesan: 'Anda akan kembali ke halaman login. Data tetap tersimpan.',
    tombol: 'Keluar'
  }).then(function (dikonfirmasi) {
    if (!dikonfirmasi) return;
    localStorage.removeItem(LS.session);
    sessionStorage.removeItem(LS.session);
    $('#app').classList.add('hidden');
    $('#loginScreen').classList.remove('hidden');
    $('#loginUser').value = '';
    $('#loginPass').value = '';
  });
}
