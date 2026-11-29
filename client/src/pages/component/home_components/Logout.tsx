import useAuth from "../../../context/useAuth";
import { useState } from 'react'
import { api } from "../../../interceptor/interceptor";
import { LogOut } from "lucide-react";

function Logout () {
    const {setStatus } = useAuth();
    const [ loggingOut, logOut ] = useState(false);

    const handleClick = async () => {
        // Delete refresh and access cookies.
        await api.get('/auth/refresh/logout');
        setStatus("unauthenticated");
    }
    
    return (
        <button
            className={["group flex items-center gap-2 h-10 px-4 rounded-full text-sm font-medium border border-line bg-card transition duration-200", loggingOut ? "opacity-60" : "hover:border-ink/20 hover:shadow-sm cursor-pointer"].join(" ")}
            disabled={loggingOut}
            onClick={() => {logOut(true); handleClick()}}
        >
            <LogOut size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />
            {loggingOut ? "See you…" : "Log out"}
        </button>
    )
}

export default Logout;
