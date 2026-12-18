import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteIntro from "@/components/ui/SiteIntro";
import { INTRO_REPLAYS } from "@/components/intro/introLayout";
import { SmoothScroll } from "@/components/site/SmoothScroll";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport = {
  themeColor: "#05060a",
  colorScheme: "dark",
};

export const metadata = {
  title: "Team ARC | PCCOE",
  description: "We are Team ARC, the robotics research and development team of Pimpri Chinchwad College of Engineering, Pune, India. Our team is run by undergraduate students who are passionate about robotics.",
  // The favicon keeps the earlier mark: the wide ARC logo is unreadable that small.
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: "Team ARC | PCCOE",
    description: "We are Team ARC, the robotics research and development team of Pimpri Chinchwad College of Engineering, Pune, India.",
    url: 'https://teamautomatons.in',
    siteName: 'Team ARC',
    images: [
      {
        url: '/arc-logo-square.png',
        width: 1024,
        height: 1024,
        alt: 'Team ARC Logo',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
};

/*
 * Runs before the page paints, and decides whether this load plays the
 * intro: only the home page does, and only if it has played fewer than
 * INTRO_REPLAYS.max times in the last INTRO_REPLAYS.withinMs. If so, it
 * records this play and marks <html>, so the page stays covered until the
 * intro takes over (see SiteIntro). Where storage is refused, it plays.
 */
const { key: playsKey, max: maxPlays, withinMs } = INTRO_REPLAYS;
const introCover = `(function(){if(location.pathname!=="/")return;var k=${JSON.stringify(playsKey)},now=Date.now(),p=[];try{p=JSON.parse(localStorage.getItem(k)||"[]").filter(function(t){return typeof t==="number"&&t<=now&&now-t<${withinMs}})}catch(e){p=[]}if(p.length>=${maxPlays})return;p.push(now);try{localStorage.setItem(k,JSON.stringify(p))}catch(e){}document.documentElement.dataset.intro="1"})()`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introCover }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased overflow-x-hidden bg-void text-ink`}
      >
        <SmoothScroll />
        <SiteIntro />
        {children}
      </body>
    </html>
  );
}
