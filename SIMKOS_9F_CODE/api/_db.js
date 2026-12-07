'use strict';

const mysql = require('mysql2/promise');

let connectionPool = null;

function getPool() {
  if (!connectionPool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL belum diatur pada environment server.');
    }
    connectionPool = mysql.createPool(process.env.DATABASE_URL);
  }
  return connectionPool;
}

module.exports = getPool;
