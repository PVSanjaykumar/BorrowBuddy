import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";

import Home from "./pages/Home";
import ItemDetails from "./pages/ItemDetails";
import MyBorrowings from "./pages/MyBorrowings";
import MyLending from "./pages/MyLending";
import AddItem from "./pages/AddItem";
import MyListings from "./pages/MyListings";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ReportItem from "./pages/ReportItem";
import EditItem from "./pages/EditItem";
import Marketplace from "./pages/Marketplace";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import AdminLogin from "./pages/AdminLogin";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/items/:id" element={<ItemDetails />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/items/:id/report" element={<ReportItem />} />
          <Route path="/items/:id/edit" element={<EditItem />} />

          <Route path="/my-borrowings" element={<MyBorrowings />} />
          <Route path="/my-lending" element={<MyLending />} />
          <Route path="/add-item" element={<AddItem />} />
          <Route path="/my-listings" element={<MyListings />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />

          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Route>

        {/* 404 Route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
