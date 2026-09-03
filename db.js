const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'banka_db', // Izina rya database yacu
  password: 'Attentive2006@', 
  port: 5432,
});

module.exports = pool;