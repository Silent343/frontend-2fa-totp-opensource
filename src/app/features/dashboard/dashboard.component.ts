import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../core/application/auth/auth.store';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <div class="page">
      <header class="topbar">
        <span class="logo">🔐 Auth Starter Kit</span>
        <button mat-stroked-button (click)="onLogout()">Cerrar sesión</button>
      </header>

      <main class="content">
        <section class="profile-card">
          <h2>Tu cuenta</h2>
          <p class="email">{{ authStore.currentUser()?.email }}</p>

          <div class="totp-status">
            @if (authStore.currentUser()?.totpEnabled) {
              <span class="badge badge--on"><span class="dot"></span> 2FA activado</span>
            } @else {
              <span class="badge badge--off"><span class="dot"></span> 2FA desactivado</span>
            }
          </div>

          @if (!authStore.currentUser()?.totpEnabled) {
            <button mat-flat-button color="primary" routerLink="/dashboard/setup-2fa" class="action-btn">
              Activar 2FA
            </button>
          } @else if (!showDisableForm()) {
            <button mat-stroked-button color="warn" (click)="showDisableForm.set(true)" class="action-btn">
              Desactivar 2FA
            </button>
          } @else {
            <form [formGroup]="disableForm" (ngSubmit)="onDisableTotp()" class="disable-form">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Confirma tu contraseña</mat-label>
                <input matInput type="password" formControlName="password" />
              </mat-form-field>

              @if (disableError()) {
                <p class="error-banner">{{ disableError() }}</p>
              }

              <div class="disable-actions">
                <button mat-button type="button" (click)="showDisableForm.set(false)">Cancelar</button>
                <button mat-flat-button color="warn" type="submit" [disabled]="disableForm.invalid">
                  Confirmar desactivación
                </button>
              </div>
            </form>
          }
        </section>
      </main>
    </div>
  `,
  styles: [`
    .page { min-height: 100vh; background: var(--ink-bg); }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 32px;
      border-bottom: 1px solid var(--ink-border);
    }
    .logo { font-family: var(--font-display); font-weight: 600; }
    .content { display: flex; justify-content: center; padding: 48px 24px; }
    .profile-card {
      width: 100%;
      max-width: 420px;
      background: var(--ink-surface);
      border: 1px solid var(--ink-border);
      border-radius: var(--radius-lg);
      padding: 32px;
    }
    h2 { font-family: var(--font-display); margin: 0 0 4px; }
    .email { color: var(--ink-text-secondary); margin: 0 0 20px; font-family: var(--font-mono); font-size: 14px; }
    .totp-status { margin-bottom: 20px; }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid var(--ink-border);
    }
    .badge .dot { width: 8px; height: 8px; border-radius: 50%; }
    .badge--on .dot { background: var(--accent-success); }
    .badge--off .dot { background: var(--ink-text-secondary); }
    .action-btn { width: 100%; height: 44px; }
    .disable-form { display: flex; flex-direction: column; gap: 4px; }
    .full-width { width: 100%; }
    .disable-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
    .error-banner { color: var(--accent-danger); font-size: 13px; margin: 0 0 8px; }
  `],
})
export class DashboardComponent {
  readonly authStore = inject(AuthStore);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly showDisableForm = signal(false);
  readonly disableError = signal<string | null>(null);

  readonly disableForm = this.fb.group({
    password: this.fb.control('', [Validators.required]),
  });

  async onLogout(): Promise<void> {
    await this.authStore.logout();
    this.router.navigate(['/login']);
  }

  async onDisableTotp(): Promise<void> {
    if (this.disableForm.invalid) return;
    this.disableError.set(null);

    try {
      await this.authStore.disableTotp(this.disableForm.getRawValue().password!);
      this.showDisableForm.set(false);
      this.disableForm.reset();
      this.snackBar.open('2FA desactivado', 'Cerrar', { duration: 3000 });
    } catch (error) {
      this.disableError.set(this.extractErrorMessage(error));
    }
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.error?.message) {
      return error.error.message;
    }
    return 'Ocurrió un error inesperado.';
  }
}
