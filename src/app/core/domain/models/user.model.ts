/**
 * Modelo de dominio del frontend. Representa lo que el usuario "es" para la UI,
 * sin saber nada de HTTP, JWT, ni Angular. Es el espejo del toPublicProfile()
 * que devuelve el backend.
 */
export interface User {
  id: string;
  email: string;
  totpEnabled: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export type LoginResult =
  | { totpRequired: false; tokens: AuthTokens }
  | { totpRequired: true; totpChallengeToken: string };

export interface TotpSetupInfo {
  secret: string;
  otpauthUri: string;
  qrCodeDataUrl: string;
}
