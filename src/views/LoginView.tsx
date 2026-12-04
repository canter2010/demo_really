import Link from "next/link";
import Login from "@/components/login";

export default function LoginView() {

    return (
        <div>

            <Login />

            <p>
                ¿No tienes una cuenta?{" "}
                <Link href="/registro">
                    Regístrate aquí
                </Link>
            </p>

        </div>
    );

}