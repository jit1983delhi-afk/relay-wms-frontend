// src/App.jsx
import React from "react";
import { Routes, Route, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  TextField,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

// Components
import WarehouseWMSForm from "./components/WarehouseWMSForm";
import Reports from "./pages/Warehouse/Reports.jsx"; // REPORT SCREEN

/* ---------------------------------------------------
   ADMIN DASHBOARD
--------------------------------------------------- */
function AdminDashboard() {
  const navigate = useNavigate();

  const menuItems = [
    { label: "Admin Panel", subMenu: ["Warehouse Summary", "Order Reports", "User Access"] },
    { label: "Reports", subMenu: ["Sales Report", "Stock Report", "Audit Logs"] },
  ];

  const routes = {
    "Warehouse Summary": "/admin/warehouse-summary",
    "Order Reports": "/admin/orders",
    "User Access": "/admin/users",
    "Sales Report": "/reports/sales",
    "Stock Report": "/reports/stock",
    "Audit Logs": "/reports/audit",
  };

  return (
    <Box sx={{ background: "#fdfdfd", minHeight: "100vh" }}>
      {/* Header */}
      <Box sx={{ background: "#2c3e50", color: "#fff", display: "flex", justifyContent: "space-between", px: 3, py: 1 }}>
        <Typography variant="body1">USER : TWBP ADMIN | FYEAR - 2526</Typography>
        <Box>
          <Button sx={{ color: "#fff", mr: 2 }} onClick={() => navigate("/change-password")}>
            Change Password
          </Button>
          <Button sx={{ color: "#fff" }} onClick={() => navigate("/login")}>
            Logout
          </Button>
        </Box>
      </Box>

      {/* Menu */}
      <Box sx={{ background: "#f39c12", display: "flex", p: 0.5 }}>
        {menuItems.map((menu, i) => (
          <Box key={i} sx={{ position: "relative", mx: 2 }}>
            <Button sx={{ color: "#000", fontWeight: "bold", background: "#fefefe", borderRadius: "4px 4px 0 0", px: 3, py: 1 }}>
              {menu.label}
            </Button>

            <Box
              sx={{
                position: "absolute",
                top: "100%",
                left: 0,
                background: "#f1c40f",
                borderRadius: "0 0 4px 4px",
                display: "none",
                flexDirection: "column",
                "&:hover": { display: "flex" },
                zIndex: 10,
              }}
              className="submenu"
            >
              {menu.subMenu.map((sub, j) => (
                <Button
                  key={j}
                  onClick={() => navigate(routes[sub])}
                  sx={{
                    color: "#000",
                    textAlign: "left",
                    justifyContent: "flex-start",
                    px: 3,
                    py: 1,
                    fontWeight: 500,
                  }}
                >
                  {sub}
                </Button>
              ))}
            </Box>
          </Box>
        ))}
      </Box>

      {/* Center */}
      <Box sx={{ textAlign: "center", mt: 6 }}>
        <img src="/twwbp-logo.png" alt="TWBP Logo" style={{ width: 250, marginBottom: 20 }} />
        <Typography variant="h5" sx={{ color: "#d35400", fontWeight: "bold" }}>
          TWBP Relay – Warehouse Management Tool
        </Typography>
        <Typography variant="body1">Admin Control Panel for TWBP WMS</Typography>
      </Box>

      {/* Footer */}
      <Box sx={{ background: "#2c3e50", color: "#fff", textAlign: "center", py: 1.5, position: "fixed", bottom: 0, width: "100%" }}>
        <Typography variant="body2">© 2025 TWBP International Pvt. Ltd.</Typography>
      </Box>
    </Box>
  );
}

/* ---------------------------------------------------
   WAREHOUSE DASHBOARD
--------------------------------------------------- */
function WarehouseDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();

  const warehouseName = id || localStorage.getItem("warehouseId");

  const handleStockForm = () => navigate(`/warehouse/${warehouseName}/wms-new`);
  const handleReport = () => navigate(`/warehouse/${warehouseName}/report`);

  return (
    <Box sx={{ background: "#fdfdfd", minHeight: "100vh" }}>
      {/* Header */}
      <Box sx={{ background: "#2c3e50", color: "#fff", display: "flex", justifyContent: "space-between", px: 3, py: 1 }}>
        <Typography variant="body1">
          USER : TWBP - {warehouseName?.toUpperCase()} | FYEAR - 2526
        </Typography>
        <Button sx={{ color: "#fff" }} onClick={() => navigate("/login")}>
          Logout
        </Button>
      </Box>

      {/* MENU */}
      <Box sx={{ background: "#f39c12", display: "flex", p: 0.5, px: 3 }}>
        <Button
          onClick={handleStockForm}
          sx={{
            color: "#000",
            fontWeight: "bold",
            background: "#fefefe",
            px: 3,
            py: 1,
            mr: 2,
            borderRadius: "4px",
            "&:hover": { background: "#fffbe6" },
          }}
        >
          📦 Stock IN/OUT Entry
        </Button>

        <Button
          onClick={handleReport}
          sx={{
            color: "#000",
            fontWeight: "bold",
            background: "#fefefe",
            px: 3,
            py: 1,
            borderRadius: "4px",
            "&:hover": { background: "#fffbe6" },
          }}
        >
          📊 Report
        </Button>
      </Box>

      {/* Center */}
      <Box sx={{ textAlign: "center", mt: 5 }}>
        <img src="/twwbp-logo.png" alt="TWBP Logo" style={{ width: 250, marginBottom: 20 }} />
        <Typography variant="h5" sx={{ color: "#d35400", fontWeight: "bold" }}>
          TWBP Relay – Warehouse Management Tool
        </Typography>
      </Box>

      {/* Footer */}
      <Box sx={{ background: "#2c3e50", color: "#fff", textAlign: "center", py: 1.5, position: "fixed", bottom: 0, width: "100%" }}>
        <Typography variant="body2">© 2025 TWBP International Pvt. Ltd.</Typography>
      </Box>
    </Box>
  );
}

