/** Stock pictures used for demo listings. They show real washrooms, but not the listed places. */
export const isRepresentative = (url?: string) => !!url?.startsWith('/photos/')

const commons = (file: string) => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_'))

export const PHOTO_CREDITS = [
  { title: 'Hotel washbasins', author: 'Basile Morin', license: 'CC BY-SA 4.0', url: commons('Washbasins of the restrooms in Crowne Plaza Vientiane.jpg') },
  { title: 'Sinks and stalls', author: 'MatthewHoobin', license: 'CC0', url: commons("Men's restroom in Florida Aquarium, Tampa, Florida, on 13 January 2025.jpg") },
  { title: 'Washbasin counter', author: 'Phillip Pessar', license: 'CC BY 2.0', url: commons("Macy's Men's Restroom CityPlace West Palm Beach Now Closed (41221434344).jpg") },
  { title: 'Accessible toilet', author: 'Acabashi', license: 'CC BY-SA 4.0', url: commons('Spitalfields Market accessible toilet cubicle interior Tower Hamlets London England 02.jpg') },
  { title: 'Toilet with grab bars', author: 'EMsmile', license: 'CC BY-SA 4.0', url: commons('Public toilet with grab bars (ambulant toilet).jpg') },
]
