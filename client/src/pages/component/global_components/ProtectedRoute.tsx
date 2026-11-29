import { Outlet, useNavigate } from "react-router-dom";
import { useEffect  } from "react";
import useAuth from "../../../context/useAuth";
import Spinner from "./Spinner";
import Header from "../home_components/Header";

function ProtectedRoute() {
    const { status } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {      
        if (status == 'unauthenticated') {
            navigate('/');
        }
    }, [status, navigate])

    if (status == 'loading') {
        return  <div className="flex items-center justify-center min-h-dvh bg-paper"> <Spinner/> </div>
    } else {
        return (
            <>
                <div className="h-dvh overflow-hidden flex flex-col bg-paper">
                    <Header/>
                    <Outlet/>  
                </div> 
            </>
        )
    }
    }


export default ProtectedRoute;