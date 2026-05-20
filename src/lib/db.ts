import fs from 'fs'
import path from 'path'
import { DB } from './types'

const DB_PATH = path.join(process.cwd(), 'data', 'db.json')

const defaultDB: DB = {
  markets: [
    {
      id: 'm1',
      name: '할매손 반찬가게',
      marketName: '광장시장',
      category: '반찬',
      address: '서울 종로구 창경궁로 88',
      phone: '010-1234-5678',
      description: '30년 전통 할매 손맛 반찬',
      ownerId: 'o1',
      isOpen: true,
      rating: 4.8,
      orderCount: 342,
      createdAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'm2',
      name: '과일천국',
      marketName: '남대문시장',
      category: '과일',
      address: '서울 중구 남대문시장4길 21',
      phone: '010-2345-6789',
      description: '매일 새벽 직배송 신선 과일',
      ownerId: 'o2',
      isOpen: true,
      rating: 4.6,
      orderCount: 218,
      createdAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'm3',
      name: '떡볶이명가',
      marketName: '통인시장',
      category: '분식',
      address: '서울 종로구 자하문로15길 18',
      phone: '010-3456-7890',
      description: '50년 비법 양념 떡볶이',
      ownerId: 'o3',
      isOpen: true,
      rating: 4.9,
      orderCount: 567,
      createdAt: '2024-01-01T00:00:00Z',
    },
  ],
  menuItems: [
    { id: 'mi1', marketId: 'm1', name: '시금치나물', originalPrice: 5000, description: '신선한 시금치로 만든 나물', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mi2', marketId: 'm1', name: '잡채', originalPrice: 8000, description: '당면과 각종 야채 잡채', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mi3', marketId: 'm1', name: '김치전', originalPrice: 6000, description: '바삭한 김치전 한판', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mi4', marketId: 'm2', name: '딸기 1kg', originalPrice: 15000, description: '제철 국산 딸기', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mi5', marketId: 'm2', name: '바나나 한 손', originalPrice: 4000, description: '수입 바나나 한 손', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mi6', marketId: 'm3', name: '떡볶이 1인분', originalPrice: 4000, description: '쫄깃한 떡볶이 1인분', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mi7', marketId: 'm3', name: '순대', originalPrice: 3500, description: '당면 가득 순대 한 접시', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'mi8', marketId: 'm3', name: '어묵탕', originalPrice: 3000, description: '따뜻한 어묵탕', isAvailable: true, createdAt: '2024-01-01T00:00:00Z' },
  ],
  discounts: [
    { id: 'd1', menuItemId: 'mi1', marketId: 'm1', discountPercent: 40, discountedPrice: 3000, endTime: '20:00', quantity: 5, soldCount: 2, isActive: true },
    { id: 'd2', menuItemId: 'mi2', marketId: 'm1', discountPercent: 30, discountedPrice: 5600, endTime: '19:30', quantity: 3, soldCount: 1, isActive: true },
    { id: 'd3', menuItemId: 'mi4', marketId: 'm2', discountPercent: 50, discountedPrice: 7500, endTime: '19:00', quantity: 8, soldCount: 3, isActive: true },
    { id: 'd4', menuItemId: 'mi6', marketId: 'm3', discountPercent: 30, discountedPrice: 2800, endTime: '20:30', quantity: 10, soldCount: 4, isActive: true },
    { id: 'd5', menuItemId: 'mi7', marketId: 'm3', discountPercent: 20, discountedPrice: 2800, endTime: '20:30', quantity: 6, soldCount: 2, isActive: true },
  ],
  orders: [],
  owners: [
    { id: 'o1', name: '김순희', phone: '010-1234-5678', pin: '1234', marketId: 'm1' },
    { id: 'o2', name: '박철수', phone: '010-2345-6789', pin: '2345', marketId: 'm2' },
    { id: 'o3', name: '이영자', phone: '010-3456-7890', pin: '3456', marketId: 'm3' },
  ],
}

function ensureDB(): DB {
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(defaultDB, null, 2))
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) as DB
}

function saveDB(db: DB): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2))
}

export function getDB(): DB {
  return ensureDB()
}

export function updateDB(updater: (db: DB) => DB): DB {
  const db = ensureDB()
  const updated = updater(db)
  saveDB(updated)
  return updated
}
