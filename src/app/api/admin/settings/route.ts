import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { saveAdminSettings } from "@/lib/local-store";
import { encryptSecret } from "@/lib/secret-crypto";
import {
  defaultSiteSettings,
  PRODUCT_ITEM_COUNT,
  type SiteSettings,
} from "@/lib/site-settings";

function validImageUrl(value: unknown): value is string {
  if (value === "") return true;
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function validProductItems(value: unknown): value is NonNullable<SiteSettings["productItems"]> {
  if (!Array.isArray(value) || value.length !== PRODUCT_ITEM_COUNT) return false;
  return value.every((item) => {
    if (!item || typeof item !== "object") return false;
    const product = item as Record<string, unknown>;
    return (
      typeof product.name === "string" && product.name.length > 0 && product.name.length <= 100 &&
      typeof product.label === "string" && product.label.length <= 100 &&
      typeof product.mood === "string" && product.mood.length <= 100 &&
      typeof product.tone === "string" && product.tone.length <= 30 &&
      Array.isArray(product.profile) && product.profile.length <= 5 &&
      product.profile.every((trait) => typeof trait === "string" && trait.length <= 30) &&
      validImageUrl(product.imageUrl)
    );
  });
}

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const settings = body.settings as Partial<SiteSettings> | undefined;
  if (
    !settings ||
    typeof settings.productName !== "string" || settings.productName.length > 100 ||
    typeof settings.headline !== "string" || settings.headline.length > 200 ||
    typeof settings.description !== "string" || settings.description.length > 500 ||
    typeof settings.price !== "number" || !Number.isInteger(settings.price) || settings.price < 1 || settings.price > 1_000_000 ||
    typeof settings.buttonLabel !== "string" || settings.buttonLabel.length > 60 ||
    !validImageUrl(settings.productImageUrl) ||
    !validProductItems(settings.productItems) ||
    typeof settings.metaPixelId !== "string" || (settings.metaPixelId !== "" && !/^\d{1,20}$/.test(settings.metaPixelId)) ||
    typeof settings.whatsappNumber !== "string" || !/^8801\d{9}$/.test(settings.whatsappNumber)
  ) {
    return NextResponse.json({ error: "সেটিংসের কোনো তথ্য সঠিক নয়" }, { status: 400 });
  }

  const apiKey = typeof body.steadfastApiKey === "string" ? body.steadfastApiKey.trim() : "";
  const secretKey = typeof body.steadfastSecretKey === "string" ? body.steadfastSecretKey.trim() : "";
  if (apiKey.length > 500 || secretKey.length > 500) {
    return NextResponse.json({ error: "Courier key-এর দৈর্ঘ্য বেশি" }, { status: 400 });
  }

  try {
    const encryptedCredentials: Record<string, string> = {};
    if (apiKey) encryptedCredentials.steadfastApiKeyCiphertext = encryptSecret(apiKey);
    if (secretKey) encryptedCredentials.steadfastSecretKeyCiphertext = encryptSecret(secretKey);

    await saveAdminSettings(
      { ...defaultSiteSettings, ...settings },
      encryptedCredentials,
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not save admin settings:", error);
    return NextResponse.json(
      { error: "সেটিংস সার্ভার স্টোরেজে সেভ করা যায়নি" },
      { status: 500 },
    );
  }
}
