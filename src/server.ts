import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

// Start HTTP listener immediately so reverse proxies / cPanel Phusion Passenger bind without startup timeout
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🏗️  TOPEK CONSTRUCTION LIMITED - API ENGINE`);
  console.log(`🔒  Security Mode: OWASP Hardened (Helmet, CORS, JWT, RBAC)`);
  console.log(`🚀  Server running on port: ${PORT}`);
  console.log(`🌐  API URL: http://localhost:${PORT}/api`);
  console.log(`💚  Health Check: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);
});

// Connect to MongoDB without crashing the HTTP server so /health can report DB diagnostics
connectDB({ exitOnError: false }).catch((err) => {
  console.error('[Server Error]', err);
});
