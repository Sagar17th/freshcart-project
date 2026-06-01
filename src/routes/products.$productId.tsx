import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getProduct } from "@/lib/products.functions";
import { addToCart } from "@/lib/cart.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingCart, ArrowLeft, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth.context";
import { toast } from "sonner";

export const Route = createFileRoute("/products/$productId")({
  head: ({ params }) => ({
    meta: [
      { title: `Product — FreshCart` },
      { name: "description", content: "Product details" },
    ],
  }),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { productId } = Route.useParams();
  const fetchProduct = useServerFn(getProduct);
  const { isAuthenticated } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => fetchProduct({ data: { id: productId } }),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  const product = data?.product;
  if (!product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-muted-foreground">Product not found.</p>
        <Link to="/products">
          <Button variant="outline" className="mt-4"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Products</Button>
        </Link>
      </div>
    );
  }

  const handleAdd = async () => {
    if (!isAuthenticated) {
      toast.info("Please sign in to add items to cart");
      return;
    }
    setAdding(true);
    try {
      await addToCart({ data: { productId: product.id, quantity } });
      toast.success(`Added ${quantity} to cart`);
    } catch {
      toast.error("Failed to add");
    }
    setAdding(false);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link to="/products">
        <Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
      </Link>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-muted">
          <img
            src={product.image_url ?? "https://placehold.co/600"}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <Badge variant="secondary" className="mb-2">{product.category?.name}</Badge>
          <h1 className="font-serif text-4xl font-bold text-foreground">{product.name}</h1>
          <p className="mt-4 text-muted-foreground">{product.description}</p>
          <div className="mt-6 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-primary">${Number(product.price).toFixed(2)}</span>
            <span className="text-muted-foreground">/ {product.unit}</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</p>

          {product.stock > 0 && (
            <div className="mt-6 flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus className="h-4 w-4" /></Button>
                <span className="w-8 text-center font-medium">{quantity}</span>
                <Button variant="outline" size="icon" onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}><Plus className="h-4 w-4" /></Button>
              </div>
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={handleAdd} disabled={adding}>
                <ShoppingCart className="mr-2 h-5 w-5" />
                {adding ? "Adding..." : "Add to Cart"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
