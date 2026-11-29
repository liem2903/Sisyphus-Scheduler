import { useEffect, useRef} from 'react';
import Spinner from '../component/global_components/Spinner';
import useAuth from '../../context/useAuth';
import { useNavigate } from 'react-router-dom';
import { api } from '../../interceptor/interceptor';

function Loading() {
    const hasRun = useRef<boolean>(false);
    const { setStatus } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const value = async () => {
            if (hasRun.current) return
            hasRun.current = true;
    
            const code = new URLSearchParams(window.location.search).get("code");
            const googleData = await api.get('/auth/get-google-details', {params: {code}, withCredentials: true });
            if (!googleData.data.success) throw new Error("Google sign-in failed");
            // get-google-details left a short-lived login ticket cookie; these two calls trade it for a session.
            await api.post('/auth/create-refresh-token');
            await api.post('/auth/create-access-token');
            setStatus('authenticated');
            navigate('/home');
        }

        value();
       }, [])

    return(
        <div className='flex justify-center items-center min-h-dvh bg-paper'>
            <Spinner label="Signing you in…"/>
        </div>
    )
}

export default Loading;