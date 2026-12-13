# Test report

Generated 2026-12-13T05:28:40.431Z on Node v22.23.5.

| Suite | Passed | Failed | Total |
| --- | ---: | ---: | ---: |
| Backend: unit, API and repository-contract tests (Jest) | 124 | 0 | 124 |
| Frontend: component and page tests (Vitest + Testing Library) | 30 | 0 | 30 |

## Backend: unit, API and repository-contract tests (Jest)

Coverage:

```
Statements   : 98.3% ( 290/295 )
Branches     : 90.19% ( 92/102 )
Functions    : 100% ( 72/72 )
Lines        : 99.62% ( 265/266 )
```

### `backend/tests/api/app.api.test.ts`

- ✅ App shell › serves the built SPA and falls back to index.html for client routes
- ✅ App shell › hides internal errors behind a generic 500 response

### `backend/tests/api/bookings.api.test.ts`

- ✅ Bookings API › POST /api/events/:id/book › books tickets and decreases seats
- ✅ Bookings API › POST /api/events/:id/book › requires authentication
- ✅ Bookings API › POST /api/events/:id/book › rejects an invalid ticket count with 400 and leaves seats unchanged
- ✅ Bookings API › POST /api/events/:id/book › rejects more tickets than available with 409
- ✅ Bookings API › POST /api/events/:id/book › rejects booking once the event has started
- ✅ Bookings API › POST /api/events/:id/book › returns 404 for an unknown event
- ✅ Bookings API › GET /api/bookings/me › lists only the caller's bookings
- ✅ Bookings API › POST /api/bookings/:id/cancel › cancels the booking and restores seats
- ✅ Bookings API › POST /api/bookings/:id/cancel › forbids cancelling another user's booking
- ✅ Bookings API › POST /api/bookings/:id/cancel › rejects a second cancellation
- ✅ Bookings API › POST /api/bookings/:id/cancel › rejects cancelling after the event starts

### `backend/tests/api/events.api.test.ts`

- ✅ Events API › POST /api/events › lets an admin create an event
- ✅ Events API › POST /api/events › forbids regular users
- ✅ Events API › POST /api/events › rejects a duplicate code with 409
- ✅ Events API › GET /api/events › lists upcoming events for any signed-in user
- ✅ Events API › GET /api/events/search › filters using query parameters
- ✅ Events API › GET /api/events/search › returns 400 for invalid filters
- ✅ Events API › GET /api/events/:id › returns a single event
- ✅ Events API › GET /api/events/:id › returns 404 for an unknown id
- ✅ Events API › PUT /api/events/:id › lets an admin update an event
- ✅ Events API › PUT /api/events/:id › forbids regular users
- ✅ Events API › PUT /api/events/:id › rejects taking another event’s code
- ✅ Events API › DELETE /api/events/:id › lets an admin delete an event
- ✅ Events API › DELETE /api/events/:id › forbids regular users
- ✅ Events API › POST /api/events/:id/add-seats › lets an admin add seats
- ✅ Events API › POST /api/events/:id/add-seats › forbids regular users
- ✅ Events API › POST /api/events/:id/add-seats › rejects an invalid seat count

### `backend/tests/unit/inMemoryRepositories.contract.test.ts`

- ✅ In-memory fakes: UserRepository › creates users and finds them by id and by (lower-cased) email
- ✅ In-memory fakes: UserRepository › returns null for unknown users and malformed ids
- ✅ In-memory fakes: EventRepository › creates, reads, updates and deletes events
- ✅ In-memory fakes: EventRepository › handles missing and malformed ids gracefully
- ✅ In-memory fakes: EventRepository › returns upcoming events only, soonest first
- ✅ In-memory fakes: EventRepository › searches by text (case-insensitive, regex-safe), category, date and price
- ✅ In-memory fakes: EventRepository › reserves seats only when enough remain and the event has not started
- ✅ In-memory fakes: EventRepository › never oversells under concurrent reservations
- ✅ In-memory fakes: EventRepository › releases seats
- ✅ In-memory fakes: BookingRepository › stores bookings and lists a user’s bookings newest first
- ✅ In-memory fakes: BookingRepository › cancels a confirmed booking exactly once
- ✅ In-memory fakes: BookingRepository › returns null for unknown and malformed booking ids

