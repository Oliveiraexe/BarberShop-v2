import Home from './pages/Home';
import BarbershopDetails from './pages/BarbershopDetails';
import Booking from './pages/Booking';
import MyAppointments from './pages/MyAppointments';
import Profile from './pages/Profile';
import CreateBarbershop from './pages/CreateBarbershop';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Home": Home,
    "BarbershopDetails": BarbershopDetails,
    "Booking": Booking,
    "MyAppointments": MyAppointments,
    "Profile": Profile,
    "CreateBarbershop": CreateBarbershop,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};