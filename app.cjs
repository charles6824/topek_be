// CommonJS entry point for cPanel Phusion Passenger ("Setup Node.js App").
// Passenger loads the startup file via require(), while this project uses ESM ("type": "module").
import('./dist/server.js').catch((err) => {
  console.error('[cPanel Passenger Startup Error]', err);
  process.exit(1);
});
