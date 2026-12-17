# ANJEWELS — full-stack jewellery storefront

A premium Indian jewellery storefront built with Next.js 15, React 19 and Supabase. The current UI includes a responsive home page, product/category routes, search, customer magic-link sign-in, wishlist/cart entry points and an owner dashboard shell.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env.local` and fill in Supabase values.
3. Run `npm install` then `npm run dev`.
4. Open http://localhost:3000.

## Production services to configure
- **Supabase**: create a project, run `supabase/schema.sql`, enable email OTP, configure Storage bucket `product-images`, and add an admin user in `profiles` with role `admin`.
- **Razorpay**: create keys and implement the server-side order creation + signature verification routes before accepting payments. Never expose the secret key in browser code.
- **WhatsApp/email**: connect the official WhatsApp Business Cloud API or an approved provider, and a transactional email service. Never use a personal WhatsApp automation workaround.
- **Shipping**: connect your courier provider and calculate shipping server-side.
- **Policies**: replace all policy placeholders with your actual business terms.

## Important implementation status
This is a runnable storefront foundation, not a live production shop yet. Product cards use editable sample data in `lib/products.ts`. Cart persistence, wishlist persistence, admin CRUD, order creation, Razorpay verification, stock reservation, coupon validation, shipment tracking and transactional notifications must be completed and tested against your Supabase project and payment provider before taking real orders. Do not mark orders paid based only on a browser redirect.

## Product data
Replace `lib/products.ts` sample records during initial preview. For production, migrate product records to Supabase `products` and use Supabase Storage for image uploads.

## Security checklist
- Enable RLS on all customer data tables.
- Keep service-role and Razorpay secret keys server-only.
- Verify payment signatures on the server.
- Enforce stock and price calculations on the server, not from browser input.
- Protect `/admin` with server-verified admin role checks.
- Add rate limits, bot protection, backups, monitoring and privacy/consent handling.
