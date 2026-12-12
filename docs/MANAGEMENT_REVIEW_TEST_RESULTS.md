# Management review verification

Tested on 12 December 2026 against the production frontend build and an isolated local MongoDB instance. No live backend, Atlas connection or public management-review account was used in these results.

| Check | Result |
| --- | --- |
| TypeScript and Vite build | Passed |
| Database health | `dbMode: mongodb`, free marketplace enabled |
| Authentication | Buyer, Seller and Buyer + Seller registration; normal Admin sign-in |
| Password change | Current password required, old password rejected, two pre-existing sessions invalidated, new password accepted |
| Marketplace | Seller image upload and listing submission, Admin approval and rejection, Buyer search and wishlist, enquiry and Seller reply |
| Administration and listing edits | Admin user list and category creation passed; Buyer blocked from staff endpoints; Seller edit and soft deletion passed; non-owner deletion blocked |
| RFQ and CMS | Buyer RFQ visible to Seller; CMS access rejected for guests and Buyers; Admin draft published to the public API |
| Persistence | A fresh app process retrieved the profile, approved and rejected listings, image, Seller reply and published announcement |
| Paid workflows | Payment creation and EMD registration rejected in free mode |

The live release still requires approved hosting, a separate Atlas database, HTTPS origin and privately delivered credentials. Run the full browser and API acceptance checks on the live address before sharing it. The password screen supports signed-in changes. Email-based recovery is not configured.
