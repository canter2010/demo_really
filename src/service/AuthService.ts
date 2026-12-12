import 'server-only';
import axios from 'axios';
import { URL_API_public } from '@/providerContext/Endpoint';
import type { AuthResponse, LoginRequest, RegisterRequest } from '@/types/AuthTypes';

const api = axios.create({
  baseURL: process.env.AUTH_API_URL || URL_API_public,
  timeout: 45000,
  maxRedirects: 0,
});

export async function login(data: LoginRequest) {
  return (await api.post<AuthResponse>('/login', data)).data?.accessToken;
}

export async function register(data: RegisterRequest) {
  return (await api.post<AuthResponse>('/register', data)).data?.accessToken;
}
