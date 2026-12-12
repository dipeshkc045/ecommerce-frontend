import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { LucideGlobe, LucideLogOut, LucideMenu, LucideSearch, LucideShoppingCart, LucideUser } from '@lucide/angular';

import { AuthService } from '../../auth/auth.service';
import { CartService } from '../../cart/cart.service';
import { I18nService } from '../../i18n/i18n.service';
import { NumPipe, TPipe } from '../../i18n/pipes';

@Component({
  standalone: true,
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, LucideGlobe, LucideLogOut, LucideMenu, LucideSearch, LucideShoppingCart, LucideUser, TPipe, NumPipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);

  readonly cartCount = inject(CartService).totalItems;
  readonly isLoggedIn = this.auth.isLoggedIn;

  search(event: Event, q: string): void {
    event.preventDefault();
    void this.router.navigate(['/search'], { queryParams: { q: q.trim() } });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/products');
  }
}
