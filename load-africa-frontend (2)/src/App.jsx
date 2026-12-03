import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Home Landing Page
import Home from './pages/Home';
import Contact from './pages/Contact';
import Customers from './pages/Customers';
import Register from './pages/Register';
import Drivers from './pages/Drivers';
import Fleet from './pages/Fleet';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ListFleet from './pages/ListFleet';
import ListPlant from './pages/ListPlant';
import YellowPlantBooking from './pages/YellowPlantBooking';
import DriverRegister from './pages/DriverRegister';
import CustomerRegister from './pages/CustomerRegister';
import BrokerRegister from './pages/BrokerRegister';
import TermsConditions from './pages/TermsConditions';

// ── Customer Auth + Dashboard ──
import CustomerAuth from './pages/customer/CustomerAuth';
import CustomerLayout from './layouts/CustomerLayout';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CreateBooking from './pages/customer/CreateBooking';
import BookPlantMachine from './pages/customer/BookPlantMachine';
import MyQuotations from './pages/customer/MyQuotations';
import ActiveDeliveries from './pages/customer/ActiveDeliveries';
import Tracking from './pages/customer/Tracking';
import BookingHistory from './pages/customer/BookingHistory';
import BookingDetails from './pages/customer/BookingDetails';
import CustomerProfile from './pages/customer/CustomerProfile';
import Payment from './pages/customer/Payment';

// ── Driver Auth + Dashboard ──
import DriverAuth from './pages/driver/DriverAuth';
import DriverLayout from './layouts/DriverLayout';
import DriverDashboard from './pages/driver/DriverDashboard';
import LoadOffers from './pages/driver/LoadOffers';
import ActiveTrip from './pages/driver/ActiveTrip';
import TripHistory from './pages/driver/TripHistory';
import EarningsWallet from './pages/driver/EarningsWallet';
import DriverProfile from './pages/driver/DriverProfile';

// ── Fleet Auth + Dashboard ──
import FleetAuth from './pages/fleet/FleetAuth';
import FleetLayout from './layouts/FleetLayout';
import FleetDashboard from './pages/fleet/FleetDashboard';
import FleetCompliance from './pages/fleet/FleetCompliance';
import FleetDrivers from './pages/fleet/FleetDrivers';
import AddDriver from './pages/fleet/AddDriver';
import FleetVehicles from './pages/fleet/FleetVehicles';
import AddVehicle from './pages/fleet/AddVehicle';
import VehicleDetails from './pages/fleet/VehicleDetails';
import EditVehicle from './pages/fleet/EditVehicle';
import EditDriver from './pages/fleet/EditDriver';
import FleetProfile from './pages/fleet/FleetProfile';
import FleetRevenue from './pages/fleet/FleetRevenue';
import FleetRequests from './pages/fleet/FleetRequests';
import FleetActiveTrips from './pages/fleet/FleetActiveTrips';

// ── Yellow Plant Auth + Dashboard ──

// ── Admin Auth + Dashboard ──
import AdminAuth from './pages/admin/AdminAuth';
import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPayments from './pages/admin/Payments';
import AdminBookings from './pages/admin/Bookings';
import AdminBookingDetails from './pages/admin/BookingDetails';
import AdminCustomers from './pages/admin/Customers';
import AdminCustomerDetails from './pages/admin/CustomerDetails';
import AdminDrivers from './pages/admin/Drivers';
import AdminDriverDetails from './pages/admin/DriverDetails';
import AdminBrokers from './pages/admin/Brokers';
import AdminBrokerDetails from './pages/admin/BrokerDetails';
import DriversList from './pages/admin/Drivers';
import BrokersList from './pages/admin/Brokers';
import FleetList from './pages/admin/Fleet';
import AdminFleetDetails from './pages/admin/FleetDetails';
import PlantOwnersList from './pages/admin/PlantOwners';
import AdminPlantDetails from './pages/admin/PlantDetails';
import CustomersList from './pages/admin/Customers';
import BookingsList from './pages/admin/Bookings';
import ProviderMatchRadius from './pages/admin/ProviderMatchRadius';
import TransporterMatching from './pages/admin/TransporterMatching';
import Compliance from './pages/admin/Compliance';
import ActiveTrips from './pages/admin/ActiveTrips';
import Performance from './pages/admin/Performance';
import AdminsList from './pages/admin/Admins';
import AuditLogs from './pages/admin/AuditLogs';
import AdminSettings from './pages/admin/Settings';
import AdminVehiclePricing from './pages/admin/VehiclePricing';

// ── Broker Auth + Dashboard ──
import BrokerAuth from './pages/broker/BrokerAuth';
import BrokerLayout from './layouts/BrokerLayout';
import BrokerDashboard from './pages/broker/BrokerDashboard';
import BrokerQuoteRequests from './pages/broker/QuoteRequests';
import BrokerAssignedLoads from './pages/broker/AssignedLoads';
import BrokerCustomers from './pages/broker/CustomersList';
import BrokerCommission from './pages/broker/Commission';
import BrokerProfile from './pages/broker/Profile';

