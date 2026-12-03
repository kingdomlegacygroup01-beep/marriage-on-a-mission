// ─────────────────────────────────────────────────────────────────────────────
//  Marriage on a Mission — CONFERENCE SETTINGS
//  This is the ONE place to change dates, hotel details, and the couple limit.
//  server.js, emails.js, and the website all read from here.
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  // ── Event ──────────────────────────────────────────────────────────────────
  datesLong:   'January 29–30, 2027',
  datesHtml:   'January 29&ndash;30, 2027',
  fridayLabel: 'Friday, January 29',
  saturdayLabel: 'Saturday, January 30',
  venue:       'The Island Resort at Fort Walton Beach',
  venueAddress: '1500 Miracle Strip Parkway SE • Fort Walton Beach, FL 32548',

  // ── Registration ──────────────────────────────────────────────────────────
  capacity: 20,                                   // couples
  registrationDeadlineLabel: 'January 15, 2027',
  // Registration closes automatically at the END of this day (Central Time):
  registrationClosesAt: '2027-01-16T00:00:00-06:00',

  // ── Hotel room block ──────────────────────────────────────────────────────
  hotel: {
    reservationUrl: 'https://bookings.theislandfl.com/offer/0127NWFLE',
    blockCode:      '0127NWFLE',
    rate:           '$199.00/night + tax',
    bookBy:         'December 28, 2026',
    // Room block covers Friday night only; Saturday night is optional,
    // added by the guest directly with the hotel.
    blockNights:    'Friday night only (January 29, 2027)',
  },
};
