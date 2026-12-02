"use client";

import TextEngine from "spring-text-engine";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { Rise } from "./motion";
import { GRADIENT_TEXT } from "./styles";

/**
 * The sign-in's `<h1>` (ADR-0050): "Welcome back" writes itself in letter by
 * letter (spring-text-engine, `once`), then the desk's name rises in the
 * ivy gradient. The gradient sits on a whole word — per-letter spans would
 * each clip their own slice of it.
 */
export const LoginHeadline = ({ id, brand }: { id: string; brand: string }) => {
  const still = useMotionOff();
  return (
    <h1 id={id} className="flex flex-col text-[2rem] font-medium leading-[1.05] tracking-[-0.02em] sm:text-[2.25rem]">
      {still ? (
        <span>Welcome back</span>
      ) : (
        <TextEngine
          tag="span"
          mode="once"
          letterIn={{ opacity: 1, y: 0 }}
          letterOut={{ opacity: 0, y: 10 }}
          letterStagger={28}
          letterConfig={{ tension: 220, friction: 22 }}
        >
          Welcome back
        </TextEngine>
      )}
      <Rise order={6}>
        <span className={GRADIENT_TEXT}>to {brand}.</span>
      </Rise>
    </h1>
  );
};
