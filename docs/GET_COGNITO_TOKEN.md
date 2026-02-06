# Getting Cognito ID Token for Postman/Newman

The API expects a **Cognito ID token** in the `Authorization: Bearer <token>` header. Use one of the methods below to obtain a token and set it in your Postman environment.

## Option 1: Node script (USER_PASSWORD_AUTH)

If your Cognito App Client has **Allow USER_PASSWORD_AUTH** enabled:

```bash
# From repo root (PowerShell)
$env:COGNITO_EMAIL="your@email.com"; $env:COGNITO_PASSWORD="yourpassword"; npm run get-token
```

```bash
# From repo root (cmd)
set COGNITO_EMAIL=your@email.com
set COGNITO_PASSWORD=yourpassword
npm run get-token
```

Copy the `idToken` value from the JSON output and set it in Postman as **userToken** (or **adminToken** if the user is in the Cognito `admin` group).

### Enable USER_PASSWORD_AUTH (if needed)

1. AWS Console → Cognito → User pools → **ap-south-1_5Io9lnRib**
2. App integration → App client → your client (**293td87jltsd59ctnd25mci5gd**) → Edit
3. Authentication flows → check **ALLOW_USER_PASSWORD_AUTH** → Save

---

## Option 2: SRP script (same as frontend)

If you prefer not to enable USER_PASSWORD_AUTH, use the frontend’s auth flow (SRP):

```bash
cd frontend/ecommerce-frontend
$env:COGNITO_EMAIL="your@email.com"; $env:COGNITO_PASSWORD="yourpassword"; node scripts/get-cognito-token-srp.js
```

Copy the `idToken` from the output into Postman.

---

## Option 3: Update Postman environment file automatically

To write the token into `postman-environment.json` so Newman uses it:

```bash
# PowerShell (replace with your email and password)
$env:COGNITO_EMAIL="your@email.com"; $env:COGNITO_PASSWORD="yourpassword"
node scripts/get-cognito-token.js | node scripts/update-postman-env-with-token.js
```

Or set the token explicitly:

```bash
$env:COGNITO_ID_TOKEN="eyJ..."   # paste your idToken
$env:COGNITO_ADMIN_TOKEN="eyJ..." # optional, for admin user
node scripts/update-postman-env-with-token.js
```

Then run Newman:

```bash
newman run postman-collection.json -e postman-environment.json
```

---

## Admin endpoints

Admin-only endpoints require a user that belongs to the Cognito group **admin**:

1. Cognito → User pools → **ap-south-1_5Io9lnRib** → Users and groups
2. Create a group named **admin** (if it doesn’t exist)
3. Add your test user to the **admin** group
4. Get an ID token for that user (Option 1 or 2) and set it as **adminToken** in Postman

Use the same token as **userToken** and **adminToken** if you use a single admin user for all tests.

---

## Quick reference

| Variable    | Value |
|------------|--------|
| User pool  | `ap-south-1_5Io9lnRib` |
| App client | `293td87jltsd59ctnd25mci5gd` |
| Region     | `ap-south-1` |
