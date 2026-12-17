import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Instagram, Sparkles } from "lucide-react";
import { categories } from "@/lib/products";
import { getCatalogProducts } from "@/lib/catalog";
import { listCoupons } from "@/lib/store";
import ProductCard from "./components/ProductCard";
import NewsletterForm from "./components/NewsletterForm";

export const dynamic = "force-dynamic";

const INSTAGRAM_GALLERY = [
  {
    src: "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=700&q=85",
    label: "Bridal Kundan Styling",
    href: "/category/bridal-jewellery",
  },
  {
    src: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=85",
    label: "Temple Heritage",
    href: "/category/temple-jewellery",
  },
  {
    src: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=700&q=85",
    label: "Wedding Chokers",
    href: "/category/necklace-sets",
  },
  {
    src: "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=700&q=85",
    label: "Pearl Jhumkas",
    href: "/category/earrings",
  },
  {
    src: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=700&q=85",
    label: "Antique Bangles",
    href: "/category/bangles",
  },
  {
    src: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=700&q=85",
    label: "One-Gram Gold Edit",
    href: "/category/one-gram-gold-jewellery",
  },
];

export default async function Home() {
  const [products, coupons] = await Promise.all([
    getCatalogProducts(),
    listCoupons(),
  ]);

  const activeCoupons = coupons.filter((c) => c.active).slice(0, 3);
  const newArrivals = products
    .filter((p) => p.tag === "NEW ARRIVAL")
    .concat(products.filter((p) => p.tag !== "NEW ARRIVAL"))
    .slice(0, 4);
  const bestSellers = products
    .filter((p) => p.tag === "BESTSELLER" || p.featured)
    .slice(0, 4);
  const trending = products
    .filter(
      (p) =>
        p.tag === "TRENDING" || p.tag === "BRIDAL PICK" || p.tag === "LIMITED STOCK"
    )
    .concat(products)
    .filter((p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx)
    .slice(0, 4);

  return (
    <main>
      <section className="hero">
        <div className="heroCopy">
          <div className="eyebrow">
            <Sparkles size={14} /> THE CELEBRATION EDITION
          </div>
          <h1>
            Every moment
            <br />
            <i>deserves</i> a little
            <br />
            more sparkle.
          </h1>
          <p>
            Imitation, one-gram gold and bridal jewellery crafted to honour
            Indian tradition and celebrate your story.
          </p>
          <Link className="button dark" href="/category/all">
            Discover the collection <ArrowUpRight size={17} />
          </Link>
          <div className="heroNote">
            <span>✳</span> Thoughtfully chosen. Beautifully you.
          </div>
        </div>
        <div className="heroImage">
          <div className="heroPhoto" />
          <div className="photoLabel">
            <small>THE BRIDAL COLLECTION</small>
            <b>Made for your forever.</b>
          </div>
          <div className="roundSeal">
            TIMELESS
            <br />
            BEAUTY
            <br />✳
          </div>
        </div>
      </section>

      <div className="trustStrip">
        <span>✧ IMITATION & 1G GOLD</span>
        <span>✧ PAN-INDIA DELIVERY</span>
        <span>✧ SECURE ONLINE CHECKOUT</span>
        <span>✧ PREPAID ORDERS ONLY</span>
      </div>

      <section className="section categories">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">FIND YOUR SIGNATURE</div>
            <h2>
              Shop by <i>category</i>
            </h2>
          </div>
          <Link href="/category/all" className="textLink">
            Explore all <ArrowRight size={16} />
          </Link>
        </div>
        <div className="categoryGrid">
          {categories.map((c, i) => (
            <Link
              href={"/category/" + c.toLowerCase().replaceAll(" ", "-")}
              className={"categoryTile cat" + (i % 6)}
              key={c}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              <b>{c}</b>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </section>

      <section className="section productSection">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">JUST LANDED</div>
            <h2>
              New <i>arrivals</i>
            </h2>
            <p className="muted">
              Fresh designs added for weddings, pujas and festive evenings.
            </p>
          </div>
          <Link href="/category/all" className="textLink">
            View all pieces <ArrowRight size={16} />
          </Link>
        </div>
        <div className="products">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">MOST LOVED</div>
            <h2>
              Best <i>sellers</i>
            </h2>
            <p className="muted">
              Signature favourites cherished by brides and celebration guests.
            </p>
          </div>
          <Link href="/category/all" className="textLink">
            Shop best sellers <ArrowRight size={16} />
          </Link>
        </div>
        <div className="products">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {activeCoupons.length > 0 && (
        <section className="offersSection">
          <div className="offersInner">
            <div>
              <div className="eyebrow">SPECIAL OFFERS & DISCOUNTS</div>
              <h2>
                Celebrate with <i>exclusive</i> savings.
              </h2>
              <p className="muted">
                Apply these codes in your shopping bag or at checkout. Enjoy
                complimentary shipping across India on orders above ₹1,999.
              </p>
            </div>
            <div className="couponCards">
              {activeCoupons.map((c) => (
                <div className="couponCard" key={c.id}>
                  <small>COUPON CODE</small>
                  <b>{c.code}</b>
                  <span>{c.description}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section productSection">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">CURATED FOR THE SEASON</div>
            <h2>
              Trending <i>collections</i>
            </h2>
            <p className="muted">
              Bridal chokers, one-gram gold harams and delicate jhumkas trending
              this season.
            </p>
          </div>
          <Link href="/category/bridal-jewellery" className="textLink">
            Explore bridal edit <ArrowRight size={16} />
          </Link>
        </div>
        <div className="products">
          {trending.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="editorial">
        <div className="editorialImage" />
        <div className="editorialCopy">
          <div className="eyebrow">THE ART OF OCCASION</div>
          <h2>
            Tradition, with
            <br />
            <i>a touch of you.</i>
          </h2>
          <p>
            From intimate celebrations to once-in-a-lifetime moments, find
            pieces that feel like they were made for your story.
          </p>
          <Link className="button outline" href="/category/bridal-jewellery">
            Explore bridal edit <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">A NOTE FROM OUR CUSTOMERS</div>
            <h2>
              Love, <i>shared.</i>
            </h2>
          </div>
        </div>
        <div className="reviews">
          <div>
            <div className="stars">★★★★★</div>
            <p>
              “The finish is beautiful and the packaging felt so special. I
              received so many compliments!”
            </p>
            <b>— Ananya R.</b>
            <small>Verified customer</small>
          </div>
          <div>
            <div className="stars">★★★★★</div>
            <p>
              “My bridal set looked even prettier in person. Elegant,
              traditional and exactly what I wanted.”
            </p>
            <b>— Sravya M.</b>
            <small>Verified customer</small>
          </div>
          <div>
            <div className="stars">★★★★★</div>
            <p>
              “Lovely designs and a smooth shopping experience. Will definitely
              order again.”
            </p>
            <b>— Priya K.</b>
            <small>Verified customer</small>
          </div>
        </div>
      </section>

      <section className="section productSection">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">
              <Instagram size={13} /> @ANJEWELS.INDIA
            </div>
            <h2>
              Styled by <i>you.</i>
            </h2>
            <p className="muted">
              Moments of sparkle shared across weddings, sangeets and festive
              mornings.
            </p>
          </div>
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            className="textLink"
          >
            Follow on Instagram <ArrowRight size={16} />
          </a>
        </div>
        <div className="instaGrid">
          {INSTAGRAM_GALLERY.map((item) => (
            <Link href={item.href} key={item.label} className="instaTile">
              <Image
                src={item.src}
                alt={item.label}
                fill
                sizes="(max-width:700px) 50vw, 16vw"
              />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="newsletter">
        <div className="eyebrow">A LITTLE SPARKLE IN YOUR INBOX</div>
        <h2>
          Stay in the <i>know.</i>
        </h2>
        <p>
          Be first to discover new drops, thoughtful edits and exclusive offers.
        </p>
        <NewsletterForm />
      </section>
    </main>
  );
}
