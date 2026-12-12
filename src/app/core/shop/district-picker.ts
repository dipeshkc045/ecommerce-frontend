import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { I18nService } from '../i18n/i18n.service';
import { TPipe } from '../i18n/pipes';
import { DistrictService } from './district.service';
import { DISTRICTS } from './districts';

/** A native select, so phones show their own list. */
@Component({
  standalone: true,
  selector: 'app-district-picker',
  imports: [TPipe],
  template: `
    <label>
      <span class="hidden">{{ 'Delivery district' | t }}</span>
      <select [class.button]="variant() === 'button'" (change)="pick($event)">
        <option value="" [selected]="!service.district()" disabled>{{ 'Choose district' | t }}</option>
        @for (d of districts; track d[0]) {
          <option [value]="d[0]" [selected]="d[0] === service.district()">{{ i18n.lang() === 'ne' ? d[1] : d[0] }}</option>
        }
      </select>
    </label>
  `,
  styles: `
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    select {
      min-height: 2.75rem;
      border: 0;
      background: transparent;
      color: var(--brand-primary);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    select.button {
      min-height: 3rem;
      padding-inline: 1rem;
      border: 1px solid var(--brand-primary);
      border-radius: var(--radius-md);
      background: var(--surface-raised);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DistrictPicker {
  readonly service = inject(DistrictService);
  readonly i18n = inject(I18nService);
  readonly variant = input<'text' | 'button'>('text');
  readonly districts = DISTRICTS;

  pick(event: Event): void {
    this.service.choose((event.target as HTMLSelectElement).value);
  }
}
