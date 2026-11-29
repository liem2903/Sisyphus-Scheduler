import { useEffect  } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../context/useAuth';
import Spinner from '../component/global_components/Spinner'
import GoogleButton from '../component/global_components/GoogleButton';
import Logo from '../component/global_components/Logo';

function Hill() {
    return (
        <svg viewBox="0 0 260 140" className="w-64 sm:w-80 overflow-visible" aria-hidden="true">
            <defs>
                <linearGradient id="hill-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="var(--color-sage-soft)" />
                    <stop offset="1" stopColor="var(--color-sage-soft)" stopOpacity="0" />
                </linearGradient>
            </defs>
            <path d="M 0 140 L 0 132 C 80 132, 150 52, 230 42 C 245 40, 255 41, 260 42 L 260 140 Z" fill="url(#hill-fill)" />
            <path d="M 0 132 C 80 132, 150 52, 230 42 C 245 40, 255 41, 260 42" fill="none" stroke="var(--color-sage)" strokeWidth="3" strokeLinecap="round" />
            <g className="boulder-roll">
                <g transform="translate(-14 -28)">
                    <circle cx="14" cy="14" r="14" fill="var(--color-peach)" />
                    <circle cx="9" cy="9" r="3.2" fill="#fff" opacity=".55" />
                    <circle cx="18" cy="19" r="1.6" fill="#000" opacity=".08" />
                </g>
            </g>
        </svg>
    );
}

function Login () {
    const navigate = useNavigate();
    const { status  } = useAuth();

    useEffect(() => {
        if (status == "authenticated") {
            navigate('/home');
        }
    }, [status])

    return (
        <div className="relative min-h-dvh overflow-hidden bg-paper">
            {/* Soft floating blobs */}
            <div className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-sun-soft blur-3xl animate-drift" />
            <div className="pointer-events-none absolute -bottom-32 -right-20 size-[28rem] rounded-full bg-sage-soft blur-3xl animate-drift [animation-delay:-6s]" />
            <div className="pointer-events-none absolute top-1/3 right-1/4 size-64 rounded-full bg-peach-soft/70 blur-3xl animate-drift [animation-delay:-3s]" />

            {status == "loading" ?
                <div className="relative min-h-dvh flex items-center justify-center"> <Spinner/> </div> :

                <div className="relative min-h-dvh flex flex-col">
                    <header className="px-6 sm:px-10 pt-6">
                        <Logo />
                    </header>

                    <main className="flex-1 flex flex-col items-center justify-center text-center px-6 pb-16">
                        <div className="animate-rise">
                            <Hill />
                        </div>
                        <h1 className="mt-8 font-display font-bold tracking-tight text-5xl sm:text-7xl animate-rise [animation-delay:80ms]">
                            Plans, <span className="text-sage">rolled</span> uphill.
                        </h1>
                        <p className="mt-4 max-w-md text-muted text-base sm:text-lg animate-rise [animation-delay:160ms]">
                            Your calendar and your friends’ free time in one calm place. We push the boulder, you enjoy the view.
                        </p>
                        <div className="mt-9 animate-rise [animation-delay:240ms]">
                            <GoogleButton/>
                        </div>
                    </main>

                    <footer className="pb-6 text-center text-xs text-muted">
                        One must imagine Sisyphus organised.
                    </footer>
                </div>
            }
        </div>
    )
}

export default Login;
