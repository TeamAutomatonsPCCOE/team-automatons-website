import { RoverHero } from '@/components/rover/RoverHero'
import { WhatWeDo } from '@/components/blocks/WhatWeDo'
import { VisionMission } from '@/components/blocks/VisionMission'
import { SponsorStrip } from '@/components/blocks/SponsorStrip'
import { Footer } from '@/components/ui/footer-section';
import { OpenSourceSection } from '@/components/blocks/OpenSourceSection';
import { getCloudinaryUrl } from '@/lib/cloudinary';

const partnerLogos = [

  { alt: 'Solidworks', src: '/logos/image copy 2.png', href: "https://www.solidworks.com/" },
  { alt: 'Altium', src: '/logos/download-removebg-preview copy.png', href: "https://altium.com/" },
  { alt: 'TechnoWings', src: '/logos/image copy 9.png', href: "https://technowingsind.com/" },
  { alt: 'Odrive', src: '/logos/image copy 4.png', href: "https://odriverobotics.com/" },
  { alt: '3deology', src: '/logos/3deology.png', href: "https://www.3deology.co.in/" },
  { alt: 'MAHLE', src: '/logos/image copy 6.png', href: "https://mahle.com/" },
  { alt: 'PCCOE ', src: 'logos/pccoe-logo-new-removebg-preview.png', href: "https://www.pccoepune.com/" },
  { alt: 'Arihant ', src: 'logos/arihant-removebg-preview.png', href: "https://www.google.com/maps/place/Arihant+Electrical+Services,+Mahindra+Gate+2,+Maharashtra+410501/data=!4m2!3m1!1s0x3bc2b71f8aa53579:0x2ae99224ae170c37?utm_source=mstt_1&entry=gps&lucs=47068609&g_ep=CAESCTExLjgzLjMwMRgAINeCAyoINDcwNjg2MDlCAklO" },
  { alt: 'YOJAK', src: '/logos/image copy 5.png', href: "https://yojak.org/" },
  { alt: 'CYTRON', src: '/logos/image copy 7.png', href: "https://www.cytron.io/" },
  { alt: 'SEQURE', src: '/logos/image copy 8.png', href: "https://sequremall.com/" },
  { alt: 'Microlaser', src: '/logos/microlaser.PNG', href: "https://microlaser.com" },
  { alt: 'Ashok Laser', src: '/logos/ashok laser.jpg', href: "https://ashoklaser.com/" },
  { alt: 'Baker', src: '/logos/baker.png', href: "https://bakergauges.com/" },
  { alt: 'Fabxotic', src: '/logos/image copy 10.png', href: "https://www.fabxotic.com/" },
  { alt: 'SK Tooling', src: '/logos/image copy 11.png', href: "https://maps.app.goo.gl/aVtCzpCbYfgwKoHh9" },
  { alt: 'MOLEX', src: '/logos/copy image 13.png', href: "https://www.molex.com/en-us/home" },
  { alt: 'Only Screws', src: '/logos/image copy 12.png', href: "https://www.onlyscrews.in/" },
  { alt: 'Dhanashree Lathe ', src: '/logos/dhan-removebg-preview.png', href: "https://maps.app.goo.gl/LdXgyBqwPoz2zK2r9" },
  { alt: 'VR Coatings', src: 'logos/image copy 14.png', href: 'https://www.vrcoatings.net/' },
  { alt: 'Tech Star', src: 'logos/tech-removebg-preview.png', href: 'https://maps.app.goo.gl/ToVJDgKjR2dfNbdM7' },
  { alt: 'Sourcepoint', src: 'logos/image copy 15.png', href: 'https://www.sourcepointindia.com/' },
].map(p => ({ ...p, src: getCloudinaryUrl(p.src) }));

export default function Home() {
  return (
    <main className="min-h-screen bg-void text-ink">
      <RoverHero />
      <WhatWeDo />
      <VisionMission />
      <SponsorStrip logos={partnerLogos} />
      <OpenSourceSection />
      <Footer />
    </main>
  );
}
