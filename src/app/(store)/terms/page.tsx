import type { Metadata } from "next";
import Prose from "@/components/layout/Prose";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Terms & conditions", alternates: { canonical: "/terms" } };

export default async function TermsPage() {
  const s = await getSettings();
  return (
    <Prose eyebrow="Legal" title="Terms &" italic="conditions" updated="29 November 2026">
      <p>These terms apply to orders placed with {s.brandName} through this website.</p>
      <h2>How ordering works</h2>
      <ul>
        <li>Adding items to your bag and sending an order summary is a request to buy, not a completed purchase.</li>
        <li>An order is confirmed only when our team replies in the chat confirming availability, the final amount and payment method.</li>
        <li>Prices and stock shown on the website are checked again when your order is saved; if anything changed we will tell you before you pay.</li>
      </ul>
      <h2>Prices</h2>
      <p>Prices are shown in {s.currency} and include applicable taxes unless stated otherwise. Delivery charges are shown in your bag before you send your order.</p>
      <h2>Payment</h2>
      <p>No payment is taken on this website. Payment is arranged with our team after confirmation. We will never ask for card PINs, OTPs or passwords.</p>
      <h2>Limited editions</h2>
      <p>Numbered and limited pieces are allocated in the order confirmations are completed, and may be limited to one per customer.</p>
      <h2>Product images</h2>
      <p>We make every effort to show colours accurately; small differences can occur between screens.</p>
      <h2>Contact</h2>
      <p>Questions about these terms can be sent through any channel on our contact page.</p>
    </Prose>
  );
}
