# Mopsy Booking App — Product Requirements Document

> Reconstructed from code by the code-to-prd skill (codalio-blueprint, commit 94c8837) on 2026-12-28, from app commit 2c06534. It wasn't written from a described idea. Review and edit before treating this as final.
>
> Updated the same day with the product owner's confirmed rules (R1 to R7) and the fixes that follow them. Code references point to the fixed version.

**How to read this**

- Criteria marked **R1** to **R7** are confirmed requirements. The other criteria describe what the code does **today**, which may not be what you intended.
- **Inferred** marks a conclusion the code suggests but can't prove.

## 1. Summary

*Reconstructed from code on 2026-12-28.*

Mopsy is a web app for booking home cleanings. A customer logs in, sees a price as they fill in the form, books a clean, and can later view it, see its invoice or cancel it. The business owner can see a list of customers with their addresses and door codes.

**Problem (inferred):** a small cleaning business needs one place to take bookings and hold the details a cleaner needs to get into each home: address, door code and notes.

**Stage:** not live. The app describes itself as a demo, its people and addresses are made up, and all data is lost when it restarts.

## 2. Target User

All inferred from the roles, screens and wording in the code.

- **Home-cleaning customers** who book for their own home and may not be there when the cleaner arrives. The form asks for a door code.
- **Repeat customers**, who can have a loyalty discount.
- **The owner of a single cleaning business**, who has an extra Customers page. The app has no concept of several businesses.
- **Cleaners are mentioned but aren't users.** Bookings have a "Note for the cleaner," but there is no cleaner login.

## 3. User Stories

### Confirmed rules

Set by the product owner on 2026-12-28. These are requirements. Where the code disagrees, the code is wrong. Each rule has tests in `test/app.test.js`, which run with `npm test`.

- **R1.** A customer can only see and cancel their own bookings.
- **R2.** Nobody can change their own role.
- **R3.** Only the owner can see the customer list.
- **R4.** The booking and the invoice always show the same price, with the discount.
- **R5.** Every booking has its own number, and a number is never reused.
- **R6.** Rooms must be between 1 and 20. A date and an address are required.
- **R7.** The owner can open any booking.

### Story 1: Log in

As a customer or owner, I want to log in with my email and password so that I can reach my bookings.

- When the email and password are correct, the person goes to their bookings page. (`server/server.js:15-21`, `public/app.js:60-62`)
- When either is wrong, they see "Wrong email or password" and stay on the login page. (`server/server.js:18`, `public/app.js:63`)
- When someone who isn't logged in opens any page, they see the login form. (`public/app.js:144`)
- When they come back later in the same browser, they are still logged in, unless the app restarted without `APP_SECRET` set. (`public/app.js:29, 61`, `server/auth.js:5`)

### Story 2: See my bookings

As a customer, I want a list of my bookings so that I know what I have scheduled.

- When a customer opens the home page, they see the number and date of each of their bookings, in number order. (`server/server.js:35-37`, `public/app.js:69-77`)
- **R1:** when other customers have bookings, those don't appear in this list. (`server/server.js:35-37`)
- When they choose "See details," that booking opens. (`public/app.js:75`)

### Story 3: See one booking

As a customer, I want to open a booking so that I can check its details and price.

- When a booking opens, it shows the customer's name, date, address, door code, note and price. (`server/server.js:43-49`, `public/app.js:79-96`)
- **R1:** when a customer opens someone else's booking number, or one that doesn't exist, they see "Booking not found" and none of its details. (`server/server.js:45-46`)
- **R7:** when the owner opens any booking's address, they see it. No page links there yet. (`server/server.js:45`)

### Story 4: Book a clean

As a customer, I want to see a price and book a clean so that I can arrange it without contacting the business.

