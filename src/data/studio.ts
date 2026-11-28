export const navigation = [
  ['Anuncios', 'anuncios'],
  ['Servicios', 'servicios'],
  ['Galería', 'galeria'],
] as const;

export const modalities = ['Casa', 'Domicilio', 'Barbería'] as const;
export const variants = ['Ondulado', 'Semi ondulado', 'Afro'] as const;
export const diagnosisNotice = 'Este servicio requiere un diagnóstico previo. El precio final se determinará mediante una evaluación personalizada.';

export type Service = {
  slug: string;
  name: string;
  category: string;
  description: string;
  price?: number;
  diagnosis?: boolean;
  priceNote?: string;
  variants?: readonly string[];
};

export const services: readonly Service[] = [
  { slug: 'corte', name: 'Corte', category: 'Corte y barba', description: 'Un corte pensado para tu textura, tus facciones y tu rutina.', priceNote: 'Varía según el tipo de corte y el trabajo requerido.' },
  { slug: 'corte-y-barba', name: 'Corte y barba', category: 'Corte y barba', description: 'Corte y perfilado de barba en una misma sesión.', priceNote: 'Varía según el tipo de corte y el perfilado de barba.' },
  { slug: 'ondulacion', name: 'Ondulación', category: 'Textura y color', description: 'Define el movimiento de tu cabello con acabado ondulado, semi ondulado o afro.', price: 250, priceNote: 'Varía según la cantidad de cabello y la zona que quieras ondular.', diagnosis: true, variants },
  { slug: 'coloracion', name: 'Tinte de toda la cabeza', category: 'Textura y color', description: 'Coloración completa según el tono que buscas y el estado de tu cabello.', price: 350, priceNote: 'Varía según la cantidad, el largo y el trabajo necesario.', diagnosis: true },
  { slug: 'mechas', name: 'Mechas', category: 'Textura y color', description: 'Iluminación personalizada para aportar contraste y dimensión.', price: 350, priceNote: 'Varía según la cantidad, el largo y el trabajo necesario.', diagnosis: true },
  { slug: 'limpieza-facial', name: 'Limpieza facial profunda', category: 'Cuidado personal', description: 'Una limpieza facial para renovar tu rutina de cuidado.', price: 70 },
  { slug: 'hidratacion', name: 'Hidratación', category: 'Cuidado personal', description: 'Cuidado capilar para mejorar la suavidad y manejabilidad.', price: 50 },
];

export type Product = {
  slug: string;
  name: string;
  category: string;
  description: string;
  brand?: string;
  price?: number;
  salePrice?: number;
  available?: boolean;
  image?: string;
  demo?: boolean;
};
export const products: readonly Product[] = [
  { slug: 'crema-para-rizos', image: '/images/products/crema-para-rizos.webp', name: 'Crema para rizos', category: 'Textura', demo: true, description: 'Ejemplo de crema para definir ondas y rizos.' },
  { slug: 'mascarilla-capilar', image: '/images/products/mascarilla-capilar.webp', name: 'Mascarilla capilar', category: 'Hidratación', demo: true, description: 'Ejemplo de mascarilla para complementar la rutina de hidratación.' },
  { slug: 'cera-de-acabado', image: '/images/products/cera-de-acabado.webp', name: 'Cera de acabado mate', category: 'Estilizado', demo: true, description: 'Ejemplo de cera para dar forma y controlar el acabado.' },
];

type Announcement = {
  id: string;
  title: string;
  description: string;
  image: string;
  serviceSlug?: string;
  active: boolean;
  priority: number;
};

export const announcements: readonly Announcement[] = [
  { id: 'corte', title: 'Corte', description: 'Elige el corte que va contigo.', image: '/images/services/corte.webp', serviceSlug: 'corte', active: true, priority: 8 },
  { id: 'corte-barba', title: 'Corte y barba', description: 'El precio depende del corte y el perfilado.', image: '/images/services/corte-y-barba.webp', serviceSlug: 'corte-y-barba', active: true, priority: 7 },
  { id: 'ondas', title: 'Ondulado, semi ondulado o afro', description: 'El precio final depende de la cantidad de cabello y la zona.', image: '/images/services/ondulacion.webp', serviceSlug: 'ondulacion', active: true, priority: 6 },
  { id: 'tinte', title: 'Tinte de toda la cabeza', description: 'El precio final depende del largo, la cantidad y el tono que buscas.', image: '/images/services/coloracion.webp?v=2', serviceSlug: 'coloracion', active: true, priority: 5 },
  { id: 'mechas', title: 'Mechas a tu medida', description: 'El precio final depende de cuánto cabello quieras iluminar.', image: '/images/services/mechas.webp?v=2', serviceSlug: 'mechas', active: true, priority: 4 },
  { id: 'facial', title: 'Limpieza facial profunda', description: 'Reserva tu sesión de cuidado facial.', image: '/images/services/limpieza-facial.webp?v=2', serviceSlug: 'limpieza-facial', active: true, priority: 3 },
  { id: 'hidratacion', title: 'Hidratación capilar', description: 'Un cuidado para dar suavidad y facilitar el peinado.', image: '/images/services/hidratacion.webp?v=2', serviceSlug: 'hidratacion', active: true, priority: 2 },
  { id: 'productos-capilares', title: 'Productos químicos capilares', description: 'Consulta por productos para coloración y tratamientos capilares.', image: '/images/services/productos-quimicos.webp', active: true, priority: 1 },
];

type GalleryItem = {
  image: string;
  title: string;
  category: string;
  position: string;
  before?: string;
};
export const gallery: readonly GalleryItem[] = [
  { image: '/images/services/corte.webp', title: 'Corte con textura', category: 'Cortes', position: 'center' },
  { image: '/images/gallery/perfil.webp?v=2', title: 'Corte y acabado de perfil', category: 'Cortes', position: 'right' },
  { image: '/images/services/corte-y-barba.webp', title: 'Barba perfilada', category: 'Barba', position: 'center' },
  { image: '/images/services/ondulacion.webp', title: 'Rizos definidos', category: 'Ondulaciones', position: 'center' },
  { image: '/images/services/coloracion.webp?v=2', title: 'Color cobrizo', category: 'Coloraciones', position: 'center' },
  { image: '/images/services/mechas.webp?v=2', title: 'Mechas miel', category: 'Mechas', position: 'center' },
  { image: '/images/services/limpieza-facial.webp?v=2', title: 'Limpieza facial', category: 'Tratamientos faciales', position: 'center' },
  { image: '/images/services/hidratacion.webp?v=2', title: 'Hidratación capilar', category: 'Hidratación', position: 'center' },
];
