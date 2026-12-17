"use client";
import WebEmbed from "./WebEmbed";
import RitualPageContent from "@/app/(tabs)/learn/RitualPageContent";

export default function WebRitual() {
  return (
    <WebEmbed maxWidth={1000} footerTagline="A small practice, tuned to the sky.">
      <RitualPageContent />
    </WebEmbed>
  );
}
