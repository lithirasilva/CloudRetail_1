#!/usr/bin/env node
/**
 * Get Cognito ID token using AdminInitiateAuth (doesn't require user password).
 * Requires AWS credentials with Cognito admin permissions.
 *
 * Usage:
 *   node scripts/get-cognito-token-admin.js alice@test.com
 *   node scripts/get-cognito-token-admin.js alice@test.com --set-temp-password TempPass123!
 */

const {
  CognitoIdentityProviderClient,
  AdminInitiateAuthCommand,
  AdminSetUserPasswordCommand,
} = require("@aws-sdk/client-cognito-identity-provider");

const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || "ap-south-1_5Io9lnRib";
const CLIENT_ID = process.env.COGNITO_CLIENT_ID || "293td87jltsd59ctnd25mci5gd";
const REGION = process.env.COGNITO_REGION || "ap-south-1";

const username = process.argv[2];
const tempPassword = process.argv[3] === "--set-temp-password" ? process.argv[4] : null;

if (!username) {
  console.error("Usage: node scripts/get-cognito-token-admin.js <username> [--set-temp-password <password>]");
  process.exit(1);
}

async function main() {
  const client = new CognitoIdentityProviderClient({ region: REGION });

  try {
    // If temp password is provided, set it first
    if (tempPassword) {
      console.error(`Setting temporary password for ${username}...`);
      await client.send(
        new AdminSetUserPasswordCommand({
          UserPoolId: USER_POOL_ID,
          Username: username,
          Password: tempPassword,
          Permanent: false,
        })
      );
      console.error("Temporary password set.");
    }

    // Use AdminInitiateAuth with ADMIN_NO_SRP_AUTH
    const response = await client.send(
      new AdminInitiateAuthCommand({
        UserPoolId: USER_POOL_ID,
        ClientId: CLIENT_ID,
        AuthFlow: "ADMIN_NO_SRP_AUTH",
        AuthParameters: {
          USERNAME: username,
          PASSWORD: tempPassword || "TempPass123!", // Use provided temp password or default
        },
      })
    );

    const result = response.AuthenticationResult;
    if (!result || !result.IdToken) {
      console.error("No IdToken in response:", response);
      process.exit(1);
    }

    const out = {
      idToken: result.IdToken,
      accessToken: result.AccessToken || "",
      expiresIn: result.ExpiresIn,
      username: username,
    };
    console.log(JSON.stringify(out, null, 2));
  } catch (err) {
    if (err.name === "NotAuthorizedException") {
      console.error(`Authentication failed. User may need a temporary password set.`);
      console.error(`Try: node scripts/get-cognito-token-admin.js ${username} --set-temp-password YourTempPass123!`);
    } else {
      console.error(err.name + ":", err.message || err);
    }
    process.exit(1);
  }
}

main();
