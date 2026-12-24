import type { Metadata, Viewport } from "next";
import "@/race/race.css";

const description =
  "Shubham Ahuja is an AI engineer in Delhi, India. Race an AI he trained, or skip straight to the résumé.";

export const metadata: Metadata = {
  metadataBase: new URL("https://shubhamahuja.vercel.app"),
  title: "Shubham Ahuja, AI Engineer",
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    title: "Shubham Ahuja, AI Engineer",
    description,
    images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "A red number 99 race car beside a see-through AI rival" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0d0e10" };

// No 3D on this device? Go straight to the plain page, before anything heavy loads.
const NO_3D = `try{if(!document.createElement("canvas").getContext("webgl2"))location.replace("/resume#no3d")}catch(e){location.replace("/resume#no3d")}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: NO_3D }} />
        {children}
      </body>
    </html>
  );
}
