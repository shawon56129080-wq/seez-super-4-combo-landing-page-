"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { defaultSiteSettings, type SiteSettings } from "@/lib/site-settings";

type Order = {
  orderNumber?: string;
  createdAt?: string;
  name?: string;
  phone?: string;
  address?: string;
  product?: string;
  price?: number;
  quantity?: number;
  payment?: string;
  delivery?: string;
};

type DashboardData = {
  orders: Order[];
  settings: SiteSettings;
  steadfastApiKeyConfigured: boolean;
  steadfastSecretKeyConfigured: boolean;
};

async function responseError(response: Response) {
  const result = await response.json().catch(() => ({}));
  return typeof result.error === "string" ? result.error : "কাজটি সম্পন্ন করা যায়নি";
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [orders, setOrders] = useState<Order[]>([]);
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [secretKeyConfigured, setSecretKeyConfigured] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/data", { cache: "no-store" });
      if (response.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!response.ok) throw new Error(await responseError(response));
      const data = await response.json() as DashboardData;
      setSettings({ ...defaultSiteSettings, ...data.settings });
      setOrders(data.orders);
      setApiKeyConfigured(data.steadfastApiKeyConfigured);
      setSecretKeyConfigured(data.steadfastSecretKeyConfigured);
      setAuthenticated(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ডাটা লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadDashboard(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      setError(await responseError(response));
      return;
    }
    setPassword("");
    await loadDashboard();
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings, steadfastApiKey: apiKey, steadfastSecretKey: secretKey }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setApiKey("");
      setSecretKey("");
      setApiKeyConfigured(apiKeyConfigured || Boolean(apiKey));
      setSecretKeyConfigured(secretKeyConfigured || Boolean(secretKey));
      setNotice("সেটিংস সার্ভার স্টোরেজে সেভ হয়েছে।");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "সেটিংস সেভ করা যায়নি");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setOrders([]);
  }

  if (loading) {
    return <main className="admin-shell"><p className="admin-loading">Admin panel লোড হচ্ছে…</p></main>;
  }

  if (!authenticated) {
    return (
      <main className="admin-shell admin-login-shell">
        <form className="admin-login-card" onSubmit={login}>
          <Link className="admin-back-link" href="/">← SEEZ storefront</Link>
          <div className="admin-mark">SEEZ <span>ADMIN</span></div>
          <h1>Admin Panel</h1>
          <p>চালিয়ে যেতে admin password দিন।</p>
          <label>
            Admin password
            <input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button className="admin-primary-button" type="submit">লগইন করুন</button>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <Link className="admin-mark" href="/">SEEZ <span>ADMIN</span></Link>
        <div>
          <Link className="admin-view-link" href="/">সাইট দেখুন ↗</Link>
          <button className="admin-logout" type="button" onClick={logout}>লগআউট</button>
        </div>
      </header>

      <section className="admin-heading">
        <p>STORE MANAGEMENT</p>
        <h1>Dashboard</h1>
        <span>প্রজেক্টের সার্ভার JSON storage-এর সাথে সংযুক্ত</span>
      </section>

      {error && <p className="admin-banner admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-banner admin-success" role="status">{notice}</p>}

      <section className="admin-panel">
        <div className="admin-section-heading">
          <div><p>ORDERS</p><h2>সাম্প্রতিক অর্ডার</h2></div>
          <button className="admin-secondary-button" type="button" onClick={() => void loadDashboard()}>↻ রিফ্রেশ</button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-orders">
            <thead>
              <tr><th>Order ID</th><th>তারিখ</th><th>কাস্টমার</th><th>ফোন</th><th>ঠিকানা</th><th>পণ্য</th><th>মোট</th></tr>
            </thead>
            <tbody>
              {orders.map((order, index) => (
                <tr key={order.orderNumber || `${order.phone}-${index}`}>
                  <td className="order-id">{order.orderNumber || "—"}</td>
                  <td>{order.createdAt ? new Date(order.createdAt).toLocaleString("bn-BD") : "—"}</td>
                  <td>{order.name || "—"}</td>
                  <td>{order.phone || "—"}</td>
                  <td className="order-address">{order.address || "—"}</td>
                  <td>{order.product || "—"} × {order.quantity || 1}</td>
                  <td>৳{order.price ?? "—"}</td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td className="admin-empty" colSpan={7}>এখনো কোনো অর্ডার নেই।</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="admin-table-note">সার্ভার স্টোরেজে থাকা মোট {orders.length}টি অর্ডার দেখানো হচ্ছে।</p>
      </section>

      <form className="admin-panel admin-settings-form" onSubmit={saveSettings}>
        <div className="admin-section-heading">
          <div><p>STOREFRONT</p><h2>Landing page ও courier settings</h2></div>
        </div>
        <div className="admin-form-grid">
          <label>Product name
            <input value={settings.productName} maxLength={100} onChange={(event) => setSettings({ ...settings, productName: event.target.value })} required />
          </label>
          <label>Price (৳)
            <input type="number" min={1} max={1000000} value={settings.price} onChange={(event) => setSettings({ ...settings, price: Number(event.target.value) })} required />
          </label>
          <label>Order button text
            <input value={settings.buttonLabel} maxLength={60} onChange={(event) => setSettings({ ...settings, buttonLabel: event.target.value })} required />
          </label>
          <div className="admin-wide-field admin-product-images">
            <p>৪টি প্রোডাক্ট আইটেমের তথ্য</p>
            {settings.productItems.map((item, index) => (
              <label key={index}>
                {index + 1}. প্রোডাক্টের নাম
                <input
                  type="text"
                  maxLength={100}
                  value={item.name}
                  required
                  onChange={(event) => {
                    const productItems = settings.productItems.map((product, productIndex) =>
                      productIndex === index ? { ...product, name: event.target.value } : product,
                    );
                    setSettings({ ...settings, productItems });
                  }}
                />
                <input
                  aria-label={`${item.name} card label`}
                  type="text"
                  maxLength={100}
                  placeholder="কার্ডের লেবেল"
                  value={item.label}
                  onChange={(event) => {
                    const productItems = settings.productItems.map((product, productIndex) =>
                      productIndex === index ? { ...product, label: event.target.value } : product,
                    );
                    setSettings({ ...settings, productItems });
                  }}
                />
                <input
                  aria-label={`${item.name} description`}
                  type="text"
                  maxLength={100}
                  placeholder="সংক্ষিপ্ত description"
                  value={item.mood}
                  onChange={(event) => {
                    const productItems = settings.productItems.map((product, productIndex) =>
                      productIndex === index ? { ...product, mood: event.target.value } : product,
                    );
                    setSettings({ ...settings, productItems });
                  }}
                />
                <textarea
                  aria-label={`${item.name} scent profile`}
                  maxLength={160}
                  placeholder="প্রোফাইলের বৈশিষ্ট্য (প্রতি লাইনে একটি)"
                  value={item.profile.join("\n")}
                  onChange={(event) => {
                    const productItems = settings.productItems.map((product, productIndex) =>
                      productIndex === index
                        ? { ...product, profile: event.target.value.split(/\r?\n/).slice(0, 5).map((trait) => trait.slice(0, 30)) }
                        : product,
                    );
                    setSettings({ ...settings, productItems });
                  }}
                />
                <input
                  aria-label={`${item.name} image URL`}
                  type="url"
                  placeholder="https://example.com/perfume.jpg"
                  value={item.imageUrl}
                  onChange={(event) => {
                    const productItems = settings.productItems.map((product, productIndex) =>
                      productIndex === index ? { ...product, imageUrl: event.target.value } : product,
                    );
                    setSettings({ ...settings, productItems });
                  }}
                />
              </label>
            ))}
            <small>প্রতি লাইনে scent profile-এর একটি বৈশিষ্ট্য লিখুন। ছবি না দিলে illustrated bottle দেখাবে।</small>
          </div>
          <label className="admin-wide-field">Meta Pixel ID
            <input inputMode="numeric" pattern="[0-9]{1,20}" maxLength={20} value={settings.metaPixelId} onChange={(event) => setSettings({ ...settings, metaPixelId: event.target.value })} placeholder="যেমন: 123456789012345" />
            <small>খালি রাখলে server environment-এ NEXT_PUBLIC_META_PIXEL_ID থাকলে সেটি ব্যবহার হবে।</small>
          </label>
          <label>WhatsApp নম্বর (880সহ)
            <input inputMode="numeric" pattern="8801[0-9]{9}" value={settings.whatsappNumber} onChange={(event) => setSettings({ ...settings, whatsappNumber: event.target.value })} required />
          </label>
        </div>

        <div className="admin-courier">
          <p>STEADFAST COURIER</p>
          <h3>API credentials</h3>
          <span className="admin-security-note">Key server-side AES-GCM দিয়ে encrypted হয়ে local JSON store-এ থাকে। আগের key দেখতে বা retrieve করতে পারবেন না।</span>
          <div className="admin-form-grid">
            <label>API Key {apiKeyConfigured && <small className="configured-badge">সেট করা আছে · বদলাতে নতুন key দিন</small>}
              <input autoComplete="new-password" type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={apiKeyConfigured ? "নতুন API key (খালি রাখলে অপরিবর্তিত)" : "Steadfast API key"} />
            </label>
            <label>Secret Key {secretKeyConfigured && <small className="configured-badge">সেট করা আছে · বদলাতে নতুন key দিন</small>}
              <input autoComplete="new-password" type="password" value={secretKey} onChange={(event) => setSecretKey(event.target.value)} placeholder={secretKeyConfigured ? "নতুন Secret key (খালি রাখলে অপরিবর্তিত)" : "Steadfast Secret key"} />
            </label>
          </div>
          <p className="admin-security-note">এই panel-এ credential সেট/আপডেট ও encrypted storage করা হয়। Steadfast-এ parcel তৈরি করার API integration আলাদা করে configure করতে হবে।</p>
        </div>
        <button className="admin-primary-button admin-save-button" type="submit" disabled={saving}>{saving ? "সেভ হচ্ছে…" : "পরিবর্তন সেভ করুন"}</button>
      </form>
      <footer className="admin-footer">SEEZ · Store administration</footer>
    </main>
  );
}
