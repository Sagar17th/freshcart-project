import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCategories, getProducts } from "@/lib/products.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Search } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth.context";
import { addToCart } from "@/lib/cart.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "Shop — FreshCart" },
      { name: "description", content: "Browse our full range of fresh organic groceries." },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const search = Route.useSearch();
  const [activeCategory, setActiveCategory] = useState<string | null>((search as any)?.category ?? null);
  const [query, setQuery] = useState("");
  const { isAuthenticated } = useAuth();

  const fetchProducts = useServerFn(getProducts);
  const fetchCategories = useServerFn(getCategories);

  const { data: productsData, isLoading } = useQuery({
    queryKey: ["products", activeCategory, query],
    queryFn: () =>
      fetchProducts({
        data: {
          categorySlug: activeCategory ?? undefined,
          search: query || undefined,
        },
      }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: () => fetchCategories({}),
  });

  const products = productsData?.products ?? [];
  const categories = categoriesData?.categories ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="mb-6 font-serif text-3xl font-bold text-foreground">All Products</h1>

      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={activeCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveCategory(null)}
          >
            All
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat.id}
              variant={activeCategory === cat.slug ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(cat.slug)}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className="text-center text-muted-foreground">No products found.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} isAuthenticated={isAuthenticated} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductCard({ product, isAuthenticated }: { product: any; isAuthenticated: boolean }) {
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    if (!isAuthenticated) {
      toast.info("Please sign in to add items to cart");
      return;
    }
    setAdding(true);
    try {
      await addToCart({ data: { productId: product.id, quantity: 1 } });
      toast.success("Added to cart");
    } catch {
      toast.error("Failed to add");
    }
    setAdding(false);
  };

  return (
    <Card className="group overflow-hidden transition-shadow hover:shadow-lg">
      <CardContent className="p-0">
        <Link to="/products/$productId" params={{ productId: product.id }}>
          <div className="relative aspect-square overflow-hidden bg-muted">
            <img
              src={product.image_url ?? "https://placehold.co/400"}
              alt={product.name}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
              loading="lazy"
            />
          </div>
        </Link>
        <div className="p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">{product.category?.name}</p>
          <Link to="/products/$productId" params={{ productId: product.id }}>
            <h3 className="mt-1 font-serif text-lg font-semibold text-foreground hover:text-primary transition-colors">{product.name}</h3>
          </Link>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-lg font-bold text-primary">${Number(product.price).toFixed(2)}</span>
            <span className="text-xs text-muted-foreground">/ {product.unit}</span>
          </div>
          <Button
            size="sm"
            className="mt-3 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handleAdd}
            disabled={adding || product.stock <= 0}
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            {product.stock <= 0 ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
