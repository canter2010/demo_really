"use client";

import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import type { FormikHelpers } from "formik";
import * as Yup from "yup";

import AuthService from "../service/AuthService";
import type { RegisterRequest } from "../types/AuthTypes";

// Esquema de validación
const validationSchema = Yup.object({
    username: Yup.string()
        .min(4, "Mínimo 4 caracteres")
        .required("El usuario es obligatorio"),

    password: Yup.string()
        .min(6, "Mínimo 6 caracteres")
        .required("La contraseña es obligatoria"),

    name: Yup.string()
        .required("El nombre es obligatorio"),

    ci: Yup.string()
        .required("La CI es obligatoria"),

    telefono: Yup.number()
        .typeError("El teléfono debe ser numérico")
        .integer("El teléfono debe ser un número entero")
        .required("El teléfono es obligatorio"),

    email: Yup.string()
        .email("Correo inválido")
        .required("El correo es obligatorio"),

    role: Yup.string()
        .oneOf(["ADMIN", "STYLIST", "PUBLIC"], "Rol inválido")
        .required("El rol es obligatorio")
});

function Registro() {

    const [mensaje, setMensaje] = useState<string>("");
    const [tipoMensaje, setTipoMensaje] = useState<"success" | "error" | "info" | "">("");

    // Valores iniciales
    const initialValues: RegisterRequest = {
        username: "",
        password: "",
        name: "",
        ci: "",
        telefono: 0,
        email: "",
        role: "PUBLIC"
    };

    // Método para registrar usuario
    const handleSubmit = async (
        values: RegisterRequest,
        { resetForm, setSubmitting }: FormikHelpers<RegisterRequest>
    ): Promise<void> => {

        console.log("🚀 Intentando registrar usuario...");
        console.log("Datos enviados:", values);

        setMensaje("Enviando datos al servidor...");
        setTipoMensaje("info");

        try {

            const response = await AuthService.registrar(values);

            console.log("Registro exitoso:", response);

            setMensaje("¡Usuario registrado correctamente!");
            setTipoMensaje("success");

            resetForm();

        } catch (error: unknown) {

            console.error("Error al registrar:", error);

            setMensaje("No se pudo registrar el usuario. Verifica los datos o el servidor.");
            setTipoMensaje("error");

        } finally {

            setSubmitting(false);

        }
    };

    return (
        <div>

            <h2>Registro de usuario</h2>

            <Formik<RegisterRequest>
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
            >

                {({ isSubmitting, errors, submitCount }) => (

                    <Form noValidate>

                        {submitCount > 0 && Object.keys(errors).length > 0 && (
                            <div style={{ color: "red", marginBottom: "10px" }}>
                                ⚠️ Hay errores en el formulario. Revisa los campos.
                            </div>
                        )}

                        <div>
                            <label htmlFor="username">Usuario</label>
                            <Field type="text" id="username" name="username" />
                            <ErrorMessage name="username" component="div" />
                        </div>

                        <div>
                            <label htmlFor="password">Contraseña</label>
                            <Field type="password" id="password" name="password" />
                            <ErrorMessage name="password" component="div" />
                        </div>

                        <div>
                            <label htmlFor="name">Nombre completo</label>
                            <Field type="text" id="name" name="name" />
                            <ErrorMessage name="name" component="div" />
                        </div>

                        <div>
                            <label htmlFor="ci">Cédula de identidad</label>
                            <Field type="text" id="ci" name="ci" />
                            <ErrorMessage name="ci" component="div" />
                        </div>

                        <div>
                            <label htmlFor="telefono">Teléfono</label>
                            <Field type="tel" id="telefono" name="telefono" />
                            <ErrorMessage name="telefono" component="div" />
                        </div>

                        <div>
                            <label htmlFor="email">Correo electrónico</label>
                            <Field type="email" id="email" name="email" />
                            <ErrorMessage name="email" component="div" />
                        </div>

                        <div>
                            <label htmlFor="role">Rol</label>

                            <Field
                                as="select"
                                id="role"
                                name="role"
                            >
                                <option value="PUBLIC">Público</option>
                                <option value="STYLIST">Estilista</option>
                                <option value="ADMIN">Administrador</option>
                            </Field>

                            <ErrorMessage name="role" component="div" />
                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="cursor-pointer"
                        >
                            {isSubmitting ? "Registrando..." : "Registrarse"}
                        </button>

                    </Form>
                )}

            </Formik>

            {mensaje && (
                <p
                    style={{
                        color:
                            tipoMensaje === "success" ? "green" :
                            tipoMensaje === "error" ? "red" :
                            "blue",
                        marginTop: "15px",
                        fontWeight: "bold"
                    }}
                >
                    {mensaje}
                </p>
            )}

        </div>
    );
}

export default Registro;