/** Error bisnis yang dilempar dari service, diubah menjadi respons JSON oleh errorHandler. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
