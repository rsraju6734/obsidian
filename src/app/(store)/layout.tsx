import { CartProvider } from "@/components/cart/CartProvider";
import CartDrawer from "@/components/cart/CartDrawer";
import { StoreProvider } from "@/components/StoreProvider";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import { getSettings } from "@/lib/settings";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const s = await getSettings();
  const publicStore = {
    brandName: s.brandName,
    currency: s.currency,
    locale: s.locale,
    deliveryCharge: s.deliveryCharge,
    freeDeliveryThreshold: s.freeDeliveryThreshold,
    whatsappNumber: s.whatsappNumber,
    instagramUsername: s.instagramUsername,
    messengerUsername: s.messengerUsername,
  };
  return (
    <StoreProvider settings={publicStore}>
      <CartProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
          Skip to content
        </a>
        <SmoothScroll />
        <Header announcement={s.announcement} />
        <main id="main">{children}</main>
        <Footer settings={s} />
        <CartDrawer />
      </CartProvider>
    </StoreProvider>
  );
}
