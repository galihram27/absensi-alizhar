import type { Role } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      /** Diisi oleh middleware requireAuth. */
      user?: { id: number; role: Role };
    }
  }
}

export {};
