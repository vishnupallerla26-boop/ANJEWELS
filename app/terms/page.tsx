import Link from "next/link";

export default function Terms() {
  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Home
      </Link>
      <p className="eyebrow">STORE TERMS</p>
      <h1>Terms & conditions</h1>
      <div className="adminTiles">
        <div>
          <b>Pricing & Currency</b>
          <p>
            All prices displayed on ANJEWELS are in Indian Rupees (INR). Discounts
            and coupon codes apply as per active promotional terms at checkout.
          </p>
        </div>
        <div>
          <b>Product Finish & Photography</b>
          <p>
            Our collections include handcrafted imitation, kundan and one-gram
            gold-plated jewellery. Slight variations in stone tone or lighting
            appearance are natural characteristics of artisanal pieces.
          </p>
        </div>
        <div>
          <b>Payment & Order Acceptance</b>
          <p>
            Orders are confirmed only upon verified online payment. Cash on
            delivery is not offered.
          </p>
        </div>
        <div>
          <b>Intellectual Property</b>
          <p>
            All ANJEWELS branding, catalog descriptions and design layouts are
            the property of ANJEWELS.
          </p>
        </div>
      </div>
    </main>
  );
}
