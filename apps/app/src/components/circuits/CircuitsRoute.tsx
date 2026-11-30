"use client";

import { notFound } from "next/navigation";
import { useFeatures } from "@/data";
import { PushedUnderV5 } from "../v5/PushedUnderV5";
import { Circuits } from "./Circuits";

/** With `circuits` off there is no tab, so a deep link to /circuits shows the normal 404 screen (DESIGN.md §3). Under v5 Circuits is a pushed screen (a row on Profile), so the route draws it. */
export function CircuitsRoute() {
  const features = useFeatures();
  if (features.ready && !features.on("circuits")) notFound();
  return <PushedUnderV5><Circuits /></PushedUnderV5>;
}
