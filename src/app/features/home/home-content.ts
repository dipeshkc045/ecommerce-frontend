/**
 * Shop facts the design shows in brackets ([N]-day returns, [phone] …). They are configuration, never shipped as
 * made-up text: whatever is null is simply not shown (UX-5 hand-off; returns #25, delivery coverage #21).
 */
export const SHOP_CONTENT: { returnDays: number | null; phone: string | null; hours: string | null } = {
  returnDays: null,
  phone: null,
  hours: null,
};
