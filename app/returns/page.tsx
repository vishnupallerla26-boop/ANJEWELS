import Link from "next/link";

export default function Returns() {
  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Home
      </Link>
      <p className="eyebrow">CARE & SUPPORT</p>
      <h1>Returns & exchanges</h1>
      <div className="adminTiles">
        <div>
          <b>7-Day Damaged / Wrong Item Exchange</b>
          <p>
            If your piece arrives damaged or differs from your order, contact us
            within 48 hours of delivery with a continuous parcel unboxing video
            for a free replacement or full refund.
          </p>
        </div>
        <div>
          <b>Hygiene & Condition Standards</b>
          <p>
            Returned jewellery must be unworn, unused, with original tags and
            keepsake box intact.
          </p>
        </div>
        <div>
          <b>Refund Processing</b>
          <p>
            Approved refunds are credited back to your original online payment
            method (UPI / Card / Net Banking) within 5–7 business days.
          </p>
        </div>
        <div>
          <b>Jewellery Care Tip</b>
          <p>
            Store imitation and one-gram gold pieces in airtight zip pouches away
            from water, perfume and hairspray to preserve shine.
          </p>
        </div>
      </div>
    </main>
  );
}
