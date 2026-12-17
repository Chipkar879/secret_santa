import "./globals.css";
export const metadata = { title: "Secret Santa Post", description: "Anonymous letters for our class." };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Marcellus&family=Mukta:wght@400;600&family=Caveat&family=Dancing+Script&family=Kalam&family=Farsan&family=Cormorant+Garamond:ital,wght@1,500&display=swap" /></head>
      <body>{children}</body>
    </html>
  );
}