/* ---------------------------------------------------
   CHANGE PASSWORD
--------------------------------------------------- */
function ChangePassword() {
  const navigate = useNavigate();
  const [oldPassword, setOldPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");

  const submit = () => {
    if (newPassword !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    alert("Password updated successfully.");
    navigate("/login");
  };

  return (
    <Box
      sx={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f8fafc",
      }}
    >
      <Box sx={{ p: 4, width: 350, background: "#fff", borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 2, color: "#1976D2" }}>
          Change Password
        </Typography>
        <TextField fullWidth label="Old Password" type="password" sx={{ mb: 2 }} value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
        <TextField fullWidth label="New Password" type="password" sx={{ mb: 2 }} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        <TextField fullWidth label="Confirm Password" type="password" sx={{ mb: 2 }} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        <Button variant="contained" fullWidth onClick={submit}>
          Update Password
        </Button>
        <Button fullWidth sx={{ mt: 1 }} onClick={() => navigate(-1)}>
          Back
        </Button>
      </Box>
    </Box>
  );
}

/* ---------------------------------------------------
   LOGIN PAGE
--------------------------------------------------- */
function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [financialYear, setFinancialYear] = React.useState("25-26");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState("");

  const users = [
    { name: "Bengaluru", email: "twbpblr@gmail.com", password: "blrtwbp@2025" },
    { name: "Bhiwandi", email: "bhoir.vijay@gmail.com", password: "bwdntwbp@2025" },
    { name: "Chennai", email: "vdillibabu001@gmail.com", password: "chntwbp@2025" },
    { name: "Gurgaon", email: "hareramthakur91@gmail.com", password: "ggntwbp@2025" },
    { name: "Hyderabad", email: "twbp.phyderabad123@gmail.com", password: "hydtwbp@2025" },
    { name: "Kolkata", email: "bikashghosh2916@gmail.com", password: "koltwbp@2025" },
    { name: "Lucknow", email: "gauravlkohcl@gmail.com", password: "lkotwbp@2025" },
    { name: "Patna", email: "patna.bm@relayexpress.in", password: "pattwbp@2025" },
    { name: "Noida", email: "noidarelay@gmail.com", password: "noitwbp@2025" },
    { name: "TWBP Admin", email: "admin@twbpinternational.com", password: "admintwbp@2025" },
  ];

  const handleLogin = () => {
    setError("");

    if (!email || !password) {
      setError("Please enter email and password.");
      return;
    }

    const user = users.find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase().trim() &&
        u.password === password
    );

    if (!user) {
      setError("Invalid email or password.");
      return;
    }

    if (user.name === "TWBP Admin") {
      localStorage.setItem("relayRole", "admin");
      navigate("/admin");
    } else {
      localStorage.setItem("relayRole", "warehouse");
      localStorage.setItem("warehouseId", user.name);
      navigate(`/warehouse/${user.name}`);
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        height: "100vh",
        background: "linear-gradient(180deg, #f9fbff 0%, #e8eef9 100%)",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Box sx={{ textAlign: "center", mr: { xs: 0, md: 8 } }}>
        <img src="/twwbp-logo.png" alt="TWBP Logo" style={{ width: 200, marginBottom: 20 }} />
        <Typography variant="h6" sx={{ fontWeight: 500, color: "#555" }}>
          TWBP Relay – Warehouse Management Tool
        </Typography>
      </Box>

      <Paper elevation={6} sx={{ p: 4, width: 380, borderRadius: 3, textAlign: "center", background: "#fff" }}>
        <Typography variant="h5" sx={{ mb: 2 }}>
          Employee Login
        </Typography>

        {/* Email */}
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel shrink>Email Address</InputLabel>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email"
            style={{
              padding: "10px",
              borderRadius: "6px",
              border: "1px solid #ccc",
              fontSize: "14px",
            }}
          />
        </FormControl>

        {/* Password */}
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel shrink>Password</InputLabel>
          <Box sx={{ position: "relative" }}>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              style={{
                width: "100%",
                padding: "10px 40px 10px 10px",
                borderRadius: "6px",
                border: "1px solid #ccc",
                fontSize: "14px",
              }}
            />
            <IconButton size="small" onClick={() => setShowPassword(!showPassword)} sx={{ position: "absolute", right: 5, top: 5 }}>
              {showPassword ? <VisibilityOff /> : <Visibility />}
            </IconButton>
          </Box>
        </FormControl>

        {/* Financial Year */}
        <FormControl fullWidth sx={{ mb: 3 }}>
          <InputLabel>Financial Year</InputLabel>
          <Select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)}>
            <MenuItem value="24-25">24-25</MenuItem>
            <MenuItem value="25-26">25-26</MenuItem>
          </Select>
        </FormControl>

        {/* Errors */}
        {error && <Typography color="error" sx={{ mb: 2, fontSize: 13 }}>{error}</Typography>}

        {/* Submit */}
        <Button variant="contained" color="success" fullWidth onClick={handleLogin} sx={{ py: 1.2, fontWeight: 600 }}>
          LOGIN
        </Button>
      </Paper>
    </Box>
  );
}

/* ---------------------------------------------------
   MAIN ROUTER
--------------------------------------------------- */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Login */}
      <Route path="/login" element={<LoginPage />} />

      {/* Admin */}
      <Route path="/admin/*" element={<AdminDashboard />} />

      {/* Warehouse */}
      <Route path="/warehouse/:id/*" element={<WarehouseDashboard />} />
      <Route path="/warehouse/:id/wms-new" element={<WarehouseWMSForm />} />

      {/* REPORT FIXED */}
      <Route path="/warehouse/:id/report" element={<Reports />} />

      {/* Change Password */}
      <Route path="/change-password" element={<ChangePassword />} />
    </Routes>
  );
}
