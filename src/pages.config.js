import Home from './pages/Home';
import BarbershopDetails from './pages/BarbershopDetails';
import Booking from './pages/Booking';
import MyAppointments from './pages/MyAppointments';
import Profile from './pages/Profile';
import CreateBarbershop from './pages/CreateBarbershop';
import AdminDashboard from './pages/AdminDashboard';
import AdminCalendar from './pages/AdminCalendar';
import AdminBarbers from './pages/AdminBarbers';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Home": Home,
    "BarbershopDetails": BarbershopDetails,
    "Booking": Booking,
    "MyAppointments": MyAppointments,
    "Profile": Profile,
    "CreateBarbershop": CreateBarbershop,
    "AdminDashboard": AdminDashboard,
    "AdminCalendar": AdminCalendar,
    "AdminBarbers": AdminBarbers,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};