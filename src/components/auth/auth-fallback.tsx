import { Wordmark } from "@/components/brand";

/*
  The server-rendered stand-in for the sign-in and sign-up screens. The real
  screen reads the URL, so it renders in the browser; this keeps the page's h1
  and layout in the first HTML for search engines and slow phones.
*/
export function AuthFallback({ mode }: { mode: "signin" | "signup" }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-16 shrink-0 items-center px-5 lg:px-6 app:hidden">
        <Wordmark compact />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-8">
        <div className="flex w-full max-w-[360px] flex-col gap-5">
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-[30px] leading-tight font-semibold">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
            <p className="text-[16px] text-muted">
              {mode === "signin" ? "Pick up where you left off: today's plan or your shop." : "Free to use for eaters, vendors and suppliers."}
            </p>
          </div>
          <div aria-hidden className="flex flex-col gap-3">
            <div className="h-12 animate-pulse rounded-control bg-line motion-reduce:animate-none" />
            <div className="h-12 animate-pulse rounded-control bg-line motion-reduce:animate-none" />
          </div>
        </div>
      </main>
    </div>
  );
}
