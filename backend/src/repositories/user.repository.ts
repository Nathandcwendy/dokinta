/**
 * Data access repository for `users` table queries and mutations.
 */
import { and, desc, eq, like, or, sql } from 'drizzle-orm';
import { type UserRole } from '../config/constants.js';
import { db, type DbExecutor } from '../db/client.js';
import { type NewUserRecord, type UserRecord, users } from '../db/schema.js';

export interface PublicUserDto {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Strips `passwordHash` before returning user records to controllers or API responses.
 */
export function toPublicUser(user: UserRecord): PublicUserDto {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export const userRepository = {
  /**
   * Finds a user by numeric primary key.
   */
  async findById(id: number, executor: DbExecutor = db): Promise<UserRecord | null> {
    const rows = await executor.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ?? null;
  },

  /**
   * Finds a user by normalized lowercase email.
   */
  async findByEmail(email: string, executor: DbExecutor = db): Promise<UserRecord | null> {
    const rows = await executor
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  },

  /**
   * Inserts a new user record and returns the created row.
   */
  async create(data: NewUserRecord, executor: DbExecutor = db): Promise<UserRecord> {
    const [result] = await executor.insert(users).values(data);
    const created = await this.findById(result.insertId, executor);
    if (!created) {
      throw new Error('Failed to load newly created user record.');
    }
    return created;
  },

  /**
   * Updates editable account fields (`fullName`, `phone`, or `isActive`).
   */
  async updateById(
    id: number,
    patch: Partial<Pick<UserRecord, 'fullName' | 'phone' | 'isActive'>>,
    executor: DbExecutor = db,
  ): Promise<UserRecord | null> {
    await executor.update(users).set(patch).where(eq(users.id, id));
    return this.findById(id, executor);
  },

  /**
   * Lists users with optional role and keyword filters for the Admin dashboard.
   */
  async listPaginated(params: {
    role?: UserRole;
    q?: string;
    isActive?: boolean;
    limit: number;
    offset: number;
  }): Promise<{ items: PublicUserDto[]; total: number }> {
    const conditions = [];
    if (params.role) {
      conditions.push(eq(users.role, params.role));
    }
    if (params.isActive !== undefined) {
      conditions.push(eq(users.isActive, params.isActive));
    }
    if (params.q && params.q.trim().length > 0) {
      const pattern = `%${params.q.trim()}%`;
      conditions.push(or(like(users.fullName, pattern), like(users.email, pattern)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(users)
        .where(whereClause)
        .orderBy(desc(users.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(users)
        .where(whereClause),
    ]);

    return {
      items: rows.map(toPublicUser),
      total: Number(countRows[0]?.count ?? 0),
    };
  },
};
