require('dotenv').config();
const app = require('./src/app');
const pool = require('./src/db');

const PORT = process.env.PORT || 5000;

pool
  .getConnection()
  .then((conn) => {
    console.log('Database connected');
    conn.release();
  })
  .catch((err) => console.error('Database connection failed:', err.message));

app.listen(PORT, () => console.log(`BookBite API running on http://localhost:${PORT}`));
