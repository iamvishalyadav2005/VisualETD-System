import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB from './config/database.js';
import setupSocketIO from './sockets/socketConfig.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

// Create HTTP server
const httpServer = createServer(app);

// Setup Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  },
});

// Make io accessible to routes
app.set('io', io);

// Configure Socket.IO
setupSocketIO(io);

// Start server
const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('   ⚡ VISUALETD - AI-BASED ENERGY THEFT DETECTION API ⚡   ');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log(`🚀 Server running in ${process.env.NODE_ENV} mode`);
  console.log(`📡 Port: ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`🔌 Socket.IO: Enabled`);
  console.log(`📊 API Documentation: http://localhost:${PORT}/api/docs`);
  console.log('');
  console.log('Available endpoints:');
  console.log('  - POST   /api/auth/register');
  console.log('  - POST   /api/auth/login');
  console.log('  - GET    /api/auth/profile');
  console.log('  - GET    /api/meters');
  console.log('  - POST   /api/meters');
  console.log('  - POST   /api/scans/upload');
  console.log('  - GET    /api/alerts');
  console.log('  - GET    /api/dashboard/stats');
  console.log('  - GET    /api/reports/daily');
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  console.error(err.stack);
  
  // Close server & exit process
  httpServer.close(() => {
    process.exit(1);
  });
});

// Handle SIGTERM
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  httpServer.close(() => {
    console.log('✅ Process terminated');
  });
});

export default httpServer;