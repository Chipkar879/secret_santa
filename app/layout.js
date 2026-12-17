import "./globals.css";
export const metadata = { title: "Secret Santa Post", description: "No money, no paper, just letters." };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Young+Serif&family=Caveat:wght@500;700&family=Nunito:wght@400;700&display=swap" /></head>
      <body>{children}</body>
    </html>
  );
}