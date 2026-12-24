const { Service } = require('../models');
const AppError = require('../utils/AppError');
const imagekit = require('../config/imagekit');

async function listServices(req, res, next) {
  try {
    const services = await Service.find({ businessId: req.businessId }).sort({ sortOrder: 1, createdAt: -1 });
    res.json({ success: true, data: { services } });
  } catch (err) {
    next(err);
  }
}

async function createService(req, res, next) {
  try {
    const service = await Service.create({
      businessId: req.businessId,
      name: req.body.name,
      category: req.body.category || 'General',
      description: req.body.description || '',
      price: req.body.price,
      priceType: req.body.priceType || 'fixed',
      maxPrice: req.body.maxPrice ?? null,
      durationMinutes: req.body.durationMinutes ?? null,
      image: req.body.image || { url: '', fileId: '' },
      isFeatured: Boolean(req.body.isFeatured),
      isAvailable: req.body.isAvailable !== false,
      sortOrder: req.body.sortOrder || 0,
    });

    res.status(201).json({
      success: true,
      message: 'Service added.',
      data: { service },
    });
  } catch (err) {
    next(err);
  }
}

async function updateService(req, res, next) {
  try {
    const service = await Service.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!service) {
      throw new AppError('Service not found.', 404, 'SERVICE_NOT_FOUND');
    }

    if (req.body.image?.fileId !== undefined && service.image?.fileId && req.body.image.fileId !== service.image.fileId) {
      imagekit.deleteFile(service.image.fileId).catch(() => {});
    }

    Object.assign(service, req.body);
    await service.save();

    res.json({
      success: true,
      message: 'Service updated.',
      data: { service },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteService(req, res, next) {
  try {
    const service = await Service.findOneAndDelete({ _id: req.params.id, businessId: req.businessId });
    if (!service) {
      throw new AppError('Service not found.', 404, 'SERVICE_NOT_FOUND');
    }
    if (service.image?.fileId) {
      imagekit.deleteFile(service.image.fileId).catch(() => {});
    }
    res.json({ success: true, message: 'Service deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listServices, createService, updateService, deleteService };
