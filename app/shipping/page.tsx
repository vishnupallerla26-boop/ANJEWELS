import Link from "next/link";

export default function Shipping() {
  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Home
      </Link>
      <p className="eyebrow">DELIVERY INFORMATION</p>
      <h1>Shipping policy</h1>
      <div className="adminTiles">
        <div>
          <b>Dispatch Timeline</b>
          <p>
            All prepaid orders are quality-checked, cushioned in protective boxes
            and dispatched within 24–48 business hours.
          </p>
        </div>
        <div>
          <b>Delivery Across India</b>
          <p>
            Metro cities receive delivery in 3–5 business days; other Indian
            PIN codes in 5–7 business days via trusted courier partners.
          </p>
        </div>
        <div>
          <b>Shipping Charges</b>
          <p>
            Complimentary shipping on orders of ₹1,999 and above. A flat ₹99
            delivery fee applies to orders below ₹1,999.
          </p>
        </div>
        <div>
          <b>Prepaid Only (No COD)</b>
          <p>
            Cash on delivery is disabled. All orders must be completed via UPI,
            cards or net banking prior to dispatch.
          </p>
        </div>
      </div>
    </main>
  );
}
