import Link from "next/link";

export default function About() {
  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Home
      </Link>
      <p className="eyebrow">OUR STORY</p>
      <h1>Jewellery that celebrates every chapter.</h1>
      <p>
        At ANJEWELS, we bring together the richness of Indian bridal heritage and
        modern everyday elegance through thoughtfully curated imitation,
        one-gram gold and bridal jewellery. Every piece is inspected for finish,
        comfort and lasting lustre so you can celebrate weddings, festivals and
        milestones with confidence.
      </p>
      <div className="adminTiles">
        <div>
          <b>Handpicked Craftsmanship</b>
          <p>
            From temple nakshi and kundan chokers to lightweight daily jhumkas,
            our collections blend authentic Indian artistry with comfortable
            wearability.
          </p>
        </div>
        <div>
          <b>Pan-India Express Delivery</b>
          <p>
            Each order is packed in protective keepsake boxes and dispatched
            across India with live tracking updates.
          </p>
        </div>
      </div>
      <Link href="/category/all" className="button dark">
        Explore the collection
      </Link>
    </main>
  );
}
