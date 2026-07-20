"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, type Variants } from "motion/react";
import { useLang } from "@/lib/i18n";
import { ScrambleText } from "@/components/ScrambleText";
import { MonitorScene } from "@/components/MonitorScene";
import { AutoSwiper } from "@/components/AutoSwiper";
import { getCurrentUser, setLastRoomPin, fetchRoom } from "@/lib/room";

const container: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

export default function Home() {
  const { t } = useLang();
  const router = useRouter();
  const [resuming, setResuming] = useState(true);

  useEffect(() => {
    const user = getCurrentUser();
    const pin = user?.lastRoomPin;
    if (!pin) {
      setResuming(false);
      return;
    }
    let cancelled = false;
    fetchRoom(pin, user.id)
      .then((room) => {
        if (cancelled) return;
        if (room) {
          router.replace(`/${pin}`);
        } else {
          setLastRoomPin(null);
          setResuming(false);
        }
      })
      .catch(() => {
        if (!cancelled) setResuming(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (resuming) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 dark:bg-stone-950" />
    );
  }

  return (
    <div className="flex flex-col flex-1 items-center min-h-screen bg-stone-50 dark:bg-stone-950 px-4 py-16 lg:px-10 xl:px-16">
      <div className="w-full max-w-sm space-y-14 lg:max-w-6xl lg:space-y-24">
        {/* Hero */}
        <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
          <motion.div
            className="w-full max-w-sm space-y-8 text-center lg:max-w-xl lg:text-left"
            variants={container}
            initial="hidden"
            animate="show"
          >
          {/* Logo / Title */}
          <motion.div variants={item} className="space-y-3">
            <motion.div
              className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-indigo-100 dark:bg-indigo-950 text-3xl lg:w-20 lg:h-20 lg:text-4xl"
              initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 18,
                delay: 0.1,
              }}
            >
              📁
            </motion.div>
            <h1 className="text-3xl font-bold text-stone-800 dark:text-stone-100 tracking-tight lg:text-6xl">
              <span className="text-5xl text-indigo-600 dark:text-indigo-400 lg:text-7xl">F</span>
              akwainaijai
            </h1>
            <p className="text-stone-400 dark:text-stone-500 text-sm font-light lg:text-lg">
              {t.home.tagline}
            </p>
          </motion.div>

          {/* Pain point */}
          <motion.div
            variants={item}
            className="relative overflow-hidden rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm px-5 py-5 text-left space-y-3"
          >
            <div className="absolute inset-y-0 left-0 w-1 bg-indigo-400 dark:bg-indigo-500" />
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-sm">
                ⚠️
              </span>
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                {t.home.painTitle}
              </p>
            </div>
            <p className="text-stone-700 dark:text-stone-200 text-sm leading-relaxed">
              {t.home.painBodyPre}
              <span className="font-semibold text-indigo-500">
                {t.home.painBodyHighlight}
              </span>
              {t.home.painBodyPost}
            </p>
            <p className="text-stone-500 dark:text-stone-400 text-xs leading-relaxed">
              {t.home.painNote}
            </p>
          </motion.div>

          {/* Actions */}
          <motion.div variants={item} className="flex flex-col gap-3 sm:flex-row lg:justify-start">
            <motion.div whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.02 }} className="sm:flex-1">
              <Link
                href="/create"
                className="flex h-13 items-center justify-center rounded-2xl bg-indigo-500 px-6 text-base font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 hover:bg-indigo-600 transition-colors"
              >
                {t.home.create}
              </Link>
            </motion.div>
            <motion.div whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.02 }} className="sm:flex-1">
              <Link
                href="/join"
                className="flex h-13 items-center justify-center rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 px-6 text-base font-semibold text-stone-700 dark:text-stone-200 shadow-sm hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
              >
                {t.home.join}
              </Link>
            </motion.div>
          </motion.div>
          </motion.div>

          {/* Monitor illustration */}
          <motion.div
            variants={item}
            initial="hidden"
            animate="show"
            className="w-64 shrink-0 lg:w-[26rem]"
          >
            <MonitorScene />
          </motion.div>
        </div>

        {/* Solution + How it works */}
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-16">
          {/* How it works */}
          <motion.div
            variants={item}
            initial="hidden"
            animate="show"
            className="w-full max-w-sm mx-auto space-y-4 text-left lg:max-w-sm lg:mx-0 lg:shrink-0"
          >
            <p className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest text-center lg:text-left lg:text-sm">
              {t.home.howItWorksTitle}
            </p>
            <div className="relative pl-6 mr-10 lg:mr-0">
              <div className="absolute left-3 top-2 bottom-2 w-px bg-stone-200 dark:bg-stone-800" />
              <div className="space-y-6">
                <div className="flex items-start">
                  <span className="beam-ring relative mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950 text-xs">
                    📁
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                      {t.home.howItWorksStep1Title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      {t.home.howItWorksStep1Text}
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-100 dark:bg-stone-900 text-xs">
                    ⏳
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                      {t.home.howItWorksStep2Title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      {t.home.howItWorksStep2Text}
                    </p>
                    <ScrambleText length={24} className="mt-2 inline-block font-mono text-sm tracking-widest text-emerald-500 dark:text-emerald-400" />
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950 text-xs">
                    🗑️
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                      {t.home.howItWorksStep3Title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      {t.home.howItWorksStep3Text}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Solution */}
          <motion.div
            variants={item}
            initial="hidden"
            animate="show"
            className="w-full max-w-sm mx-auto space-y-4 text-left lg:max-w-xl lg:flex-1"
          >
            <p className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest text-center lg:text-left lg:text-sm">
              {t.home.solutionTitle}
            </p>
            <motion.div variants={item} initial="hidden" animate="show">
              <AutoSwiper
                items={[
                  { icon: "🔒", text: t.home.feature1 },
                  { icon: "🖨️", text: t.home.feature2 },
                  { icon: "🛡️", text: t.home.feature3 },
                  { icon: "💾", text: t.home.feature4 },
                ]}
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
