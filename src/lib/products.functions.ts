import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const getCategories = createServerFn({ method: "GET" })
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .order("sort_order");
    if (error) throw new Error(error.message);
    return { categories: data ?? [] };
  });

export const getProducts = createServerFn({ method: "GET" })
  .inputValidator((input: { categorySlug?: string; search?: string; featured?: boolean }) => input)
  .handler(async ({ data }) => {
    let query = supabaseAdmin
      .from("products")
      .select("*, category:categories(*)")
      .order("name");

    if (data.categorySlug) {
      const { data: cat } = await supabaseAdmin
        .from("categories")
        .select("id")
        .eq("slug", data.categorySlug)
        .single();
      if (cat) {
        query = query.eq("category_id", cat.id);
      }
    }
    if (data.search) {
      query = query.ilike("name", `%${data.search}%`);
    }
    if (data.featured) {
      query = query.eq("featured", true);
    }

    const { data: products, error } = await query;
    if (error) throw new Error(error.message);
    return { products: products ?? [] };
  });

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data }) => {
    const { data: product, error } = await supabaseAdmin
      .from("products")
      .select("*, category:categories(*)")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);
    return { product };
  });

export const createProduct = createServerFn({ method: "POST" })
  .inputValidator((input: {
    name: string; description?: string; price: number; unit?: string;
    image_url?: string; stock?: number; category_id?: string; featured?: boolean;
  }) => input)
  .handler(async ({ data }) => {
    const { data: product, error } = await supabaseAdmin
      .from("products")
      .insert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { product };
  });

export const updateProduct = createServerFn({ method: "POST" })
  .inputValidator((input: {
    id: string; name?: string; description?: string; price?: number; unit?: string;
    image_url?: string; stock?: number; category_id?: string; featured?: boolean;
  }) => input)
  .handler(async ({ data }) => {
    const { id, ...rest } = data;
    const { data: product, error } = await supabaseAdmin
      .from("products")
      .update(rest)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { product };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("products").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });
