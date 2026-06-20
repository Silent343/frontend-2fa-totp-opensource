import { Injectable } from '@angular/core';

const REFRESH_TOKEN_KEY = 'auth_refresh_token';

/**
 * Único lugar de la app que toca localStorage directamente.
 *
 * Nota de seguridad para producción: localStorage es vulnerable a XSS
 * (cualquier script inyectado puede leerlo). Para una app de alto riesgo,
 * la alternativa más segura es que el backend entregue el refresh token
 * en una cookie httpOnly + secure + sameSite=strict, y este servicio
 * dejaría de ser necesario. Se usa localStorage aquí por simplicidad
 * didáctica del starter kit.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  setRefreshToken(token: string): void {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  }

  clear(): void {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}
