import webpush from 'web-push'

// Configure web-push once per server process. VAPID keys identify this app to
// the push services; missing keys simply disables push rather than throwing.
let configured = false

export function getWebPush() {
  if (!configured) {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    const privateKey = process.env.VAPID_PRIVATE_KEY
    const contact = process.env.NEXT_PUBLIC_APP_URL || 'https://eventdrop.sg'
    if (publicKey && privateKey) {
      webpush.setVapidDetails(contact, publicKey, privateKey)
      configured = true
    }
  }
  return webpush
}
