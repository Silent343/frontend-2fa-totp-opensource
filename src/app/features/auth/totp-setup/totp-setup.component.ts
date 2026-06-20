import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { TotpSetupInfo } from '../../../core/domain/models/user.model';
import { AuthStore } from '../../../core/application/auth/auth.store';

@Component({
  selector: 'app-totp-setup',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="setup-card">
      <h2>Activar autenticación en dos pasos</h2>
      <p class="hint">Escanea este código con Google Authenticator, Authy o cualquier app TOTP.</p>

      @if (setupInfo()) {
        <div class="qr-wrapper">
          <img [src]="setupInfo()!.qrCodeDataUrl" alt="Código QR para activar 2FA" width="200" height="200" />
        </div>

        <p class="hint">¿No puedes escanear? Ingresa este código manualmente:</p>
        <code class="secret">{{ setupInfo()!.secret }}</code>

        <form [formGroup]="form" (ngSubmit)="onConfirm()" class="form">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Código de verificación</mat-label>
            <input matInput type="text" inputmode="numeric" maxlength="6" formControlName="code" />
          </mat-form-field>

          @if (errorMessage()) {
            <p class="error-banner">{{ errorMessage() }}</p>
          }

          <button
            mat-flat-button
            color="primary"
            type="submit"
            class="full-width submit-btn"
            [disabled]="form.invalid || isSubmitting()"
          >
            @if (isSubmitting()) {
              <mat-spinner diameter="20"></mat-spinner>
            } @else {
              Confirmar y activar
            }
          </button>
        </form>
      } @else {
        <mat-spinner diameter="32"></mat-spinner>
      }
    </div>
  `,
  styles: [`
    .setup-card {
      max-width: 380px;
      margin: 0 auto;
      padding: 24px;
      background: var(--ink-surface);
      border: 1px solid var(--ink-border);
      border-radius: var(--radius-lg);
    }
    h2 { font-family: var(--font-display); margin: 0 0 8px; }
    .hint { font-size: 13px; color: var(--ink-text-secondary); margin: 0 0 16px; }
    .qr-wrapper {
      display: flex;
      justify-content: center;
      background: #fff;
      border-radius: var(--radius-md);
      padding: 16px;
      margin-bottom: 16px;
    }
    .secret {
      display: block;
      font-family: var(--font-mono);
      font-size: 13px;
      background: var(--ink-surface-raised);
      border: 1px solid var(--ink-border);
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 20px;
      word-break: break-all;
    }
    .form { display: flex; flex-direction: column; gap: 4px; }
    .full-width { width: 100%; }
    .submit-btn { height: 44px; margin-top: 8px; }
    .error-banner { color: var(--accent-danger); font-size: 13px; margin: 0 0 8px; }
  `],
})
export class TotpSetupComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly setupInfo = signal<TotpSetupInfo | null>(null);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    code: this.fb.control('', [Validators.required, Validators.pattern(/^\d{6}$/)]),
  });

  async ngOnInit(): Promise<void> {
    try {
      const info = await this.authStore.setupTotp();
      this.setupInfo.set(info);
    } catch {
      this.snackBar.open('No se pudo iniciar el setup de 2FA', 'Cerrar', { duration: 4000 });
      this.router.navigate(['/dashboard']);
    }
  }

  async onConfirm(): Promise<void> {
    if (this.form.invalid) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    try {
      await this.authStore.enableTotp(this.form.getRawValue().code!);
      this.snackBar.open('2FA activado correctamente 🎉', 'Cerrar', { duration: 3000 });
      this.router.navigate(['/dashboard']);
    } catch (error) {
      this.errorMessage.set(this.extractErrorMessage(error));
    } finally {
      this.isSubmitting.set(false);
    }
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.error?.message) {
      return error.error.message;
    }
    return 'Código inválido. Intenta de nuevo.';
  }
}
