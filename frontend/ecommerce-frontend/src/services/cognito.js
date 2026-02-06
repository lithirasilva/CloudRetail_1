import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
} from "amazon-cognito-identity-js";
import { cognitoConfig } from "../cognitoConfig";

const poolData = {
  UserPoolId: cognitoConfig.UserPoolId,
  ClientId: cognitoConfig.ClientId,
};

const userPool = new CognitoUserPool(poolData);

function getUser(email) {
  return new CognitoUser({
    Username: email,
    Pool: userPool,
  });
}

/**
 * Register a new user in Cognito User Pool.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ userSub: string }>}
 */
export function register(email, password) {
  return new Promise((resolve, reject) => {
    const attributeList = [
      new CognitoUserAttribute({ Name: "email", Value: email }),
      new CognitoUserAttribute({ Name: "preferred_username", Value: email }),
    ];

    userPool.signUp(email, password, attributeList, null, (err, result) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ userSub: result.userSub });
    });
  });
}

/**
 * Login with email and password. Returns JWT tokens.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ idToken: string, accessToken: string }>}
 */
export function login(email, password) {
  return new Promise((resolve, reject) => {
    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password,
    });

    const cognitoUser = getUser(email);

    cognitoUser.authenticateUser(authDetails, {
      onSuccess: (result) => {
        resolve({
          idToken: result.getIdToken().getJwtToken(),
          accessToken: result.getAccessToken().getJwtToken(),
        });
      },
      onFailure: (err) => reject(err),
    });
  });
}

/**
 * Logout current user (clears local session).
 */
export function logout() {
  const cognitoUser = userPool.getCurrentUser();
  if (cognitoUser) {
    cognitoUser.signOut();
  }
}

/**
 * Get current session (idToken, accessToken) if user is logged in.
 * @returns {Promise<{ idToken: string, accessToken: string } | null>}
 */
export function getSession() {
  return new Promise((resolve) => {
    const cognitoUser = userPool.getCurrentUser();
    if (!cognitoUser) {
      resolve(null);
      return;
    }
    cognitoUser.getSession((err, session) => {
      if (err || !session.isValid()) {
        resolve(null);
        return;
      }
      resolve({
        idToken: session.getIdToken().getJwtToken(),
        accessToken: session.getAccessToken().getJwtToken(),
      });
    });
  });
}

function decodeJwtPayload(token) {
  try {
    const base64 = token.split(".")[1];
    if (!base64) return null;
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Get Cognito groups from an idToken payload.
 * @param {string} idToken
 * @returns {string[]}
 */
export function getGroupsFromToken(idToken) {
  const payload = decodeJwtPayload(idToken);
  const groups = payload && payload["cognito:groups"];
  return Array.isArray(groups) ? groups : [];
}

/**
 * Get Cognito groups for the current user (from session).
 * @returns {Promise<string[]>}
 */
export async function getUserGroups() {
  const session = await getSession();
  if (!session) return [];
  return getGroupsFromToken(session.idToken);
}

/**
 * Confirm registration with verification code sent to email.
 * @param {string} email
 * @param {string} code
 * @returns {Promise<void>}
 */
export function confirmRegistration(email, code) {
  return new Promise((resolve, reject) => {
    const cognitoUser = getUser(email);
    cognitoUser.confirmRegistration(code, true, (err, result) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(result);
    });
  });
}

/**
 * Resend verification code to email.
 * @param {string} email
 * @returns {Promise<void>}
 */
export function resendConfirmationCode(email) {
  return new Promise((resolve, reject) => {
    const cognitoUser = getUser(email);
    cognitoUser.resendConfirmationCode((err, result) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(result);
    });
  });
}

/**
 * Request password reset code (sends email via Cognito).
 * @param {string} email
 * @returns {Promise<void>}
 */
export function forgotPassword(email) {
  return new Promise((resolve, reject) => {
    const cognitoUser = getUser(email);
    cognitoUser.forgotPassword({
      onSuccess: () => resolve(),
      onFailure: (err) => reject(err),
    });
  });
}

/**
 * Confirm new password with code from email.
 * @param {string} email
 * @param {string} code
 * @param {string} newPassword
 * @returns {Promise<void>}
 */
export function confirmPassword(email, code, newPassword) {
  return new Promise((resolve, reject) => {
    const cognitoUser = getUser(email);
    cognitoUser.confirmPassword(code, newPassword, {
      onSuccess: () => resolve(),
      onFailure: (err) => reject(err),
    });
  });
}
