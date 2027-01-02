# Domain Resource Cheatsheet

Starting resource lists per domain. Use them to make sure no obvious resource is missing, then adapt to what the user described.

Illustrative conventions to adapt to the actual service: every path starts with `/api/v1/`, collections are plural nouns, children are nested (`/hotels/{id}/rooms`), list endpoints take `page`, `limit`, `sort`, `filter` and return the pagination envelope, user routes use `Authorization: Bearer <JWT>`, server-to-server routes use `X-Api-Key`, admin routes return `403` for non-admins. Paths below omit the `/api/v1` prefix for brevity; add it in the output.

"CRUD" in a row means `GET /things`, `POST /things`, `GET /things/{id}`, `PATCH /things/{id}`, `DELETE /things/{id}`. Only list the extra actions.

---

## Cross-domain resources (check these for every design)

| Resource | Why it gets forgotten | Typical endpoints |
|---|---|---|
| Auth / sessions | Assumed to exist | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/password/forgot`, `POST /auth/password/reset` |
| Current user | Mixed up with admin user management | `GET /me`, `PATCH /me`, `DELETE /me` |
| Users (admin) | Only `/me` gets designed | CRUD on `/users`, `PATCH /users/{id}/status` |
| Roles / permissions | Added late, breaks routes | `GET /roles`, `PUT /users/{id}/roles` |
| Files / uploads | Bodies get base64 blobs instead | `POST /uploads` (returns upload URL or file id), `GET /files/{id}`, `DELETE /files/{id}` |
| Notifications | Only email is considered | `GET /me/notifications`, `PATCH /me/notifications/{id}/read`, `PUT /me/notification-preferences` |
| Webhooks | Integrators need push, not polling | CRUD on `/webhooks`, `POST /webhooks/{id}/test`, `GET /webhooks/{id}/deliveries` |
| Idempotency keys | Retries create duplicate orders or payments | `Idempotency-Key` header on every `POST` that creates money or bookings |
| Audit logs | Required later for compliance | `GET /audit-logs?actor=&action=&from=&to=` (admin, read-only) |
| API keys | Server-to-server callers need them | `GET /api-keys`, `POST /api-keys`, `DELETE /api-keys/{id}` |
| Search | Filters alone are not enough | `GET /search?q=&type=` |
| Health | Needed by load balancers and monitors | `GET /health` (public), `GET /health/ready` |

---

## Hotel booking

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Hotels | has many rooms, reviews, amenities | `GET /hotels?city=&checkIn=&checkOut=&guests=` (public search) |
| Rooms / room types | belongs to hotel | `GET /hotels/{id}/rooms`, `GET /hotels/{id}/availability?checkIn=&checkOut=` |
| Rates / rate plans | belongs to room type, per date range | `PUT /hotels/{id}/rooms/{roomId}/rates` |
| Bookings | user + room + dates | `POST /bookings/{id}/cancel`, `POST /bookings/{id}/modify` |
| Guests | belongs to booking | `PUT /bookings/{id}/guests` |
| Payments | belongs to booking | `POST /bookings/{id}/payments`, `POST /payments/{id}/refund` |
| Reviews | user + hotel, after stay | `GET /hotels/{id}/reviews`, `POST /hotels/{id}/reviews` |

Often forgotten: availability holds (`POST /holds`, expire after N minutes), cancellation policies, taxes and fees breakdown, loyalty points, `Idempotency-Key` on booking creation.

---

## E-commerce

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Products | has variants, images, categories | `GET /products?category=&minPrice=&maxPrice=&q=` (public) |
| Variants / SKUs | belongs to product | `GET /products/{id}/variants` |
| Categories | tree (parentId) | `GET /categories/{id}/products` |
| Inventory | per SKU per warehouse | `GET /inventory/{sku}`, `PATCH /inventory/{sku}` (admin) |
| Cart | one per user or session | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/{itemId}`, `DELETE /cart/items/{itemId}` |
| Checkout / orders | cart to order | `POST /checkout`, `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel` |
| Payments | belongs to order | `POST /orders/{id}/payments`, `POST /payments/{id}/refund` |
| Shipments | belongs to order | `GET /orders/{id}/shipments`, `GET /shipments/{id}/tracking` |
| Returns | belongs to order item | `POST /orders/{id}/returns`, `PATCH /returns/{id}/status` |
| Addresses | belongs to user | CRUD on `/me/addresses` |
| Coupons | applied to cart | `POST /cart/coupon`, `DELETE /cart/coupon` |
| Reviews | user + product | `GET /products/{id}/reviews`, `POST /products/{id}/reviews` |

