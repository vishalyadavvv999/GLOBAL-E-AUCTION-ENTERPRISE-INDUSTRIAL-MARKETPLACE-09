# Competitor feature verification

The seven public homepages responded with HTTP 200. Reference observations are limited to publicly available pages. Marketplace tests used Chromium and a separate local database on port 3178 with disposable accounts and records. The hosted preview and its data were outside this test run.

| Reference website | Recommended feature | Current implementation status | Actual test result | Remaining improvements |
| --- | --- | --- | --- | --- |
| [CII Marketplace](https://www.ciimarketplace.in/) | Industrial categories and public pathways to requirements | Implemented for category discovery and role-based RFQ | Category and CNC subcategory filtered the catalogue. A buyer submitted an RFQ and a seller found it under a category added by Admin. | Specialist category terminology can be made easier to scan. |
| [TradeWheel](https://www.tradewheel.com/) | Supplier directory and RFQ | Implemented for verified suppliers, buying requirements and listing-specific formal quotes. Partial for international discovery. | Directory search opened a verified company profile. A buyer submitted a formal quote and a seller could view it. | Add searchable country and export capabilities when verified fields exist. |
| [Global Trade Plaza](https://globaltradeplaza.com/) | Import/export discovery and supplier profiles | Profiles and direct enquiries implemented. Structured cross-border discovery missing. | Verified company profiles rendered. Buyers submitted enquiries and a seller replied. | Country filters, export terms and international routing require data and approval. |
| [Moglix](https://www.moglix.com/) | Searchable industrial catalogue, specifications and comparison | Catalogue, search, filters, product detail and comparison implemented. Financial checkout intentionally disabled. | Keyboard suggestion opened a product, similar products rendered, filters changed results, displayed prices sorted correctly both ways, and Compare and Clear All worked. | Larger inventories may need server-side search and pagination. |
| [Udaan](https://udaan.com/) | Easy buyer onboarding and procurement | Registration, login and seller listing management implemented. Credit and paid procurement are outside scope. | A buyer registered on mobile and logged in in a fresh session. A seller registered, uploaded a photo, submitted a listing for approval, edited and removed it. | Test onboarding with first-time users. |
| [Dial4Trade](https://www.dial4trade.com/) | Product and supplier discovery with buyer enquiries | Implemented for public browsing, enquiries and role-based responses. | Guest and registered buyer enquiries reached the seller. The registered buyer received the seller reply. Phone, email and WhatsApp link targets were valid. | Browser tests checked link destinations. No external call, message or email was sent. |
| [Quikr](https://www.quikr.com/) | Local and used stock discovery, wishlist and quick ad posting | Implemented for city and condition filters, posting and browser-local wishlist. Partial for cross-device continuity. | City and used-condition filters changed results. Save, reload and remove worked. A seller submitted a photographed listing and Admin approved it. | Account-synced wishlists are missing. |

## Confirmed fixes

- Buying requirements validate against the current database category list. An Admin-created category keeps its identity in the buyer record and seller feed. Unknown categories return a validation error.
- Fresh browser storage starts with empty wishlists and auction registrations. Existing browser-saved entries remain available.
- Report Ad fields have programmatic labels. Browser checks covered cancellation and submission to the moderation queue.

## Coverage and limits

- Browser checks executed buyer and seller registration and sign-in, supplier discovery, listing approval and lifecycle, enquiries, quotations and buying requirements. Additional controls checked include carousel arrows, indicators, pause and play, clipboard sharing, comparison and the report form.
- Admin regression checked the four-group navigation, workspaces, verification, reporting, export, recovery and restricted areas. Free-launch tests blocked checkout, paid plan requests and new EMD registrations. Escrow remains outside the simplified Admin interface.
- Responsive coverage includes desktop, tablet and mobile, with 99 scripted route and viewport combinations and overflow detection. The narrower walkthrough also covered 390 px. Browser runs were automated. They do not constitute a moderated usability study or a test of every state of every visible control.
- Current known limits include browser-local saved products, country-based discovery, external contact delivery, MongoDB and live auction regression, and the earlier spreadsheet dependency audit finding. No payment, EMD transfer, or auction settlement was attempted.
- Captures from the isolated run include the mobile supplier directory, mobile filters, seller RFQ, desktop search, Admin desktop and mobile, and the listing report form.

The pre-change commit is `66f1c76`, tagged `competitor-verification-baseline`. The verified backup is `/workspace/work/competitor-verification-before.bundle`.
