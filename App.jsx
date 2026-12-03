import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Restaurants from './pages/Restaurants.jsx';
import RestaurantDetail from './pages/RestaurantDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import MyReservations from './pages/MyReservations.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ManageRestaurant from './pages/ManageRestaurant.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/restaurants/:id" element={<RestaurantDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-reservations" element={<ProtectedRoute role="customer"><MyReservations /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute role="owner"><Dashboard /></ProtectedRoute>} />
          <Route path="/dashboard/:id" element={<ProtectedRoute role="owner"><ManageRestaurant /></ProtectedRoute>} />
          <Route path="*" element={<p className="empty">That page does not exist.</p>} />
        </Routes>
      </main>
      <footer className="footer">BookBite – Online Table Reservation and Restaurant Management System</footer>
    </>
  );
}
