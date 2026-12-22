/** A strip on a post that is still a draft. Only a preview link shows drafts at all (lib/blog/preview). */
export default function DraftBanner({ status }: { status?: string | null }) {
  if (status !== "draft") return null;
  return (
    <div className="mw-draft">
      Draft for review. Only this preview link shows it, and it is not on mappedastrology.com yet.
    </div>
  );
}
