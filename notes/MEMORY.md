# MEMORY.md

- The app is a Mutant Labs storefront focused on lab accessories and bench essentials, with a red, black, and white visual palette.
- The user wants typography to feel aligned with the Mutant Labs brand and logo.
- The project uses Astro pages and layouts, with a TSX catalog component.
- The catalog search in `src/components/LabCatalog.tsx` is typo-tolerant and provides feedback for empty results or unavailable products; unavailable stock is reflected across product cards. Catalog load failures are surfaced to shoppers.
- Best Sellers ranks products by packs purchased in payment-verified orders. Purchases across a product’s pack options count toward that product; units sold are not manually tracked.
- In `src/components/OwnerInventory.tsx`, the owner can add buying options to products. The editor suggests a pack size and generates a name, allowing the owner to keep defaults and enter a price. Extra packs can be removed with confirmation; this leaves stock and existing orders intact. Stock updates also save gallery details; the Management Desk permission issue blocking those updates was fixed. Product editing remains restricted to the owner and approved admins.
- Checkout requires payment proof.
- Cart shipping in `src/components/CartShipping.tsx` uses cart data and listens for shipping changes to include shipping fees in the total.
- The owner order desk in `src/components/OwnerOrders.tsx` includes inventory navigation and payment feedback. Its Admin access area logs the latest 100 successful Management Desk entries with account and time; removing an admin does not erase their prior entries.
- The signed-in access logging and admin-removal flow still needs an owner-side check in preview before publishing.
- Automated customer order emails are not set up. Enabling them requires connecting Resend and verifying a sender; proposed updates include order submission and subsequent handling statuses.