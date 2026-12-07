import "./globals.css";
export const metadata = {
  title: "AI Engineering Portfolio",
  description: "AI engineering and automation portfolio.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
