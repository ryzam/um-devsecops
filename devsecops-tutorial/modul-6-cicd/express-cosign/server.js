const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.json({ mesej: 'Hello dari express-cosign', versi: process.env.APP_VERSI || '1.0.0' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const server = app.listen(PORT, () => {
  console.log(`express-cosign mendengar pada port ${PORT}`);
});

// Tutup dengan kemas apabila container dihentikan (docker stop)
process.on('SIGTERM', () => server.close(() => process.exit(0)));