Often forgotten: wishlists, tax calculation, guest checkout, stock reservation during checkout, order status history, `Idempotency-Key` on `POST /checkout`.

---

## Social media

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Profiles | one per user | `GET /users/{id}/profile`, `PATCH /me/profile` |
| Posts | author + media | `GET /feed?cursor=`, `GET /users/{id}/posts` |
| Comments | belongs to post, may nest | `GET /posts/{id}/comments`, `POST /posts/{id}/comments` |
| Reactions / likes | user + post or comment | `PUT /posts/{id}/like`, `DELETE /posts/{id}/like` |
| Follows | user to user | `POST /users/{id}/follow`, `DELETE /users/{id}/follow`, `GET /users/{id}/followers`, `GET /users/{id}/following` |
| Media | attached to posts | `POST /uploads`, `GET /media/{id}` |
| Messages | conversations between users | `GET /conversations`, `POST /conversations/{id}/messages` |
| Hashtags | many-to-many with posts | `GET /hashtags/{tag}/posts`, `GET /trending` |

Often forgotten: blocks and mutes, reports (moderation queue), privacy settings, cursor pagination for feeds (offset pages drift as new posts arrive), notification fan-out.

---

## SaaS / multi-tenant

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Organizations (tenants) | own everything below | `GET /orgs/{orgId}`, `PATCH /orgs/{orgId}` |
| Members | user + org + role | `GET /orgs/{orgId}/members`, `PATCH /orgs/{orgId}/members/{userId}`, `DELETE /orgs/{orgId}/members/{userId}` |
| Invitations | email + org + role | `POST /orgs/{orgId}/invitations`, `POST /invitations/accept` with a single-use token in the protected request body |
| Teams | belong to org | CRUD on `/orgs/{orgId}/teams` |
| Projects / workspaces | belong to org | CRUD on `/orgs/{orgId}/projects` |
| Plans / subscriptions | org to plan | `GET /orgs/{orgId}/subscription`, `POST /orgs/{orgId}/subscription/change` |
| Invoices | belong to org | `GET /orgs/{orgId}/invoices`, `GET /invoices/{id}/pdf` |
| Usage | metered per org | `GET /orgs/{orgId}/usage?from=&to=` |

