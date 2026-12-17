import Link from "next/link";

export default function FAQ() {
  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Home
      </Link>
      <p className="eyebrow">HELP CENTER</p>
      <h1>Frequently asked questions</h1>
      <div className="adminTiles">
        <div>
          <b>How do I place an order?</b>
          <p>
            Choose your jewellery piece, select quantity, add it to your
            shopping bag and complete checkout via UPI, Card or Net Banking.
          </p>
        </div>
        <div>
          <b>Do you accept Cash on Delivery (COD)?</b>
          <p>
            No. Cash on delivery is disabled across the store. Prepaid online
            payment is required for all orders.
          </p>
        </div>
        <div>
          <b>How can I track my order?</b>
          <p>
            Visit the{" "}
            <Link href="/orders" className="authTextBtn">
              Track Order
            </Link>{" "}
            page and enter your order number (e.g. ANJ-1001) to view live
            status and courier tracking details.
          </p>
        </div>
        <div>
          <b>How should I care for one-gram gold & imitation jewellery?</b>
          <p>
            Wear your jewellery after applying perfume or skincare, wipe gently
            with a soft dry cloth after use and store in a closed pouch.
          </p>
        </div>
        <div>
          <b>Can I apply discount coupons?</b>
          <p>
            Yes! Apply codes like <b>WELCOME10</b>, <b>BRIDAL15</b> or{" "}
            <b>FESTIVE500</b> in your shopping bag or on the checkout page.
          </p>
        </div>
        <div>
          <b>How do I reach customer support?</b>
          <p>
            Use the WhatsApp chat button at the bottom-right corner or visit our{" "}
            <Link href="/contact" className="authTextBtn">
              Contact page
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
