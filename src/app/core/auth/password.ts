/** Code derived from a password. The password itself is never stored. */
export interface PasswordHash {
  salt: string;
  hash: string;
}

const ITERATIONS = 600_000;

export async function hashPassword(password: string): Promise<PasswordHash> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await derive(password, salt) };
}

export async function matchesPassword(password: string, saved: PasswordHash): Promise<boolean> {
  return (await derive(password, saved.salt)) === saved.hash;
}

async function derive(password: string, salt: string): Promise<string> {
  const encode = (text: string) => new TextEncoder().encode(text);
  const key = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const algorithm = {
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt: encode(salt),
    iterations: ITERATIONS,
  };
  return toHex(new Uint8Array(await crypto.subtle.deriveBits(algorithm, key, 256)));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
