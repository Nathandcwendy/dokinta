/**
 * Data access repository for canonical medical `specialties`.
 */
import { asc, eq, inArray } from 'drizzle-orm';
import { db, type DbExecutor } from '../db/client.js';
import { specialties, type SpecialtyRecord } from '../db/schema.js';

export const specialtyRepository = {
  /** Lists all specialties alphabetically for search dropdowns and doctor onboarding. */
  async findAll(executor: DbExecutor = db): Promise<SpecialtyRecord[]> {
    return executor.select().from(specialties).orderBy(asc(specialties.name));
  },

  /** Finds a specialty by ID. */
  async findById(id: number, executor: DbExecutor = db): Promise<SpecialtyRecord | null> {
    const rows = await executor.select().from(specialties).where(eq(specialties.id, id)).limit(1);
    return rows[0] ?? null;
  },

  /** Finds a specialty by URL slug. */
  async findBySlug(slug: string, executor: DbExecutor = db): Promise<SpecialtyRecord | null> {
    const rows = await executor
      .select()
      .from(specialties)
      .where(eq(specialties.slug, slug))
      .limit(1);
    return rows[0] ?? null;
  },

  /** Fetches all matching specialties for a set of IDs (used to validate doctor specialty assignment). */
  async findByIds(ids: number[], executor: DbExecutor = db): Promise<SpecialtyRecord[]> {
    if (ids.length === 0) return [];
    return executor.select().from(specialties).where(inArray(specialties.id, ids));
  },

  /** Inserts a new specialty record. */
  async create(
    data: { name: string; slug: string; description: string | null },
    executor: DbExecutor = db,
  ): Promise<SpecialtyRecord> {
    const [result] = await executor.insert(specialties).values(data);
    const created = await this.findById(result.insertId, executor);
    if (!created) {
      throw new Error('Failed to load newly created specialty.');
    }
    return created;
  },

  /** Updates an existing specialty record. */
  async updateById(
    id: number,
    patch: Partial<{ name: string; slug: string; description: string | null }>,
    executor: DbExecutor = db,
  ): Promise<SpecialtyRecord | null> {
    await executor.update(specialties).set(patch).where(eq(specialties.id, id));
    return this.findById(id, executor);
  },

  /** Deletes a specialty by ID (fails cleanly with FK constraint if referenced by doctors). */
  async deleteById(id: number, executor: DbExecutor = db): Promise<void> {
    await executor.delete(specialties).where(eq(specialties.id, id));
  },
};
