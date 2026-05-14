import AuditLog from '../models/AuditLog.js';

export const auditLog = (action, resourceType) => {
  return async (req, res, next) => {
    // Store original send function
    const originalSend = res.send;

    res.send = async function (data) {
      try {
        // Only log if user is authenticated
        if (req.user && res.statusCode < 400) {
          await AuditLog.create({
            user: req.user._id,
            action,
            resourceType,
            resourceId: req.params.id || req.body._id,
            details: {
              method: req.method,
              url: req.originalUrl,
              body: req.body,
              params: req.params,
            },
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('user-agent'),
            status: 'success',
          });
        }
      } catch (error) {
        console.error('Audit log error:', error);
      }

      // Call original send
      originalSend.call(this, data);
    };

    next();
  };
};

export default auditLog;