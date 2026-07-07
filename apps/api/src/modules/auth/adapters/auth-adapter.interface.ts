import { User } from '../../../infrastructure/database/entities/user.entity';

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResult {
  user: User;
  roles: string[];
}

export interface AuthAdapter {
  authenticate(credentials: AuthCredentials): Promise<AuthResult | null>;
}

export const AUTH_ADAPTER = Symbol('AUTH_ADAPTER');
