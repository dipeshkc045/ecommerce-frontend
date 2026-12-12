import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TPipe } from '../../core/i18n/pipes';

/** Where the footer's delivery, returns, about, terms and privacy links go until those pages are written (#245). */
@Component({
  standalone: true,
  selector: 'app-info-page',
  imports: [RouterLink, TPipe],
  template: `
    <section>
      <h1>{{ 'This page is not written yet.' | t }}</h1>
      <a routerLink="/">{{ 'Home' | t }}</a>
    </section>
  `,
  styles: 'section { max-width: 48rem; margin: 0 auto; padding: 2rem 1rem; } a { color: var(--fg-link); }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoPage {}
