"use client";

import { useEffect } from "react";

/** Loads the 3D race once the page is on screen. If it cannot start, the visitor gets the plain page. */
export default function StartRace() {
  useEffect(() => {
    import("@/race/main.js").catch((error) => {
      console.error("The race could not start:", error);
      window.location.replace("/resume#no3d");
    });
  }, []);
  return null;
}