- When the customer changes the rooms or deep clean option, the price updates straight away. (`public/app.js:117-121`)
- When the price is worked out, it is $60 plus $25 per room. A deep clean multiplies that by 1.4. (`public/price.js:3-8`)
- When they choose "Book it," the booking is saved to their account and its page opens. (`server/server.js:51-58`, `public/app.js:122-127`)
- **R5:** when a booking is saved, it gets a new number, even if earlier bookings were cancelled. (`server/db.js:22`)
- **R6:** when rooms isn't a whole number from 1 to 20, or the date or address is missing, the booking isn't saved and the customer is told why. (`server/booking.js:10-12`, `public/app.js:128`)
- When the door code or note is left blank, the booking is still saved. (`server/booking.js:16`)

### Story 5: Get my loyalty discount

As a loyalty customer, I want my discount applied so that I pay the lower price.

- **R4:** when a loyalty customer gets a quote, opens a booking or opens its invoice, the price is 10% lower on all three. (`public/price.js:6`, `server/server.js:40, 48, 71`, `public/app.js:118`)
- When a customer doesn't have loyalty status, no discount applies. (`public/price.js:6`)
- When a customer tries to give themselves the discount, it is refused. (`server/server.js:26-29`)

### Story 6: See my invoice

As a customer, I want an invoice for a booking so that I know what I owe.

- When a customer opens an invoice, it shows the booking number, date, rooms and total due. (`server/server.js:67-72`, `public/app.js:98-103`)
- **R4:** when a customer compares a booking with its invoice, the price is the same. (`server/server.js:40, 48, 71`)
- **R1:** when the booking belongs to someone else or doesn't exist, the page shows "Invoice not found." (`server/server.js:68-70`)

### Story 7: Cancel a booking

As a customer, I want to cancel a booking so that nobody comes when I don't need them.

- When a customer cancels their booking, it is deleted straight away, with no "are you sure" step. (`server/server.js:60-65`, `public/app.js:83-86`)
- **R1:** when they try to cancel someone else's booking, it is refused and that booking stays. (`server/server.js:61-63`)
- When a cancellation fails, they see "Your booking was not cancelled" and the reason. (`public/app.js:87`)

### Story 8: See all customers

As the owner, I want a list of customers and how to get into their homes so that I can run the cleanings.

- When the owner is logged in, a Customers link appears. Customers don't see it. (`public/app.js:147`)
- When the owner opens the page, each booking is a row with name, email, address and door code. (`server/server.js:75-81`, `public/app.js:133-141`)
- **R3:** when a customer goes to the page directly, they see "Only the owner can see this page" and no customer details. (`server/server.js:76`)
- **R2:** when a customer tries to make themselves the owner, it is refused and their role stays the same. (`server/server.js:26-29`)
- When a customer has no bookings, they aren't on the list. (`server/server.js:79`)

## 4. MVP Scope (Now / Next / Later)

**Now** (built today)

- Log in (story 1)
- List and view bookings (stories 2 and 3)
- Book with a live price (story 4)
- Loyalty discount (story 5)
- Invoice (story 6)
- Cancel (story 7)
- Owner's customer list (story 8)

**Built, but unfinished**

- **Edit my profile.** The server can change a name or email, and nothing else (`server/server.js:25-33`), but no page uses it.
- **Permanent storage.** Data is kept in memory only (`server/db.js:4`).
- **Accounts.** The only accounts are four built-in demo ones (`server/db.js:29-32`). Nobody can sign up. The demo logins stay for now by the product owner's choice, and must go before launch because the owner's password is in the code.

**Next and Later:** the code can't show what you plan. These stay empty until you answer the open questions.

## 5. Non-requirements (what this product will not do)

Not yet confirmed: see Open Questions.

## 6. Data & Architecture Overview (lite)

> Lite pass, not a full architecture evaluation. Read directly from the code.

**Core entities**

- **User:** name, email, password (stored hashed), role (`customer` or `owner`) and loyalty status. (`server/db.js:17-20`)
- **Booking:** number, customer, date, address, door code, note, rooms and deep clean. (`server/db.js:21-25`)

