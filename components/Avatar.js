"use client";

import { useEffect, useState } from "react";

export const DEFAULT_AVATAR =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#cfd8d2"/><circle cx="32" cy="24" r="11" fill="#8a9a90"/><path d="M10 62c2-16 12-22 22-22s20 6 22 22z" fill="#8a9a90"/></svg>'
  );

// Round avatar. Empty or broken URLs fall back to the default icon.
export default function Avatar({ src, size }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  return (
    <img
      className="av"
      src={!src || failed ? DEFAULT_AVATAR : src}
      alt=""
      style={size ? { width: size, height: size } : undefined}
      onError={() => setFailed(true)}
    />
  );
}
