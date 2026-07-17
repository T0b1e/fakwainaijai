"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";

type AutoSwiperProps = {
  items: { icon: string; text: string }[];
};

export function AutoSwiper({ items }: AutoSwiperProps) {
  return (
    <Swiper
      modules={[Autoplay]}
      spaceBetween={12}
      slidesPerView={2}
      rewind
      grabCursor
      autoplay={{ delay: 3000, disableOnInteraction: false, reverseDirection: true }}
      breakpoints={{
        1024: { slidesPerView: 3, spaceBetween: 16 },
      }}
    >
      {items.map(({ icon, text }) => (
        <SwiperSlide key={text}>
          <div className="flex flex-col items-start gap-2 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-4 py-4 shadow-sm lg:px-5 lg:py-5">
            <span className="text-xl leading-none lg:text-2xl">{icon}</span>
            <p className="text-stone-600 dark:text-stone-300 text-xs leading-relaxed lg:text-sm">
              {text}
            </p>
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
