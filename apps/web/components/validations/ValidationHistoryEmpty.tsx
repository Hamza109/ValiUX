import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export function ValidationHistoryEmpty() {
  return (
    <EmptyState
      title="No validations yet"
      description="Submit a Figma frame from the dashboard to run your first UX validation. Completed jobs will appear here with links to their reports."
      action={
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-control font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800 focus-visible:ring-brand-500 px-4 py-2.5 text-sm gap-2"
        >
          Start a validation
        </Link>
      }
    />
  );
}
