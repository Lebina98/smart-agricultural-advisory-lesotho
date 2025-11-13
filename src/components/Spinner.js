// src/components/Spinner.jsx
import React from "react";

export default function Spinner({ size = 4, color = "border-white", text }) {
  return (
    <div className="flex items-center justify-center gap-2">
      <div
        className={`animate-spin rounded-full h-${size} w-${size} border-t-2 border-solid ${color}`}
      ></div>
      {text && <span className="text-sm">{text}</span>}
    </div>
  );
}
