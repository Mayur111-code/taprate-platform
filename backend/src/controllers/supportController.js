const crypto = require('crypto');
const { SupportTicket } = require('../models');
const AppError = require('../utils/AppError');

function generateTicketCode() {
  return `VST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function submitPublicContact(req, res, next) {
  try {
    const ticket = await SupportTicket.create({
      ticketCode: generateTicketCode(),
      contactName: req.body.contactName,
      contactEmail: req.body.contactEmail,
      source: 'public_contact',
      subject: req.body.subject,
      category: req.body.category || 'Sales',
      priority: req.body.priority || 'medium',
      message: req.body.message,
      status: 'open',
    });

    res.status(201).json({
      success: true,
      message: 'Thanks for reaching out! Our team will respond shortly.',
      data: { ticketCode: ticket.ticketCode },
    });
  } catch (err) {
    next(err);
  }
}

async function listMyTickets(req, res, next) {
  try {
    const tickets = await SupportTicket.find({ businessId: req.businessId }).sort({ updatedAt: -1 });
    res.json({ success: true, data: { tickets } });
  } catch (err) {
    next(err);
  }
}

async function createMyTicket(req, res, next) {
  try {
    const ticket = await SupportTicket.create({
      ticketCode: generateTicketCode(),
      businessId: req.businessId,
      userId: req.user._id,
      contactName: req.user.name,
      contactEmail: req.user.email,
      source: 'dashboard',
      subject: req.body.subject,
      category: req.body.category || 'General',
      priority: req.body.priority || 'medium',
      message: req.body.message,
      status: 'open',
    });

    res.status(201).json({
      success: true,
      message: 'Support ticket created.',
      data: { ticket },
    });
  } catch (err) {
    next(err);
  }
}

async function replyMyTicket(req, res, next) {
  try {
    const ticket = await SupportTicket.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!ticket) {
      throw new AppError('Support ticket not found.', 404, 'TICKET_NOT_FOUND');
    }
    ticket.replies.push({
      authorId: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      message: req.body.message,
    });
    if (ticket.status === 'resolved') ticket.status = 'open';
    await ticket.save();

    res.json({ success: true, message: 'Reply added.', data: { ticket } });
  } catch (err) {
    next(err);
  }
}

module.exports = { submitPublicContact, listMyTickets, createMyTicket, replyMyTicket };
