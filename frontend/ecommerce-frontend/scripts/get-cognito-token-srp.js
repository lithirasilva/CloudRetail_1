#!/usr/bin/env node
/**
 * Get Cognito ID token using SRP (same flow as the app).
 * Use this if the root script fails with "USER_PASSWORD_AUTH is not allowed".
 *
 * Run from repo root:
 *   cd frontend/ecommerce-frontend && COGNITO_EMAIL=your@email.com COGNITO_PASSWORD=yourpass node scripts/get-cognito-token-srp.js
 *
 * Or from this directory:
 *   COGNITO_EMAIL=your@email.com COGNITO_PASSWORD=yourpass node scripts/get-cognito-token-srp.js
 */

const {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
} = require("amazon-cognito-identity-js");

const UserPoolId = "ap-south-1_5Io9lnRib";
const ClientId = "293td87jltsd59ctnd25mci5gd";
const email = process.env.COGNITO_EMAIL;
const password = process.env.COGNITO_PASSWORD;

if (!email || !password) {
  console.error("Set COGNITO_EMAIL and COGNITO_PASSWORD");
  process.exit(1);
}

const pool = new CognitoUserPool({ UserPoolId, ClientId });
const user = new CognitoUser({ Username: email, Pool: pool });

user.authenticateUser(new AuthenticationDetails({ Username: email, Password: password }), {
  onSuccess: (result) => {
    const idToken = result.getIdToken().getJwtToken();
    const accessToken = result.getAccessToken().getJwtToken();
    console.log(JSON.stringify({ idToken, accessToken }, null, 2));
  },
  onFailure: (err) => {
    console.error(err.message || err);
    process.exit(1);
  },
});
