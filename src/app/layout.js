import "./globals.css";
import Navbar from "@/components/Navbar";
import AdScripts from "@/components/AdScripts";

export const metadata = {
  title: "LiveSports | Premium Live Sports Streaming",
  description: "Watch live football, cricket, basketball, and other sports streams in high definition.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-[#08080a] text-gray-100">
        {/* Global Ad Integrations (Excluded on admin routes) */}
        <AdScripts />
        
        <Navbar />
        <main className="flex-1 flex flex-col">
          {children}
        </main>
      </body>
    </html>
  );
}
