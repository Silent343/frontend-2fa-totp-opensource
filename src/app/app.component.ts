import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthStore } from './core/application/auth/auth.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, MatProgressSpinnerModule],
  template: `
    @if (authStore.isBootstrapping()) {
      <div class="bootstrap-splash">
        <mat-spinner diameter="32"></mat-spinner>
      </div>
    } @else {
      <router-outlet></router-outlet>
    }
  `,
  styles: [`
    .bootstrap-splash {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--ink-bg);
    }
  `],
})
export class AppComponent {
  readonly authStore = inject(AuthStore);
}
