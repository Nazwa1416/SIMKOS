'use strict';

const getPool = require('./_db');

function uraiFasilitasKamar(fasilitasMentah) {
  if (Array.isArray(fasilitasMentah)) return fasilitasMentah;
  if (typeof fasilitasMentah !== 'string') return [];
  try {
    const hasil = JSON.parse(fasilitasMentah);
    return Array.isArray(hasil) ? hasil : [];
  } catch {
    return [];
  }
}

async function getData() {
  const db = getPool();

  const [settingsRows] = await db.query('SELECT * FROM settings WHERE id = 1 LIMIT 1');
  const [rooms] = await db.query('SELECT * FROM rooms ORDER BY nomor');
  const [tenants] = await db.query('SELECT * FROM tenants ORDER BY nama');
  const [payments] = await db.query('SELECT * FROM payments ORDER BY bulan DESC');

  for (const room of rooms) {
    room.fasilitas = uraiFasilitasKamar(room.fasilitas);
  }

  return {
    settings: settingsRows[0] || null,
    rooms: rooms,
    tenants: tenants,
    payments: payments
  };
}

async function saveData(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Payload data tidak valid.');
  }

  const db = getPool();
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const settings = payload.settings || {};
    const jatuhTempo = Math.min(Math.max(Math.trunc(Number(settings.jatuhTempo) || 5), 1), 28);

    await connection.query(
      `INSERT INTO settings
       (id, namaKos, alamat, telepon, jatuhTempo, username, password)
       VALUES (1, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         namaKos = VALUES(namaKos),
         alamat = VALUES(alamat),
         telepon = VALUES(telepon),
         jatuhTempo = VALUES(jatuhTempo),
         username = VALUES(username),
         password = VALUES(password)`,
      [
        String(settings.namaKos || '').trim(),
        String(settings.alamat || '').trim(),
        String(settings.telepon || '').trim(),
        jatuhTempo,
        String(settings.username || 'admin').trim(),
        String(settings.password || 'admin123')
      ]
    );

    await connection.query('DELETE FROM payments');
    await connection.query('DELETE FROM tenants');
    await connection.query('DELETE FROM rooms');

    const rooms = Array.isArray(payload.rooms) ? payload.rooms : [];
    for (const room of rooms) {
      await connection.query(
        'INSERT INTO rooms (id, nomor, tipe, harga, fasilitas, status) VALUES (?, ?, ?, ?, ?, ?)',
        [
          room.id,
          String(room.nomor || '').trim(),
          String(room.tipe || 'Standar'),
          Math.max(0, Math.trunc(Number(room.harga) || 0)),
          JSON.stringify(Array.isArray(room.fasilitas) ? room.fasilitas : []),
          room.status || 'Kosong'
        ]
      );
    }

    const tenants = Array.isArray(payload.tenants) ? payload.tenants : [];
    for (const tenant of tenants) {
      await connection.query(
        'INSERT INTO tenants (id, nama, hp, jk, roomId, tglMasuk, tglKeluar, alamat, status, aktivitas, agama, statusNikah, jenisIdentitas, fotoIdentitas, kdNama, kdHubungan, kdHp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          tenant.id,
          String(tenant.nama || '').trim(),
          tenant.hp || null,
          tenant.jk || null,
          tenant.roomId || null,
          tenant.tglMasuk || null,
          tenant.tglKeluar || null,
          tenant.alamat || null,
          tenant.status || 'Aktif',
          tenant.aktivitas || null,
          tenant.agama || null,
          tenant.statusNikah || null,
          tenant.jenisIdentitas || null,
          tenant.fotoIdentitas || null,
          tenant.kdNama || null,
          tenant.kdHubungan || null,
          tenant.kdHp || null
        ]
      );
    }

    const payments = Array.isArray(payload.payments) ? payload.payments : [];
    for (const payment of payments) {
      await connection.query(
        'INSERT INTO payments (id, tenantId, roomId, bulan, jatuhTempo, tagihan, dibayar, tglBayar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          payment.id,
          payment.tenantId || null,
          payment.roomId || null,
          payment.bulan || '',
          payment.jatuhTempo || null,
          Math.max(0, Math.trunc(Number(payment.tagihan) || 0)),
          Math.max(0, Math.trunc(Number(payment.dibayar) || 0)),
          payment.tglBayar || null
        ]
      );
    }

    await connection.commit();
    return { success: true, message: 'Data berhasil disimpan' };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const data = await getData();
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const result = await saveData(req.body);
      return res.status(200).json(result);
    }
    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: 'Method tidak diizinkan' });
  } catch (error) {
    console.error('API ERROR:', error);
    return res.status(500).json({
      error: 'Gagal mengakses database',
      detail: error.message
    });
  }
};
