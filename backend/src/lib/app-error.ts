/**
 * Error with an HTTP status attached, so services can signal client-facing
 * failures (for example a duplicate email) without importing Express.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
