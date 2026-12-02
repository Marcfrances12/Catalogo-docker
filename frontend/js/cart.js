import { apiRequest, getToken } from './api.js';

const CART_KEY = 'cartId';

export function getCartId() {
  return localStorage.getItem(CART_KEY);
}

export function setCartId(id) {
  localStorage.setItem(CART_KEY, id);
}

export function clearCartId() {
  localStorage.removeItem(CART_KEY);
}

export async function guardarCarrito() {
  if (!getToken()) return null;

  const { cartId } = await apiRequest('/carts/mine');
  setCartId(cartId);
  return cartId;
}

export async function ensureCart() {
  let id = getCartId();
  if (id) return id;

  const { cartId } = await apiRequest('/carts', { method: 'POST' });
  setCartId(cartId);
  return cartId;
}

export async function fetchCart() {
  const id = getCartId();
  if (!id) return null;

  try {
    return await apiRequest(`/carts/${id}`);
  } catch (error) {
    if (error.status === 404) clearCartId();
    throw error;
  }
}

export async function addToCart(articleId, quantity = 1) {
  const id = await ensureCart();
  return apiRequest(`/carts/${id}/items`, {
    method: 'POST',
    body: { articleId, quantity },
  });
}

export async function updateCartQuantity(articleId, quantity) {
  const id = getCartId();
  if (!id) throw new Error('No hay carrito activo');
  return apiRequest(`/carts/${id}/items/${encodeURIComponent(articleId)}`, {
    method: 'PATCH',
    body: { quantity },
  });
}

export async function removeFromCart(articleId) {
  const id = getCartId();
  if (!id) throw new Error('No hay carrito activo');
  return apiRequest(`/carts/${id}/items/${encodeURIComponent(articleId)}`, {
    method: 'DELETE',
  });
}

export async function checkoutCart() {
  const id = getCartId();
  if (!id) throw new Error('No hay carrito activo');
  const order = await apiRequest(`/carts/${id}/checkout`, { method: 'POST' });
  clearCartId();
  return order;
}

export async function getCartItemCount() {
  try {
    const cart = await fetchCart();
    if (!cart?.lineas) return 0;
    return cart.lineas.reduce((sum, linea) => sum + (linea.quantity || 0), 0);
  } catch {
    return 0;
  }
}