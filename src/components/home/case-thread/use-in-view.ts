"use client";

import { useEffect, useRef, useState } from "react";

/** Vrai dès que l'élément est entré à l'écran ; ne repasse jamais à faux (les scènes ne jouent qu'à l'entrée). */
export function useInView<T extends Element>(threshold = 0.35, rootMargin = "0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setInView(true);
      observer.disconnect();
    }, { threshold, rootMargin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);
  return { ref, inView };
}
