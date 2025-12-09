import Home from './pages/Home';
import BarbershopDetails from './pages/BarbershopDetails';
import Booking from './pages/Booking';
import MyAppointments from './pages/MyAppointments';
import Profile from './pages/Profile';
import CreateBarbershop from './pages/CreateBarbershop';
import AdminDashboard from './pages/AdminDashboard';
import AdminCalendar from './pages/AdminCalendar';
import AdminBarbers from './pages/AdminBarbers';
import AdminServices from './pages/AdminServices';
import AdminBlockedTimes from './pages/AdminBlockedTimes';
import AdminSubscription from './pages/AdminSubscription';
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
    "AdminServices": AdminServices,
    "AdminBlockedTimes": AdminBlockedTimes,
    "AdminSubscription": AdminSubscription,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};