// ── Yellow Plant Auth + Dashboard ──
import PlantLayout from './layouts/PlantLayout';
import PlantDashboard from './pages/plant/PlantDashboard';
import PlantMachines from './pages/plant/PlantMachines';
import PlantRequests from './pages/plant/PlantRequests';
import PlantRevenue from './pages/plant/PlantRevenue';
import PlantOperators from './pages/plant/PlantOperators';
import PlantProfile from './pages/plant/PlantProfile';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ── Public Website ── */}
        <Route path="/" element={<Home />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/register" element={<Register />} />
        <Route path="/customer/register" element={<CustomerRegister />} />
        <Route path="/drivers" element={<Drivers />} />
        <Route path="/driver/register" element={<DriverRegister />} />
        <Route path="/fleet" element={<Fleet />} />
        <Route path="/fleet/register" element={<ListFleet />} />
        <Route path="/plant/register" element={<ListPlant />} />
        <Route path="/broker/register" element={<BrokerRegister />} />
        <Route path="/yellow-plant" element={<YellowPlantBooking />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/terms-conditions" element={<TermsConditions />} />

        {/* ── Customer Auth ── */}
        <Route path="/customer/login" element={<Navigate to="/login" replace />} />

        {/* ── Customer Portal (Protected Layout) ── */}
        <Route path="/customer" element={<CustomerLayout />}>
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="create-booking" element={<CreateBooking />} />
          <Route path="book-plant" element={<BookPlantMachine />} />
          <Route path="my-quotations" element={<MyQuotations />} />
          <Route path="active-deliveries" element={<ActiveDeliveries />} />
          <Route path="tracking" element={<Tracking />} />
          <Route path="booking-history" element={<BookingHistory />} />
          <Route path="booking-details/:id" element={<BookingDetails />} />
          <Route path="payment/:id" element={<Payment />} />
          <Route path="profile" element={<CustomerProfile />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* ── Driver Auth ── */}
        <Route path="/driver/login" element={<Navigate to="/login" replace />} />

        {/* ── Driver Portal (Protected Layout) ── */}
        <Route path="/driver" element={<DriverLayout />}>
          <Route path="dashboard" element={<DriverDashboard />} />
          <Route path="load-offers" element={<LoadOffers />} />
          <Route path="active-trip" element={<ActiveTrip />} />
          <Route path="history" element={<TripHistory />} />
          <Route path="earnings" element={<EarningsWallet />} />
          <Route path="profile" element={<DriverProfile />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* ── Fleet Auth ── */}
        <Route path="/fleet/login" element={<Navigate to="/login" replace />} />

        {/* ── Fleet Portal (Protected Layout) — /fleet-portal/* ── */}
        <Route path="/fleet-portal" element={<FleetLayout />}>
          <Route path="compliance" element={<FleetCompliance />} />
          <Route path="dashboard" element={<FleetDashboard />} />
          <Route path="vehicles" element={<FleetVehicles />} />
          <Route path="vehicles/add" element={<AddVehicle />} />
          <Route path="vehicles/:id" element={<VehicleDetails />} />
          <Route path="vehicles/:id/edit" element={<EditVehicle />} />
          <Route path="drivers" element={<FleetDrivers />} />
          <Route path="drivers/add" element={<AddDriver />} />
          <Route path="drivers/:id/edit" element={<EditDriver />} />
          <Route path="requests" element={<FleetRequests />} />
          <Route path="active-trips" element={<FleetActiveTrips />} />
          <Route path="revenue" element={<FleetRevenue />} />
          <Route path="add-vehicle" element={<Navigate to="/fleet-portal/vehicles/add" replace />} />
          <Route path="profile" element={<FleetProfile />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>



        {/* ── Admin Auth ── */}
        <Route path="/admin/login" element={<Navigate to="/login" replace />} />

        {/* ── Admin Portal (Protected Layout) — /admin-portal/* ── */}
        <Route path="/admin-portal" element={<AdminLayout />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="bookings" element={<BookingsList />} />
          <Route path="bookings/:id" element={<AdminBookingDetails />} />
          <Route path="customers" element={<CustomersList />} />
          <Route path="drivers" element={<DriversList />} />
          <Route path="drivers/:id" element={<AdminDriverDetails />} />
          <Route path="fleet" element={<FleetList />} />
          <Route path="fleet/:id" element={<AdminFleetDetails />} />
          <Route path="plant-owners" element={<PlantOwnersList />} />
          <Route path="plant-owners/:id" element={<AdminPlantDetails />} />
          <Route path="brokers" element={<BrokersList />} />
          <Route path="brokers/:id" element={<AdminBrokerDetails />} />
          <Route path="admins" element={<AdminsList />} />
          <Route path="matching" element={<TransporterMatching />} />
          <Route path="matching/radius" element={<ProviderMatchRadius />} />
          <Route path="compliance" element={<Compliance />} />
          <Route path="tracking" element={<ActiveTrips />} />
          <Route path="performance" element={<Performance />} />
          <Route path="audit-logs" element={<AuditLogs />} />
          <Route path="pricing" element={<AdminVehiclePricing />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* 🔥 Yellow Plant Portal (Protected Layout) 🔥 */}
        <Route path="/plant-portal" element={<PlantLayout />}>
          <Route path="dashboard" element={<PlantDashboard />} />
          <Route path="machines" element={<PlantMachines />} />
          <Route path="requests" element={<PlantRequests />} />
          <Route path="operators" element={<PlantOperators />} />
          <Route path="revenue" element={<PlantRevenue />} />
          <Route path="profile" element={<PlantProfile />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* ── Broker Auth ── */}
        <Route path="/broker/login" element={<Navigate to="/login" replace />} />

        {/* ── Broker Portal (Protected Layout) ── */}
        <Route path="/broker" element={<BrokerLayout />}>
          <Route path="dashboard" element={<BrokerDashboard />} />
          <Route path="quote-requests" element={<BrokerQuoteRequests />} />
          <Route path="assigned-loads" element={<BrokerAssignedLoads />} />
          <Route path="customers" element={<BrokerCustomers />} />
          <Route path="commission" element={<BrokerCommission />} />
          <Route path="profile" element={<BrokerProfile />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}
