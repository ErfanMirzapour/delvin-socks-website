import { Header, Footer } from "./_ui";
import { SiteContentProvider } from "./_content";
import { getSiteContent } from "@/lib/site-content-store";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const content = await getSiteContent();
  return (
    <SiteContentProvider content={content}>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </SiteContentProvider>
  );
}
