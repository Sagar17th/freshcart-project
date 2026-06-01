import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCategories, getProducts } from "@/lib/products.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Search, ArrowRight, Star } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth.context";
import { addToCart } from "@/lib/cart.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FreshCart — Organic Groceries Delivered" },
      { name: "description", content: "Shop fresh organic fruits, vegetables, dairy, and more." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const fetchFeatured = useServerFn(getProducts);
  const fetchCategories = useServerFn(getCategories);
  const { isAuthenticated } = useAuth();

  const { data: featuredData } = useQuery({
    queryKey: ["featured-products"],
    queryFn: () => fetchFeatured({ data: { featured: true } }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: () => fetchCategories({}),
  });

  const featured = featuredData?.products ?? [];
  const categories = categoriesData?.categories ?? [];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-background px-4 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4 text-xs font-medium">Farm Fresh Daily</Badge>
            <h1 className="font-serif text-5xl font-bold leading-tight tracking-tight text-foreground md:text-6xl">
              Groceries from the <span className="text-primary">farm</span> to your door
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Organic fruits, vegetables, dairy & more — delivered fresh within hours.
            </p>
            <div className="mt-8 flex justify-center gap-3">
              <Link to="/products">
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  Shop Now <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-8 font-serif text-2xl font-bold text-foreground">Shop by Category</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link key={cat.id} to="/products" search={{ category: cat.slug }}>
                <Card className="group overflow-hidden transition-shadow hover:shadow-md">
                  <CardContent className="p-0">
                    <div className="relative aspect-square overflow-hidden">
                      <img
                        src={cat.image_url ?? "https://placehold.co/400"}
                        alt={cat.name}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 to-transparent p-4">
                        <span className="font-serif text-lg font-bold text-white">{cat.name}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-muted/30 px-4 py-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-8 font-serif text-2xl font-bold text-foreground">Featured Products</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} isAuthenticated={isAuthenticated} />
            ))}
          </div>
        </div>
      </section>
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
            {product.featured && (
              <div className="absolute left-2 top-2">
                <Badge className="bg-primary text-primary-foreground"><Star className="mr-1 h-3 w-3" /> Featured</Badge>
              </div>
            )}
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
