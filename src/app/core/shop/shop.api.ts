import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import type {
  Address, AddressBody, Banner, Cart, CategoryNode, CodeSent, OrderDetail, OrderSummary, Page, PaymentMethod, Placement, Product, Session,
  SearchItem, Wishlist,
} from './shop.types';

const V1 = '/web/v1';

/** Every HTTP call to commerce-core lives here. */
@Injectable({ providedIn: 'root' })
export class ShopApi {
  private readonly http = inject(HttpClient);

  requestCode(phone: string): Observable<CodeSent> {
    return this.http.post<CodeSent>(`${V1}/auth/otp/request`, { phone });
  }
  verifyCode(phone: string, code: string): Observable<Session> {
    return this.http.post<Session>(`${V1}/auth/otp/verify`, { phone, code });
  }
  refresh(refreshToken: string): Observable<Session> {
    return this.http.post<Session>(`${V1}/auth/refresh`, { refresh_token: refreshToken });
  }

  products(cursor?: string | null, limit = 12): Observable<Page<Product>> {
    let params = new HttpParams().set('limit', limit);
    if (cursor) params = params.set('cursor', cursor);
    return this.http.get<Page<Product>>(`${V1}/products`, { params });
  }
  product(id: string): Observable<Product> {
    return this.http.get<Product>(`${V1}/products/${encodeURIComponent(id)}`);
  }

  categories(): Observable<{ items: CategoryNode[] }> {
    return this.http.get<{ items: CategoryNode[] }>(`${V1}/categories/tree`);
  }
  banners(placement: string, locale: string): Observable<{ items: Banner[] }> {
    return this.http.get<{ items: Banner[] }>(`${V1}/content/banners`, { params: { placement, locale } });
  }

  search(q: string, locale: string): Observable<{ items: SearchItem[] }> {
    return this.http.get<{ items: SearchItem[] }>(`${V1}/search`, { params: { q, locale } });
  }

  wishlists(): Observable<{ items: Wishlist[] }> {
    return this.http.get<{ items: Wishlist[] }>(`${V1}/me/wishlists`);
  }
  saveWishlist(id: string, name: string): Observable<Wishlist> {
    return this.http.put<Wishlist>(`${V1}/me/wishlists/${id}`, { name });
  }
  addToWishlist(id: string, skuId: string): Observable<Wishlist> {
    return this.http.put<Wishlist>(`${V1}/me/wishlists/${id}/items/${skuId}`, {});
  }
  removeFromWishlist(id: string, skuId: string): Observable<Wishlist> {
    return this.http.delete<Wishlist>(`${V1}/me/wishlists/${id}/items/${skuId}`);
  }

  cart(): Observable<Cart> {
    return this.http.get<Cart>(`${V1}/cart`);
  }
  setQuantity(skuId: string, quantity: number): Observable<Cart> {
    return this.http.put<Cart>(`${V1}/cart/lines/${skuId}`, { quantity });
  }
  removeLine(skuId: string): Observable<Cart> {
    return this.http.delete<Cart>(`${V1}/cart/lines/${skuId}`);
  }

  /** The same key must be reused when the customer retries the same attempt (it makes the retry safe). */
  placeOrder(method: PaymentMethod, idempotencyKey: string, addressId: string): Observable<Placement> {
    return this.http.post<Placement>(
      `${V1}/orders`,
      { from_cart: true, payment_method: method, address_id: addressId },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
  }
  placementStatus(sagaId: string): Observable<Placement> {
    return this.http.get<Placement>(`${V1}/orders/placements/${sagaId}`);
  }
  /** Khalti sends the customer back with ?pidx=; the server confirms it by asking Khalti, not from the URL. */
  checkoutReturn(pidx: string): Observable<Placement> {
    return this.http.get<Placement>(`${V1}/checkout/return`, { params: { pidx } });
  }

  addresses(): Observable<{ items: Address[] }> {
    return this.http.get<{ items: Address[] }>(`${V1}/me/addresses`);
  }
  /** The client picks the id, so saving the same address twice (a retry) changes nothing. */
  saveAddress(id: string, body: AddressBody): Observable<Address> {
    return this.http.put<Address>(`${V1}/me/addresses/${id}`, body);
  }

  orders(cursor?: string | null, limit = 10): Observable<Page<OrderSummary>> {
    let params = new HttpParams().set('limit', limit);
    if (cursor) params = params.set('cursor', cursor);
    return this.http.get<Page<OrderSummary>>(`${V1}/orders`, { params });
  }
  order(id: string): Observable<OrderDetail> {
    return this.http.get<OrderDetail>(`${V1}/orders/${encodeURIComponent(id)}`);
  }
}
