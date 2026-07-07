export interface JwtPayload {
  sub: string;
  email: string;
  displayName: string;
  roles: string[];
  jti: string;
  exp: number;
  iat: number;
}
