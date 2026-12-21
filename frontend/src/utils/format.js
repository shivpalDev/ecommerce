/**
 * Formats integer paise into Indian Rupee display string (e.g., 499900 -> ₹4,999.00)
 */
export function formatPaise(paise) {
  const rupees = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatDate(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getOrderStatusBadgeClass(status) {
  switch (status) {
    case 'CONFIRMED':
    case 'SHIPPED':
      return 'badge badge-warning';
    case 'DELIVERED':
      return 'badge badge-success';
    case 'CANCELLED':
      return 'badge badge-danger';
    default:
      return 'badge badge-neutral';
  }
}
