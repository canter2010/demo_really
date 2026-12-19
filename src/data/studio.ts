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
  description: string;
  image: string;
  thumbnail?: string;
};

export const products: readonly Product[] = [
  {
    slug: 'nishman-s2',
    name: 'Nishman S2 Spider Wax Tarantula',
    description: 'Cera fibrosa a base de agua con efecto telaraña. Aporta textura y volumen, con fijación fuerte y flexible y un brillo natural.',
    image: '/images/products/nishman-s2-natural.webp',
  },
  {
    slug: 'nishman-s1',
    name: 'Nishman S1 Spider Wax Black Widow',
    description: 'Cera fibrosa con efecto telaraña. Da volumen y separa los mechones con fijación fuerte y flexible y un acabado brillante.',
    image: '/images/products/nishman-s1-natural.webp',
  },
  {
    slug: 'nishman-m4',
    name: 'Nishman M4 Matte Finish',
    description: 'Cera de fijación ultra fuerte y máximo control. Deja un acabado completamente mate, sin brillo.',
    image: '/images/products/nishman-m4-natural.webp',
  },
  {
    slug: 'nishman-m1',
    name: 'Nishman M1 Defining Matte Paste Argan',
    description: 'Pasta moldeadora con aceite de argán. Define el peinado, aporta textura y volumen, y ofrece fijación fuerte con acabado mate sin resecar el cabello. 100 ml.',
    image: '/images/products/nishman-m1-natural.webp',
  },
  {
    slug: 'nishman-m5',
    name: 'Nishman M5 Fibre Paste',
    description: 'Pasta moldeadora fibrosa. Aporta textura y volumen con fijación fuerte y acabado mate, sin brillo.',
    image: '/images/products/nishman-m5-natural.webp',
  },
  {
    slug: 'nishman-m6',
    name: 'Nishman M6 Pliable Matte Inca Inchi',
    description: 'Pasta moldeadora con Inca Inchi. Aporta volumen y textura natural, con fijación media-alta, flexible y mate. Ayuda a hidratar y nutrir el cabello. 100 ml.',
    image: '/images/products/nishman-m6-natural.webp',
  },
  {
    slug: 'nishman-07',
    name: 'Nishman 07 Aqua Wax Gold One',
    description: 'Cera a base de agua de fijación fuerte y duradera. Deja un acabado de alto brillo, ideal para un efecto mojado o pulido.',
    image: '/images/products/nishman-07-natural.webp',
  },
  {
    slug: 'nishman-08',
    name: 'Nishman 08 Aqua Wax Matte',
    description: 'Cera a base de agua con fijación fuerte y duradera. Aporta volumen, textura y control con un acabado mate natural, sin dejar residuos. 150 ml.',
    image: '/images/products/nishman-08-natural.webp',
  },
];
