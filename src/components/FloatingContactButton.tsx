"use client";

import { useState, useEffect, useRef } from "react";
import { FaPhoneAlt } from "react-icons/fa";
import { SiVodafone } from "react-icons/si";
import { IoClose } from "react-icons/io5";
import Image from "next/image";
import kyivstarLogo from "./../../public/images/phones/kyivstar.jpeg";
import { useTranslations } from "next-intl";

// Duration of one text/icon display cycle
const TEXT_CYCLE_MS = 5000;

export default function FloatingContactButton() {
  const [open, setOpen] = useState(false);
  const [showText, setShowText] = useState(false);
  const [animate, setAnimate] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const t = useTranslations("FloatingContactButton");

  // Detect mobile mode
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Close on click outside the block (mobile only)
  useEffect(() => {
    if (!isMobile || !open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobile, open]);

  // Toggle between text and icon
  useEffect(() => {
    const interval = setInterval(() => setShowText((prev) => !prev), TEXT_CYCLE_MS);
    return () => clearInterval(interval);
  }, []);

  // Vibration animation — with a delay proportional to the icon's appearance,
  // rather than firing right when the text disappears
  useEffect(() => {
    if (showText) return;

    let stopId: ReturnType<typeof setTimeout>;
    const startId = setTimeout(() => {
      setAnimate(true);
      stopId = setTimeout(() => setAnimate(false), 1000);
    }, TEXT_CYCLE_MS / 2);

    return () => {
      clearTimeout(startId);
      clearTimeout(stopId);
    };
  }, [showText]);

  // Operator buttons
  const buttons = [
    {
      icon: <SiVodafone className={isMobile ? "w-5 h-5" : "w-7 h-7"} />,
      bg: "bg-red-600",
      href: "tel:+380000000003",
      label: "Vodafone",
      close: false,
    },
    {
      icon: (
        <Image
          src={kyivstarLogo}
          alt="Kyivstar"
          className={`rounded-full object-cover ${
            isMobile ? "w-5 h-5" : "w-7 h-7"
          }`}
        />
      ),
      bg: "bg-blue-600",
      href: "tel:+380000000001",
      label: "Kyivstar",
      close: false,
    },
  ];

  const mobileButtons = [
    ...buttons,
    {
      icon: <IoClose className={isMobile ? "w-5 h-5" : "w-7 h-7"} />,
      bg: "bg-gray-700",
      href: "#",
      label: "Close",
      close: true,
    },
  ];

  const mainButtonSize = isMobile ? "48px" : "56px";
  const gapSize = isMobile ? "6px" : "16px";

  return (
    <div
      ref={containerRef}
      className="fixed flex items-center z-50 transition-all duration-300"
      style={{
        bottom: isMobile ? "194px" : "216px",
        left: isMobile ? "16px" : "48px",
        gap: gapSize,
      }}
      onMouseLeave={() => !isMobile && setOpen(false)}
    >
      {/* Main button */}
      <div
        className={`rounded-full bg-purple-900 flex items-center justify-center text-white text-lg cursor-pointer transition-all duration-500 relative overflow-hidden ${
          open ? "opacity-100" : "opacity-60"
        }`}
        style={{
          width: mainButtonSize,
          height: mainButtonSize,
        }}
        onClick={() => isMobile && setOpen((prev) => !prev)}
        onMouseEnter={() => !isMobile && setOpen(true)}
      >
        <span
          className={`absolute inset-0 flex items-center justify-center text-xs px-2 text-center transition-opacity duration-700 ${
            showText ? "opacity-100" : "opacity-0"
          }`}
          style={{
            fontSize: isMobile ? "8px" : "12px",
          }}
        >
          {t("contactButtonLabel")}
        </span>

        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${
            showText ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className={animate ? "vibrate-once" : ""}>
            <FaPhoneAlt className="text-2xl" />
          </div>
        </div>
      </div>

      {/* Operator buttons */}
      <div className="flex items-center" style={{ gap: gapSize }}>
        {(isMobile ? mobileButtons : buttons).map((btn, idx) => (
          <a
            key={idx}
            href={btn.close ? "#" : btn.href}
            title={btn.label}
            onClick={(e) => {
              if (btn.close) {
                e.preventDefault();
                setOpen(false);
              }
            }}
            className={`rounded-full flex items-center justify-center text-white text-2xl cursor-pointer transform transition-all duration-300 ${btn.bg}`}
            style={{
              width: mainButtonSize,
              height: mainButtonSize,
              transitionDelay: open
                ? `${idx * 100}ms`
                : `${(buttons.length - idx) * 100}ms`,
              opacity: open ? 1 : 0,
              transform: open ? "translateX(0)" : "translateX(-2rem)",
              pointerEvents: open ? "auto" : "none",
            }}
          >
            {btn.icon}
          </a>
        ))}
      </div>

      {/* Vibration animation */}
      <style jsx>{`
        @keyframes vibrateOnce {
          0% {
            transform: rotate(0deg);
          }
          20% {
            transform: rotate(-10deg);
          }
          40% {
            transform: rotate(10deg);
          }
          60% {
            transform: rotate(-10deg);
          }
          80% {
            transform: rotate(10deg);
          }
          100% {
            transform: rotate(0deg);
          }
        }
        .vibrate-once {
          display: inline-block;
          animation: vibrateOnce 0.35s ease-in-out 1;
          transform-origin: center center;
        }
      `}</style>
    </div>
  );
}
