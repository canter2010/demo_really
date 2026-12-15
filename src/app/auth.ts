'use server';

import { redirect } from 'next/navigation';
import { isAxiosError } from 'axios';
import { studioDate } from '@/lib/studio-date';
import { z } from 'zod';
import { login, register } from '@/service/AuthService';
import { clearSession, startSession } from '@/lib/session';

const credentials = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});
const profile = credentials.extend({
  username: z.string().trim().min(4),
  password: z.string().min(8),
  fechaNacimiento: z.iso.date().refine(date => date <= studioDate() && date >= '0001-01-01'),
  email: z.string().trim().email(),
  telefono: z.string().regex(/^\d+$/).transform(Number).pipe(z.int().positive()),
});

export async function authenticate(signup: boolean, form: FormData, booking = false) {
  const loginAfterSignup = booking ? '/?auth=login&created=1&turno=1' : '/?auth=login&created=1';
  const data = Object.fromEntries(form);
  const result = credentials.safeParse(data);
  if (!result.success) return 'Completa tu nombre y contraseña.';
  let registered = false;
  let token;
  try {
    if (signup) {
      if (data.confirmPassword !== result.data.password) return 'Las contraseñas no coinciden.';
      const user = profile.safeParse(data);
      if (!user.success) {
        if (result.data.password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
        if (result.data.username.length < 4) return 'Escribe tu nombre completo.';
        if (user.error.issues.some(issue => issue.path[0] === 'fechaNacimiento')) {
          return 'Ingresa una fecha de nacimiento válida que no sea futura.';
        }
        return 'Revisa tus datos y escribe el teléfono solo con números.';
      }
      //token = await register({ ...user.data, name: user.data.username, role: 'PUBLIC' });
      token = await register({
        username: user.data.email,
        password: user.data.password,
        name: user.data.username,
        ci: undefined,
        birthDate: user.data.fechaNacimiento,
        telefono: user.data.telefono,
        email: user.data.email,
        role: 'PUBLIC'  
      });
      registered = true;
    }
    if (!token) token = await login(result.data);
  } catch (error) {
     console.error('========== ERROR DEL REGISTRO ==========');

    if (isAxiosError(error)) {
      console.error('Status:', error.response?.status);
      console.error('Respuesta:', error.response?.data);
      console.error('Mensaje:', error.message);
      console.error('URL:', error.config?.url);
    } else {
      console.error(error);
    }
    if (registered) redirect(loginAfterSignup);
    const status = isAxiosError(error) && error.response?.status;
    if (status === 409) return 'El nombre o correo ya está registrado.';
    if (status && [400, 401, 403, 422].includes(status)) {
      return signup ? 'No se pudo crear la cuenta. Revisa tus datos.' : 'Revisa tu nombre y contraseña.';
    }
    return 'No pudimos conectar con el estudio. Inténtalo de nuevo en un momento.';
  }
  if (typeof token !== 'string' || !token.trim() || !(await startSession(token))) {
    if (registered) redirect(loginAfterSignup);
    return 'No se pudo iniciar la sesión. Vuelve a intentarlo.';
  }
  redirect(booking ? '/inicio#reservas' : '/inicio');
}

export async function logout() {
  await clearSession();
  redirect('/');
}
