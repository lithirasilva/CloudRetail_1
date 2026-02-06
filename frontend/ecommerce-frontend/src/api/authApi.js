/**
 * Auth API - isolated for AWS API Gateway / Cognito migration
 * Base URL from env: REACT_APP_API_URL (default: gateway at localhost:8080)
 */
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || '';

/**
 * POST /auth/login
 * @param {string} username
 * @param {string} password
 * @returns {Promise<{ token: string }>}
 */
export async function login(username, password) {
  const { data } = await axios.post(`${API_BASE}/auth/login`, {
    username,
    password,
  }, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000,
  });
  return data;
}
