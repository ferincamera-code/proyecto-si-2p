// Error type shared by the core logic, the services and the views.
// `code` lets the views decide how to react; `message` is shown to the user (Spanish).
export class AppError extends Error {
  constructor(code, message, extra = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    Object.assign(this, extra);
  }
}

export const OFFLINE_MESSAGE = 'Sin conexión. No se guardó; intenta de nuevo';
