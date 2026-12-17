/**
 * Shared pagination calculation helpers matching ADR-014's `{ data, meta }` envelope.
 */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Computes offset and normalized pagination metadata from page, limit, and total row count.
 */
export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

/**
 * Computes SQL OFFSET for 1-based page numbers.
 */
export function getPaginationOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}
