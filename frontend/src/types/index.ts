export type Role = 'customer' | 'admin'

export interface User {
  id: number
  email: string
  full_name: string
  role: Role
  is_active: boolean
  created_at?: string | null
}

export interface Address {
  id: number
  label: string
  recipient_name: string
  phone: string
  province: string
  city: string
  district: string
  postal_code: string
  detail: string
  is_default: boolean
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  image_url: string | null
  is_active: boolean
  product_count?: number
}

export interface ProductImage {
  id: number
  url: string
  alt_text: string | null
  sort_order: number
}

export interface ProductVariant {
  id: number
  product_id: number
  sku: string
  size: string
  color: string
  color_hex: string
  stock: number
  price_override: number | null
  price: number
  is_active: boolean
}

export interface Product {
  id: number
  name: string
  slug: string
  description: string
  material: string | null
  care_instructions: string | null
  gender: 'men' | 'women' | 'unisex'
  base_price: number
  discount_percent: number
  price: number
  is_featured: boolean
  is_active: boolean
  category: Category | null
  images: ProductImage[]
  variants?: ProductVariant[]
  related?: Product[]
  created_at?: string | null
}

export interface CartLine {
  id?: number
  variant_id: number
  product_id: number
  product_slug: string
  product_name: string
  image_url: string | null
  size: string
  color: string
  color_hex: string
  sku: string
  unit_price: number
  line_total: number
  available_stock: number
  quantity: number
}

export interface OrderItem {
  id: number
  variant_id: number
  product_name: string
  size: string
  color: string
  sku: string
  unit_price: number
  quantity: number
  line_total: number
}

export interface Payment {
  id: number
  order_id: number
  method: string
  amount: number
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  paid_at: string | null
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'completed'
  | 'cancelled'

export interface Order {
  id: number
  order_number: string
  status: OrderStatus
  subtotal: number
  discount_amount: number
  shipping_fee: number
  total_amount: number
  currency: string
  recipient_name: string
  phone: string
  address_text: string
  city: string
  postal_code: string
  payment_method: string
  notes: string | null
  placed_at: string
  items?: OrderItem[]
  payment?: Payment | null
}

export interface Meta {
  total: number
  page: number
  per_page: number
  total_pages: number
}

export interface ProductFilters {
  search?: string
  category?: string
  gender?: 'men' | 'women' | 'unisex' | ''
  size?: string
  color?: string
  min_price?: number
  max_price?: number
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular'
  page?: number
  per_page?: number
}

export interface AdminOverview {
  products: number
  customers: number
  orders: number
  revenue: number
  low_stock_variants: number
  recent_orders: Order[]
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details: Record<string, string | number>
  }
}
