export const navigation = [
  ['Anuncios', 'anuncios'],
  ['Servicios', 'servicios'],
] as const;

export const modalities = ['Casa', 'Domicilio', 'Barbería'] as const;
export const variants = ['Ondulado', 'Semi ondulado', 'Afro'] as const;
export const diagnosisNotice = 'Este servicio requiere un diagnóstico previo. El precio final se determinará mediante una evaluación personalizada.';

export type Service = {
  slug: string;
  name: string;
  category: string;
  description: string;
  image?: string;
  imagePosition?: string;
  durationMinutes?: number;
  minimumDurationMinutes?: number;
  price?: number;
  diagnosis?: boolean;
  priceNote?: string;
  variants?: readonly string[];
};

export const services: readonly Service[] = [
  { slug: 'corte', image: '/images/studio/estudio-01.webp', imagePosition: 'center 50%', durationMinutes: 60, name: 'Corte', category: 'Corte y barba', description: 'Un corte pensado para tu textura, tus facciones y tu rutina.', priceNote: 'Varía según el tipo de corte y el trabajo requerido.' },
  { slug: 'corte-y-barba', image: '/images/services/cliente-corte-y-barba.webp', imagePosition: 'center 42%', durationMinutes: 80, name: 'Corte y barba', category: 'Corte y barba', description: 'Corte y perfilado de barba en una misma sesión.', priceNote: 'Varía según el tipo de corte y el perfilado de barba.' },
  { slug: 'ondulacion', image: '/images/studio/estudio-09.webp', imagePosition: 'center 43%', durationMinutes: 180, name: 'Ondulación', category: 'Textura y color', description: 'Define el movimiento de tu cabello con acabado ondulado, semi ondulado o afro.', price: 250, priceNote: 'Varía según la cantidad de cabello y la zona que quieras ondular.', diagnosis: true, variants },
  { slug: 'coloracion', image: '/images/services/cliente-coloracion.webp', imagePosition: 'center 32%', durationMinutes: 300, minimumDurationMinutes: 240, name: 'Tinte de toda la cabeza', category: 'Textura y color', description: 'Coloración completa según el tono que buscas y el estado de tu cabello.', price: 350, priceNote: 'Varía según la cantidad, el largo y el trabajo necesario.', diagnosis: true },
  { slug: 'mechas', image: '/images/services/cliente-mechas.webp', imagePosition: 'center 26%', durationMinutes: 300, minimumDurationMinutes: 240, name: 'Mechas', category: 'Textura y color', description: 'Iluminación personalizada para aportar contraste y dimensión.', price: 350, priceNote: 'Varía según la cantidad, el largo y el trabajo necesario.', diagnosis: true },
  { slug: 'limpieza-facial', image: '/images/services/cliente-limpieza-facial.webp', imagePosition: 'center 54%', durationMinutes: 45, name: 'Limpieza facial profunda', category: 'Cuidado personal', description: 'Una limpieza facial para renovar tu rutina de cuidado.', price: 70 },
  { slug: 'hidratacion', image: '/images/services/cliente-hidratacion.webp', imagePosition: 'center 38%', durationMinutes: 30, name: 'Hidratación', category: 'Cuidado personal', description: 'Cuidado capilar para mejorar la suavidad y manejabilidad.', price: 50 },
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
  { id: 'corte', title: 'Corte', description: 'Elige el corte que va contigo.', image: '/images/studio/estudio-01.webp', serviceSlug: 'corte', active: true, priority: 8 },
  { id: 'corte-barba', title: 'Corte y barba', description: 'El precio depende del corte y el perfilado.', image: '/images/services/cliente-corte-y-barba.webp', serviceSlug: 'corte-y-barba', active: true, priority: 7 },
  { id: 'ondas', title: 'Ondulado, semi ondulado o afro', description: 'El precio final depende de la cantidad de cabello y la zona.', image: '/images/studio/estudio-09.webp', serviceSlug: 'ondulacion', active: true, priority: 6 },
  { id: 'tinte', title: 'Tinte de toda la cabeza', description: 'El precio final depende del largo, la cantidad y el tono que buscas.', image: '/images/services/cliente-coloracion.webp', serviceSlug: 'coloracion', active: true, priority: 5 },
  { id: 'mechas', title: 'Mechas a tu medida', description: 'El precio final depende de cuánto cabello quieras iluminar.', image: '/images/services/cliente-mechas.webp', serviceSlug: 'mechas', active: true, priority: 4 },
  { id: 'facial', title: 'Limpieza facial profunda', description: 'Reserva tu sesión de cuidado facial.', image: '/images/services/cliente-limpieza-facial.webp', serviceSlug: 'limpieza-facial', active: true, priority: 3 },
  { id: 'hidratacion', title: 'Hidratación capilar', description: 'Un cuidado para dar suavidad y facilitar el peinado.', image: '/images/services/cliente-hidratacion.webp', serviceSlug: 'hidratacion', active: true, priority: 2 },
];
