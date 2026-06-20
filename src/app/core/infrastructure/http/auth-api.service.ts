import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthTokens, TotpSetupInfo, User } from '../../domain/models/user.model';

interface LoginResponse {
  totpRequired: boolean;
  accessToken?: string;
  refreshToken?: string;
  totpChallengeToken?: string;
}

/**
 * Adaptador de infraestructura: es el ÚNICO lugar del frontend que sabe
 * que el backend existe y cómo hablarle por HTTP. AuthStore (capa de
 * aplicación) depende de esta clase, nunca de HttpClient directamente.
 */
@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  register(email: string, password: string): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/register`, { email, password });
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, { email, password });
  }

  verifyTotpLogin(totpChallengeToken: string, code: string): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(`${this.baseUrl}/login/totp`, { totpChallengeToken, code });
  }

  refresh(refreshToken: string): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(`${this.baseUrl}/refresh`, { refreshToken });
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/logout`, {});
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/me`);
  }

  setupTotp(): Observable<TotpSetupInfo> {
    return this.http.post<TotpSetupInfo>(`${this.baseUrl}/totp/setup`, {});
  }

  enableTotp(code: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/totp/enable`, { code });
  }

  disableTotp(password: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/totp/disable`, { password });
  }
}
