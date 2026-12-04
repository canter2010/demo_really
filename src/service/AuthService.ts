import axios from "axios";
import { URL_API_public } from "../providerContext/Endpoint";

import type {
    RegisterRequest,
    LoginRequest,
    AuthResponse
} from "../types/AuthTypes";

class AuthService {

    // Registrar usuario
    async registrar(datos: RegisterRequest): Promise<AuthResponse> {

        try {

            const response = await axios.post<AuthResponse>(
                `${URL_API_public}/register`,
                datos
            );

            return response.data;

        } catch (error) {

            console.error("Error al registrar usuario:", error);

            throw error;

        }
    }

    // Iniciar sesión
    async iniciarSesion(
        credenciales: LoginRequest
    ): Promise<AuthResponse> {

        try {

            const response = await axios.post<AuthResponse>(
                `${URL_API_public}/login`,
                credenciales
            );

            return response.data;

        } catch (error) {

            console.error("Error al iniciar sesión:", error);

            throw error;

        }
    }

}

export default new AuthService();