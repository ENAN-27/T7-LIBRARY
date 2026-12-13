export function bookPath(id: string): string {
  return `/book/${encodeURIComponent(id)}`;
}

export function formatPrice(amount: number, symbol = '৳'): string {
  const num = Number(amount) || 0;
  if (num === 0) return 'Free';
  return `${symbol}${num.toLocaleString('en-BD')}`;
}

export function getEffectivePrice(price: number, discountPrice?: number | null): number {
  if (discountPrice !== null && discountPrice !== undefined && discountPrice >= 0 && discountPrice < price) {
    return discountPrice;
  }
  return price;
}

export function getDiscountPercentage(price: number, discountPrice?: number | null): number {
  if (!discountPrice || discountPrice >= price || price <= 0) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function formatDate(timestamp: any): string {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatDateTime(timestamp: any): string {
  if (!timestamp) return '—';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s\u0980-\u09FF-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}
