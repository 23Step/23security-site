# 23security-site (`23Security.io`)

Public Static Trust Center, Multi-Model Leaderboard, Client-Side Post-Quantum ML-DSA-87 (NIST FIPS 204) Verifier, Edge-Gated Invite-Only Portal, and Gated Customer Profile PR Repository for **[23Security](https://23security.io)**.

## Features
- **Public Multi-Model Leaderboard:** Independently ranks and filters organizations by `23Sec-V1.0-Gemini`, `23Sec-V1.0-Opus`, and `23Sec-V1.0-Astra` (never collapsed into a forced blended score), plus all 16 OSS testing profiles and Action versions.
- **Company Static Trust Pages:** Side-by-side independent score cards, SVG historical trend lines, open-source prompt transparency links, client-side post-quantum `ML-DSA-87` (RFC 9964 AKP JWKS) verification widget (with live tamper simulation), downloadable attestation JSON, CLI verify command, and dynamic SVG trust badges.
- **Invite-Only Edge Gate (`worker/index.ts`):** Keeps Invite-Only companies excluded from the public Leaderboard and search engines (`X-Robots-Tag: noindex, nofollow`), gated by invite tokens + optional 23Pass™ identity verification.
- **Gated Company Profile PRs (`.github/workflows/gate-company-profile-pr.yml`):** Customers can customize only `data/companies/<slug>/profile.json` and `public/logos/<slug>.(svg|png)` — any attempt to touch attested scores, cryptographic bundles, other companies, or site code is automatically rejected.

## Local Development

```bash
npm install
npm run seed:attestations
npm run types
npm run build
npm test
npm run dev
```
