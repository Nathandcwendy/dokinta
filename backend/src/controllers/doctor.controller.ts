/**
 * HTTP controllers for `/api/v1/doctors` public discovery and `/api/v1/doctors/me/*` self-management routes.
 */
import { type Request, type Response } from 'express';
import { doctorService } from '../services/doctor.service.js';
import { serviceCatalogService } from '../services/service.service.js';
import { slotService } from '../services/slot.service.js';
import { type IdParam } from '../validators/common.validator.js';
import {
  type SearchDoctorsQuery,
  type UpsertDoctorProfileInput,
} from '../validators/doctor.validator.js';
import {
  type CreateServiceInput,
  type UpdateServiceInput,
} from '../validators/service.validator.js';
import {
  type BulkCreateSlotsInput,
  type CreateSlotInput,
  type ListSlotsQuery,
  type UpdateSlotInput,
} from '../validators/slot.validator.js';

export const doctorController = {
  /** GET /api/v1/doctors */
  async searchPublic(req: Request, res: Response): Promise<void> {
    const query = req.validated!.query as SearchDoctorsQuery;
    const { items, meta } = await doctorService.searchPublicDoctors(query);
    res.status(200).json({ data: items, meta });
  },

  /** GET /api/v1/doctors/:id */
  async getPublicById(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const doctor = await doctorService.getPublicDoctorById(id);
    res.status(200).json({ data: doctor });
  },

  /** GET /api/v1/doctors/:id/slots */
  async getPublicSlots(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const query = req.validated!.query as ListSlotsQuery;
    const slots = await doctorService.getPublicDoctorSlots(id, query.from, query.to);
    res.status(200).json({ data: slots });
  },

  /** GET /api/v1/doctors/me/profile */
  async getOwnProfile(req: Request, res: Response): Promise<void> {
    const profile = await doctorService.getOwnProfile(req.user!.id);
    res.status(200).json({ data: profile });
  },

  /** PUT /api/v1/doctors/me/profile */
  async upsertOwnProfile(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as UpsertDoctorProfileInput;
    const profile = await doctorService.upsertOwnProfile(req.user!.id, input);
    res.status(200).json({ data: profile });
  },

  /** GET /api/v1/doctors/me/dashboard */
  async getOwnDashboard(req: Request, res: Response): Promise<void> {
    const metrics = await doctorService.getOwnDashboardMetrics(req.user!.id);
    res.status(200).json({ data: metrics });
  },

  /** GET /api/v1/doctors/me/services */
  async listOwnServices(req: Request, res: Response): Promise<void> {
    const items = await serviceCatalogService.listOwnServices(req.user!.id);
    res.status(200).json({ data: items });
  },

  /** POST /api/v1/doctors/me/services */
  async createOwnService(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as CreateServiceInput;
    const created = await serviceCatalogService.createOwnService(req.user!.id, input);
    res.status(201).json({ data: created });
  },

  /** PATCH /api/v1/doctors/me/services/:id */
  async updateOwnService(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const input = req.validated!.body as UpdateServiceInput;
    const updated = await serviceCatalogService.updateOwnService(req.user!.id, id, input);
    res.status(200).json({ data: updated });
  },

  /** DELETE /api/v1/doctors/me/services/:id */
  async deleteOwnService(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const result = await serviceCatalogService.deleteOwnService(req.user!.id, id);
    res.status(200).json({ data: result });
  },

  /** GET /api/v1/doctors/me/slots */
  async listOwnSlots(req: Request, res: Response): Promise<void> {
    const query = req.validated!.query as ListSlotsQuery;
    const slots = await slotService.listOwnSlots(req.user!.id, query);
    res.status(200).json({ data: slots });
  },

  /** POST /api/v1/doctors/me/slots */
  async createOwnSlot(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as CreateSlotInput;
    const created = await slotService.createOwnSlot(req.user!.id, input);
    res.status(201).json({ data: created });
  },

  /** POST /api/v1/doctors/me/slots/bulk */
  async bulkCreateOwnSlots(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as BulkCreateSlotsInput;
    const result = await slotService.bulkCreateOwnSlots(req.user!.id, input);
    res.status(201).json({ data: result });
  },

  /** PATCH /api/v1/doctors/me/slots/:id */
  async updateOwnSlot(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const input = req.validated!.body as UpdateSlotInput;
    const updated = await slotService.updateOwnSlot(req.user!.id, id, input);
    res.status(200).json({ data: updated });
  },

  /** DELETE /api/v1/doctors/me/slots/:id */
  async deleteOwnSlot(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const result = await slotService.deleteOwnSlot(req.user!.id, id);
    res.status(200).json({ data: result });
  },
};
