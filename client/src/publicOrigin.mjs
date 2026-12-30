// Keep previews, localhost and independently hosted stores on their own origin.
export function publicOrigin(origin) {
  return ['https://growbhaya.com','https://growbhaya-b9nwrd.amplify.app'].includes(origin)
    ? 'https://www.growbhaya.com' : origin
}
