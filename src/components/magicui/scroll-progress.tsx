"use client"

import { motion, useScroll, type MotionProps } from "motion/react"

import { cn } from "@/lib/utils"

interface ScrollProgressProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  keyof MotionProps
> {
  /** Ref to the root element. */
  ref?: React.Ref<HTMLDivElement>
  /** The element that scrolls, when it is not the window. */
  container?: React.RefObject<HTMLElement | null>
}

export function ScrollProgress({
  className,
  ref,
  container,
  ...props
}: ScrollProgressProps) {
  const { scrollYProgress } = useScroll({ container })

  return (
    <motion.div
      ref={ref}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-px origin-left bg-linear-to-r from-[#A97CF8] via-[#F38CB8] to-[#FDCC92]",
        className
      )}
      style={{
        scaleX: scrollYProgress,
      }}
      {...props}
    />
  )
}
