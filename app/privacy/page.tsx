import Link from "next/link";

export default function Privacy() {
  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Home
      </Link>
      <p className="eyebrow">YOUR DATA & TRUST</p>
      <h1>Privacy policy</h1>
      <p>
        ANJEWELS respects your privacy. We collect only the details needed to
        process your jewellery orders, provide tracking updates and support your
        shopping experience (such as your name, email, phone number and shipping
        address).
      </p>
      <div className="adminTiles">
        <div>
          <b>Payment Security</b>
          <p>
            Online payments are processed through encrypted payment gateways.
            ANJEWELS never stores your full card number, CVV or UPI PIN.
          </p>
        </div>
        <div>
          <b>Order & Communication Data</b>
          <p>
            Your phone number and email are used strictly for order confirmation,
            shipping updates and customer care, plus promotional emails only if
            you opt in.
          </p>
        </div>
      </div>
    </main>
  );
}
