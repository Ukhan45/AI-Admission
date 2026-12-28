
import './globals.css';
import Sidebar from '../components/Sidebar';
import type { Metadata } from 'next';
import { GoogleAnalytics } from '@next/third-parties/google';

export const metadata: Metadata = {
  title: 'UniQuest AI',
  description: 'Study Abroad AI by Ariesian Tech',
  icons: {
    icon: '/logo-mark.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      {/* AdSense: loads only after NEXT_PUBLIC_ADSENSE_CLIENT is set */}
      {process.env.NEXT_PUBLIC_ADSENSE_CLIENT && (
        <head>
          <script async crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT}`} />
        </head>
      )}
      <body className="bg-[#060D19]">
        <GoogleAnalytics gaId="G-LF0PZ2E4B4" />

        <div className="flex min-h-screen">
          <Sidebar />

          <main
            id="main-content"
            className="flex-1 min-h-screen overflow-x-hidden"
          >
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
