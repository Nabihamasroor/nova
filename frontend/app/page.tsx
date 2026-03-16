'use client';
import { useRef, useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';

const Visuals = dynamic(() => import('./components/visuals'), { ssr: false });

// Using the logic once to handle both sets of buttons
function CTAButtons({ className = "" }: { className?: string }) {
  const router = useRouter();
  return (
    <div className={`flex gap-4 items-center ${className}`}>
      <button 
        onClick={() => router.push('/automations')}
        className="bg-gray-900 text-white px-8 py-3 text-xs font-bold tracking-widest uppercase rounded-full hover:bg-purple-200 hover:text-black transition-all shadow-xl cursor-pointer"
      >
        GET STARTED
      </button>
      <button 
        onClick={() => router.push('/dashboard')}
        className="bg-purple-500 text-white px-8 py-3 text-xs font-bold tracking-widest uppercase rounded-full hover:bg-purple-200 hover:text-black transition-all shadow-xl cursor-pointer border border-transparent hover:border-purple-300"
      >
        LAUNCH DASHBOARD →
      </button>
    </div>
  );
}

function Typewriter({ text }: { text: string }) {
  const [displayedText, setDisplayedText] = useState("");
  const [hasRun, setHasRun] = useState(false);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });

  useEffect(() => {
    if (isInView && !hasRun) {
      let i = 0;
      const interval = setInterval(() => {
        setDisplayedText(text.slice(0, i));
        i++;
        if (i > text.length) {
          clearInterval(interval);
          setHasRun(true);
        }
      }, 25);
      return () => clearInterval(interval);
    }
  }, [isInView, text, hasRun]);

  return (
    <div ref={ref} className="min-h-[30px]">
      <p className="text-xl text-gray-500 font-light tracking-wide max-w-sm">
        {displayedText}
        <span className="inline-block w-[2px] h-5 ml-1 bg-purple-400 animate-pulse align-middle" />
      </p>
    </div>
  );
}

export default function LandingPage() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const heroOpacity = useTransform(scrollYProgress, [0, 0.05], [1, 0]);
  const heroDisplay = useTransform(scrollYProgress, [0, 0.05], ["flex", "none"]);

  const featureSections = [
    { title: "QA Testing", desc: "Autonomous AI agents for end-to-end testing." },
    { title: "Data Extraction", desc: "Parse web layouts into clean JSON instantly." },
    { title: "Form Filling", desc: "Automate data entry with human-like precision." },
    { title: "Appointments", desc: "Navigate complex scheduling flows autonomously." }
  ];

  return (
    <div ref={containerRef} className="bg-white text-gray-900 relative overflow-x-hidden">
      <div className="fixed inset-0 z-0 h-screen w-full pointer-events-none opacity-40">
        <Visuals />
      </div>

      {/* HERO SECTION */}
      <section className="relative z-10 h-screen flex flex-col justify-center px-10 md:px-32">
        <h1 className="text-9xl font-black italic tracking-tighter uppercase leading-none text-gray-900">
          NOVA <span className="text-purple-500">HUB</span>
        </h1>
        
        <motion.div style={{ opacity: heroOpacity, display: heroDisplay }} className="mt-10 flex flex-col items-start">
          <CTAButtons />
          <p className="mt-6 text-[10px] uppercase tracking-[0.4em] text-gray-400 font-mono animate-pulse">
            Scroll to explore
          </p>
        </motion.div>
      </section>

      {/* FEATURES */}
      <div className="relative z-10 space-y-40">
        {featureSections.map((feature, i) => (
          <section key={i} className="flex items-center px-10 md:px-32">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="max-w-2xl border-l-4 border-purple-500 pl-8"
            >
              <h2 className="text-6xl font-black text-gray-900 uppercase italic mb-4 tracking-tighter">
                {feature.title}
              </h2>
              <Typewriter text={feature.desc} />
            </motion.div>
          </section>
        ))}
      </div>

      {/* FOOTER - Tightened spacing */}
      <section className="relative z-10 py-24 flex items-center px-10 md:px-32">
        <CTAButtons />
      </section>
    </div>
  );
}