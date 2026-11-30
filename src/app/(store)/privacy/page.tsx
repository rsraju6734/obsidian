import type { Metadata } from "next";
import Prose from "@/components/layout/Prose";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <Prose eyebrow="Legal" title="Privacy" italic="policy" updated="29 November 2026">
      <p>This policy explains what information {s.brandName} collects when you use this website and how it is used. We collect as little as possible.</p>
      <h2>No accounts</h2>
      <p>You never need to create an account or log in to shop with us. We do not run customer accounts and do not store passwords for customers.</p>
      <h2>Your bag and wishlist</h2>
      <p>Your bag and wishlist are stored only in your own browser (local storage) so they survive a page refresh. They contain product references, sizes, colours and quantities — nothing personal — and are never sent to us until you place an order.</p>
      <h2>When you place an order</h2>
      <ul>
        <li>We save the items, sizes, colours, quantities and totals of your order so we can fulfil it.</li>
        <li>Any details you choose to enter (name, phone, address, city, email, note) are saved with the order. All of them are optional.</li>
        <li>We store a one-way, salted hash of your IP address to prevent abuse. We never store your raw IP address.</li>
        <li>Your order is then confirmed through the messaging platform you choose (WhatsApp, Instagram or Messenger). Those services process your messages under their own privacy policies.</li>
      </ul>
      <h2>Newsletter</h2>
      <p>If you join our newsletter we store your email address only to send drop announcements. Ask us at any time and we will delete it.</p>
      <h2>Payments</h2>
      <p>This website does not process payments and never asks for card or bank details. Payment is arranged directly with our team in the chat.</p>
      <h2>Cookies</h2>
      <p>The storefront does not use advertising or tracking cookies. A strictly necessary, secure cookie is used only for our staff when they sign in to the private admin area.</p>
      <h2>Your rights</h2>
      <p>You can ask us to access, correct or delete the order information we hold about you{ s.contactEmail ? <> by emailing <a className="underline" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></> : " through any of our contact channels"}.</p>
    </Prose>
  );
}
