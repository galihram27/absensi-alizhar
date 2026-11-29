import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./orang-tua.controller.js";
import {
  buatOrangTuaBody,
  daftarOrangTuaQuery,
  hubungkanMuridBody,
  idMuridParams,
  idParams,
  ubahOrangTuaBody,
} from "./orang-tua.schema.js";

// Dipasang di /api/admin/orang-tua
export const orangTuaRouter = Router();

orangTuaRouter.get("/", validate(daftarOrangTuaQuery, "query"), asyncHandler(controller.daftar));
orangTuaRouter.post("/", validate(buatOrangTuaBody), asyncHandler(controller.buat));
orangTuaRouter.get("/:id", validate(idParams, "params"), asyncHandler(controller.detail));
orangTuaRouter.patch("/:id", validate(idParams, "params"), validate(ubahOrangTuaBody), asyncHandler(controller.ubah));
orangTuaRouter.delete("/:id", validate(idParams, "params"), asyncHandler(controller.hapus));

// Pemetaan orang tua ↔ murid
orangTuaRouter.post("/:id/murid", validate(idParams, "params"), validate(hubungkanMuridBody), asyncHandler(controller.hubungkanMurid));
orangTuaRouter.delete("/:id/murid/:idMurid", validate(idMuridParams, "params"), asyncHandler(controller.lepasMurid));
