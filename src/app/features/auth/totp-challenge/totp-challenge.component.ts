import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { AuthStore } from '../../../core/application/auth/auth.store';
import { AuthShellComponent } from '../../../shared/ui/auth-shell/auth-shell.component';
import { TotpRingComponent } from '../../../shared/ui/totp-ring/totp-ring.component';

@Component({
  selector: 'app-totp-challenge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    AuthShellComponent,
    TotpRingComponent,
  ],
  template: `
    <app-auth-shell title="Verificación en dos pasos" subtitle="Abre tu app de autenticación e ingresa el código">
      <div class="ring-wrapper">
        <app-totp-ring></app-totp-ring>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Código de 6 dígitos</mat-label>
          <input
            matInput
            type="text"
            inputmode="numeric"
            maxlength="6"
            formControlName="code"
            autocomplete="one-time-code"
          />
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
            Verificar
          }
        </button>
      </form>
    </app-auth-shell>
  `,
  styles: [`
    .ring-wrapper { display: flex; justify-content: center; margin-bottom: 24px; }
    .form { display: flex; flex-direction: column; gap: 4px; }
    .full-width { width: 100%; }
    .submit-btn { height: 44px; margin-top: 8px; }
    .error-banner { color: var(--accent-danger); font-size: 13px; margin: 0 0 8px; }
  `],
})
export class TotpChallengeComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    code: this.fb.control('', [Validators.required, Validators.pattern(/^\d{6}$/)]),
  });

  ngOnInit(): void {
    // Si alguien navega directo a esta ruta sin haber pasado por login, no hay
    // challenge token pendiente: lo regresamos al login en vez de mostrar un form roto.
    if (!this.authStore.pendingTotpChallengeToken()) {
      this.router.navigate(['/login']);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    try {
      await this.authStore.verifyTotpLogin(this.form.getRawValue().code!);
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
    return 'Ocurrió un error inesperado. Intenta de nuevo.';
  }
}
