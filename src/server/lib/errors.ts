/** Typed application errors. Route handlers/actions map these to safe responses. */

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  /** Message safe to show to end users. */
  readonly userMessage: string;

  constructor(
    code: string,
    userMessage: string,
    status = 400,
    internal?: string,
  ) {
    super(internal ?? userMessage);
    this.code = code;
    this.userMessage = userMessage;
    this.status = status;
  }
}

export class ValidationError extends AppError {
  constructor(userMessage = "Invalid input.", internal?: string) {
    super("validation_error", userMessage, 400, internal);
  }
}

export class UnauthorizedError extends AppError {
  constructor(userMessage = "You must be signed in.") {
    super("unauthorized", userMessage, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(userMessage = "You don't have permission to do that.") {
    super("forbidden", userMessage, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(userMessage = "Not found.") {
    super("not_found", userMessage, 404);
  }
}

export class ConflictError extends AppError {
  constructor(userMessage = "That already exists.") {
    super("conflict", userMessage, 409);
  }
}

export class RateLimitError extends AppError {
  constructor(userMessage = "Too many requests. Try again shortly.") {
    super("rate_limited", userMessage, 429);
  }
}

export class IntegrationError extends AppError {
  constructor(userMessage: string, internal?: string) {
    super("integration_error", userMessage, 502, internal);
  }
}

/** Extract a user-safe message; never leak internals for unknown errors. */
export function toUserMessage(err: unknown): string {
  if (err instanceof AppError) return err.userMessage;
  return "Something went wrong. Please try again.";
}
