export type ProductItem = {
  name: string;
  label: string;
  mood: string;
  profile: string[];
  tone: string;
  imageUrl: string;
};

export type SiteSettings = {
  productName: string;
  headline: string;
  description: string;
  price: number;
  buttonLabel: string;
  productImageUrl: string;
  whatsappNumber: string;
  productItems: ProductItem[];
  metaPixelId: string;
};

export const PRODUCT_ITEM_COUNT = 4;

export const defaultSiteSettings: SiteSettings = {
  productName: "SEEZ Super 4 Combo",
  headline: "৪টি ভিন্ন প্রিমিয়াম পারফিউম",
  description: "প্রতিটি মুহূর্তের জন্য চারটি ইউনিক সিগনেচার—একটি প্রিমিয়াম বক্সে।",
  price: 799,
  buttonLabel: "Order Now",
  productImageUrl: "",
  whatsappNumber: "8801892753543",
  metaPixelId: "",
  productItems: [
    { name: "Vampire Blood", label: "VAMPIRE BLOOD", mood: "Dark & seductive", profile: ["Dark", "Warm", "Seductive"], tone: "blood", imageUrl: "" },
    { name: "Moon Monster", label: "MOON MONSTER", mood: "Fresh & mysterious", profile: ["Fresh", "Cool", "Mysterious"], tone: "moon", imageUrl: "" },
    { name: "Love You — Men's", label: "LOVE YOU MEN", mood: "Men's signature", profile: ["Clean", "Signature", "Confident"], tone: "blue", imageUrl: "" },
    { name: "Love You — Women's", label: "LOVE YOU WOMEN", mood: "Women's elegance", profile: ["Soft", "Feminine", "Elegant"], tone: "pink", imageUrl: "" },
  ],
};
