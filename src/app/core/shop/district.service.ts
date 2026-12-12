import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';

const KEY = 'ecommerce.district';

/** The district the customer said to deliver to, kept on this device. Fees by district are not built yet. */
@Injectable({ providedIn: 'root' })
export class DistrictService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly district = signal('');

  constructor() {
    // After the first render, so the server's markup and the browser's first pass agree
    if (this.browser) afterNextRender(() => this.district.set(localStorage.getItem(KEY) ?? ''));
  }

  choose(name: string): void {
    this.district.set(name);
    if (this.browser) localStorage.setItem(KEY, name);
  }
}
