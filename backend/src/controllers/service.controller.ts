/**
 * HTTP controllers for `/api/v1/services` public service search routes.
 */
import { type Request, type Response } from 'express';
import { serviceCatalogService } from '../services/service.service.js';
import { type SearchServicesQuery } from '../validators/service.validator.js';

export const serviceController = {
  /** GET /api/v1/services */
  async searchPublic(req: Request, res: Response): Promise<void> {
    const query = req.validated!.query as SearchServicesQuery;
    const { items, meta } = await serviceCatalogService.searchPublicServices(query);
    res.status(200).json({ data: items, meta });
  },
};
