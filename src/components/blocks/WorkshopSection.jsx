'use client';

import { useState } from 'react';
import { SectionHeading } from '@/components/site/SectionHeading';
import { Reveal } from '@/components/site/Reveal';

export const workshops = [
    {
        id: "Workshop - 01",
        title: "Robotics Workshop",
        subtitle: "Robotics Workshop",
        description: "A robotics workshop was organized at the rural school to introduce students to the basics of robotics, coding, and automation. Through hands-on activities, students learned to build and program simple robots, fostering creativity, problem-solving skills, and an interest in STEM education. ",
        image: "/events/team.jpg"
    },
    {
        id: "Workshop - 02",
        title: "Mentoring FTC Workshop",
        subtitle: "Mentoring FTC Workshop",
        description: "The Mentoring FTC Workshop provided hands-on experience with additive manufacturing and rapid prototyping. Participants learned about 3D modeling, printing processes, and material selection to transform designs into physical objects. The workshop encouraged creativity, innovation, and practical understanding of modern manufacturing technologies.",
        image: " "
    },
    {
        id: "Workshop - 03",
        title: "Matlabs Mathworks Workshop",
        subtitle: "MATLAB & Simulink Workshop",
        description: "Teaching the fundamentals of 3D modelling and topology optimization. Participants designed lightweight rover components using industry-standard software.",
        image: "/events/image copy 16.png"
    },
    {
        id: "Workshop - 04",
        title: "",
        subtitle: "BXE Arduino Workshop",
        description: "The BXE Arduino Workshop offered a practical introduction to embedded systems and microcontroller-based development. Participants gained hands-on experience with Arduino programming, circuit design, and real-time hardware interfacing. The workshop strengthened foundational concepts while encouraging innovation, problem-solving, and application-oriented learning.",
        image: "/events/image copy 17.png"
    },
    {
        id: "Workshop - 05",
        title: "Quadruped Introduction Workshop",
        subtitle: "Quadruped Introduction Workshop",
        description: "The Quadruped Introduction Workshop provided an engaging overview of legged robotic systems and their real-world applications. Participants learned about quadruped robot mechanics, control concepts, and basic locomotion principles through interactive sessions. The workshop sparked interest in advanced robotics while building a strong foundation in modern robotic mobility systems.",
        image: "/events/image copy 18.png"
    },
    {
        id: "Workshop - 06",
        title: "Sensor Interfacing Workshop",
        subtitle: "Sensor Interfacing Workshop",
        description: "The Sensor Interfacing Workshop focused on understanding and implementing various sensors used in modern electronic and robotic systems. Participants gained hands-on experience in connecting, calibrating, and reading data from sensors using microcontrollers. The workshop enhanced practical knowledge of real-time data acquisition and its role in intelligent system design.",
        image: "/events/image copy 20.png"
    },
    {
        id: "Workshop - 07",
        title: "Pneumatic Systems Workshop: Fundamentals of Industrial Automation",
        subtitle: "Pneumatic Systems Workshop: Fundamentals of Industrial Automation",
        description: "The Pneumatic Systems Workshop introduced participants to the principles and applications of pneumatic technology in industrial automation. The session covered components, circuit design, and working mechanisms through practical demonstrations. It provided valuable insights into how pneumatic systems are used for efficient, safe, and reliable automation solutions.",
        image: "/events/image copy 21.png"
    },
    {
        id: "Workshop - 08",
        title: "Microcontroller Workshop",
        subtitle: "Microcontroller Workshop",
        description: "The Microcontroller Workshop offered a hands-on introduction to programming and interfacing microcontrollers for real-world applications. Participants explored core concepts such as digital I/O, communication protocols, and peripheral integration. The workshop strengthened embedded systems fundamentals while encouraging practical problem-solving and innovation.",
        image: "/events/image copy 22.png"
    },
    {
        id: "Workshop - 09",
        title: "Microcontroller Workshop",
        subtitle: "3D Printing Technology Workshop: Turning Ideas into Reality",
        description: "The 3D Printing Technology Workshop provided hands-on experience with additive manufacturing and rapid prototyping. Participants learned about 3D modeling, printing processes, and material selection to transform designs into physical objects. The workshop encouraged creativity, innovation, and practical understanding of modern manufacturing technologies.",
        image: "/events/image copy 23.png"
    }
];

const pad = (n) => String(n).padStart(2, '0');

/** A workshop: its photo (or a blueprint plate when there is none), number, heading and write-up. */
function WorkshopCard({ item, index }) {
    const [failed, setFailed] = useState(false);
    const src = item.image?.trim();
    const label = item.subtitle || item.title;

    return (
        <article className="group flex h-full flex-col">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line bg-panel">
                {src && !failed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={src}
                        alt={label}
                        loading="lazy"
                        decoding="async"
                        onError={() => setFailed(true)}
                        className="h-full w-full object-cover transition-transform duration-1000 ease-out-expo group-hover:scale-[1.04]"
                    />
                ) : (
                    <div className="grid-lines flex h-full w-full items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/logo.png" alt="" width={96} height={96} className="h-14 w-auto opacity-20 brightness-0 invert" />
                    </div>
                )}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void/50 to-transparent" />
                <span aria-hidden className="corners pointer-events-none absolute inset-3 rounded-lg opacity-60" />
                <span aria-hidden className="absolute left-4 top-4 rounded-full bg-void/60 px-2 py-0.5 font-mono text-[0.625rem] tracking-[0.18em] text-mute backdrop-blur-sm">
                    {pad(index + 1)}
                </span>
            </div>

            <div className="mt-6 flex flex-1 flex-col">
                <p className="eyebrow flex items-center gap-3">
                    <span aria-hidden className="h-px w-6 bg-signal-soft/60" />
                    <span className="text-signal-soft">{item.id}</span>
                </p>
                <h3 className="mt-4 text-xl font-semibold leading-snug tracking-[-0.02em] text-balance text-ink md:text-2xl">{item.subtitle}</h3>
                <p className="mt-4 text-[0.95rem] leading-relaxed text-mute">{item.description}</p>
            </div>
        </article>
    );
}

export function WorkshopSection({ index = '02' }) {
    return (
        <section id="workshops" className="scroll-mt-20 border-t border-line py-24 md:py-32">
            <div className="mx-auto max-w-7xl px-6 md:px-10">
                <SectionHeading
                    index={index}
                    eyebrow={`${pad(workshops.length)} sessions`}
                    title="Workshops"
                />
                <div className="mt-14 grid gap-x-6 gap-y-16 md:mt-20 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-20">
                    {workshops.map((item, idx) => (
                        <Reveal key={item.id} delay={(idx % 3) * 0.08} y={24}>
                            <WorkshopCard item={item} index={idx} />
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
