
-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create has_role security definer function
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create categories table
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT ON public.categories TO anon;
GRANT SELECT ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);

-- Create products table
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'piece',
  image_url TEXT,
  stock INTEGER NOT NULL DEFAULT 0,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT ON public.products TO anon;
GRANT SELECT ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view products" ON public.products FOR SELECT TO anon, authenticated USING (true);

-- Create cart_items table
CREATE TABLE public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;

ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own cart" ON public.cart_items FOR ALL TO authenticated USING (user_id = auth.uid());

-- Create orders table
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  total NUMERIC(10,2) NOT NULL,
  shipping_address TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own orders" ON public.orders FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can create own orders" ON public.orders FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- Create order_items table
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL,
  price_at_time NUMERIC(10,2) NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own order items" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid()));
CREATE POLICY "Users can create own order items" ON public.order_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid()));

-- Insert default categories
INSERT INTO public.categories (name, slug, image_url, sort_order) VALUES
  ('Fruits', 'fruits', 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=400', 1),
  ('Vegetables', 'vegetables', 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400', 2),
  ('Dairy', 'dairy', 'https://images.unsplash.com/photo-1628088062854-d1870b455c1a?w=400', 3),
  ('Bakery', 'bakery', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400', 4),
  ('Beverages', 'beverages', 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=400', 5);

-- Insert sample products
INSERT INTO public.products (name, description, price, unit, image_url, stock, category_id, featured) VALUES
  ('Organic Bananas', 'Fresh organic bananas, perfect for smoothies or snacking.', 1.99, 'kg', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400', 100, (SELECT id FROM public.categories WHERE slug = 'fruits'), true),
  ('Red Apples', 'Crisp, sweet red apples from local orchards.', 2.49, 'kg', 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400', 80, (SELECT id FROM public.categories WHERE slug = 'fruits'), true),
  ('Avocados', 'Creamy, ripe avocados perfect for toast or guacamole.', 3.99, 'each', 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=400', 60, (SELECT id FROM public.categories WHERE slug = 'fruits'), false),
  ('Fresh Strawberries', 'Sweet and juicy strawberries, hand-picked.', 4.99, 'pack', 'https://images.unsplash.com/photo-1464965911868-64dcd5e83ec3?w=400', 50, (SELECT id FROM public.categories WHERE slug = 'fruits'), true),
  ('Carrots', 'Farm-fresh carrots, crunchy and sweet.', 1.49, 'kg', 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400', 120, (SELECT id FROM public.categories WHERE slug = 'vegetables'), false),
  ('Broccoli', 'Nutrient-rich broccoli florets, great for steaming or roasting.', 2.29, 'pack', 'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=400', 90, (SELECT id FROM public.categories WHERE slug = 'vegetables'), true),
  ('Spinach', 'Fresh baby spinach leaves, washed and ready to eat.', 3.49, 'pack', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400', 70, (SELECT id FROM public.categories WHERE slug = 'vegetables'), false),
  ('Whole Milk', 'Farm-fresh whole milk, pasteurized and homogenized.', 3.29, 'liter', 'https://images.unsplash.com/photo-1563636619-e2473f48c0d6?w=400', 200, (SELECT id FROM public.categories WHERE slug = 'dairy'), true),
  ('Greek Yogurt', 'Creamy Greek yogurt, high in protein, plain and unsweetened.', 4.49, 'pack', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400', 80, (SELECT id FROM public.categories WHERE slug = 'dairy'), false),
  ('Cheddar Cheese', 'Sharp aged cheddar cheese, perfect for sandwiches and cooking.', 5.99, 'pack', 'https://images.unsplash.com/photo-1618160702438-9b02ab6515c9?w=400', 60, (SELECT id FROM public.categories WHERE slug = 'dairy'), true),
  ('Sourdough Bread', 'Artisan sourdough bread with a crispy crust and soft interior.', 4.99, 'loaf', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400', 40, (SELECT id FROM public.categories WHERE slug = 'bakery'), true),
  ('Croissants', 'Buttery, flaky French croissants, freshly baked.', 3.49, 'each', 'https://images.unsplash.com/photo-1555507036-ab1f403c9d25?w=400', 50, (SELECT id FROM public.categories WHERE slug = 'bakery'), false),
  ('Fresh Orange Juice', '100% fresh-squeezed orange juice, no added sugar.', 4.29, 'liter', 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400', 100, (SELECT id FROM public.categories WHERE slug = 'beverages'), true),
  ('Green Tea', 'Premium organic green tea, 20 bags per box.', 5.49, 'box', 'https://images.unsplash.com/photo-1627435601361-ec25d5e77b8e?w=400', 80, (SELECT id FROM public.categories WHERE slug = 'beverages'), false),
  ('Sparkling Water', 'Refreshing sparkling water, naturally carbonated.', 2.49, 'pack', 'https://images.unsplash.com/photo-1559839911-2510c1d318b9?w=400', 150, (SELECT id FROM public.categories WHERE slug = 'beverages'), false);
