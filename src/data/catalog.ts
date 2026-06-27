export interface DeviceTemplate {
  id: string;
  name: string; // e.g., "Back Cover", "Screen Protector"
  description?: string;
  data: string; // Serialized CanvasObject[] array
}

export interface DeviceModel {
  id: string;
  name: string; // e.g., "iPhone 15 Pro Max"
  templates: DeviceTemplate[];
}

export interface DeviceBrand {
  id: string;
  name: string; // e.g., "Apple"
  models: DeviceModel[];
}

export interface DeviceCategory {
  id: string;
  name: string; // e.g., "Phones", "Laptops"
  icon: string; // Lucide icon name
  brands: DeviceBrand[];
}

// Basic mock template data for a phone back cover
const MOCK_PHONE_BACK_TEMPLATE = JSON.stringify([
  {
    id: 'mock-1',
    type: 'rectangle',
    name: 'Phone Body',
    transform: { x: 50, y: 50, scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: 75, height: 155 },
    style: { fill: null, fillOpacity: 1, stroke: '#FF0000', strokeWidth: 1, strokeOpacity: 1 },
    locked: false,
    visible: true,
    layerOrder: 0
  },
  {
    id: 'mock-2',
    type: 'circle',
    name: 'Camera Cutout',
    transform: { x: 55, y: 55, scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: 25, height: 25 },
    style: { fill: null, fillOpacity: 1, stroke: '#FF0000', strokeWidth: 1, strokeOpacity: 1 },
    locked: false,
    visible: true,
    layerOrder: 1
  }
]);

// Basic mock template data for a laptop skin
const MOCK_LAPTOP_SKIN_TEMPLATE = JSON.stringify([
  {
    id: 'mock-3',
    type: 'rectangle',
    name: 'Laptop Top Cover',
    transform: { x: 10, y: 10, scaleX: 1, scaleY: 1, rotation: 0 },
    size: { width: 300, height: 200 },
    style: { fill: null, fillOpacity: 1, stroke: '#FF0000', strokeWidth: 1, strokeOpacity: 1 },
    locked: false,
    visible: true,
    layerOrder: 0
  }
]);

export const CATALOG: DeviceCategory[] = [
  {
    id: 'phones',
    name: 'Smartphones',
    icon: 'Smartphone',
    brands: [
      {
        id: 'apple',
        name: 'Apple',
        models: [
          {
            id: 'iphone-15-pro-max',
            name: 'iPhone 15 Pro Max',
            templates: [
              { id: '15pm-back', name: 'Back Glass Cover', data: MOCK_PHONE_BACK_TEMPLATE },
              { id: '15pm-screen', name: 'Screen Protector', data: MOCK_PHONE_BACK_TEMPLATE }
            ]
          },
          {
            id: 'iphone-15-pro',
            name: 'iPhone 15 Pro',
            templates: [
              { id: '15p-back', name: 'Back Glass Cover', data: MOCK_PHONE_BACK_TEMPLATE }
            ]
          }
        ]
      },
      {
        id: 'samsung',
        name: 'Samsung',
        models: [
          {
            id: 's24-ultra',
            name: 'Galaxy S24 Ultra',
            templates: [
              { id: 's24u-back', name: 'Back Skin', data: MOCK_PHONE_BACK_TEMPLATE }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'laptops',
    name: 'Laptops',
    icon: 'Laptop',
    brands: [
      {
        id: 'apple-mac',
        name: 'Apple',
        models: [
          {
            id: 'mbp-16-m3',
            name: 'MacBook Pro 16" (M3)',
            templates: [
              { id: 'mbp16-top', name: 'Top Cover', data: MOCK_LAPTOP_SKIN_TEMPLATE },
              { id: 'mbp16-bottom', name: 'Bottom Cover', data: MOCK_LAPTOP_SKIN_TEMPLATE }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'watches',
    name: 'Watches',
    icon: 'Watch',
    brands: [
      {
        id: 'apple-watch',
        name: 'Apple',
        models: [
          {
            id: 'aw-ultra-2',
            name: 'Apple Watch Ultra 2',
            templates: [
              { id: 'awu2-screen', name: 'Screen Protector', data: MOCK_PHONE_BACK_TEMPLATE }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'tablets',
    name: 'Tablets',
    icon: 'Tablet',
    brands: [
      {
        id: 'ipad',
        name: 'Apple',
        models: [
          {
            id: 'ipad-pro-13-m4',
            name: 'iPad Pro 13" (M4)',
            templates: [
              { id: 'ipad13-back', name: 'Back Cover', data: MOCK_LAPTOP_SKIN_TEMPLATE }
            ]
          }
        ]
      }
    ]
  }
];
