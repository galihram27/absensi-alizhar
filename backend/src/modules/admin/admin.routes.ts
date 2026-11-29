import { Router } from "express";

// Semua endpoint /api/admin/* (sudah dilindungi requireAuth + requireRole('ADMIN') di app.ts).
// Diisi mulai Fase 5.
export const adminRouter = Router();
