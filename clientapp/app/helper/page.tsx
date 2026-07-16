"use client";

import { useLang } from "@/lib/i18n";
import { motion, Variants } from "motion/react";
import Link from "next/link";

export default function HelperPage() {
  const { t } = useLang();

  const item: Variants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
  };

  return (
    <div className="flex flex-col flex-1 items-center px-4 py-16">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-stone-800 dark:text-stone-100">
            {t.helper.title}
          </h1>
          <p className="text-stone-400 text-sm">{t.helper.subtitle}</p>
        </div>
        <div className="space-y-4">
          {t.helper.steps.map(({ icon, title, text }) => (
            <div
              key={title}
              className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900"
            >
              <span className="text-xl leading-none mt-0.5">{icon}</span>
              <div>
                <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                  {title}
                </p>
                <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <motion.div variants={item} className="flex flex-col gap-3">
          <motion.div whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.02 }}>
            <Link
              href="/create"
              className="flex h-13 items-center justify-center rounded-2xl bg-indigo-500 px-6 text-base font-semibold text-white shadow-md shadow-indigo-200 dark:shadow-indigo-950 hover:bg-indigo-600 transition-colors"
            >
              {t.home.createNow}
            </Link>
          </motion.div>
          <motion.div whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.02 }}>
            <Link
              href="/join"
              className="flex h-13 items-center justify-center rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 px-6 text-base font-semibold text-stone-700 dark:text-stone-200 shadow-sm hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
            >
              {t.home.join}
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
