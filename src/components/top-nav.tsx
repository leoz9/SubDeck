import { LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export function TopNav({ email }: { email?: string | null }) {
  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-4">
      <div className="liquid-glass flex h-16 items-center justify-between gap-3 rounded-full px-4 sm:px-5">
        <div>
          <p className="text-sm font-medium">SubDeck</p>
          <p className="hidden text-xs text-muted-foreground sm:block">
            {email ?? "Local preview mode"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <Link href="/subscriptions/new">
              <Plus className="size-4" />
              Add
            </Link>
          </Button>
          <ThemeToggle />
          {email ? (
            <form action={signOut}>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
              </Button>
            </form>
          ) : null}
        </div>
      </div>
    </header>
  );
}
