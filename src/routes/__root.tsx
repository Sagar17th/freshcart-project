import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider, useAuth } from "../lib/auth.context";
import { ShoppingCart, Leaf, User, Menu, X, LogOut, PackageSearch } from "lucide-react";
import { useState } from "react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "FreshCart — Organic Groceries Delivered" },
      { name: "description", content: "Shop fresh organic fruits, vegetables, dairy, and more. Fast delivery, farm-fresh quality." },
      { name: "author", content: "FreshCart" },
      { property: "og:title", content: "FreshCart — Organic Groceries Delivered" },
      { property: "og:description", content: "Shop fresh organic fruits, vegetables, dairy, and more. Fast delivery, farm-fresh quality." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@freshcart" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=DM+Serif+Display&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="min-h-screen bg-background">
          <Navbar />
          <main>
            <Outlet />
          </main>
          <Footer />
        </div>
        <Toaster position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setCartCount(0);
      return;
    }
    import("@/lib/cart.functions").then((mod) => {
      mod.getCartCount({}).then((res) => setCartCount(res.count));
    });
  }, [isAuthenticated]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-primary">
          <Leaf className="h-6 w-6" />
          <span className="font-serif">FreshCart</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link to="/" className="text-sm font-medium text-foreground hover:text-primary transition-colors" activeProps={{ className: "text-primary font-semibold" }}>
            Home
          </Link>
          <Link to="/products" className="text-sm font-medium text-foreground hover:text-primary transition-colors" activeProps={{ className: "text-primary font-semibold" }}>
            Products
          </Link>
          <Link to="/cart" className="relative text-sm font-medium text-foreground hover:text-primary transition-colors" activeProps={{ className: "text-primary font-semibold" }}>
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {cartCount}
              </span>
            )}
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/orders" className="text-sm font-medium text-foreground hover:text-primary transition-colors" activeProps={{ className: "text-primary font-semibold" }}>
                <span className="flex items-center gap-1"><PackageSearch className="h-4 w-4" /> Orders</span>
              </Link>
              <Link to="/profile" className="text-sm font-medium text-foreground hover:text-primary transition-colors" activeProps={{ className: "text-primary font-semibold" }}>
                <span className="flex items-center gap-1"><User className="h-4 w-4" /> Profile</span>
              </Link>
              {isAdmin && (
                <Link to="/admin" className="text-sm font-medium text-foreground hover:text-primary transition-colors" activeProps={{ className: "text-primary font-semibold" }}>
                  Admin
                </Link>
              )}
              <button
                onClick={() => logout()}
                className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-destructive transition-colors"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
              Sign In
            </Link>
          )}
        </nav>

        <button className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            <Link to="/" className="text-sm font-medium" onClick={() => setMobileOpen(false)}>Home</Link>
            <Link to="/products" className="text-sm font-medium" onClick={() => setMobileOpen(false)}>Products</Link>
            <Link to="/cart" className="text-sm font-medium" onClick={() => setMobileOpen(false)}>Cart</Link>
            {isAuthenticated ? (
              <>
                <Link to="/orders" className="text-sm font-medium" onClick={() => setMobileOpen(false)}>Orders</Link>
                <Link to="/profile" className="text-sm font-medium" onClick={() => setMobileOpen(false)}>Profile</Link>
                {isAdmin && <Link to="/admin" className="text-sm font-medium" onClick={() => setMobileOpen(false)}>Admin</Link>}
                <button onClick={() => { logout(); setMobileOpen(false); }} className="text-left text-sm font-medium text-muted-foreground">Logout</button>
              </>
            ) : (
              <Link to="/login" className="text-sm font-medium" onClick={() => setMobileOpen(false)}>Sign In</Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2 text-lg font-bold text-primary">
            <Leaf className="h-5 w-5" />
            <span className="font-serif">FreshCart</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} FreshCart. Fresh groceries, delivered.
          </p>
          <div className="flex gap-4">
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">Home</Link>
            <Link to="/products" className="text-sm text-muted-foreground hover:text-foreground">Products</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
