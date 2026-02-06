#!/usr/bin/env node
/**
 * Get Cognito ID token (and optionally access token) for API testing (Postman/Newman).
 * Uses AWS Cognito InitiateAuth with USER_PASSWORD_AUTH.
 *
 * Prerequisites:
 * - Cognito App Client must have "ALLOW_USER_PASSWORD_AUTH" in Authentication flows.
 *   (Cognito Console → User Pools → Your pool → App integration → App client → Edit)
 * - Or use the SRP script from frontend: npm run get-token (see docs below)
 *
 * Usage:
 *   COGNITO_EMAIL=your@email.com COGNITO_PASSWORD=yourpassword node scripts/get-cognito-token.js
 *   COGNITO_EMAIL=admin@example.com COGNITO_PASSWORD=secret node scripts/get-cognito-token.js --admin
 *
 * Output: JSON with idToken and accessToken. Use idToken as Bearer token in Postman.
 */

const {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
} = require("@aws-sdk/client-cognito-identity-provider");

const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || "ap-south-1_5Io9lnRib";
const CLIENT_ID = process.env.COGNITO_CLIENT_ID || "293td87jltsd59ctnd25mci5gd";
const REGION = process.env.COGNITO_REGION || "ap-south-1";
const EMAIL = process.env.COGNITO_EMAIL;
const PASSWORD = process.env.COGNITO_PASSWORD;

const wantAdminHint = process.argv.includes("--admin");

if (!EMAIL || !PASSWORD) {
  console.error("Usage: COGNITO_EMAIL=... COGNITO_PASSWORD=... node scripts/get-cognito-token.js [--admin]");
  console.error("  --admin  Print reminder to use an admin user (user must be in Cognito 'admin' group)");
  process.exit(1);
}

async function main() {
  const client = new CognitoIdentityProviderClient({ region: REGION });

  try {
    const response = await client.send(
      new InitiateAuthCommand({
        AuthFlow: "USER_PASSWORD_AUTH",
        ClientId: CLIENT_ID,
        AuthParameters: {
          USERNAME: EMAIL,
          PASSWORD: PASSWORD,
        },
      })
    );
    
    // Handle NEW_PASSWORD_REQUIRED challenge
    if (response.ChallengeName === "NEW_PASSWORD_REQUIRED") {
      const { RespondToAuthChallengeCommand } = require("@aws-sdk/client-cognito-identity-provider");
      const newPassword = process.env.COGNITO_NEW_PASSWORD || PASSWORD; // Use same password or new one
      const challengeResponse = await client.send(
        new RespondToAuthChallengeCommand({
          ClientId: CLIENT_ID,
          ChallengeName: "NEW_PASSWORD_REQUIRED",
          Session: response.Session,
          ChallengeResponses: {
            USERNAME: EMAIL,
            NEW_PASSWORD: newPassword,
          },
        })
      );
      const result = challengeResponse.AuthenticationResult;
      if (!result || !result.IdToken) {
        console.error("No IdToken after password change:", challengeResponse);
        process.exit(1);
      }
      const out = {
        idToken: result.IdToken,
        accessToken: result.AccessToken || "",
        expiresIn: result.ExpiresIn,
      };
      console.log(JSON.stringify(out, null, 2));
      if (wantAdminHint) {
        console.error("\n(Use a Cognito user that is in the 'admin' group for admin endpoints.)");
      }
      return;
    }
    
    const result = response.AuthenticationResult;
    if (!result || !result.IdToken) {
      console.error("No IdToken in response:", response);
      process.exit(1);
    }
    const out = {
      idToken: result.IdToken,
      accessToken: result.AccessToken || "",
      expiresIn: result.ExpiresIn,
    };
    console.log(JSON.stringify(out, null, 2));
    if (wantAdminHint) {
      console.error("\n(Use a Cognito user that is in the 'admin' group for admin endpoints.)");
    }
  } catch (err) {
    if (err.name === "NotAuthorizedException") {
      console.error("Invalid email or password.");
    } else if (err.name === "InvalidParameterException" && err.message && err.message.includes("USER_PASSWORD_AUTH")) {
      console.error("USER_PASSWORD_AUTH is not allowed for this App Client.");
      console.error("Either enable it in Cognito → App client → Authentication flows, or use the frontend SRP script:");
      console.error("  cd frontend/ecommerce-frontend && node scripts/get-cognito-token-srp.js");
    } else {
      console.error(err.message || err);
    }
    process.exit(1);
  }
}

main();
