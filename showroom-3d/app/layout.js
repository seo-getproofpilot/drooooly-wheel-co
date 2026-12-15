import { Saira, Inter } from "next/font/google";
import "./globals.css";

/* Saira with the width axis exposed: the headlines animate `wdth`, so the
   static weights are not enough. */
/* No explicit weight list: `axes` is only allowed on the variable font,
   and the variable cut is what we actually want — the headlines animate
   wght and wdth together. */
const saira = Saira({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-saira",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: "DROOOLY Wheel & Tire | Custom Truck Wheels",
  description:
    "Aftermarket wheels for lifted trucks, duallys and 8-lug HD. Fitment verified before we build it.",
};

export const viewport = {
  themeColor: "#0b0b0c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${saira.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
