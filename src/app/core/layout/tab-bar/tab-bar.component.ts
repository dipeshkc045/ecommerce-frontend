import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LucideHouse, LucideLayoutGrid, LucideShoppingCart, LucideUser } from '@lucide/angular';

import { TPipe } from '../../i18n/pipes';

/** The phone's bottom bar (UX-4 row 19). Hidden from 768 px up, where the header carries the same places. */
@Component({
  standalone: true,
  selector: 'app-tab-bar',
  imports: [RouterLink, RouterLinkActive, LucideHouse, LucideLayoutGrid, LucideShoppingCart, LucideUser, TPipe],
  template: `
    <nav class="tabs" [attr.aria-label]="'Sections' | t">
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">
        <svg lucideHouse size="22" aria-hidden="true"></svg>{{ 'Home' | t }}
      </a>
      <a routerLink="/products" routerLinkActive="active" ariaCurrentWhenActive="page">
        <svg lucideLayoutGrid size="22" aria-hidden="true"></svg>{{ 'Categories' | t }}
      </a>
      <a routerLink="/cart" routerLinkActive="active" ariaCurrentWhenActive="page">
        <svg lucideShoppingCart size="22" aria-hidden="true"></svg>{{ 'Cart' | t }}
      </a>
      <a routerLink="/orders" routerLinkActive="active" ariaCurrentWhenActive="page">
        <svg lucideUser size="22" aria-hidden="true"></svg>{{ 'Account' | t }}
      </a>
    </nav>
  `,
  styles: `
    :host { display: block; position: sticky; bottom: 0; z-index: 10; }
    .tabs {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      background: var(--surface-raised);
      border-top: 1px solid var(--line-default);
      padding-bottom: env(safe-area-inset-bottom);
    }
    a {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.125rem;
      min-height: 4rem;
      color: var(--fg-secondary);
      font-size: var(--text-caption);
      font-weight: 600;
    }
    a svg { box-sizing: content-box; padding: 0.125rem 1rem; border-radius: 999px; }
    a.active { color: var(--brand-primary); }
    a.active svg { background: var(--brand-primary-subtle); }
    @media (min-width: 48rem) { :host { display: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabBarComponent {}
