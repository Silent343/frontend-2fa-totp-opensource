import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { User } from '../../domain/models/user.model';
import { AuthApiService } from '../../infrastructure/http/auth-api.service';
import { TokenStorageService } from '../../infrastructure/storage/token-storage.service';

/**
 * AuthStore — capa de aplicación.
 * Orquesta los casos de uso de auth (login, registro, 2FA, refresh, logout)
 * y expone el estado como Signals. Los componentes SOLO hablan con este
 * store, nunca directamente con AuthApiService ni con HttpClient.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApiService);
  private readonly tokenStorage = inject(TokenStorageService);

  private readonly _accessToken = signal<string | null>(null);
  private readonly _currentUser = signal<User | null>(null);
  private readonly _isBootstrapping = signal<boolean>(true);
  private readonly _pendingTotpChallengeToken = signal<string | null>(null);

  readonly accessToken = this._accessToken.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();
  readonly isBootstrapping = this._isBootstrapping.asReadonly();
  readonly isAuthenticated = computed(() => this._accessToken() !== null);
  readonly pendingTotpChallengeToken = this._pendingTotpChallengeToken.asReadonly();

  /** Se llama una vez al arrancar la app (ver app.config.ts) para restaurar sesión */
  async bootstrap(): Promise<void> {
    const storedRefreshToken = this.tokenStorage.getRefreshToken();
    if (!storedRefreshToken) {
      this._isBootstrapping.set(false);
      return;
    }

    try {
      await this.refreshSession(storedRefreshToken);
    } catch {
      this.clearSession();
    } finally {
      this._isBootstrapping.set(false);
    }
  }

  async register(email: string, password: string): Promise<void> {
    await firstValueFrom(this.api.register(email, password));
  }

  /** Devuelve true si el login quedó completo (sin 2FA). false si ahora hay que pedir el código TOTP. */
  async login(email: string, password: string): Promise<boolean> {
    const result = await firstValueFrom(this.api.login(email, password));

    if (result.totpRequired) {
      this._pendingTotpChallengeToken.set(result.totpChallengeToken!);
      return false;
    }

    this.setSession(result.accessToken!, result.refreshToken!);
    await this.loadProfile();
    return true;
  }

  async verifyTotpLogin(code: string): Promise<void> {
    const challengeToken = this._pendingTotpChallengeToken();
    if (!challengeToken) {
      throw new Error('No hay un login pendiente de verificación TOTP');
    }

    const tokens = await firstValueFrom(this.api.verifyTotpLogin(challengeToken, code));
    this._pendingTotpChallengeToken.set(null);
    this.setSession(tokens.accessToken, tokens.refreshToken);
    await this.loadProfile();
  }

  async refreshSession(refreshTokenOverride?: string): Promise<void> {
    const refreshToken = refreshTokenOverride ?? this.tokenStorage.getRefreshToken();
    if (!refreshToken) throw new Error('No hay refresh token disponible');

    const tokens = await firstValueFrom(this.api.refresh(refreshToken));
    this.setSession(tokens.accessToken, tokens.refreshToken);
    await this.loadProfile();
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.api.logout());
    } finally {
      this.clearSession();
    }
  }

  async setupTotp() {
    return firstValueFrom(this.api.setupTotp());
  }

  async enableTotp(code: string): Promise<void> {
    await firstValueFrom(this.api.enableTotp(code));
    await this.loadProfile();
  }

  async disableTotp(password: string): Promise<void> {
    await firstValueFrom(this.api.disableTotp(password));
    await this.loadProfile();
  }

  /** Usado por el interceptor cuando rota el access token a mitad de una request */
  updateAccessToken(token: string): void {
    this._accessToken.set(token);
  }

  private async loadProfile(): Promise<void> {
    const profile = await firstValueFrom(this.api.me());
    this._currentUser.set(profile);
  }

  private setSession(accessToken: string, refreshToken: string): void {
    this._accessToken.set(accessToken);
    this.tokenStorage.setRefreshToken(refreshToken);
  }

  private clearSession(): void {
    this._accessToken.set(null);
    this._currentUser.set(null);
    this.tokenStorage.clear();
  }
}
