import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, signal } from '@angular/core';

const TOTP_WINDOW_SECONDS = 30;
const RADIUS = 28;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Anillo de cuenta regresiva para el código TOTP actual.
 * No es decoración: TOTP literalmente rota cada 30s, así que mostrar
 * cuánto falta es información real que el usuario necesita para saber
 * si todavía tiene tiempo de escribir el código antes de que cambie.
 */
@Component({
  selector: 'app-totp-ring',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="totp-ring" [class.totp-ring--urgent]="secondsLeft() <= 5">
      <svg viewBox="0 0 64 64" width="64" height="64">
        <circle class="totp-ring__track" cx="32" cy="32" [attr.r]="radius" />
        <circle
          class="totp-ring__progress"
          cx="32"
          cy="32"
          [attr.r]="radius"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="dashOffset()"
        />
      </svg>
      <span class="totp-ring__seconds">{{ secondsLeft() }}</span>
    </div>
  `,
  styles: [`
    .totp-ring {
      position: relative;
      width: 64px;
      height: 64px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    svg {
      transform: rotate(-90deg);
    }
    .totp-ring__track {
      fill: none;
      stroke: var(--ink-border);
      stroke-width: 4;
    }
    .totp-ring__progress {
      fill: none;
      stroke: var(--accent-teal);
      stroke-width: 4;
      stroke-linecap: round;
      transition: stroke-dashoffset 1s linear, stroke 0.3s ease;
    }
    .totp-ring--urgent .totp-ring__progress {
      stroke: var(--accent-danger);
    }
    .totp-ring__seconds {
      position: absolute;
      font-family: var(--font-mono);
      font-size: 14px;
      font-weight: 600;
      color: var(--ink-text-primary);
    }
  `],
})
export class TotpRingComponent implements OnInit {
  readonly radius = RADIUS;
  readonly circumference = CIRCUMFERENCE;

  private readonly elapsedInWindow = signal(this.computeElapsed());

  readonly secondsLeft = computed(() => TOTP_WINDOW_SECONDS - this.elapsedInWindow());
  readonly dashOffset = computed(() => this.circumference * (this.elapsedInWindow() / TOTP_WINDOW_SECONDS));

  constructor(private readonly destroyRef: DestroyRef) {}

  ngOnInit(): void {
    const intervalId = setInterval(() => {
      this.elapsedInWindow.set(this.computeElapsed());
    }, 1000);

    this.destroyRef.onDestroy(() => clearInterval(intervalId));
  }

  private computeElapsed(): number {
    return Math.floor(Date.now() / 1000) % TOTP_WINDOW_SECONDS;
  }
}
