import React from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

// ✅ TWBP Authorized User List (for local testing)
const authorizedUsers = [
  { email: "admin@twbp.com", password: "admin@2025", role: "admin", id: "ADMIN" },
  { email: "twbpblr@gmail.com", password: "blrtwbp@2025", role: "warehouse", id: "BLR" },
  { email: "bhoir.vijay@gmail.com", password: "bwdntwbp@2025", role: "warehouse", id: "BWDN" },
  { email: "vdillibabu001@gmail.com", password: "chntwbp@2025", role: "warehouse", id: "CHN" },
  { email: "hareramthakur91@gmail.com", password: "ggntwbp@2025", role: "warehouse", id: "GGN" },
];

export default function LoginPage() {
  const navigate = useNavigate();

  const [userId, setUserId] = React.useState(localStorage.getItem("relayUserId") || "");
  const [password, setPassword] = React.useState("");
  const [role, setRole] = React.useState(localStorage.getItem("relayRole") || "");
  const [warehouse, setWarehouse] = React.useState(localStorage.getItem("warehouseId") || "");
  const [year, setYear] = React.useState("25-26");
  const [remember, setRemember] = React.useState(true);
  const [loading, setLoading] = React.useState(false);

  // 🧠 Login Logic (local + production hybrid)
  const handleLogin = async () => {
    setLoading(true);

    try {
      // 🧪 LOCAL LOGIN (localhost mode)
      if (window.location.hostname === "localhost") {
        const found = authorizedUsers.find(
          (u) => u.email === userId && u.password === password
        );

        if (!found) {
          alert("❌ Invalid credentials. Please check email and password.");
          setLoading(false);
          return;
        }

        localStorage.setItem("relayRole", found.role);
        localStorage.setItem("relayUserId", found.email);
        localStorage.setItem("warehouseId", found.id);

        if (found.role === "admin") navigate("/admin");
        else navigate(`/warehouse/${found.id}`);

        setLoading(false);
        return;
      }

      // ☁️ RENDER BACKEND LOGIN
      const res = await fetch("https://relay-wms-backend.onrender.com/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userId, password }),
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("relayRole", data.role);
        localStorage.setItem("relayUserId", data.email);
        localStorage.setItem("warehouseId", data.whid);

        if (data.role === "admin") navigate("/admin");
        else navigate(`/warehouse/${data.whid}`);
      } else {
        alert(data.message || "Login failed");
      }
    } catch (error) {
      console.error(error);
      alert("⚠️ Server unreachable. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        background: "linear-gradient(135deg, #f8fafc, #e8edf1)",
        flexWrap: "wrap",
        p: 4,
        position: "relative",
      }}
    >
      {/* Left: TWBP Logo */}
      <Box
        sx={{
          textAlign: "center",
          mr: { xs: 0, md: 6 },
          mb: { xs: 4, md: 0 },
        }}
      >
        <img
          src="/twwbp-logo.png" // ✅ Place in /public folder
          alt="TWBP Logo"
          style={{ width: 320, marginBottom: 20 }}
        />
        <Typography variant="subtitle1" sx={{ color: "#555" }}>
         TWBP Relay – Warehouse Management Tool
        </Typography>
      </Box>

      {/* Right: Animated Login Box */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Paper
          elevation={6}
          sx={{
            width: 350,
            borderRadius: "12px",
            overflow: "hidden",
            textAlign: "center",
          }}
        >
          {/* Header */}
          <Box
            sx={{
              background: "#f57c00",
              color: "white",
              py: 1,
              fontWeight: "bold",
              fontSize: "18px",
            }}
          >
            Employee Login
          </Box>

          {/* Login Fields */}
          <Box sx={{ p: 3, background: "#fff" }}>
            {/* User ID */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Email Address"
                style={{
                  padding: "12px",
                  borderRadius: "25px",
                  border: "1px solid #ccc",
                  outline: "none",
                }}
              />
            </FormControl>

            {/* Password */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                style={{
                  padding: "12px",
                  borderRadius: "25px",
                  border: "1px solid #ccc",
                  outline: "none",
                }}
              />
            </FormControl>

            {/* Financial Year */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel shrink>Financial Year</InputLabel>
              <Select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                sx={{ borderRadius: "25px" }}
              >
                <MenuItem value="25-26">25-26</MenuItem>
                <MenuItem value="24-25">24-25</MenuItem>
                <MenuItem value="23-24">23-24</MenuItem>
              </Select>
            </FormControl>

            {/* Role */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel shrink>Role</InputLabel>
              <Select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                sx={{ borderRadius: "25px" }}
              >
                <MenuItem value="admin">Admin</MenuItem>
                <MenuItem value="warehouse">Warehouse</MenuItem>
              </Select>
            </FormControl>

            {/* Warehouse dropdown (for warehouse users only) */}
            {role === "warehouse" && (
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Warehouse</InputLabel>
                <Select
                  value={warehouse}
                  onChange={(e) => setWarehouse(e.target.value)}
                  sx={{ borderRadius: "25px" }}
                >
                  <MenuItem value="BLR">Bengaluru</MenuItem>
                  <MenuItem value="BWDN">Bhiwandi</MenuItem>
                  <MenuItem value="CHN">Chennai</MenuItem>
                  <MenuItem value="GGN">Gurgaon</MenuItem>
                </Select>
              </FormControl>
            )}

            {/* Remember Me */}
            <FormControlLabel
              control={
                <Checkbox
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  sx={{
                    color: "#1976D2",
                    "&.Mui-checked": { color: "#1976D2" },
                  }}
                />
              }
              label="Remember Me"
              sx={{ mb: 1 }}
            />

            {/* Login Button */}
            <Button
              variant="contained"
              fullWidth
              sx={{
                mt: 1,
                py: 1.2,
                borderRadius: "25px",
                backgroundColor: "#4CAF50",
                fontWeight: "bold",
                fontSize: "16px",
                "&:hover": { backgroundColor: "#45a049" },
              }}
              disabled={!userId || !password || !role || loading}
              onClick={handleLogin}
            >
              {loading ? "Signing in..." : "LOGIN"}
            </Button>
          </Box>
        </Paper>
      </motion.div>

      {/* Footer */}
      <Box
        sx={{
          position: "absolute",
          bottom: 10,
          width: "100%",
          textAlign: "center",
          color: "#666",
          fontSize: "14px",
        }}
      >
        © 2025 TWBP | All Rights Reserved
      </Box>
    </Box>
  );
}
