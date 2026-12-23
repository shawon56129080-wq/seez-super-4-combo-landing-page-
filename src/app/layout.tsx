import type { Metadata } from "next";
import "@fontsource/hind-siliguri/bengali-400.css";
import "@fontsource/hind-siliguri/bengali-500.css";
import "@fontsource/hind-siliguri/bengali-600.css";
import "@fontsource/hind-siliguri/bengali-700.css";
import "@fontsource/hind-siliguri/latin-400.css";
import "@fontsource/hind-siliguri/latin-500.css";
import "@fontsource/hind-siliguri/latin-600.css";
import "@fontsource/hind-siliguri/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://seezperfume.shop"),
  title: "SEEZ — ৪টি প্রিমিয়াম পারফিউম কম্বো বক্স | Seez Scent Surprise Box",
  description:
    "একটি বক্সে চারটি ভিন্ন প্রিমিয়াম পারফিউম — প্রতিটি ১০ml, সাথে ফ্রি সারপ্রাইজ গিফট ও ক্যাশ অন ডেলিভারি।",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "https://seezperfume.shop/",
    title: "SEEZ — ৪টি প্রিমিয়াম পারফিউম কম্বো বক্স",
    description:
      "একটি বক্সে চারটি ভিন্ন প্রিমিয়াম পারফিউম — প্রতিটি ১০ml, সাথে ফ্রি সারপ্রাইজ গিফট।",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "SEEZ চারটি প্রিমিয়াম পারফিউম কম্বো বক্স",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SEEZ — ৪টি প্রিমিয়াম পারফিউম কম্বো বক্স",
    description:
      "একটি বক্সে চারটি ভিন্ন প্রিমিয়াম পারফিউম — প্রতিটি ১০ml, সাথে ফ্রি সারপ্রাইজ গিফট।",
    images: ["/og-image.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
