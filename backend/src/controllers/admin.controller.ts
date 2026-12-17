/**
 * HTTP controllers for `/api/v1/admin` oversight and moderation endpoints.
 */
import { type Request, type Response } from 'express';
import { adminService } from '../services/admin.service.js';
import {
  type AdminListDoctorsQuery,
  type AdminListUsersQuery,
  type AdminUpdateDoctorVerificationInput,
  type AdminUpdateUserStatusInput,
} from '../validators/admin.validator.js';
import { type IdParam } from '../validators/common.validator.js';

export const adminController = {
  /** GET /api/v1/admin/overview */
  async getOverview(_req: Request, res: Response): Promise<void> {
    const overview = await adminService.getOverview();
    res.status(200).json({ data: overview });
  },

  /** GET /api/v1/admin/doctors */
  async listDoctors(req: Request, res: Response): Promise<void> {
    const query = req.validated!.query as AdminListDoctorsQuery;
    const { items, meta } = await adminService.listDoctors(query);
    res.status(200).json({ data: items, meta });
  },

  /** PATCH /api/v1/admin/doctors/:id/verification */
  async updateDoctorVerification(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const input = req.validated!.body as AdminUpdateDoctorVerificationInput;
    const updated = await adminService.updateDoctorVerification(req.user!.id, id, input);
    res.status(200).json({ data: updated });
  },

  /** GET /api/v1/admin/users */
  async listUsers(req: Request, res: Response): Promise<void> {
    const query = req.validated!.query as AdminListUsersQuery;
    const { items, meta } = await adminService.listUsers(query);
    res.status(200).json({ data: items, meta });
  },

  /** PATCH /api/v1/admin/users/:id/status */
  async updateUserStatus(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const input = req.validated!.body as AdminUpdateUserStatusInput;
    const updated = await adminService.updateUserStatus(req.user!.id, id, input);
    res.status(200).json({ data: updated });
  },
};
