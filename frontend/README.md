# NUVARKIS
Node 24. Run npm ci, npm run typecheck, npm test and npm run build from frontend.
Serve dist/demo and dist/private as independent static roots on distinct origins. Never publish src or a Vite development server. Use npx vite build --mode demo or --mode private for a single build.
The public site forbids connections. The private site requires a same-origin HTTPS API proxy at /v1.

The trusted private host calls window.setAuditSession({token, scopes, expiresAt}) after startup and on identity changes. Pass an access token in memory, exact logical scopes (scans:read, scans:write, analysis:write) and expiry in epoch milliseconds. Pass null on logout. No Cognito login is implemented here. The API still enforces authorization. Never supply identity through a URL or persistent browser storage.


After building both packages, run npx playwright install chromium and npm run e2e. Playwright intercepts all requests, serves local build files and synthetic responses, and saves screenshots under the C-04 mockups/verify directory. It requires no AWS session. Vitest runs contract, adapter and production bundle isolation checks independently.
