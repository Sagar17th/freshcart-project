import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const getOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*, product:products(id, name, image_url))")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { orders: data ?? [] };
  });

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { shippingAddress: string; phone: string }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: cartItems, error: cartError } = await supabase
      .from("cart_items")
      .select("*, product:products(*)")
      .eq("user_id", userId);
    if (cartError) throw new Error(cartError.message);
    if (!cartItems || cartItems.length === 0) throw new Error("Cart is empty");

    const total = cartItems.reduce(
      (sum, item) => sum + (item.product?.price ?? 0) * (item.quantity ?? 0),
      0
    );

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        status: "pending",
        total: Number(total.toFixed(2)),
        shipping_address: data.shippingAddress,
        phone: data.phone,
      })
      .select()
      .single();
    if (orderError || !order) throw new Error(orderError?.message ?? "Order failed");

    const orderItems = cartItems.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price_at_time: item.product?.price ?? 0,
      name: item.product?.name ?? "Unknown",
    }));

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
    if (itemsError) throw new Error(itemsError.message);

    await supabase.from("cart_items").delete().eq("user_id", userId);

    return { order };
  });

export const getAllOrders = createServerFn({ method: "GET" })
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*, order_items(*, product:products(id, name, image_url)), user:profiles(name)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { orders: data ?? [] };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; status: string }) => input)
  .handler(async ({ data }) => {
    const { data: updated, error } = await supabaseAdmin
      .from("orders")
      .update({ status: data.status })
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { order: updated };
  });
