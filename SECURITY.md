# Security Notes

This project is a strong prototype, but it still needs standard production controls before real-world deployment.

## Secrets

- Never commit `.env` or any provider key files
- Use strong, unique values for `JWT_SECRET`
- Rotate AI provider keys before deploying shared environments

## Multi-tenant data

- Keep tenant checks enabled on all API routes
- Avoid direct database access patterns that skip the service layer
- Review any future admin/report exports for cross-tenant leakage

## File uploads

- Resume uploads are stored locally in `uploads/` for local development only
- Use object storage such as S3 or Supabase Storage in production
- Enforce malware scanning and size/type validation at the upload boundary

## Auth hardening still recommended

- Add refresh-token/session rotation if you move beyond internal/demo use
- Add rate limiting, password reset, and email verification flows
- Add structured audit logs for login, template creation, and report access

## Deployment baseline

- Serve behind HTTPS only
- Use managed PostgreSQL with backups
- Run CI before merge
- Keep `npm run verify` green before release
