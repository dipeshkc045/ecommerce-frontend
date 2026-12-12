import { beforeEach, describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import type { Cart } from '../shop/shop.types';
import { CartService } from './cart.service';

const money = (amount_minor: number) => ({ amount_minor, currency: 'NPR' });
const cart = (items: number): Cart => ({
  cart_id: items ? 'c1' : null, version: 1, lines: [], subtotal: money(0), delivery: money(0), total: money(0), item_count: items,
});

const base64Url = (obj: unknown) => btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** An unsigned JWT good enough for isJwtExpired/jwtSubject: only header.payload are read, the signature never checked client-side. */
const fakeAccessToken = (expiresInSeconds: number) =>
  `${base64Url({ alg: 'none' })}.${base64Url({ sub: 'cust-1', exp: Math.floor(Date.now() / 1000) + expiresInSeconds })}.sig`;

describe('CartService', () => {
  let http: HttpTestingController;
  let auth: AuthService;
  let service: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    service = TestBed.inject(CartService);
  });

  it('reads a guest cart with no token', () => {
    TestBed.tick();
    const req = http.expectOne('/web/v1/cart');
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(cart(2));
    expect(service.totalItems()).toBe(2);
  });

  it('merges the guest cart on sign-in and shows the merged cart', () => {
    TestBed.tick();
    http.expectOne('/web/v1/cart').flush(cart(2));

    auth.setSession({ access_token: 'a', refresh_token: 'r' });
    TestBed.tick();
    const merge = http.expectOne('/web/v1/cart/merge');
    expect(merge.request.method).toBe('POST');

    // A read sent while the merge is on its way waits for it.
    service.load().subscribe();
    http.expectNone('/web/v1/cart');
    merge.flush({ merged: true, lines_moved: 2, capped: [], skipped: [], cart: cart(5) });
    expect(service.totalItems()).toBe(5);
    http.expectOne('/web/v1/cart').flush(cart(5));
    http.verify();
  });

  it('merges before reading when a signed-in shopper opens the cart for the first time', () => {
    // Regression test: the page's own load() call must never race the service's first merge-or-load decision.
    localStorage.setItem('ecommerce.accessToken', fakeAccessToken(3600));
    localStorage.setItem('ecommerce.refreshToken', 'r');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(CartService);

    // Simulate the cart page calling load() itself, right after the service is constructed.
    service.load().subscribe();
    TestBed.tick();

    const merge = http.expectOne('/web/v1/cart/merge');
    http.expectNone('/web/v1/cart'); // no plain GET must race ahead of the merge
    merge.flush({ merged: true, lines_moved: 2, capped: [], skipped: [], cart: cart(5) });

    http.expectOne('/web/v1/cart').flush(cart(5)); // load()'s own read, correctly gated on the merge
    expect(service.totalItems()).toBe(5);
    http.verify();
  });
});
