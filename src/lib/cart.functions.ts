import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getCart = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("cart_items")
      .select("*, product:products(*)")
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return { cart: data ?? [] };
  });

export const addToCart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { productId: string; quantity: number }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", userId)
      .eq("product_id", data.productId)
      .maybeSingle();

    if (existing) {
      const { data: updated, error } = await supabase
        .from("cart_items")
        .update({ quantity: existing.quantity + data.quantity })
        .eq("id", existing.id)
        .select("*, product:products(*)")
        .single();
      if (error) throw new Error(error.message);
      return { item: updated };
    }

    const { data: inserted, error } = await supabase
      .from("cart_items")
      .insert({ user_id: userId, product_id: data.productId, quantity: data.quantity })
      .select("*, product:products(*)")
      .single();
    if (error) throw new Error(error.message);
    return { item: inserted };
  });

export const updateCartItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; quantity: number }) => input)
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    if (data.quantity <= 0) {
      const { error } = await supabase.from("cart_items").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
      return { item: null };
    }
    const { data: updated, error } = await supabase
      .from("cart_items")
      .update({ quantity: data.quantity })
      .eq("id", data.id)
      .select("*, product:products(*)")
      .single();
    if (error) throw new Error(error.message);
    return { item: updated };
  });

export const removeFromCart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.from("cart_items").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const getCartCount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("cart_items")
      .select("quantity", { count: "exact" })
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    const count = (data ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0);
    return { count };
  });
