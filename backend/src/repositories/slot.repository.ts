/**
 * Data access repository for `availability_slots`, including overlap checks and
 * transactional `SELECT ... FOR UPDATE` row locking for double-booking prevention (ADR-013).
 */
import { and, asc, eq, gt, gte, lt, lte, ne, sql } from 'drizzle-orm';
import { type SlotStatus } from '../config/constants.js';
import { db, type DbExecutor } from '../db/client.js';
import {
  appointments,
  availabilitySlots,
  type AvailabilitySlotRecord,
} from '../db/schema.js';

export const slotRepository = {
  /** Finds a slot by primary key. */
  async findById(id: number, executor: DbExecutor = db): Promise<AvailabilitySlotRecord | null> {
    const rows = await executor
      .select()
      .from(availabilitySlots)
      .where(eq(availabilitySlots.id, id))
      .limit(1);
    return rows[0] ?? null;
  },

  /**
   * Acquires an InnoDB row lock (`SELECT ... FOR UPDATE`) on a slot inside an open transaction.
   * Ensures concurrent booking requests serialize cleanly on the same slot row.
   */
  async findByIdForUpdate(
    id: number,
    executor: DbExecutor,
  ): Promise<AvailabilitySlotRecord | null> {
    const rows = await executor
      .select()
      .from(availabilitySlots)
      .where(eq(availabilitySlots.id, id))
      .for('update')
      .limit(1);
    return rows[0] ?? null;
  },

  /**
   * Detects any existing slot for a doctor overlapping `[startTime, endTime)`.
   * Strict inequality allows back-to-back slots (e.g. 09:00–09:30 followed by 09:30–10:00).
   */
  async findOverlappingSlots(
    providerProfileId: number,
    startTime: Date,
    endTime: Date,
    excludeSlotId?: number,
    executor: DbExecutor = db,
  ): Promise<AvailabilitySlotRecord[]> {
    const conditions = [
      eq(availabilitySlots.providerProfileId, providerProfileId),
      lt(availabilitySlots.startTime, endTime),
      gt(availabilitySlots.endTime, startTime),
    ];
    if (excludeSlotId !== undefined) {
      conditions.push(ne(availabilitySlots.id, excludeSlotId));
    }
    return executor
      .select()
      .from(availabilitySlots)
      .where(and(...conditions))
      .orderBy(asc(availabilitySlots.startTime));
  },

  /** Lists upcoming `available` slots for public doctor pages. */
  async listPublicUpcomingSlots(
    providerProfileId: number,
    from?: Date,
    to?: Date,
    executor: DbExecutor = db,
  ): Promise<AvailabilitySlotRecord[]> {
    const now = new Date();
    const effectiveFrom = from && from.getTime() > now.getTime() ? from : now;
    const conditions = [
      eq(availabilitySlots.providerProfileId, providerProfileId),
      eq(availabilitySlots.status, 'available'),
      gt(availabilitySlots.startTime, effectiveFrom),
    ];
    if (to) {
      conditions.push(lte(availabilitySlots.startTime, to));
    }

    return executor
      .select()
      .from(availabilitySlots)
      .where(and(...conditions))
      .orderBy(asc(availabilitySlots.startTime));
  },

  /** Lists all slots owned by a doctor with optional status and date-range filters. */
  async listForProvider(
    providerProfileId: number,
    filters: { status?: SlotStatus; from?: Date; to?: Date },
    executor: DbExecutor = db,
  ): Promise<AvailabilitySlotRecord[]> {
    const conditions = [eq(availabilitySlots.providerProfileId, providerProfileId)];
    if (filters.status) {
      conditions.push(eq(availabilitySlots.status, filters.status));
    }
    if (filters.from) {
      conditions.push(gte(availabilitySlots.startTime, filters.from));
    }
    if (filters.to) {
      conditions.push(lte(availabilitySlots.startTime, filters.to));
    }

    return executor
      .select()
      .from(availabilitySlots)
      .where(and(...conditions))
      .orderBy(asc(availabilitySlots.startTime));
  },

  /** Inserts a single availability slot. */
  async create(
    data: typeof availabilitySlots.$inferInsert,
    executor: DbExecutor = db,
  ): Promise<AvailabilitySlotRecord> {
    const [result] = await executor.insert(availabilitySlots).values(data);
    const created = await this.findById(result.insertId, executor);
    if (!created) {
      throw new Error('Failed to load newly created availability slot.');
    }
    return created;
  },

  /** Bulk-inserts multiple concrete availability slots inside a transaction. */
  async createMany(
    rows: Array<typeof availabilitySlots.$inferInsert>,
    executor: DbExecutor = db,
  ): Promise<AvailabilitySlotRecord[]> {
    if (rows.length === 0) return [];
    const created: AvailabilitySlotRecord[] = [];
    for (const row of rows) {
      created.push(await this.create(row, executor));
    }
    return created;
  },

  /** Updates a slot's status or time window. */
  async updateById(
    id: number,
    patch: Partial<Pick<AvailabilitySlotRecord, 'startTime' | 'endTime' | 'status'>>,
    executor: DbExecutor = db,
  ): Promise<AvailabilitySlotRecord | null> {
    await executor.update(availabilitySlots).set(patch).where(eq(availabilitySlots.id, id));
    return this.findById(id, executor);
  },

  /** Checks whether any appointment (active or cancelled history) references this slot. */
  async hasAppointments(slotId: number, executor: DbExecutor = db): Promise<boolean> {
    const rows = await executor
      .select({ count: sql<number>`COUNT(*)` })
      .from(appointments)
      .where(eq(appointments.availabilitySlotId, slotId));
    return Number(rows[0]?.count ?? 0) > 0;
  },

  /** Hard-deletes an unreferenced availability slot. */
  async deleteById(id: number, executor: DbExecutor = db): Promise<void> {
    await executor.delete(availabilitySlots).where(eq(availabilitySlots.id, id));
  },
};
