/**
 * HTTP controllers for `/api/v1/appointments` endpoints.
 */
import { type Request, type Response } from 'express';
import { appointmentService } from '../services/appointment.service.js';
import {
  type CancelAppointmentInput,
  type CreateAppointmentInput,
  type ListAppointmentsQuery,
  type UpdateAppointmentStatusInput,
} from '../validators/appointment.validator.js';
import { type IdParam } from '../validators/common.validator.js';

export const appointmentController = {
  /** POST /api/v1/appointments (patient) */
  async book(req: Request, res: Response): Promise<void> {
    const input = req.validated!.body as CreateAppointmentInput;
    const created = await appointmentService.bookAppointment(req.user!.id, input);
    res.status(201).json({ data: created });
  },

  /** GET /api/v1/appointments (patient / doctor / admin) */
  async list(req: Request, res: Response): Promise<void> {
    const query = req.validated!.query as ListAppointmentsQuery;
    const { items, meta } = await appointmentService.listAppointmentsForActor(req.user!, query);
    res.status(200).json({ data: items, meta });
  },

  /** GET /api/v1/appointments/:id (owner / admin) */
  async getById(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const detail = await appointmentService.getAppointmentByIdForActor(req.user!, id);
    res.status(200).json({ data: detail });
  },

  /** PATCH /api/v1/appointments/:id/status (doctor) */
  async updateStatus(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const input = req.validated!.body as UpdateAppointmentStatusInput;
    const updated = await appointmentService.updateAppointmentStatusAsDoctor(
      req.user!.id,
      id,
      input,
    );
    res.status(200).json({ data: updated });
  },

  /** PATCH /api/v1/appointments/:id/cancel (patient / doctor / admin) */
  async cancel(req: Request, res: Response): Promise<void> {
    const { id } = req.validated!.params as IdParam;
    const input = req.validated!.body as CancelAppointmentInput;
    const cancelled = await appointmentService.cancelAppointment(req.user!, id, input);
    res.status(200).json({ data: cancelled });
  },
};
