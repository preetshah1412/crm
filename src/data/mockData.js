// Small mock dataset for charts
export const salesByMonth = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  datasets: [
    {
      label: 'Marbles',
      data: [12000, 15000, 14000, 20000, 26000, 22000, 30000, 28000, 24000, 32000, 35000, 38000],
      borderColor: '#7c5cff',
      backgroundColor: 'rgba(124,92,255,0.12)',
      tension: 0.3,
      pointRadius: 3
    },
    {
      label: 'Granites',
      data: [8000, 9000, 11000, 13000, 15000, 17000, 18000, 20000, 22000, 24000, 26000, 27000],
      borderColor: '#22e3b1',
      backgroundColor: 'rgba(34,227,177,0.08)',
      tension: 0.3,
      pointRadius: 3
    }
  ]
}

export const weeklySales = {
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  datasets: [
    {
      label: 'Weekly Sales',
      data: [4000, 7000, 5000, 12000, 18000, 10000, 6000],
      backgroundColor: ['#ff8a65','#f6a0ff','#ffd75a','#7c5cff','#22e3b1','#4dd0e1','#b39ddb'],
      borderRadius: 6
    }
  ]
}

export const products = [
  {
    sku: 'SC-NM-001',
    name: 'Nero Marquina Honed',
    category: 'Stone',
    material: 'Marble',
    finish: 'Honed',
    size: '120x60 cm',
    thickness: '20 mm',
    pricePerM2: 145,
    leadTimeDays: 7,
    stockQty: 24,
    origin: 'Spain',
    images: ['https://images.unsplash.com/photo-1549880338-65ddcdfd017b?w=1200&q=60'],
    description: 'Classic deep-black marble with subtle white veining, suitable for floors and countertops.'
  },
  {
    sku: 'SC-CAL-002',
    name: 'Calacatta Gold Polished',
    category: 'Stone',
    material: 'Marble',
    finish: 'Polished',
    size: '320x180 cm (Slab)',
    thickness: '30 mm',
    pricePerM2: 220,
    leadTimeDays: 14,
    stockQty: 8,
    origin: 'Italy',
    images: ['https://images.unsplash.com/photo-1509223197845-458d87318791?w=1200&q=60'],
    description: 'Luxury white marble with dramatic gold veining, ideal for feature walls and statement countertops.'
  },
  {
    sku: 'SC-TRZ-010',
    name: 'Classic Terrazzo - Pebble Mix',
    category: 'Terrazzo',
    material: 'Terrazzo',
    finish: 'Matte',
    size: '60x60 cm',
    thickness: '20 mm',
    pricePerM2: 95,
    leadTimeDays: 10,
    stockQty: 40,
    origin: 'Portugal',
    images: ['https://images.unsplash.com/photo-1505692794405-0c3d04b6b7c7?w=1200&q=60'],
    description: 'Durable terrazzo with recycled stone aggregate — great for high-traffic interiors and retail.'
  },
  {
    sku: 'SC-CT-101',
    name: 'Handmade Cement Tile - Azul Pattern',
    category: 'Cement Tile',
    material: 'Cement',
    finish: 'Patterned',
    size: '20x20 cm',
    thickness: '16 mm',
    pricePerM2: 85,
    leadTimeDays: 21,
    stockQty: 120,
    origin: 'Morocco',
    images: ['https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=1200&q=60'],
    description: 'Hand-pressed decorative cement tile with classic Azul pattern; color variations are natural.'
  }
]

export const leads = [
  {
    id: 'L-1001',
    name: 'Anna Bianchi',
    company: 'Casa Renovations',
    email: 'anna@casarenovations.com',
    phone: '+39 333 555 777',
    source: 'Showroom',
    interested: ['SC-NM-001','SC-CAL-002'],
    stage: 'Sample Requested',
    project: 'Villa Capri'
  },
  {
    id: 'L-1002',
    name: 'Tom Walker',
    company: 'Walker Designs',
    email: 'tom@walkdesigns.co.uk',
    phone: '+44 7700 900123',
    source: 'Website',
    interested: ['SC-TRZ-010'],
    stage: 'Qualified',
    project: 'Baker Street Apartment'
  }
]

export const orders = [
  { id: 'O-5001', leadId: 'L-1001', material: 'SC-NM-001', qtyM2: 12, total: 1740, status: 'Processing', createdAt: '2025-11-10' },
  { id: 'O-5002', leadId: 'L-1002', material: 'SC-TRZ-010', qtyM2: 25, total: 2375, status: 'Shipped', createdAt: '2025-11-03' },
  { id: 'O-5003', leadId: 'L-1001', material: 'SC-CT-101', qtyM2: 8, total: 680, status: 'Reserved', createdAt: '2025-11-18' }
]

export const activities = [
  { id: 'A-1', type: 'call', title: 'Intro call with Anna', leadId: 'L-1001', date: '2025-11-01', by: 'Uroos' },
  { id: 'A-2', type: 'sample', title: 'Sample shipped: Nero Marquina', leadId: 'L-1001', date: '2025-11-05', by: 'Logistics' },
  { id: 'A-3', type: 'visit', title: 'Showroom visit - Tom Walker', leadId: 'L-1002', date: '2025-11-08', by: 'Sales' },
  { id: 'A-4', type: 'order', title: 'Order O-5002 shipped', leadId: 'L-1002', date: '2025-11-12', by: 'Warehouse' }
]

