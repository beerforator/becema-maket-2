// Vite supplies '/' locally/on Render and the repository prefix on Pages.
export const siteRoot = import.meta.env.BASE_URL.replace(/\/$/, '');
export function sitePath(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return value;
  if (siteRoot && (value === siteRoot || value.startsWith(siteRoot + '/'))) return value;
  return siteRoot + value;
}
export function appPath(value) {
  if(!value)return value;
  return siteRoot && (value === siteRoot || value.startsWith(siteRoot + '/'))
    ? value.slice(siteRoot.length) || '/' : value;
}
