/** A strip on a post that is still a draft. Only a preview link shows drafts at all (lib/blog/preview). */
export default function DraftBanner({ status }: { status?: string | null }) {
  if (status !== "draft") return null;
  return (
    <div className="sticky top-[57px] z-[9] text-center text-[13px] font-semibold py-2 px-4" style={{ background: "#c9a961", color: "#14110E" }}>
      Draft for review. Only this preview link shows it, and it is not on mappedastrology.com yet.
    </div>
  );
}
