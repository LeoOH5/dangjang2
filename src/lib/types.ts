export interface Market {
  id: string
  name: string
  marketName: string
  category: string
  address: string
  phone: string
  description: string
  imageUrl?: string
  ownerId: string
  isOpen: boolean
  rating: number
  orderCount: number
  createdAt: string
}

export interface MenuItem {
  id: string
  marketId: string
  name: string
  originalPrice: number
  description: string
  imageUrl?: string
  isAvailable: boolean
  createdAt: string
}

export interface Discount {
  id: string
  menuItemId: string
  marketId: string
  discountPercent: number
  discountedPrice: number
  endTime: string
  quantity: number
  soldCount: number
  isActive: boolean
}

export interface OrderItem {
  menuItemId: string
  menuItemName: string
  originalPrice: number
  discountedPrice: number
  quantity: number
}

export type OrderStatus = 'pending' | 'confirmed' | 'ready' | 'completed' | 'cancelled'

export interface Order {
  id: string
  ticketNumber: string
  marketId: string
  marketName: string
  items: OrderItem[]
  totalPrice: number
  customerName: string
  customerPhone: string
  status: OrderStatus
  createdAt: string
}

export interface Owner {
  id: string
  name: string
  phone: string
  pin: string
  marketId?: string
}

export interface DB {
  markets: Market[]
  menuItems: MenuItem[]
  discounts: Discount[]
  orders: Order[]
  owners: Owner[]
}
