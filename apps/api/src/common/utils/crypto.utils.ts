import * as argon2 from 'argon2';
import type { HashOptions } from 'argon2';
import { createHash } from 'node:crypto';

export async function hashPassword(password: string): Promise<string> {
  const options: HashOptions =
    process.env.NODE_ENV === 'test'
      ? { type: argon2.argon2id, memoryCost: 1024, timeCost: 1 }
      : { type: argon2.argon2id };

  return argon2.hash(password, options);
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