### `backend/tests/api/auth.api.test.ts`

- ✅ Auth API › POST /api/auth/register › registers a user and returns 201 with a token
- ✅ Auth API › POST /api/auth/register › returns 409 with an error code for a duplicate email
- ✅ Auth API › POST /api/auth/register › returns 400 with field details for invalid input
- ✅ Auth API › POST /api/auth/register › returns 400 for malformed JSON
- ✅ Auth API › POST /api/auth/login › returns a token for valid credentials
- ✅ Auth API › POST /api/auth/login › returns 401 for bad credentials
- ✅ Auth API › GET /api/auth/me › returns the current user
- ✅ Auth API › protection › rejects no header on protected routes with 401
- ✅ Auth API › protection › rejects a non-bearer header on protected routes with 401
- ✅ Auth API › protection › rejects an invalid token on protected routes with 401
- ✅ Auth API › returns 404 JSON for unknown API routes
- ✅ Auth API › exposes an unauthenticated health check

### `backend/tests/unit/bookingService.test.ts`

- ✅ BookingService › book › reserves seats and records a confirmed booking with the total price
- ✅ BookingService › book › allows booking exactly the remaining seats
- ✅ BookingService › book › keeps the price paid even if the event price changes later
- ✅ BookingService › book › rejects a zero ticket count without changing seats
- ✅ BookingService › book › rejects a negative ticket count without changing seats
- ✅ BookingService › book › rejects a fractional ticket count without changing seats
- ✅ BookingService › book › rejects a non-numeric ticket count without changing seats
- ✅ BookingService › book › rejects a missing ticket count without changing seats
- ✅ BookingService › book › rejects more tickets than seats available without changing seats
- ✅ BookingService › book › rejects booking a sold-out event
- ✅ BookingService › book › rejects booking an event that has already started
- ✅ BookingService › book › treats an event starting right now as started
- ✅ BookingService › book › returns 404 for an unknown event
- ✅ BookingService › book › never oversells when bookings race for the last seats
- ✅ BookingService › listForUser › returns only the user's own bookings, newest first
- ✅ BookingService › cancel › marks the booking cancelled and returns its tickets to the event
- ✅ BookingService › cancel › forbids cancelling somebody else’s booking
- ✅ BookingService › cancel › rejects cancelling twice and does not return seats twice
- ✅ BookingService › cancel › rejects cancelling once the event has started
- ✅ BookingService › cancel › uses the current event time if the event was rescheduled
- ✅ BookingService › cancel › rejects cancelling a booking whose event was deleted
- ✅ BookingService › cancel › returns 404 for an unknown booking
- ✅ BookingService › cancel › only one of two simultaneous cancellations succeeds
- ✅ BookingService resilience › returns reserved seats if the booking cannot be stored
- ✅ BookingService resilience › reports the latest seat count when seats vanish between check and reservation

### `backend/tests/unit/eventService.test.ts`

- ✅ EventService › create › stores an event with all required fields and a unique id
- ✅ EventService › create › rejects a duplicate event code with a clear error
- ✅ EventService › create › rejects missing name
- ✅ EventService › create › rejects unknown category
- ✅ EventService › create › rejects negative price
- ✅ EventService › create › rejects fractional seats
- ✅ EventService › create › rejects negative seats
- ✅ EventService › create › rejects invalid date
- ✅ EventService › update › changes only the provided fields
- ✅ EventService › update › allows keeping the same code
- ✅ EventService › update › rejects changing the code to another event's code
- ✅ EventService › update › rejects an empty update
- ✅ EventService › update › returns 404 for an unknown event
- ✅ EventService › delete › removes the event
- ✅ EventService › delete › returns 404 for an unknown event
- ✅ EventService › listUpcoming › returns only events that have not started, soonest first
- ✅ EventService › search › matches name case-insensitively and partially
- ✅ EventService › search › filters by venue
- ✅ EventService › search › filters by category
- ✅ EventService › search › filters by date range
- ✅ EventService › search › filters by price range
- ✅ EventService › search › combines filters
- ✅ EventService › search › returns everything when no filters are given
- ✅ EventService › search › rejects an inverted price range
- ✅ EventService › search › rejects an inverted date range
- ✅ EventService › search › rejects a non-numeric price
- ✅ EventService › search › rejects an unknown category
- ✅ EventService › addSeats › increases seats available
- ✅ EventService › addSeats › rejects 0 seats
- ✅ EventService › addSeats › rejects -5 seats
- ✅ EventService › addSeats › rejects 2.5 seats
- ✅ EventService › addSeats › rejects "10" seats
- ✅ EventService › addSeats › returns 404 for an unknown event

