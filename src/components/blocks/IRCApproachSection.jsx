'use client';

import { getCloudinaryUrl } from '@/lib/cloudinary';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';

const missions = [
    {
        id: "ABEx",
        title: "ABEx",
        subtitle: "Astrobiology Expedition",
        description: "The Astrobiology Expedition transformed our rover into a mobile science laboratory operating in a simulated Martian terrain. Our objective was to identify scientifically promising sites and analyze their potential to support microbial life. The rover performed terrain exploration, panoramic imaging, and close-up documentation to justify sample site selection. Using onboard instruments, we measured parameters such as subsurface temperature, humidity, pH, and atmospheric conditions. Our rover successfully collected a subsurface soil sample from beyond 10 cm depth and sealed it in a contamination-free cache. All scientific analysis was performed autonomously on the rover, replicating real Mars mission constraints. The mission concluded with a detailed science report explaining our findings and their relevance to Martian habitability. This task tested our scientific thinking, data interpretation, and precision engineering under strict time limits.",
        image: "/irc/astro.webp" // Dummy image
    },
    {
        id: "R&DO",
        title: "R&DO",
        subtitle: "Reconnaissance and Delivery Operation",
        description: "The Reconnaissance and Autonomous Delivery Operation challenged our rover’s navigation, perception, and autonomy capabilities. In the reconnaissance phase, the rover explored a wide terrain, identified scattered objects, and logged their GPS coordinates with visual confirmation. Strategic path planning was crucial to maximize coverage within limited time. During the autonomous delivery phase, the rover picked up selected objects and delivered them to designated locations using GPS-based navigation. Full autonomy during delivery demanded accurate localization, obstacle handling, and stable control logic. Our robotic arm and storage mechanism played a key role in reliable object handling. This mission emphasized real-world challenges faced in extraterrestrial logistics and supply operations. Successfully completing it demonstrated our rover’s readiness for long-range, semi-autonomous missions.",
        image: "/irc/rado_final.webp" // Dummy image
    },
    {
        id: "ID&MO",
        title: "ID&MO",
        subtitle: "Instrument Deployment and Maintenance Operation",
        description: "The IDMO task focused on precision manipulation and fine motor control using a robotic arm. Our rover performed complex maintenance actions such as opening panels, operating switches, turning knobs, and inserting connectors. Each operation demanded high positional accuracy and stable vision feedback from onboard cameras. In the deployment phase, the rover transported instrument caches and placed them in predefined orientations at designated locations. After deployment, the rover identified and relayed coded information displayed on the instruments to the base station team. This task closely simulated astronaut-assistive robotic operations on Mars. It tested not only mechanical design but also control algorithms and operator coordination. IDMO truly highlighted the importance of dexterity and reliability in space robotics.",
        image: "/irc/idmo.webp" // Dummy image
    },
    {
        id: "PIMA",
        title: "PIMA",
        subtitle: "Project Implementation and Management Assessment",
        description: "The Project Implementation and Management Assessment evaluated our team beyond just the rover’s performance. We presented the complete lifecycle of our project, from ideation and design to manufacturing, testing, and iteration. Judges assessed our system engineering approach, task distribution, failure handling, and timeline management. We discussed challenges faced during development and how we adapted our strategies to overcome them. The session also allowed us to showcase technical trade-offs and design evolution. PIMA reflected our ability to work as a cohesive engineering team under real-world constraints. It validated not just what we built, but how responsibly and efficiently we built it. This assessment strengthened our understanding of large-scale engineering project execution.",
        image: "/irc/IRC 25 Day1 [DoPy] 84.jpg"
    }
];

const pad = (n) => String(n).padStart(2, '0');
const slug = (id) => `mission-${id.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;

/** The first sentence leads in a brighter tone; the rest follows. */
function splitLead(text) {
    const end = text.indexOf('. ');
    return end === -1 ? [text, ''] : [text.slice(0, end + 1), text.slice(end + 2)];
}

/** A photo of any shape in a fixed frame: the image whole, over a soft blur of itself. */
function MissionImage({ mission, index }) {
    const src = getCloudinaryUrl(mission.image);
    return (
        <figure className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-panel">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={src}
                alt={mission.title}
                className="relative h-full w-full object-contain transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
            />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-void/80 to-transparent" />
            <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-70" />
            <figcaption className="absolute inset-x-5 bottom-4 flex items-end justify-between font-mono text-[0.68rem] uppercase tracking-[0.2em] text-ink/80">
                <span className="flex items-center gap-2">
                    <span aria-hidden className="text-signal-soft">✦</span>
                    {mission.title}
                </span>
                <span>
                    <span className="text-ink">{pad(index + 1)}</span>
                    <span className="text-ink/45"> / {pad(missions.length)}</span>
                </span>
            </figcaption>
        </figure>
    );
}

function Mission({ mission, index }) {
    const flipped = index % 2 === 1;
    const [lead, rest] = splitLead(mission.description);
    return (
        <li id={slug(mission.id)} className="scroll-mt-28 border-t border-line py-16 first:border-t-0 first:pt-0 last:pb-0 md:py-24">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
                <Reveal className={`lg:col-span-6 ${flipped ? 'lg:order-2' : ''}`}>
                    <MissionImage mission={mission} index={index} />
                </Reveal>
                <div className="lg:col-span-6">
                    <Reveal>
                        <p className="eyebrow flex items-center gap-3">
                            <span className="text-signal-soft">{pad(index + 1)}</span>
                            <span aria-hidden className="h-px w-8 bg-line-strong" />
                            <span>{mission.id}</span>
                        </p>
                    </Reveal>
                    <Reveal delay={0.08}>
                        <h3 className="display mt-5 text-3xl text-ink md:text-5xl">{mission.subtitle}</h3>
                    </Reveal>
                    <Reveal delay={0.14}>
                        <p className="mt-7 text-lg leading-relaxed text-ink/90">{lead}</p>
                        {rest && <p className="mt-4 leading-relaxed text-mute">{rest}</p>}
                    </Reveal>
                </div>
            </div>
        </li>
    );
}

/** IRC's four missions, as the team approached each one. */
export function IRCApproachSection() {
    return (
        <section id="approach" className="relative scroll-mt-20 border-t border-line bg-void py-24 md:py-32">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
                    <SectionHeading
                        index="02"
                        eyebrow="Missions"
                        title={
                            <>
                                Our approach
                                <br />
                                to missions
                            </>
                        }
                    />
                    <Reveal delay={0.12}>
                        <nav aria-label="Missions" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4 lg:w-[30rem]">
                            {missions.map((mission, index) => (
                                <a
                                    key={mission.id}
                                    href={`#${slug(mission.id)}`}
                                    className="group flex flex-col gap-2 bg-void px-4 py-4 transition-colors duration-300 hover:bg-panel-2"
                                >
                                    <span className="font-mono text-[0.68rem] tracking-[0.2em] text-dim transition-colors group-hover:text-mars-soft">{pad(index + 1)}</span>
                                    <span className="text-sm font-medium text-ink">{mission.id}</span>
                                </a>
                            ))}
                        </nav>
                    </Reveal>
                </div>

                <ol className="mt-20 md:mt-28">
                    {missions.map((mission, index) => (
                        <Mission key={mission.id} mission={mission} index={index} />
                    ))}
                </ol>
            </div>
        </section>
    );
}
