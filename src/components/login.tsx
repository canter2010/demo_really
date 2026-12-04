"use client";

import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import type { FormikHelpers } from "formik";
import * as Yup from "yup";

import AuthService from "../service/AuthService";
import type { LoginRequest } from "../types/AuthTypes";

// Esquema de validación
const validationSchema = Yup.object({

    username: Yup.string()
        .required("El usuario es obligatorio"),

    password: Yup.string()
        .required("La contraseña es obligatoria")

});

function Login() {

    const [mensaje, setMensaje] = useState<string>("");
    const [tipoMensaje, setTipoMensaje] = useState<"success" | "error" | "">("");

    // Valores iniciales
    const initialValues: LoginRequest = {
        username: "",
        password: ""
    };

    // Método para iniciar sesión
    const handleSubmit = async (
        values: LoginRequest,
        { setSubmitting, resetForm }: FormikHelpers<LoginRequest>
    ): Promise<void> => {

        try {

            const response = await AuthService.iniciarSesion(values);

            console.log("Login exitoso:", response);

            // Guardar token de autenticación
            localStorage.setItem("accessToken", response.accessToken);

            setMensaje("Inicio de sesión exitoso");
            setTipoMensaje("success");

            resetForm();

        } catch (error: unknown) {

            console.error("Error al iniciar sesión:", error);

            setMensaje("Usuario o contraseña incorrectos");
            setTipoMensaje("error");

        } finally {

            setSubmitting(false);

        }

    };

    return (

        <div>

            <h2>Iniciar sesión</h2>

            <Formik<LoginRequest>
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
            >

                {({ isSubmitting }) => (

                    <Form>

                        <div>

                            <label htmlFor="username">
                                Usuario
                            </label>

                            <Field
                                type="text"
                                id="username"
                                name="username"
                            />

                            <ErrorMessage
                                name="username"
                                component="div"
                            />

                        </div>

                        <div>

                            <label htmlFor="password">
                                Contraseña
                            </label>

                            <Field
                                type="password"
                                id="password"
                                name="password"
                            />

                            <ErrorMessage
                                name="password"
                                component="div"
                            />

                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? "Ingresando..." : "Iniciar sesión"}
                        </button>

                    </Form>

                )}

            </Formik>

            {mensaje && (

                <p
                    style={{
                        color: tipoMensaje === "success" ? "green" : "red"
                    }}
                >
                    {mensaje}
                </p>

            )}

        </div>

    );

}

export default Login;