### `backend/tests/unit/authService.test.ts`

- ✅ AuthService › register › creates a regular user and returns a token without exposing the password hash
- ✅ AuthService › register › stores a hashed password, never the plain text
- ✅ AuthService › register › rejects an email that is already registered (case-insensitive)
- ✅ AuthService › register › rejects a missing name
- ✅ AuthService › register › rejects an invalid email
- ✅ AuthService › register › rejects a password shorter than 6 characters
- ✅ AuthService › register › ignores any attempt to self-assign the admin role
- ✅ AuthService › login › returns a token for valid credentials
- ✅ AuthService › login › rejects a wrong password with a generic message
- ✅ AuthService › login › rejects an unknown email with the same generic message
- ✅ AuthService › authenticate › resolves the user behind a valid token
- ✅ AuthService › authenticate › rejects a tampered token
- ✅ AuthService › authenticate › rejects a token whose user no longer exists

## Frontend: component and page tests (Vitest + Testing Library)

### `frontend/src/api/client.test.ts`

- ✅ api client › sends the bearer token when signed in
- ✅ api client › turns API errors into ApiError with the server message
- ✅ api client › omits empty filters from the search query
- ✅ api client › converts date filters into a full-day ISO range

### `frontend/src/lib/eventStatus.test.ts`

- ✅ bookingAvailability › is bookable when seats remain and the event is in the future
- ✅ bookingAvailability › is not bookable when sold out
- ✅ bookingAvailability › is not bookable once the event has started
- ✅ bookingAvailability › reports "started" ahead of "sold out"
- ✅ canCancelBooking › allows cancelling a confirmed booking before the event
- ✅ canCancelBooking › does not allow cancelling a cancelled booking
- ✅ canCancelBooking › does not allow cancelling after the event starts

### `frontend/src/components/BookingDialog.test.tsx`

- ✅ BookingDialog › starts at one ticket and shows the total
- ✅ BookingDialog › updates the total as tickets are added
- ✅ BookingDialog › cannot go below one or above the seats available
- ✅ BookingDialog › confirms with the chosen quantity
- ✅ BookingDialog › shows the server error if booking fails
- ✅ BookingDialog › closes on Cancel

### `frontend/src/components/EventFormDialog.test.tsx`

- ✅ EventFormDialog › submits a new event with typed values
- ✅ EventFormDialog › prefills the form when editing
- ✅ EventFormDialog › shows a server error such as a duplicate code

### `frontend/src/components/TicketCard.test.tsx`

- ✅ TicketCard › shows the event details
- ✅ TicketCard › calls onBook when the Book button is pressed
- ✅ TicketCard › disables booking when sold out
- ✅ TicketCard › disables booking once the event has started
- ✅ TicketCard › uses the singular for the last seat

### `frontend/src/pages/LoginPage.test.tsx`

- ✅ LoginPage › signs in with the entered credentials
- ✅ LoginPage › shows the error message when sign-in fails

### `frontend/src/pages/MyBookingsPage.test.tsx`

- ✅ MyBookingsPage › lists bookings with a Cancel button only where cancellation is allowed
- ✅ MyBookingsPage › cancels a booking after confirmation and shows it as cancelled
- ✅ MyBookingsPage › invites the user to browse events when there are no bookings
