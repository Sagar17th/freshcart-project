import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getCart, updateCartItem, removeFromCart } from "@/lib/cart.functions";
import { createOrder } from "@/lib/orders.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth.context";

export const Route = createFileRoute("/cart")({
  beforeLoad: async ({ location }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
  },
  component: CartPage,
});

function CartPage() {
  const fetchCart = useServerFn(getCart);
  const updateCart = useServerFn(updateCartItem);
  const removeCart = useServerFn(removeFromCart);
  const placeOrder = useServerFn(createOrder);
  const { user } = useAuth();
  const navigate = Route.useNavigate();

  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["cart"],
    queryFn: () => fetchCart({}),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  const cart = data?.cart ?? [];
  const total = cart.reduce((sum: number, item: any) => sum + (item.product?.price ?? 0) * (item.quantity ?? 0), 0);

  const handleUpdateQuantity = async (id: string, qty: number) => {
    try {
      await updateCart({ data: { id, quantity: qty } });
      refetch();
    } catch {
      toast.error("Failed to update");
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await removeCart({ data: { id } });
      refetch();
      toast.success("Removed from cart");
    } catch {
      toast.error("Failed to remove");
    }
  };

  const handleCheckout = async () => {
    if (!address.trim() || !phone.trim()) {
      toast.error("Please fill in shipping details");
      return;
    }
    setCheckoutLoading(true);
    try {
      await placeOrder({ data: { shippingAddress: address, phone } });
      toast.success("Order placed successfully!");
      navigate({ to: "/orders" });
    } catch (e: any) {
      toast.error(e?.message ?? "Checkout failed");
    }
    setCheckoutLoading(false);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link to="/products">
        <Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="mr-2 h-4 w-4" /> Continue Shopping</Button>
      </Link>
      <h1 className="mb-6 font-serif text-3xl font-bold text-foreground">Shopping Cart</h1>

      {cart.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Your cart is empty.</p>
          <Link to="/products">
            <Button className="mt-4 bg-primary text-primary-foreground">Browse Products</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-3">
          <div className="md:col-span-2 space-y-4">
            {cart.map((item: any) => (
              <Card key={item.id}>
                <CardContent className="flex items-center gap-4 p-4">
                  <img
                    src={item.product?.image_url ?? "https://placehold.co/100"}
                    alt={item.product?.name}
                    className="h-20 w-20 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <h3 className="font-serif font-semibold">{item.product?.name}</h3>
                    <p className="text-sm text-muted-foreground">${Number(item.product?.price).toFixed(2)} / {item.product?.unit}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}>-</Button>
                      <span className="w-6 text-center text-sm">{item.quantity}</span>
                      <Button variant="outline" size="sm" onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}>+</Button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">${(item.product?.price * item.quantity).toFixed(2)}</p>
                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleRemove(item.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery</span>
                  <span className="font-medium">Free</span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between">
                  <span className="font-bold">Total</span>
                  <span className="font-bold text-primary">${total.toFixed(2)}</span>
                </div>

                <div className="space-y-2 pt-2">
                  <Label htmlFor="address">Shipping Address</Label>
                  <Input id="address" placeholder="123 Main St, City" value={address} onChange={(e) => setAddress(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" placeholder="+1 234 567 890" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>

                <Button
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                >
                  {checkoutLoading ? "Placing Order..." : "Place Order"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
