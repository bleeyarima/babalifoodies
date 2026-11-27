[README.md](https://github.com/user-attachments/files/35524139/README.md)
# Babali Foodies by Almat

GitHub-ready Next.js application foundation for Babali Foodies by Almat, using Supabase for authentication and data, Paystack for Nigerian payments, GitHub for source control, and Vercel for hosting.

## Brand and operating rules

- The official uploaded logo is included at `public/images/babali-official-logo.png` without redesign.
- The visual palette is based on the logo's burgundy and gold.
- Official company details and contact information are in `lib/site.ts`.
- The public menu only reads products where `is_published = true` and `halal_status = 'approved'`.
- No menu prices or dishes are seeded as live products. The menu starts in a curation state until management approves recipes, ingredients, halal sourcing, prices, images and availability.
- New products created in `/admin` are drafts. The admin workflow requires an ingredient list, a supplier/evidence reference and an explicit halal-review attestation before approval; this internal record is not independent halal certification.
- The public reservation form creates a pending request. It does not promise table availability or automatically confirm bookings.
- Temporary stock photography is used as layout placeholder imagery. Replace it with company-approved photographs and check every visible food image for halal suitability before production.

## What is included in this first build

- Premium responsive public website and company pages.
- Original logo integration and burgundy/gold visual system.
- Nigerian cuisine menu taxonomy and halal publishing gate.
- Restaurant/menu page connected to approved Supabase products.
- Cart persisted in the browser and checkout UI.
- Paystack server-side transaction initialization, verification and signed webhook handler.
- Delivery-zone fee lookup; delivery is unavailable until approved zones are configured.
- Dining reservation request form and Supabase storage.
- Contact/enquiry form and Supabase storage.
- Supabase cookie-based authentication, signup/signin and email-confirmation callback.
- Customer account page with own-order history for authenticated orders.
- Basic owner/admin dashboard for products, order overview, reservation requests and enquiries.
- Product draft creation, internal halal-review attestation and publication gate.
- Supabase schema with Row Level Security and foundational tables for future meal plans, corporate/catering, quotations, academy, studio rentals, consulting, partnerships and editorial content.
- GitHub Actions workflow for type-check and production build.

This is the first working release, not the complete final hospitality ecosystem. Full Academy LMS operations, studio booking management, subscription billing, catering quotation/contract management, finance reporting, inventory, advanced CRM, upload management and departmental staff permissions remain subsequent implementation phases.

## Requirements

- Node.js 20.9 or newer (Node.js 22 LTS recommended).
- npm and Git.
- A new Supabase project.
- A Paystack merchant account for online payments (start with test credentials).
- GitHub and Vercel accounts.

## Run locally on Windows 11

1. Install Node.js 22 LTS and Git for Windows.
2. Extract this project and open PowerShell in the `babali-foodies` folder.
3. Run `Copy-Item .env.example .env.local`.
4. Edit `.env.local` with your Supabase project URL and publishable key.
5. Run `npm install`.
6. Run `npm run dev` and open `http://localhost:3000`.

You can also run `./setup-windows.ps1` from PowerShell to create `.env.local` and install dependencies.

Without Supabase environment variables, the public marketing pages render, but account, menu data, checkout, enquiry capture and admin functions are inactive.

## Supabase setup

1. Create a new Supabase project. Do not reuse another production project without a separate backup and migration plan.
2. Open Project Settings → API / Connect and copy the Project URL and Publishable key into `.env.local`.
3. Copy a server-only Supabase Secret key into `SUPABASE_SECRET_KEY`. Never use it in a `NEXT_PUBLIC_` variable or client-side code. If your project only exposes a legacy `service_role` key, it can be used as the server-only value; protect it as a secret.
4. Open the Supabase SQL Editor and run `supabase/schema.sql` once on the new project.
5. In Authentication settings, configure the local site URL and allowed redirect URLs for local, Vercel preview and production domains.
6. Register your owner account at `/login`, and complete email confirmation.
7. In SQL Editor, promote that exact account to owner using the SQL example at the bottom of `supabase/schema.sql`. Keep the owner login private.
8. Sign in and open `/admin`.
9. Add menu products as drafts. Enter ingredients and a supplier/evidence reference. A responsible manager must review evidence before recording the internal halal review and publishing the item.

### Supabase security notes

- `SUPABASE_SECRET_KEY` is server-only and bypasses Row Level Security. Do not expose it to the browser or commit it to GitHub.
- The `profiles.role` column is not client-updatable. Promote the initial owner through the Supabase SQL Editor.
- The schema enables RLS on the exposed business tables. Review and test policies on a fresh development project before production.
- Configure email confirmation, password policy and allowed redirect URLs before accepting customers.
- Run the SQL schema once. For future schema changes, use versioned migrations rather than repeatedly re-running the full file.

## Paystack setup

1. Create or use the company's Paystack merchant account.
2. Start with a Paystack test secret key and set `PAYSTACK_SECRET_KEY` in `.env.local` and Vercel environment variables.
3. Set `NEXT_PUBLIC_SITE_URL` to `http://localhost:3000` locally and the deployed domain in Vercel.
4. Configure the Paystack webhook URL as `https://YOUR_DOMAIN/api/paystack/webhook`.
5. Test successful, failed, repeated, incorrect-amount and incorrect-currency transactions before live activation.
6. Switch to live credentials only after the owner and finance team approve production payments.

The checkout route calculates prices from published, halal-approved Supabase products; it does not trust client-submitted prices. Payment verification and webhooks compare the reference, amount and currency before an order is marked paid. If no Paystack key is configured, the application records a pending order request and does not claim that payment has been made.

### Delivery zones

Delivery stays disabled until management configures valid zones and fees. The following is only an example; replace it with approved company data:

```sql
insert into public.delivery_zones (zone_name, fee_kobo, is_active)
values ('Wuse II', 150000, true);
```

Amounts are stored in kobo. `150000` represents ₦1,500 and is not a Babali-approved delivery price.

## GitHub setup (Windows PowerShell)

1. Create a new empty GitHub repository named `babali-foodies-by-almat`.
2. From the extracted project folder, run:

```powershell
git init
git add .
git commit -m "Initial Babali Foodies website"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/babali-foodies-by-almat.git
git push -u origin main
```

3. `.gitignore` excludes `.env` files. Confirm `.env.local` is not in the commit. Never commit API keys, Supabase secrets, Paystack secrets or customer data.

## Vercel deployment

1. Sign in to Vercel and select Add New → Project.
2. Import the `babali-foodies-by-almat` GitHub repository.
3. Let Vercel detect Next.js.
4. Add these environment variables to Preview and Production:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `PAYSTACK_SECRET_KEY` (test key first)
   - `NEXT_PUBLIC_SITE_URL`
5. Deploy.
6. Add the Vercel URL to Supabase Auth's allowed redirect URLs.
7. Configure the Paystack webhook using the deployed domain.
8. In Vercel Function Region settings, choose a region close to the Supabase project's database region.
9. Test all customer and admin workflows on a Preview deployment before connecting the official domain.

Vercel's Git integration can create preview deployments for branches and pull requests and production deployments from the configured production branch.

## Environment variables

See `.env.example`. Never paste production secrets into GitHub, a browser, screenshots or chat messages.

## Company information still required before production

- Approved menu, recipes, prices, photographs, portion sizes and allergen data.
- Halal supplier approval records and the company's documented review procedure.
- Delivery zones, fees and service coverage.
- Restaurant opening hours, seating capacity and table inventory.
- Catering packages, quotation rules and contract terms.
- Academy course names, instructors, schedules, prices and certificate rules.
- Kitchen studio facilities, equipment, capacity, pricing and availability.
- Privacy policy, terms, refund/cancellation rules and data retention policy.
- Email, SMS and WhatsApp provider configuration.
- Company-approved photography to replace temporary stock placeholders.
- Production merchant credentials and webhook configuration.

## Verification status

- 53 TypeScript/TSX files passed a TypeScript syntax transpilation check in the build workspace.
- JSON configuration files were parsed successfully.
- A full `npm install`, TypeScript project type-check and Next.js production build were not completed in this workspace because package-registry access timed out. Run the commands below after extracting the project on a network-connected computer. Resolve any dependency/type errors before deployment.

## Useful commands

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```
