import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import { database } from '../database.js';
import { HttpError } from '../http.js';
import { hashPassword } from './password.js';

export interface User extends RowDataPacket {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  auth_version: number;
  password_hash: string;
}

export function publicUser({ id, email, role }: Pick<User, 'id' | 'email' | 'role'>) {
  return { id, email, role };
}

export async function userByEmail(email: string) {
  const [rows] = await database().execute<User[]>(
    'SELECT id,email,role,auth_version,password_hash FROM users WHERE email = ?', [email]);
  return rows[0];
}

export async function registerUser(email: string, password: string) {
  const id = randomUUID();
  const hash = await hashPassword(password);
  try {
    await database().execute('INSERT INTO users (id,email,password_hash) VALUES (?,?,?)', [id, email, hash]);
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY')
      throw new HttpError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    throw error;
  }
  return publicUser({ id, email, role: 'USER' });
}
