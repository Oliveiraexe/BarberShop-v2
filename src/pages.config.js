import Home from './pages/Home';
import BarbershopDetails from './pages/BarbershopDetails';
import Booking from './pages/Booking';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Home": Home,
    "BarbershopDetails": BarbershopDetails,
    "Booking": Booking,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};