**Relationships**

A User has many Bookings, and a Booking belongs to one User. The database doesn't enforce that link. Price and invoice aren't stored: each is worked out when viewed, so changing your prices would also change past invoices.

**How it's built**

- One Node and Express server handles both the data and the pages. (`server/server.js`)
- The database is SQLite, held in memory. (`server/db.js:4`)
- The pages are plain JavaScript with no framework. (`public/app.js`)
- There are no connections to other services: no payments, email, text messages or maps.

**Key technical risks and decisions**

- **Access control:** each server route does its own check. Any new route needs its own check and a test.
- **Storage:** bookings must survive a restart before launch. Until then, a restart wipes all bookings and numbering starts again, so R5 holds only while the app is running.
- **One price rule:** the price is now worked out in one file, `public/price.js`. Keep it that way.
- **Door codes:** decide who can see them and how long to keep them before adding cleaners.

## 7. Go-to-Market (lite)

> Lite pass, not a full GTM plan. The code says almost nothing about this, so only the first line is inferred.

- **Positioning (inferred):** Mopsy helps home-cleaning customers book and manage a clean by giving them a price and a booking in one form.
- **Early adopter:** unknown. See Open Questions.
- **Channel and proof point:** unknown. See Open Questions.

## 8. Open Questions

**Answer these first, because they change what gets built**

1. Is this for one cleaning business, or a product you'd sell to many?
2. How should customers get an account: sign up themselves, or be added by the owner?
3. Will cleaners log in? If so, which bookings and door codes should they see, and when?
4. How do customers pay? Invoices say "Total due," but there's no way to pay or mark one as paid.

**The owner's job**

5. Should the owner see dates and notes? The Customers page shows neither, so the owner can't tell from it when a clean is due.
6. *Partly answered on 2026-12-28: the owner can open any booking (R7).* Should the owner also be able to change or cancel one? Today there's no link to a booking, and the server refuses to let the owner cancel it or see its invoice.
7. Should customers with no bookings appear in the list?
8. Who gives a customer loyalty status, and what earns it? There's no screen for it.

**Booking rules**

9. *Answered on 2026-12-28: see R6.*
10. Can people book past dates, or several cleans on one day? Both are allowed today.
11. Do bookings need a time and a limit per day? Only a date is stored.
12. Can a customer change a booking, or only cancel and rebook?
13. Is there a cancellation deadline or fee? Should cancelled bookings be kept in a history?
14. Are $60, $25 per room, 1.4 for a deep clean and 10% for loyalty your real prices? What about tax?
15. Should a past invoice stay the same after prices change?

**Unanswered edge cases**

16. What should a customer with no bookings see? Today it's a heading with nothing under it.
17. *Resolved: the customer now sees why the booking failed.*
18. Should email capitals matter at login? Today `Dana@Example.com` is refused for `dana@example.com`.
19. How long should someone stay logged in? There's no log-out, and logins never expire.
20. How long should door codes and notes be kept after a clean?

**Possible non-requirements: is each one out of scope?**

21. No password reset exists. Is that out of scope for launch?
22. No emails, texts or reminders exist. Out of scope?
23. No repeat bookings exist. Out of scope?
24. Only one language and dollar prices exist. Out of scope to add more?
25. No mobile app exists, only the website. Out of scope?

**Reaching customers**

26. Who are the first customers, and how will they hear about Mopsy?
27. What result would show it's working, such as bookings in the first month?

## 9. Appendix: Assumptions

None of these is confirmed.

- Mopsy serves a single cleaning business with one owner.
- Customers book for their own home, not for someone else's.
- Prices are in dollars, but the code doesn't say which country's.
- Loyalty is a yes or no status, not points.
- Rooms means whole rooms, and the date must be a real calendar date. Past dates are still allowed: see question 10.
- "Nobody can change their own role" also covers the loyalty discount and account number.
- The demo label in the footer will go before launch.
