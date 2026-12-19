import { ZodError } from 'zod';

export function notFound(req, res) {
  res.status(404).json({ code: 'NOT_FOUND' });
}

// Responses carry a stable `code`. The client translates it into the user's language.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const fields = {};
    for (const issue of err.issues) fields[issue.path.join('.') || '_'] ??= issue.code;
    return res.status(400).json({ code: 'VALIDATION', fields });
  }
  if (err.status && typeof err.code === 'string') {
    return res.status(err.status).json({ code: err.code, fields: err.fields });
  }
  if (err.code === 11000) return res.status(409).json({ code: 'EMAIL_TAKEN' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ code: 'VALIDATION' });

  console.error(err);
  res.status(500).json({ code: 'SERVER_ERROR' });
}
