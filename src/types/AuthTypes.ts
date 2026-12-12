
export interface RegisterRequest {
    username: string;
    password: string;
    name: string;
    fechaNacimiento: string;
    telefono: number;
    email: string;
    role: string;
}

export interface LoginRequest {
    username: string;
    password: string;
}

export interface AuthResponse {
    accessToken: string;
    refreshToken?: string;
}