import Link from "next/link";

export default function NotFound() {
  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← ANJEWELS
      </Link>
      <p className="eyebrow">404</p>
      <h1>Page not found</h1>
      <p>The page or jewellery piece you are looking for could not be found.</p>
      <Link href="/category/all" className="button dark">
        Explore all jewellery
      </Link>
    </main>
  );
}
