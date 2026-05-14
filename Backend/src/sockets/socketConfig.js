/**
 * Socket.IO Configuration for Real-Time Alerts
 */

export const setupSocketIO = (io) => {
  io.on('connection', (socket) => {
    console.log(`✅ New client connected: ${socket.id}`);

    // Join room based on user role
    socket.on('join-room', (data) => {
      const { userId, role } = data;
      
      if (role === 'admin') {
        socket.join('admin-room');
        console.log(`Admin ${userId} joined admin room`);
      } else if (role === 'inspector') {
        socket.join('inspector-room');
        socket.join(`inspector-${userId}`);
        console.log(`Inspector ${userId} joined inspector rooms`);
      } else if (role === 'operator') {
        socket.join('operator-room');
        console.log(`Operator ${userId} joined operator room`);
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);
    });

    // Handle custom events
    socket.on('request-stats', async () => {
      try {
        // Send real-time stats to client
        socket.emit('stats-update', {
          timestamp: new Date(),
          message: 'Real-time stats updated',
        });
      } catch (error) {
        console.error('Socket stats error:', error);
      }
    });
  });

  // Emit new alert to all connected clients
  io.emitNewAlert = (alertData) => {
    io.emit('new-alert', alertData);
    io.to('admin-room').emit('admin-alert', alertData);
    
    if (alertData.assignedInspector) {
      io.to(`inspector-${alertData.assignedInspector}`).emit('inspector-alert', alertData);
    }
  };

  // Emit alert status update
  io.emitAlertUpdate = (updateData) => {
    io.emit('alert-updated', updateData);
  };

  // Emit scan completion
  io.emitScanComplete = (scanData) => {
    io.emit('scan-complete', scanData);
  };

  console.log('✅ Socket.IO configured successfully');
};

export default setupSocketIO;