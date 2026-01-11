export function goToLogin(next, paramName = 'next') {
  try {
    if (next) {
      const encoded = encodeURIComponent(next);
      window.location.href = `/login?${paramName}=${encoded}`;
    } else {
      window.location.href = '/login';
    }
  } catch (e) {
    // fallback
    window.location.href = '/login';
  }
}

export default goToLogin;
