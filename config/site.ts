/**
 * THE one config file for the group.
 * Change the name, colors, favourite places and year settings here.
 * All visible texts live in messages/it.ts.
 */
export const site = {
  name: 'Litas Rome',
  shortName: 'Litas',
  city: 'Roma',
  /** IANA time zone used for every date shown and for grouping by year. */
  timeZone: 'Europe/Rome',
  locale: 'it-IT',
  /** Year the Rome chapter started (shown in the hero). */
  foundedYear: 2016,
  /** Theme when a member has not chosen one: 'dark' (like the Instagram profile) or 'system'. */
  defaultTheme: 'dark' as 'dark' | 'system',
  /** Public links shown on the site. Leave '' to hide. */
  social: { instagram: 'https://www.instagram.com/thelitas_rome/' },

  /** Brand files: put the official logo in public/brand/ (see README). */
  brand: {
    logoLight: '/brand/logo.png', // black logo, for light backgrounds
    logoDark: '/brand/logo-white.png', // light logo, for dark backgrounds
    logoAlt: 'Logo The Litas',
  },

  /** Colors. Each pair is [light mode, dark mode]. */
  colors: {
    background: ['#F3EEE6', '#121110'],
    surface: ['#FFFDF9', '#1E1C1A'],
    ink: ['#171412', '#F3EEE6'],
    accent: ['#B42B25', '#EE5A4F'], // rosso: giri, bottoni principali
    aperilitas: ['#7B2D5B', '#D480B4'],
    coffee: ['#87531F', '#D9A066'],
    photo: ['#1E7383', '#5CC3D3'],
    lunch: ['#C2571A', '#F49A5C'],
    passage: ['#6E665E', '#A79E94'],
  },

  /** First year shown in the archive. */
  firstYear: 2024,

  /** Countdown on the homepage starts this many days before the next event. */
  countdownDays: 7,

  /** Suggested meeting points, shown as quick picks in the event forms. */
  favouritePlaces: [
    { name: 'Piazzale Ostiense (Piramide)', lat: 41.8763, lng: 12.481 },
    { name: 'Piazzale Flaminio', lat: 41.9115, lng: 12.4763 },
    { name: 'EUR, Laghetto', lat: 41.8325, lng: 12.4691 },
  ],

  /** Default map center (Rome) and the region used to bias place search. */
  map: { center: { lat: 41.9028, lng: 12.4964 }, zoom: 9, regionCode: 'it' },

  /**
   * Google Maps URLs limits (https://developers.google.com/maps/documentation/urls/get-started):
   * max 3 waypoints on mobile browsers, 9 elsewhere. Members use phones, so we use 3.
   */
  mapsLinks: { maxWaypoints: 3 },

  /** Photo upload limits. */
  photos: {
    maxFilesPerUpload: 20,
    maxInputBytes: 25 * 1024 * 1024, // file as it comes from the phone
    maxUploadBytes: 4 * 1024 * 1024, // after the in-browser compression
    acceptedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
    maxSide: 2048,
    thumbSide: 480,
    quality: 80,
  },

  /** Ride difficulty / pace options. */
  difficulties: ['tranquilla', 'media', 'sportiva'] as const,
} as const;

export type Site = typeof site;
