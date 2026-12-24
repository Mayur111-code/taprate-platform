const { verifyAccessToken } = require('../utils/tokens');
const User = require('../models/User');
const Business = require('../models/Business');
const AppError = require('../utils/AppError');

function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired session token. Please log in again.', 401, 'TOKEN_INVALID');
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      throw new AppError('Account not found or has been deactivated.', 401, 'ACCOUNT_INACTIVE');
    }

    if ((decoded.tv || 0) !== (user.tokenVersion || 0)) {
      throw new AppError('Session has been revoked. Please log in again.', 401, 'SESSION_REVOKED');
    }

    if (decoded.role && decoded.role !== user.role) {
      throw new AppError('Account permissions changed. Please sign in again.', 401, 'ROLE_CHANGED');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
    }
    next();
  };
}

/**
 * Resolves the authenticated user's own business strictly from DB ownership.
 * Never trusts client-supplied businessId.
 */
async function requireBusiness(req, res, next) {
  try {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!['business_owner', 'business_staff'].includes(req.user.role)) {
      return next(new AppError('Business workspace access requires a business account.', 403, 'FORBIDDEN'));
    }

    let business = null;
    if (req.user.businessId) {
      business = await Business.findById(req.user.businessId);
    }
    if (!business && req.user.role === 'business_owner') {
      business = await Business.findOne({ ownerId: req.user._id });
      if (business) {
        req.user.businessId = business._id;
        await req.user.save();
      }
    }

    if (!business) {
      return next(new AppError('No business profile found for this account.', 404, 'BUSINESS_NOT_FOUND'));
    }

    if (!business.isActive) {
      return next(new AppError('This business account has been deactivated by platform administration.', 403, 'BUSINESS_DEACTIVATED'));
    }

    // Strict ownership sanity check for business_owner
    if (req.user.role === 'business_owner' && String(business.ownerId) !== String(req.user._id)) {
      return next(new AppError('Access denied to this business workspace.', 403, 'TENANT_ISOLATION_VIOLATION'));
    }

    req.business = business;
    req.businessId = business._id;
    next();
  } catch (err) {
    next(err);
  }
}

function requireStaffPermission(permission) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    if (req.user.role === 'business_owner') return next();
    if (req.user.role === 'business_staff' && Array.isArray(req.user.staffPermissions) && req.user.staffPermissions.includes(permission)) {
      return next();
    }
    return next(new AppError(`Missing permission: ${permission}`, 403, 'FORBIDDEN'));
  };
}

module.exports = {
  authenticate,
  requireRole,
  requireBusiness,
  requireStaffPermission,
};
