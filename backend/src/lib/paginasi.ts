import { z } from "zod";

/** Field query paginasi standar: ?page=1&limit=20 (dipakai di skema zod tiap endpoint daftar). */
export const fieldPaginasi = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

/** Ubah page/limit menjadi skip/take untuk Prisma. */
export function keSkipTake(page: number, limit: number) {
  return { skip: (page - 1) * limit, take: limit };
}
