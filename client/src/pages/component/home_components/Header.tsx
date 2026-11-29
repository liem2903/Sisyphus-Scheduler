import Logout from "./Logout";
import Logo from "../global_components/Logo";

function Header() {
    return (
        <header className="shrink-0 w-full flex items-center justify-between px-4 lg:px-8 py-4">
            <Logo />
            <Logout/>
        </header>
    )
}

export default Header;
