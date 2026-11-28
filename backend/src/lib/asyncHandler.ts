import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Membungkus handler async agar error diteruskan ke errorHandler.
 * (Express 5 sudah menangani promise yang reject, tapi pembungkus ini membuat niatnya eksplisit.)
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
