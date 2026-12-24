const AuditLog = require('../models/AuditLog');
const { getClientIp } = require('./hash');

async function logAudit({
  actor,
  actorId,
  actorRole,
  action,
  targetType,
  targetId = null,
  businessId = null,
  reason = '',
  metadata = {},
  req = null,
}) {
  try {
    await AuditLog.create({
      actorId: actor?._id || actorId,
      actorRole: actor?.role || actorRole || 'system',
      action,
      targetType,
      targetId: targetId ? String(targetId) : null,
      businessId: businessId || null,
      reason: String(reason || '').slice(0, 300),
      metadata,
      ipAddress: req ? getClientIp(req) : null,
      userAgent: req ? String(req.headers['user-agent'] || '').slice(0, 200) : null,
    });
  } catch (err) {
    console.error('[AUDIT] Failed to record audit log:', err.message);
  }
}

module.exports = { logAudit };
