import type { Metadata } from "next";
import { getNotFound } from "@/lib/content";
import { sans } from "@/lib/fonts";
import { NotFoundView } from "@/components/NotFoundView";
import "./globals.css";

// Any address the site doesn't have. The root layout lives under [locale], so this page brings its own <html>.
export const metadata: Metadata = {
  title: "PlasmaThor",
  robots: { index: false },
};

export default async function GlobalNotFound() {
  const text = await getNotFound();
  return (
    <html lang="en" className={sans.variable}>
      <body>
        <NotFoundView text={text} />
      </body>
    </html>
  );
}
