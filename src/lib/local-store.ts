import { randomUUID } from "node:crypto";
import { chmod, mkdir, open, readFile, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import {
  defaultSiteSettings,
  PRODUCT_ITEM_COUNT,
  type SiteSettings,
} from "@/lib/site-settings";

export type OrderRecord = {
  orderNumber: string;
  createdAt: string;
  name: string;
  phone: string;
  address: string;
  product: string;
  price: number;
  quantity: number;
  payment: string;
  delivery: string;
};

type Store = {
  version: 1;
  orders: OrderRecord[];
  settings: SiteSettings;
  steadfastApiKeyCiphertext?: string;
  steadfastSecretKeyCiphertext?: string;
};

const LOCK_TIMEOUT_MS = 15_000;
const STALE_LOCK_MS = 60_000;

function storePaths() {
  const directory = process.env.DATA_DIR || path.join(process.cwd(), "data");
  return {
    directory,
    file: path.join(directory, "store.json"),
    lock: path.join(directory, "store.lock"),
  };
}

function emptyStore(): Store {
  return {
    version: 1,
    orders: [],
    settings: { ...defaultSiteSettings },
  };
}

async function readStore(): Promise<Store> {
  const { directory, file } = storePaths();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await chmod(directory, 0o700);
  try {
    const raw = await readFile(/*turbopackIgnore: true*/ file, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed || typeof parsed !== "object" ||
      !("version" in parsed) || parsed.version !== 1 ||
      !("orders" in parsed) || !Array.isArray(parsed.orders) ||
      !("settings" in parsed) || !parsed.settings || typeof parsed.settings !== "object"
    ) {
      throw new Error("Local store file has an invalid format");
    }
    const storedSettings = parsed.settings as Partial<SiteSettings>;
    const storedProductItems = storedSettings.productItems;
    const hasLegacyFiveItemCatalog =
      Array.isArray(storedProductItems) && storedProductItems.length === PRODUCT_ITEM_COUNT + 1;
    const productItems =
      Array.isArray(storedProductItems) &&
      (storedProductItems.length === PRODUCT_ITEM_COUNT ||
        hasLegacyFiveItemCatalog)
        ? storedProductItems.slice(0, PRODUCT_ITEM_COUNT)
        : defaultSiteSettings.productItems;
    const storedProductName =
      hasLegacyFiveItemCatalog && storedSettings.productName === "SEEZ Super 5 Combo"
        ? defaultSiteSettings.productName
        : storedSettings.productName;
    const storedHeadline =
      hasLegacyFiveItemCatalog && storedSettings.headline === "৫টি ভিন্ন প্রিমিয়াম পারফিউম"
        ? defaultSiteSettings.headline
        : storedSettings.headline;
    const storedButtonLabel =
      hasLegacyFiveItemCatalog && storedSettings.buttonLabel === "আজই অর্ডার করুন"
        ? defaultSiteSettings.buttonLabel
        : storedSettings.buttonLabel;
    const storedDescription =
      hasLegacyFiveItemCatalog &&
      storedSettings.description === "প্রতিটি মুহূর্তের জন্য পাঁচটি ইউনিক সিগনেচার—একটি প্রিমিয়াম বক্সে।"
        ? defaultSiteSettings.description
        : storedSettings.description;

    return {
      ...emptyStore(),
      ...parsed,
      settings: {
        ...defaultSiteSettings,
        ...storedSettings,
        productName: storedProductName,
        headline: storedHeadline,
        description: storedDescription,
        buttonLabel: storedButtonLabel,
        productItems,
      },
    } as Store;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return emptyStore();
    }
    throw error;
  }
}

async function writeStore(store: Store) {
  const { directory, file } = storePaths();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await chmod(directory, 0o700);
  const temporary = path.join(directory, `.store-${randomUUID()}.tmp`);
  const handle = await open(/*turbopackIgnore: true*/ temporary, "wx", 0o600);
  try {
    await handle.writeFile(`${JSON.stringify(store, null, 2)}\n`, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(temporary, file);
}

async function withStoreLock<T>(operation: () => Promise<T>): Promise<T> {
  const { directory, lock } = storePaths();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await chmod(directory, 0o700);
  const startedAt = Date.now();

  while (true) {
    try {
      const handle = await open(/*turbopackIgnore: true*/ lock, "wx", 0o600);
      await handle.close();
      break;
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) {
        throw error;
      }

      try {
        const lockStat = await stat(/*turbopackIgnore: true*/ lock);
        if (Date.now() - lockStat.mtimeMs > STALE_LOCK_MS) {
          await unlink(lock);
          continue;
        }
      } catch (statError) {
        if (statError instanceof Error && "code" in statError && statError.code === "ENOENT") {
          continue;
        }
        throw statError;
      }

      if (Date.now() - startedAt > LOCK_TIMEOUT_MS) {
        throw new Error("Timed out waiting for the local store lock");
      }
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
  }

  try {
    return await operation();
  } finally {
    await unlink(lock).catch((error: unknown) => {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        throw error;
      }
    });
  }
}

function newOrderNumber(now: Date) {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now).replaceAll("-", "");
  return `SZ-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export async function getSiteSettings() {
  const store = await readStore();
  return store.settings;
}

export async function getAdminData() {
  const store = await readStore();
  return {
    orders: store.orders.slice().reverse(),
    settings: store.settings,
    steadfastApiKeyConfigured: Boolean(store.steadfastApiKeyCiphertext),
    steadfastSecretKeyConfigured: Boolean(store.steadfastSecretKeyCiphertext),
  };
}

export async function createOrder(
  order: Omit<OrderRecord, "orderNumber" | "createdAt">,
) {
  return withStoreLock(async () => {
    const store = await readStore();
    const now = new Date();
    const savedOrder: OrderRecord = {
      ...order,
      orderNumber: newOrderNumber(now),
      createdAt: now.toISOString(),
    };
    store.orders.push(savedOrder);
    await writeStore(store);
    return savedOrder;
  });
}

export async function saveAdminSettings(
  settings: SiteSettings,
  credentials: {
    steadfastApiKeyCiphertext?: string;
    steadfastSecretKeyCiphertext?: string;
  },
) {
  await withStoreLock(async () => {
    const store = await readStore();
    store.settings = settings;
    if (credentials.steadfastApiKeyCiphertext) {
      store.steadfastApiKeyCiphertext = credentials.steadfastApiKeyCiphertext;
    }
    if (credentials.steadfastSecretKeyCiphertext) {
      store.steadfastSecretKeyCiphertext = credentials.steadfastSecretKeyCiphertext;
    }
    await writeStore(store);
  });
}
