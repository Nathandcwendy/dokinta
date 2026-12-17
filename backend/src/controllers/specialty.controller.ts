/**
 * HTTP controllers for `/api/v1/specialties` routes.
 */
import { type Request, type Response } from 'express';
import { specialtyService } from '../services/specialty.service.js';
import { type IdParam } from '../validators/common.validator.js';
import {
  type CreateSpecialtyInput,
  type UpdateSpecialtyInput,
} from '../validators/specialty.validator.js';

export const specialtyController = {
  /** GET /api/v1/specialties */
  async list(_req: Request, res: Response): Promise<void> {
    const items = await specialtyService.listSpecialties();
    res.status(200).json({ data: items });
  },

  /** POST /api/v1/specialties (admin) */
  async create(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as CreateSpecialtyInput;
    const created = await specialtyService.createSpecialty(input);
    res.status(201).json({ data: created });
  },

  /** PATCH /api/v1/specialties/:id (admin) */
  async update(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const input = req.validated!.body as UpdateSpecialtyInput;
    const updated = await specialtyService.updateSpecialty(id, input);
    res.status(200).json({ data: updated });
  },

  /** DELETE /api/v1/specialties/:id (admin) */
  async remove(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    await specialtyService.deleteSpecialty(id);
    res.status(200).json({ data: { deleted: true, id } });
  },
};
