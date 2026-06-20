import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-shell">
      <div class="auth-shell__card">
        <div class="auth-shell__badge">🔐</div>
        <h1 class="auth-shell__title">{{ title }}</h1>
        <p class="auth-shell__subtitle" *ngIf="subtitle">{{ subtitle }}</p>
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .auth-shell {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background:
        radial-gradient(circle at 20% 20%, rgba(45, 212, 191, 0.08), transparent 40%),
        radial-gradient(circle at 80% 80%, rgba(45, 212, 191, 0.05), transparent 40%),
        var(--ink-bg);
    }
    .auth-shell__card {
      width: 100%;
      max-width: 400px;
      background: var(--ink-surface);
      border: 1px solid var(--ink-border);
      border-radius: var(--radius-lg);
      padding: 40px 32px;
      box-shadow: 0 20px 60px -20px rgba(0, 0, 0, 0.5);
    }
    .auth-shell__badge {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-md);
      background: var(--accent-teal-dim);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      margin-bottom: 20px;
    }
    .auth-shell__title {
      font-family: var(--font-display);
      font-size: 24px;
      margin: 0 0 6px;
      color: var(--ink-text-primary);
    }
    .auth-shell__subtitle {
      font-size: 14px;
      color: var(--ink-text-secondary);
      margin: 0 0 24px;
      line-height: 1.5;
    }
  `],
})
export class AuthShellComponent {
  @Input({ required: true }) title!: string;
  @Input() subtitle?: string;
}
