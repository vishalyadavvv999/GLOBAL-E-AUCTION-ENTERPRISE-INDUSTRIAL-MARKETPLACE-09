# Marketplace comparison and restoration plan

The seven public homepages were retrieved successfully. The comparison covers publicly visible features and design, with signed-in services outside the scope of the review.

| Platform | Public features and design strengths | Usability limitation and business opportunity |
| --- | --- | --- |
| [CII Marketplace](https://www.ciimarketplace.in/) | Industrial and service categories, supplier attribution, post and browse requirements. The requirements entry point is visible alongside category navigation. | The broad mix of products and services makes the catalogue dense. Keep buying requirements easy to find and group categories around industrial sourcing. |
| [TradeWheel](https://www.tradewheel.com/) | Buyer and supplier directories, categories and a Post RFQ action. Clear pathways serve both sides of the market. | Prominent directories and promoted content compete for attention. Give buyers one obvious entry point for posting requirements and sellers one for reviewing them. |
| [Global Trade Plaza](https://globaltradeplaza.com/) | Separate buyer and seller routes, supplier discovery, deep categories and buy requirements. Import and export is prominent in the public positioning. | The extensive taxonomy can slow first-time navigation. Show clear company information now and consider verified trade markets when actual records are available. |
| [Moglix](https://www.moglix.com/) | Industrial product catalogue, buying requirements and Supplier Central. Familiar product browsing helps repeat procurement. | Retail-style shopping can obscure the enquiry path for price-on-request industrial goods. Keep specifications and quantity visible and make enquiries the primary action. |
| [Udaan](https://udaan.com/) | Public landing page positions a B2B buying service for retailers. The messaging focuses on getting buyers into the service. | The public page offers limited open catalogue discovery. Keep industrial browsing available before registration and consider repeat sourcing after usage is measured. |
| [Dial4Trade](https://www.dial4trade.com/) | Product and supplier search, buyer directory and Post Buy Requirements. Detailed category links support supplier discovery. | Large category menus increase the number of choices. Keep a compact menu and put detailed filters under an expandable control. |
| [Quikr](https://www.quikr.com/) | Local classifieds, category browsing, used inventory and category-based ad posting. Familiar classified flows make entry quick. | Broad consumer services dilute industrial relevance. Retain short listing forms and city and condition filters, with industrial approval and verification. |

## What the repository already supports

- Public category and subcategory, city, price, condition, minimum quantity, verified seller and sorting controls. The filter panel was intentionally collapsed during simplification. Keep it expandable.
- Product images, specifications, related products, wishlists, recent listings, direct enquiries and listing-specific quotation requests. Verify these through the existing catalogue and listing pages.
- Public verified company profiles and a homepage showcase backed by the verified seller API. Default homepage configuration hid the showcase. Restore the default and add direct access to the same inventory without overriding saved website content.
- The Buyer Portal retained the requirement form and records and the Seller Portal retained the buyer requirements view. The simplified sidebars dropped both entry points. Restore the links and retain the compact dashboard.
- The older header had search suggestions, category discovery and regional display controls. Restore the useful discovery paths in the compact header. Regional controls should describe the display function accurately. The current catalogue has Indian location fields and INR prices.

## Implementation order

1. Save the current Git revision and verify a complete backup bundle.
2. Reconnect buyer requirements, seller requirement discovery and supplier profiles. Restore the search suggestions and category links in the compact navigation.
3. Verify filters, saving, listing submission and approval, enquiries, requirements and supplier discovery with an isolated database. Check representative viewport sizes and retain the four Admin groups.
4. Defer country-of-origin filters, multilingual catalogue content, international enquiry routing, cross-border logistics and currency conversion until supported by real data and approved workflows. Keep financial modules disabled.

## Implemented

- The compact public header now offers keyboard search suggestions and an Explore menu. Explore links to the category directory, the searchable verified supplier directory and buying requirements for signed-in buyers.
- The default home content includes verified suppliers. Administrators retain control over published CMS section choices.
- The marketplace keeps its expandable filters and adds an in-stock checkbox based on recorded quantity. Existing catalogue filters and RFQ form fields have accessible labels.
- Buyer and Seller Portal navigation again exposes buying requirements and formal quotes. Seller accounts can browse and filter published requirements. Buyer and combined accounts can publish requirements. Anonymous visitors cannot read the requirement feed.
- The existing four-section Admin navigation is preserved. Free-launch mode blocks checkout, payment verification and submission, plan requests and new EMD registrations. Official auction browsing remains available.
- The verified supplier directory uses the existing supplier API and company pages. The current catalogue and supplier records support domestic discovery. Structured international market fields, currency conversion and cross-border workflows require approval and data support.

## Verification

- Type checking and production build passed. Vite still reports its pre-existing configuration and large-bundle warnings.
- Isolated Chromium tests passed seller registration, product photo upload, pending-listing access restriction, administrator approval, public search, buyer wishlist, guest and signed-in enquiries, seller reply, listing edits and listing removal.
- Search suggestions worked with the keyboard. Category, CNC subcategory, city, condition, price, minimum quantity, in-stock and sorting controls were exercised. The searchable supplier directory opened a verified company profile.
- A buyer submitted a listing-specific formal quote request and a separate buying requirement. A seller received the quote and found the requirement. Guests could not access the feed and accounts with the wrong role could not create a requirement.
- Eight public routes were checked for horizontal overflow at 320, 390, 768 and 1440 px. The homepage header and primary actions passed the scoped accessibility scan. Hindi preference was retained across reloads.
- The Admin regression covered navigation, buyer and seller workspaces, company verification, reporting, export, recycling and disabled specialist routes. Direct checkout, plan and EMD registration attempts were blocked in free-launch mode.
- The private preview served the updated application locally. An unauthenticated request to the owner-only URL received HTTP 401. The existing preview store matched its backup after the server restarted.
- Full auction transaction regression, MongoDB integration for this revision, the earlier dependency audit finding and production account setup remain outside this verification.

The pre-change revision is `b36eae1`, tagged `marketplace-restoration-baseline`. The Git bundle `/workspace/work/marketplace-restoration-before.bundle` was verified as complete. The separate preview data copy contains private records and stays in the workspace.
