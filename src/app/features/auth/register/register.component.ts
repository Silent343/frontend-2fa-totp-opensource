import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../../core/application/auth/auth.store';
import { AuthShellComponent } from '../../../shared/ui/auth-shell/auth-shell.component';

// Espeja las reglas del Password VO del backend (domain/value-objects/password.vo.ts)
// para dar feedback inmediato sin esperar el round-trip al servidor.
const strongPasswordValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value: string = control.value ?? '';
  const hasMinLength = value.length >= 8;
  const hasUppercase = /[A-Z]/.test(value);
  const hasNumber = /[0-9]/.test(value);

  if (hasMinLength && hasUppercase && hasNumber) return null;
  return { weakPassword: { hasMinLength, hasUppercase, hasNumber } };
};

@Component({
  selector: 'app-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    AuthShellComponent,
  ],
  template: `
    <app-auth-shell title="Crea tu cuenta" subtitle="Podrás activar 2FA después de registrarte">
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email" autocomplete="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <mat-error>Ingresa un email válido</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Contraseña</mat-label>
          <input matInput type="password" formControlName="password" autocomplete="new-password" />
          @if (form.controls.password.touched && form.controls.password.hasError('weakPassword')) {
            <mat-error>Mínimo 8 caracteres, 1 mayúscula y 1 número</mat-error>
          }
        </mat-form-field>

        @if (errorMessage()) {
          <p class="error-banner">{{ errorMessage() }}</p>
        }

        @if (successMessage()) {
          <p class="success-banner">{{ successMessage() }}</p>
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
            Crear cuenta
          }
        </button>
      </form>

      <p class="footer-text">
        ¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a>
      </p>
    </app-auth-shell>
  `,
  styles: [`
    .form { display: flex; flex-direction: column; gap: 4px; }
    .full-width { width: 100%; }
    .submit-btn { height: 44px; margin-top: 8px; }
    .error-banner { color: var(--accent-danger); font-size: 13px; margin: 0 0 8px; }
    .success-banner { color: var(--accent-success); font-size: 13px; margin: 0 0 8px; }
    .footer-text { margin: 24px 0 0; font-size: 13px; color: var(--ink-text-secondary); text-align: center; }
  `],
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    email: this.fb.control('', [Validators.required, Validators.email]),
    password: this.fb.control('', [Validators.required, strongPasswordValidator]),
  });

  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.form.getRawValue();

    try {
      await this.authStore.register(email!, password!);
      this.successMessage.set('Cuenta creada. Redirigiendo al login...');
      setTimeout(() => this.router.navigate(['/login']), 1200);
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
