export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  image: string;
  images: string[];
  description: string;
  stock: number;
  material: string;
  finish: string;
  occasion: string;
  featured?: boolean;
  tag?: string;
};

const IMG = {
  temple: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85",
  bridal: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85",
  earrings: "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=900&q=85",
  gold: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85",
  bangles: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85",
  editorial: "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=85",
  necklace: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=85",
  ring: "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=900&q=85",
  bracelet: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85",
  anklet: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85",
};

export const products: Product[] = [
  {
    id: "p1",
    name: "Lakshmi Temple Necklace Set",
    category: "Temple Jewellery",
    price: 2000,
    compareAt: 5499,
    image: IMG.temple,
    images: [IMG.temple, IMG.editorial, IMG.earrings],
    description:
      "A statement temple-inspired necklace set with intricate traditional detailing and matching jhumkas. A graceful choice for weddings and festive celebrations.",
    stock: 12,
    material: "Premium alloy",
    finish: "Antique gold",
    occasion: "Bridal & festive",
    featured: true,
    tag: "BESTSELLER",
  },
  {
    id: "p2",
    name: "Kundan Bridal Choker",
    category: "Bridal Jewellery",
    price: 5899,
    compareAt: 7499,
    image: IMG.bridal,
    images: [IMG.bridal, IMG.editorial, IMG.necklace],
    description:
      "An elegant bridal choker with a rich kundan-inspired look, crafted with pearl drops to complement classic Indian occasion wear.",
    stock: 7,
    material: "Imitation kundan",
    finish: "Gold tone",
    occasion: "Wedding",
    featured: true,
    tag: "BRIDAL PICK",
  },
  {
    id: "p3",
    name: "Pearl Drop Jhumkas",
    category: "Earrings",
    price: 1199,
    compareAt: 1499,
    image: IMG.earrings,
    images: [IMG.earrings, IMG.temple, IMG.bridal],
    description:
      "Delicate pearl drop jhumkas that bring a soft traditional finish to everyday ethnic and festive looks.",
    stock: 24,
    material: "Alloy & faux pearls",
    finish: "Gold tone",
    occasion: "Festive",
    featured: true,
    tag: "TRENDING",
  },
  {
    id: "p4",
    name: "Classic One-Gram Gold Haram",
    category: "One-Gram Gold Jewellery",
    price: 6999,
    compareAt: 8499,
    image: IMG.gold,
    images: [IMG.gold, IMG.temple, IMG.editorial],
    description:
      "A traditional long haram-inspired design with a radiant one-gram gold finish for special family occasions.",
    stock: 5,
    material: "One-gram gold finish",
    finish: "Gold plated",
    occasion: "Wedding & festive",
    featured: true,
    tag: "LIMITED STOCK",
  },
  {
    id: "p5",
    name: "Antique Gold Bangles",
    category: "Bangles",
    price: 1899,
    compareAt: 2299,
    image: IMG.bangles,
    images: [IMG.bangles, IMG.bracelet, IMG.gold],
    description:
      "A versatile pair of antique-finish bangles with timeless heritage detailing that pairs effortlessly with silk sarees.",
    stock: 18,
    material: "Alloy",
    finish: "Antique gold",
    occasion: "Daily & festive",
    featured: true,
    tag: "BESTSELLER",
  },
  {
    id: "p6",
    name: "Minimal Floral Ring",
    category: "Rings",
    price: 799,
    compareAt: 999,
    image: IMG.ring,
    images: [IMG.ring, IMG.gold, IMG.bracelet],
    description:
      "A delicate floral ring with adjustable band that adds subtle champagne-gold sparkle to your everyday style.",
    stock: 30,
    material: "Alloy & CZ stones",
    finish: "Gold tone",
    occasion: "Everyday",
    tag: "NEW ARRIVAL",
  },
  {
    id: "p7",
    name: "Meenakari Heritage Necklace Set",
    category: "Necklace Sets",
    price: 3499,
    compareAt: 4299,
    image: IMG.necklace,
    images: [IMG.necklace, IMG.bridal, IMG.earrings],
    description:
      "Hand-painted meenakari motifs paired with layered pearl strands and matching drop earrings for sangeet and reception evenings.",
    stock: 14,
    material: "Brass alloy & enamel",
    finish: "Gold plated",
    occasion: "Wedding & festive",
    featured: true,
    tag: "NEW ARRIVAL",
  },
  {
    id: "p8",
    name: "Apsara AD Imitation Chandbalis",
    category: "Imitation Jewellery",
    price: 1499,
    compareAt: 1899,
    image: IMG.editorial,
    images: [IMG.editorial, IMG.earrings, IMG.necklace],
    description:
      "Lightweight American diamond imitation chandbalis crafted for long celebrations without compromising on comfort.",
    stock: 20,
    material: "Imitation AD stones",
    finish: "Champagne gold",
    occasion: "Party & festive",
    featured: true,
    tag: "TRENDING",
  },
  {
    id: "p9",
    name: "Kundan Pearl Haathphool Bracelet",
    category: "Bracelets",
    price: 1299,
    compareAt: 1699,
    image: IMG.bracelet,
    images: [IMG.bracelet, IMG.bangles, IMG.ring],
    description:
      "An adjustable kundan bracelet with delicate pearl chain accents designed for mehendi and festive gifting.",
    stock: 16,
    material: "Alloy & faux pearls",
    finish: "Gold tone",
    occasion: "Festive",
    tag: "NEW ARRIVAL",
  },
  {
    id: "p10",
    name: "Ghungroo Bridal Payal Pair",
    category: "Anklets",
    price: 1599,
    compareAt: 1999,
    image: IMG.anklet,
    images: [IMG.anklet, IMG.bangles, IMG.temple],
    description:
      "Graceful bridal anklets accented with soft-chiming ghungroos and antique gold plating for traditional celebrations.",
    stock: 15,
    material: "Brass alloy",
    finish: "Antique gold",
    occasion: "Bridal & festive",
    tag: "TRENDING",
  },
  {
    id: "p11",
    name: "Rajwadi Antique Nakshi Kada",
    category: "Antique Jewellery",
    price: 2799,
    compareAt: 3499,
    image: IMG.temple,
    images: [IMG.temple, IMG.bangles, IMG.gold],
    description:
      "Heirloom-inspired nakshi craftsmanship with ruby-toned accents and rich matte antique polish.",
    stock: 9,
    material: "Brass & Kemp stones",
    finish: "Matte antique gold",
    occasion: "Wedding & festive",
    featured: true,
    tag: "BESTSELLER",
  },
  {
    id: "p12",
    name: "Maharani Layered Bridal Set",
    category: "Bridal Jewellery",
    price: 8999,
    compareAt: 11499,
    image: IMG.bridal,
    images: [IMG.bridal, IMG.temple, IMG.editorial],
    description:
      "Complete bridal ensemble featuring a statement choker, rani haar, jhumkas and maang tikka in heirloom kundan finish.",
    stock: 4,
    material: "Imitation kundan & pearls",
    finish: "22K gold look",
    occasion: "Bridal",
    tag: "NEW ARRIVAL",
  },
];

export const categories = [
  "Imitation Jewellery",
  "One-Gram Gold Jewellery",
  "Bridal Jewellery",
  "Necklace Sets",
  "Earrings",
  "Rings",
  "Bracelets",
  "Anklets",
  "Bangles",
  "Temple Jewellery",
  "Antique Jewellery",
];
