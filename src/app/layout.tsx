import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "sonner";
import { PwaRegister } from "@/components/pwa";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Serralheria Machado — Gestão da serralheria",
    template: "%s · Serralheria Machado",
  },
  description:
    "Serralheria Machado — gestão da serralheria: visitas, orçamentos, ordens de serviço, estoque de material, contratos e caixa num só lugar.",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Serralheria Machado",
    statusBarStyle: "black-translucent",
  },
  applicationName: "Serralheria Machado",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#14100a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      data-theme="ambar"
      suppressHydrationWarning
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="grain min-h-full font-sans">
        {/* Aplica o tema salvo antes da primeira pintura (sem piscar). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('serralheria-theme');if(['azul','verde','roxo','ambar','claro'].indexOf(t)>=0)document.documentElement.dataset.theme=t;if(window.serralheria&&window.serralheria.setTitleBarTheme)window.serralheria.setTitleBarTheme(t);}catch(e){}",
          }}
        />
        {children}
        <PwaRegister />
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
