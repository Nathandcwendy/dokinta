/**
 * Password hashing and constant-time verification helpers powered by bcrypt (ADR-016).
 */
import bcrypt from 'bcrypt';
import { BCRYPT_SALT_ROUNDS } from '../config/constants.js';

/**
 * Hashes a plaintext password using bcrypt with cost factor 12.
 */
export async function hashPassword(plaintext: string): Promise<string> {
  return bcrypt.hash(plaintext, BCRYPT_SALT_ROUNDS);
}

/**
 * Compares a plaintext password candidate against a stored bcrypt hash.
 */
export async function verifyPassword(plaintext: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plaintext, hash);
}
