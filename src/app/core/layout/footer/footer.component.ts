import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideGlobe } from '@lucide/angular';

import { I18nService } from '../../i18n/i18n.service';
import { TPipe } from '../../i18n/pipes';
import { SHOP_CONTENT } from '../../../features/home/home-content';

/**
 * UX-5 footer. It lists only pages that exist: delivery, returns, terms and privacy arrive with #245, and the
 * company details the law asks for are filled in once known (#25).
 */
@Component({
  standalone: true,
  selector: 'app-footer',
  imports: [RouterLink, LucideGlobe, TPipe],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  readonly i18n = inject(I18nService);
  readonly content = SHOP_CONTENT;
}
