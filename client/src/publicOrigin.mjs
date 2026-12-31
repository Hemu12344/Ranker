// Keep published stores, previews, localhost and independent domains on their established origin.
export function publicOrigin(origin) {
  return ['https://growbhaya.com','https://growbhaya-b9nwrd.amplify.app'].includes(origin)
    ? 'https://www.growbhaya.com' : origin
}

// The platform marketing site has its own canonical domain. Do not migrate tenant links.
export function marketingOrigin(origin) {
  return ['https://www.growbhaya.com','https://growbhaya-b9nwrd.amplify.app'].includes(origin)
    ? 'https://growbhaya.com' : origin
}
