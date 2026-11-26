import './globals.css';

export const metadata = {
  title: 'Maruti Motors Voice Agent (Demo)',
  description: 'Multilingual customer-care voice agent demo on Sarvam AI: service booking, test drives, complaints, roadside help and troubleshooting.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}