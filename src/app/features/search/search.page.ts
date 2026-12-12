import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { I18nService } from '../../core/i18n/i18n.service';
import { MoneyPipe, TPipe } from '../../core/i18n/pipes';
import { ShopApi } from '../../core/shop/shop.api';
import type { SearchItem } from '../../core/shop/shop.types';

/** A plain result list so the header's search box works; filters and sorting come with #244. */
@Component({
  standalone: true,
  selector: 'app-search-page',
  imports: [RouterLink, TPipe, MoneyPipe],
  template: `
    <section class="results">
      <h1>{{ 'Search' | t }}</h1>
      @if (failed()) {
        <p role="alert">{{ 'Search is not available right now.' | t }}</p>
      } @else if (items(); as list) {
        <ul>
          @for (p of list; track p.product_id) {
            <li>
              <a [routerLink]="['/products', p.product_id]">
                <span>{{ p.name }}</span>
                @if (p.price?.min; as price) { <strong>{{ price | money }}</strong> }
              </a>
            </li>
          } @empty {
            <li>{{ 'Nothing matched your search.' | t }}</li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .results { max-width: 48rem; margin: 0 auto; padding: 1rem; }
    ul { list-style: none; margin: 0; padding: 0; }
    a { display: flex; justify-content: space-between; gap: 1rem; padding-block: 1rem; border-bottom: 1px solid var(--line-default); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchPage {
  private readonly api = inject(ShopApi);
  private readonly i18n = inject(I18nService);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);

  readonly items = signal<SearchItem[] | null>(null);
  readonly failed = signal(false);

  constructor() {
    effect(() => {
      const q = this.params()?.get('q') ?? '';
      const lang = this.i18n.lang();
      untracked(() => {
        this.failed.set(false);
        this.items.set(null);
        this.api.search(q, lang).subscribe({ next: (r) => this.items.set(r.items), error: () => this.failed.set(true) });
      });
    });
  }
}
