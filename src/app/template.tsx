import { ViewTransition } from "react";

// Re-mounts on every navigation, so each route change plays a short
// crossfade with a small rise (CSS in globals.css). Headers, the app
// shell and the footer are named separately and stay still.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
