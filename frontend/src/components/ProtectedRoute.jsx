import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import API from "../services/api";

function ProtectedRoute() {
    const [status, setStatus] = useState("checking");

    useEffect(() => {
        let active = true;

        const verifySession = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                if (active) setStatus("unauthenticated");
                return;
            }

            try {
                await API.get("/auth/me");

                if (active) {
                    setStatus("authenticated");
                }
            } catch (error) {
                if (!active) return;

                if (error.response?.status === 401) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");

                    setStatus("unauthenticated");
                } else {
                    // A temporary server/network error should not
                    // automatically erase a potentially valid token.
                    setStatus("authenticated");
                }
            }
        };

        verifySession();

        return () => {
            active = false;
        };
    }, []);

    if (status === "checking") {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
                Checking your login session...
            </div>
        );
    }

    return status === "authenticated"
        ? <Outlet />
        : <Navigate to="/login" replace />;
}

export default ProtectedRoute;
