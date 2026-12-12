# Phase 5 database, backend and security verification

## Technology and active data

The app is written in TypeScript and TSX with HTML and CSS. The frontend uses React 19, React Router, Tailwind CSS 4 and Vite 8. The backend uses Node.js and Express 4. Mongoose 9 provides MongoDB access. In local mode, the app reads and writes a JSON file. The browser uses local storage for saved products.

The running Cloud preview reported HTTP 200 with `dbMode=local-store` and free launch enabled. Its database is `server/data/store.json` in the preview runtime. MongoDB is supported and was exercised separately with the database `marketplace_phase5` on a loopback-only test MongoDB 8.0.12 instance. The preview was inventoried read-only and was not restarted or updated as part of this audit.

The JSON preview snapshot contained 12 accounts, 17 listings, 25 categories and one enquiry. It had no quotation or KYC request records. All these recorded IDs also appeared in the checked-in starter snapshot, so the counts should not be treated as evidence of live customer activity. No duplicate IDs, case-insensitive duplicate emails, duplicate listing codes or duplicate category slugs were found in those collections. Required account and listing fields sampled were present. Seller and listing references checked were intact. All 25 existing categories lacked a creation date. No dates were fabricated and no existing records were deleted.

Wishlist data lives in the browser. Saving, retrieving and using a saved product was verified in-browser. There is no wishlist table in either database and no cross-device synchronisation.

## Confirmed fixes

- Demo sign-in is now explicitly opt-in. Unsupported roles no longer fall back to an unrelated account. New starter passwords are randomly generated, and the previous shared demo password is rejected even for existing starter accounts. Custom credentials continue to authenticate. Privately provision and verify the administrator before deploying this revision.
- Signed sessions now check the current user record. Suspended or missing accounts are rejected and role decisions use the current stored role.
- Registration validates field types, phone format and field lengths. It uses unique random IDs and maps MongoDB duplicate registration errors to HTTP 409.
- Product upload rejects invalid or mismatched declared image formats. Existing size limits and KYC private storage continue to apply.
- A failed configured MongoDB connection stops startup instead of switching to local JSON. An unreadable existing JSON database also stops startup without replacing the file.

## Actual checks

| Area | Result |
| --- | --- |
| Build and type checking | Passed. Existing Vite configuration and large-bundle warnings remain. |
| Buyer and seller workflow | Passed in Chromium on JSON and MongoDB. Seller registered, uploaded two photos, submitted a listing and Admin approved it. Buyers found the listing, used filters and sorting, saved it, sent enquiries and viewed a seller reply. |
| Listings and commercial requests | Approved listings were public, pending listings were private, and another buyer could not edit the seller's listing. Buying requirements, formal quotation request and seller quotation were verified. Ascending and descending price order were checked against rendered cards. |
| CMS | Draft and published data stayed separate. Publish permissions, banner edits, previews, media, scheduling, restore, and public SEO output passed on both stores. |
| Password and session | Both restored stores contained salted scrypt hashes matching test credentials. Authentication responses excluded hash and salt. Invalid login and token failed. Secure and HttpOnly cookie flags were present in production mode. An already-issued session failed after suspension. |
| Permissions and private documents | Anonymous Admin requests returned 401 and buyers received 403. KYC owner and Admin could download the isolated document. An unrelated buyer received 404 and a signed-out request received 401. |
| Finance and auction safety | Free-launch checkout, paid plan requests and new EMD registration returned 403. Specialist EMD administration returned 404. Public auction and catalogue discovery were retained. Live bidding, transfers and settlements were outside the audit. |
| Restart and recovery | Both application processes were restarted and reopened their original stores. Both test backups were restored to separate runtimes. New logins, approved listing, product media, company profile, seller reply, formal quote, private document, CMS announcement and CMS media survived all four checks. |
| Configuration failures | An unavailable configured MongoDB left the HTTP port closed. An invalid test JSON file stayed byte-for-byte intact after startup failed. |
| Credential review | A targeted scan of tracked files found no private key markers, credential-bearing MongoDB URIs or live Razorpay key patterns. This was a scoped scan, not a comprehensive secret audit of full Git history. |

## Recovery procedure exercised

For JSON, the stopped test runtime was backed up with `server/data/` and `uploads/`, which together included the CMS state, private KYC files and public photos. A new runtime was started with the copied paths.

For MongoDB, the isolated database daemon was stopped cleanly and its data directory copied. A second database daemon opened the restored data. The app was also restored with its filesystem data and photos because a database-only backup misses these files and legacy JSON data. Production backups should be private, coordinated, and tested before a restore is needed. Runtime secrets should be managed separately from the data backup and Git.

## Remaining technical issues

- The running hosted preview uses an earlier application build. Confirm a working privately provisioned administrator and a stable managed `JWT_SECRET` before rolling out this commit.
- The dependency audit found one high-severity finding in `xlsx`, with no automatic npm fix in the audited lock snapshot. Review the spreadsheet processing path and replacement before external release.
- Add an operational login throttling policy and evaluate server-side revocation on logout. The tested logout design clears the client cookie and token state; a copied bearer token is valid until expiry unless the account is disabled.
- Marketplace image checks use format signatures and Base64 validation. Full image decoding, production upload monitoring and broader file safety checks were outside this change.
- Test scheduled encrypted backups and recovery in the deployment environment. A successful isolated restore does not establish production backup scheduling or retention.
- Missing historical category dates, browser-only wishlists and production auction transaction regression remain open.

The pre-change Git checkpoint is `f5d2d0a`, tagged `phase-5-backend-baseline`. The verified Git bundle is `/workspace/work/phase-5-before.bundle`. The isolated data backups remain in a private workspace directory.
