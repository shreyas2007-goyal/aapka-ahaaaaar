"use client";

import React from "react";

interface BackgroundVideoProps {
  theme?: "light" | "dark";
}

export const BackgroundVideo: React.FC<BackgroundVideoProps> = ({ theme = "light" }) => {
  return (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none">
      {/* Base Canvas */}
      <div
        className={`absolute inset-0 transition-colors duration-300 ${ theme === "dark" ? "bg-black" : "bg-[#F8FAFC]" }`}
      />

      {/* Atmospheric Soft Light Accents - Subtle & Vibrant without lifting black levels */}
      {theme === "dark" && (
        <>
          
        </>
      )}
    </div>
  );
};