Often forgotten: SSO / SAML config, SCIM provisioning, tenant isolation on every query (return `404`, not `403`, for other tenants' ids), seat limits, data export and org deletion.

---

## Banking / payments

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Customers | KYC status | `POST /customers/{id}/kyc`, `GET /customers/{id}/kyc` |
| Accounts | belong to customer | `GET /accounts/{id}/balance`, `GET /accounts/{id}/statements?month=` |
| Transactions | belong to account, immutable | `GET /accounts/{id}/transactions` (no update or delete) |
| Transfers | account to account | `POST /transfers`, `GET /transfers/{id}`, `POST /transfers/{id}/cancel` |
| Payment methods | cards, bank accounts | `POST /customers/{id}/payment-methods`, `DELETE /payment-methods/{id}` |
| Payments / charges | method + amount | `POST /payments`, `POST /payments/{id}/capture`, `POST /payments/{id}/refund` |
| Beneficiaries / payees | belong to customer | CRUD on `/customers/{id}/payees` |
| Disputes | belong to payment | `POST /payments/{id}/disputes`, `GET /disputes/{id}` |

Often forgotten: `Idempotency-Key` on every money-moving `POST`, amounts as integer minor units plus currency code, ledger entries instead of mutable balances, 2FA step-up for transfers, audit logs, webhooks for async settlement.

---

## Healthcare appointments

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Patients | has appointments, records | `GET /patients/{id}`, `PATCH /patients/{id}` |
| Providers (doctors) | belong to clinics, have specialties | `GET /providers?specialty=&clinicId=` |
| Clinics / locations | have providers | `GET /clinics/{id}/providers` |
| Availability slots | per provider | `GET /providers/{id}/slots?from=&to=` |
| Appointments | patient + provider + slot | `POST /appointments`, `POST /appointments/{id}/cancel`, `POST /appointments/{id}/reschedule`, `POST /appointments/{id}/check-in` |
| Visit notes | belong to appointment | `POST /appointments/{id}/notes` (provider only) |
| Prescriptions | belong to visit | `GET /patients/{id}/prescriptions` |
| Insurance | belongs to patient | `PUT /patients/{id}/insurance` |

Often forgotten: consent records, access audit log (who viewed a record), waitlists, reminders (SMS or email), no-show tracking, time zones on every slot.

---

## Ride hailing / delivery

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Riders / customers | place requests | `GET /me/trips` |
| Drivers / couriers | have vehicles, status | `PATCH /drivers/me/status` (online, offline), `PUT /drivers/me/location` |
| Vehicles | belong to driver | CRUD on `/drivers/{id}/vehicles` |
| Fare estimates | pickup + dropoff | `POST /estimates` |
| Trips / orders | rider + driver | `POST /trips`, `POST /trips/{id}/accept`, `POST /trips/{id}/start`, `POST /trips/{id}/complete`, `POST /trips/{id}/cancel` |
| Tracking | live trip location | `GET /trips/{id}/location` (or a WebSocket or SSE stream) |
| Payments | belong to trip | `POST /trips/{id}/payment`, `POST /trips/{id}/tip` |
| Ratings | both directions | `POST /trips/{id}/ratings` |

Often forgotten: surge pricing, cancellation fees, driver payouts, promo codes, SOS or support tickets, geofenced service areas.

---

## Learning / LMS

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Courses | have modules, instructors | `GET /courses?q=&level=` (public), `POST /courses/{id}/publish` |
| Modules / lessons | belong to course, ordered | `GET /courses/{id}/modules`, `PATCH /courses/{id}/modules/order` |
| Enrollments | student + course | `POST /courses/{id}/enroll`, `GET /me/enrollments` |
| Progress | per lesson per student | `PUT /lessons/{id}/progress`, `GET /me/courses/{id}/progress` |
| Quizzes / assessments | belong to lesson | `POST /quizzes/{id}/attempts`, `GET /quizzes/{id}/attempts/{attemptId}` |
| Assignments | submitted by students | `POST /assignments/{id}/submissions`, `PATCH /submissions/{id}/grade` |
| Certificates | issued on completion | `GET /me/certificates`, `GET /certificates/{id}/verify` (public) |

Often forgotten: cohorts and due dates, discussion threads, gradebook export, prerequisites, instructor vs student vs admin roles.

---

## CMS / blog

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Posts / articles | author, tags, categories | `GET /posts?status=published&tag=` (public), `POST /posts/{id}/publish`, `POST /posts/{id}/unpublish` |
| Revisions | belong to post | `GET /posts/{id}/revisions`, `POST /posts/{id}/revisions/{revId}/restore` |
| Pages | static content, slug | `GET /pages/{slug}` (public) |
| Authors | users with author role | `GET /authors/{id}/posts` |
| Categories / tags | many-to-many with posts | CRUD on `/categories`, `/tags` |
| Media library | images, files | `POST /media`, `GET /media?type=` |
| Comments | belong to post | `GET /posts/{id}/comments`, `PATCH /comments/{id}/status` (moderation) |

Often forgotten: drafts and scheduled publishing (`publishAt`), slugs and redirects, SEO metadata, preview links for drafts, localization.

---

## Ticketing / events

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Events | venue, organizer, sessions | `GET /events?city=&from=&to=&category=` (public) |
| Venues / seating maps | have sections and seats | `GET /venues/{id}/seatmap` |
| Ticket types / tiers | belong to event, price, quota | `GET /events/{id}/ticket-types` |
| Seat holds | temporary reservation | `POST /events/{id}/holds`, `DELETE /holds/{id}` |
| Orders | hold to purchase | `POST /orders`, `POST /orders/{id}/cancel` |
| Tickets | belong to order, scannable | `GET /me/tickets`, `GET /tickets/{id}/qr`, `POST /tickets/{id}/transfer` |
| Check-ins | scan at gate | `POST /events/{id}/check-ins` (staff only) |
| Refunds | belong to order | `POST /orders/{id}/refunds` |

Often forgotten: hold expiry, per-user purchase limits, waitlists for sold-out tiers, event cancellation with bulk refund, rate limiting on high-demand on-sale.

---

## Test management / CI (for testing tools)

| Resource | Relationships | Endpoints beyond CRUD |
|---|---|---|
| Projects | own suites and runs | CRUD on `/projects` |
| Test cases | belong to project and suite | `GET /projects/{id}/test-cases?tag=&priority=` |
| Test suites | group test cases | `PUT /suites/{id}/test-cases` |
| Test runs | execute a suite on an environment | `POST /projects/{id}/runs`, `POST /runs/{id}/abort` |
| Results | one per case per run | `GET /runs/{id}/results`, `POST /runs/{id}/results` (bulk report from CI) |
| Artifacts | logs, screenshots, videos | `GET /runs/{id}/artifacts` |
| Defects | linked to failed results | `POST /results/{id}/defects` |

Often forgotten: flaky test markers, run comparison, CI tokens via `X-Api-Key`, webhooks on run completion. See `testmu_example.md` for this domain worked out in full.
