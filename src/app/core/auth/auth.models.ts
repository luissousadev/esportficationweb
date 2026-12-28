export interface User {
  id: string;
  name: string;
  email: string;
}

export interface NewUser {
  name: string;
  email: string;
  password: string;
}

export type AuthResult = { ok: true } | { ok: false; message: string };
