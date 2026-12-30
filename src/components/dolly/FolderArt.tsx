"use client";

import { getMoonPhase, getMoonPhaseImage } from "@/lib/celestialCalendar";
import { TOPIC_INFO, isOwnFolder, type DollyTopic, type FolderId } from "@/lib/dollyTopics";
import { Icon } from "./icons";

/** A folder's picture. The sky folder shows tonight's real moon. */
export default function FolderArt({ folder, size, className = "", style }: {
  folder: FolderId; size: number; className?: string; style?: React.CSSProperties;
}) {
  if (isOwnFolder(folder)) {
    return <span className={`inline-flex items-center justify-center ${className}`} style={{ width: size, height: size, color: "var(--dl-acc)", ...style }}><Icon name="folder" size={Math.round(size * 0.72)} width={1.4} /></span>;
  }
  const topic = folder as DollyTopic;
  const card = topic === "tarot";
  const src = topic === "sky" ? getMoonPhaseImage(getMoonPhase(new Date()).phase) : TOPIC_INFO[topic].art;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src} alt="" aria-hidden="true" draggable={false}
      className={`shrink-0 ${className}`}
      style={card
        ? { height: size, width: "auto", borderRadius: Math.max(3, size * 0.06), boxShadow: "0 2px 7px rgba(0,0,0,.3)", ...style }
        : { width: size, height: size, objectFit: "contain", ...style }}
    />
  );
}
