# M2 Secrets & Environment Management Guide

Never commit `.env`, `.env.local`, `.env.production`, or `.env.keys` to Git.
All runtime secrets live outside source code and are injected at runtime only.

## 1. Option A — GitHub Secrets + `dotenv-vault`
1. Run `npx dotenv-vault new` once to bind the project.
2. Push encrypted `.env.vault` safely (`npx dotenv-vault push staging` / `production`).
3. Store `DOTENV_KEY` only inside **GitHub Repository → Settings → Secrets and variables → Actions**.
4. CI/CD runs `node scripts/check-secrets.mjs` on every push to block accidental leaks.

## 2. Option B — HashiCorp Vault (Recommended for Multi-App Production)
Store shared M2 secrets under namespaced paths:
- `secret/m2/intelligence-ai/prod`
- `secret/m2/wallet/prod`
- `secret/m2/school/prod`
- `secret/m2/hotel/prod`
- `secret/m2/ledgerbook/prod`

Example rotation workflow:
```bash
vault kv put secret/m2/intelligence-ai/prod M2_SESSION_SECRET="$(openssl rand -hex 32)"
```

## 3. Rotation Policy
- **API Keys (`GEMINI_API_KEY`, external LLM keys)**: Rotate every 90 days or immediately if exposed.
- **Session Signing Secrets (`M2_SESSION_SECRET`)**: Rotate every 90 days with graceful re-auth window.
- **Local Verification**: Run `node scripts/check-secrets.mjs` before every commit.
