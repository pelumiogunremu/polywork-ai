"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Presentation,
  X,
} from "lucide-react";

const SLIDE_META = [
  { num: 1, label: "Problem" },
  { num: 2, label: "Solution & Flow" },
  { num: 3, label: "AI Build & Audit" },
  { num: 4, label: "Moat & Compare" },
  { num: 5, label: "Roadmap & Close" },
];

interface PitchDeckModalProps {
  open: boolean;
  onClose: () => void;
}

export function PitchDeckModal({ open, onClose }: PitchDeckModalProps) {
  const [slide, setSlide] = useState(1);
  const [mounted, setMounted] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset to slide 1 each time the deck opens
  useEffect(() => {
    if (open) {
      setSlide(1);
    }
  }, [open]);

  // Sync active slide into embedded deck without reloading iframe
  useEffect(() => {
    if (!open) return;
    iframeRef.current?.contentWindow?.postMessage(
      { type: "setSlide", slide },
      window.location.origin
    );
  }, [open, slide]);

  // Keyboard navigation: Left / Right / Space / Escape
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setSlide((s) => Math.min(SLIDE_META.length, s + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSlide((s) => Math.max(1, s - 1));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const currentMeta = SLIDE_META[slide - 1] ?? SLIDE_META[0];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-[#0F172A]/75 backdrop-blur-sm animate-slide-fade"
      role="dialog"
      aria-modal="true"
      aria-label="PolyWork AI 5-Slide Pitch Deck"
      onClick={onClose}
    >
      {/* Top Toolbar */}
      <div
        className="flex shrink-0 items-center justify-between border-b border-[#DCE3ED] bg-white px-5 py-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE3ED] bg-[#EDF1F7] text-[#171717]">
            <Presentation className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-serif text-[17px] font-medium leading-tight text-[#171717]">
              PolyWork AI — Pitch Deck
            </h2>
            <p className="font-mono text-[10.5px] text-[#64748B]">
              Slide {slide} of {SLIDE_META.length} · {currentMeta.label}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/polywork-ai-pitch-deck.pdf"
            target="_blank"
            rel="noopener noreferrer"
            title="Open PDF in new tab"
            aria-label="Open PDF in new tab"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3ED] bg-white text-[#475569] transition hover:border-[#171717] hover:text-[#171717]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="/polywork-ai-pitch-deck.pdf"
            download="polywork-ai-pitch-deck.pdf"
            title="Download 5-Slide PDF"
            aria-label="Download 5-Slide PDF"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3ED] bg-white text-[#475569] transition hover:border-[#171717] hover:text-[#171717]"
          >
            <Download className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close pitch deck"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3ED] bg-[#171717] text-white transition hover:bg-[#334155]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main 16:9 Slide Viewport */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-full w-full max-w-[1280px] aspect-video max-h-[calc(100vh-148px)] overflow-hidden rounded-xl border border-[#DCE3ED] bg-[#F6F8FB] shadow-2xl">
          <iframe
            ref={iframeRef}
            src="/pitch-deck.html?embed=1&slide=1"
            title="PolyWork AI Pitch Deck Slides"
            className="h-full w-full border-0 bg-[#F6F8FB]"
          />
        </div>

        {/* Side Prev / Next overlay controls (tablet & desktop) */}
        <button
          type="button"
          onClick={() => setSlide((s) => Math.max(1, s - 1))}
          disabled={slide <= 1}
          aria-label="Previous slide"
          title="Previous slide (←)"
          className="absolute left-4 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full border border-[#DCE3ED] bg-white/95 text-[#171717] shadow-sm transition hover:border-[#171717] disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex sm:h-10 sm:w-10 lg:left-6"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setSlide((s) => Math.min(SLIDE_META.length, s + 1))}
          disabled={slide >= SLIDE_META.length}
          aria-label="Next slide"
          title="Next slide (→)"
          className="absolute right-4 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full border border-[#DCE3ED] bg-white/95 text-[#171717] shadow-sm transition hover:border-[#171717] disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex sm:h-10 sm:w-10 lg:right-6"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom Slide Switcher Bar */}
      <div
        className="flex shrink-0 items-center justify-center gap-1.5 overflow-x-auto border-t border-[#DCE3ED] bg-[#EDF1F7] px-3 py-2.5 sm:gap-2 sm:px-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setSlide((s) => Math.max(1, s - 1))}
          disabled={slide <= 1}
          aria-label="Previous slide"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE3ED] bg-white text-[#171717] disabled:opacity-35 sm:hidden"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {SLIDE_META.map((item) => {
          const active = item.num === slide;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => setSlide(item.num)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition ${
                active
                  ? "bg-[#171717] text-white"
                  : "border border-[#DCE3ED] bg-white text-[#475569] hover:border-[#171717] hover:text-[#171717]"
              }`}
            >
              <span className="font-mono text-[10px] opacity-80">{item.num}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setSlide((s) => Math.min(SLIDE_META.length, s + 1))}
          disabled={slide >= SLIDE_META.length}
          aria-label="Next slide"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE3ED] bg-white text-[#171717] disabled:opacity-35 sm:hidden"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>,
    document.body
  );
}
