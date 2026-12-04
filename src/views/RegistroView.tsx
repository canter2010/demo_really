
import Registro from "@/components/Register";
import Link from "next/link";
function RegistroView() {

    return (
        <div>
            <Registro />

            <p>
                ¿Ya tienes una cuenta?
                <Link href="/login"> Iniciar sesión</Link>
            </p>
        </div>
    );
}

export default RegistroView;