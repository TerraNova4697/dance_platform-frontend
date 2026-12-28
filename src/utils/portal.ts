export function isCrmPortal(): boolean {
  if (import.meta.env.VITE_PORTAL_MODE === 'crm') {
    return true
  }
  if (typeof window === 'undefined') {
    return false
  }
  return window.location.hostname.toLowerCase().startsWith('crm.')
}

export function getMainPortalUrl(path = '/'): string {
  if (typeof window === 'undefined') {
    return path
  }
  const { protocol, hostname, port } = window.location
  const mainHost = hostname.toLowerCase().startsWith('crm.')
    ? hostname.slice(4)
    : hostname
  const portPart = port ? `:${port}` : ''
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${protocol}//${mainHost}${portPart}${normalizedPath}`
}
