export interface User {
  name: string;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface NewUser extends Credentials {
  name: string;
}

export type AuthResult = { ok: true } | { ok: false; message: string };
