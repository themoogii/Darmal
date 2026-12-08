import {useEffect, type RefObject} from "react";

/** A restrained adaptation of Fullstack-Empire's GSAP reveal/scroll vocabulary.
 * Native scroll and visible HTML are the baseline; all GSAP state is scoped. */
export function useHomeMotion(root: RefObject<HTMLElement | null>, ready: boolean, phone: boolean) {
  useEffect(() => {
    if (!ready || phone || !root.current) return;
    let alive = true, dispose: (() => void) | undefined;
    const el = root.current;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{gsap}, {ScrollTrigger}]) => {
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      dispose = () => media.revert();
      media.add("(prefers-reduced-motion: no-preference) and (forced-colors: none)", () => {
        const ctx = gsap.context(() => {
          const css = getComputedStyle(el);
          const distance = parseFloat(css.getPropertyValue("--motion-rise"));
          const duration = parseFloat(css.getPropertyValue("--motion-reveal-seconds"));
          const stagger = parseFloat(css.getPropertyValue("--motion-stagger-seconds"));
          // Refreshes/restored scroll positions never replay a hero above the viewport.
          if (el.getBoundingClientRect().top >= 0) {
            gsap.from(".home-kicker, .home-title .vfc-word, .home-intro", {
              y: distance, duration, stagger, ease: "power3.out", clearProps: "transform",
            });
            gsap.from(".home-title .vfc-word:last-child", {
              clipPath: "inset(0 100% 0 0)", duration, ease: "circ.out", clearProps: "clipPath",
            });
          }
          for (const node of el.querySelectorAll<HTMLElement>(".home-font, .home-category, .home-project")) {
            gsap.from(node, {y: distance, duration, ease: "power2.out", clearProps: "transform",
              scrollTrigger: {trigger: node, start: "top 95%", once: true}});
          }
          for (const band of el.querySelectorAll<HTMLElement>(".home-section-rule")) {
            gsap.from(band, {scaleX: 0, transformOrigin: "left center", duration, ease: "circ.out", clearProps: "transform,transformOrigin",
              scrollTrigger: {trigger: band, start: "top 95%", once: true}});
          }
          // A small specimen drift echoes the reference's product parallax.
          // It changes presentation only; catalogue shaping/weight stay native.
          if (el.querySelector(".home-showcase")) {
            gsap.fromTo(".home-font-word", {y: distance / 2}, {y: -distance / 2, ease: "none",
              scrollTrigger: {trigger: ".home-showcase", start: "top bottom", end: "bottom top", scrub: true}});
          }
        }, el);
        return () => ctx.revert();
      });
    }).catch(() => { /* The complete page remains usable without the enhancement. */ });
    return () => {alive = false;dispose?.();};
  }, [root, ready, phone]);
}
