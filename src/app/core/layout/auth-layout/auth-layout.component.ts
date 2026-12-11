import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { formatNumber } from '../../i18n/format';
import { I18nService } from '../../i18n/i18n.service';
import { TPipe } from '../../i18n/pipes';
import { LayoutService } from '../layout.service';
import { NotificationComponent } from '../notification/notification.component';

@Component({
  standalone: true,
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, NotificationComponent, TPipe],
  template: `
    <app-notification />

    <div class="auth-shell">
      <!-- Auth Header -->
      <header class="auth-header">
        <a routerLink="/" class="auth-logo" [attr.aria-label]="'Emox home' | t">
          <span class="auth-logo-mark">e</span>
          <span class="auth-logo-text">emox</span>
        </a>
        <div class="auth-header-right">
          <button
            class="auth-theme-btn auth-lang-btn"
            type="button"
            [attr.lang]="i18n.lang() === 'en' ? 'ne' : 'en'"
            [attr.aria-label]="(i18n.lang() === 'en' ? 'Change language to Nepali' : 'Change language to English') | t"
            (click)="i18n.toggle()"
          >
            {{ i18n.lang() === 'en' ? 'नेपाली' : 'English' }}
          </button>
          <a routerLink="/" class="auth-back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            {{ 'Back to store' | t }}
          </a>
        </div>
      </header>

      <!-- Auth Body -->
      <main class="auth-main" id="main-content">
        <div class="auth-card">
          <router-outlet />
        </div>
      </main>

      <!-- Auth Footer -->
      <footer class="auth-footer">
        <p>{{ '© {year} Emox. All rights reserved.' | t: { year: year() } }}</p>
      </footer>
    </div>
  `,
  styleUrl: './auth-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayoutComponent implements OnInit {
  readonly layout = inject(LayoutService);
  readonly i18n = inject(I18nService);
  private readonly thisYear = new Date().getFullYear();
  readonly year = computed(() => formatNumber(this.thisYear, this.i18n.lang(), false));

  ngOnInit(): void {
    this.layout.setLayoutMode('auth');
  }
}
