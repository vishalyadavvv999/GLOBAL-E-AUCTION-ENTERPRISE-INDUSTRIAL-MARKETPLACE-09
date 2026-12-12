import type { RequestHandler } from 'express';
import { ENV } from '../config/env.ts';

export const specialistAdminEnabled = process.env.ENABLE_SPECIALIST_ADMIN_MODULES === 'true';

const specialistRoutes = /^\/(?:export-zip|admin\/(?:overview|emd|bids|catalogues|auction-leads|logistics-requests|plans|plan-requests|payment-settings|ad-campaigns|revenue|transactions|auction-service-invoice|auction-submissions|ecosystem-overview))(?:\/|$)/i;
export const marketplaceAdminOnly: RequestHandler = (req, res, next) => {
  const mutating = req.method !== 'GET' && req.method !== 'HEAD';
  if (ENV.freeMarketplaceLaunch && mutating && /^\/(?:payments|plans\/request|auctions\/[^/]+\/register)(?:\/|$)/i.test(req.path)) {
    res.status(403).json({ message: 'Payments and EMD are inactive during the free marketplace launch.' });
    return;
  }
  if (!specialistAdminEnabled && (specialistRoutes.test(req.path) ||
    (req.method !== 'GET' && req.method !== 'HEAD' && /^\/admin\/settings\/?$/i.test(req.path)) ||
    (req.method === 'PATCH' && /^\/auctions\/[^/]+\/status\/?$/i.test(req.path)) ||
    (req.method === 'DELETE' && /^\/auctions\/[^/]+\/?$/i.test(req.path)))) {
    res.status(404).json({ message: 'This administration module is inactive.' });
    return;
  }
  next();
};
