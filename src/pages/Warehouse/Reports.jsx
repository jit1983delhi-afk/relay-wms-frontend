// src/pages/Warehouse/Reports.jsx
import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
  Box,
  Button,
  TextField,
  Paper,
  Typography,
  Table,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
} from "@mui/material";

const API_BASE =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:10000"
    : process.env.REACT_APP_API_BASE || "";

function downloadCSV(filename, rows) {
  if (!rows || rows.length === 0) {
    alert("No data for CSV export.");
    return;
  }
  const headers = Object.keys(rows[0]);
  const BOM = "\uFEFF";
  const csvRows = [headers.join(",")];

  for (const row of rows) {
    const line = headers
      .map((h) => {
        let v = row[h] ?? "";
        if (typeof v === "string") {
          v = v.replace(/"/g, '""');
          if (v.includes(",") || v.includes("\n") || v.includes('"')) {
            return `"${v}"`;
          }
        }
        return v;
      })
      .join(",");
    csvRows.push(line);
  }

  const csvString = csvRows.join("\r\n");
  const blob = new Blob([BOM + csvString], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  // warehouse is always last part of URL: /warehouse/Chennai/report
  const warehouseName = window.location.pathname.split("/")[2] || "Default";

  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const [search, setSearch] = useState("");

  const loadSummary = useCallback(async () => {
    try {
      setLoading(true);

      const url = `${API_BASE}/api/stock-summary?warehouse=${warehouseName}&start=${startDate}&end=${endDate}&search=${search}`;

      const res = await axios.get(url);

      const rows = Array.isArray(res.data.summary)
        ? res.data.summary
        : [];

      setReportData(rows);
    } catch (err) {
      console.error("Error loading report:", err);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  }, [warehouseName, startDate, endDate, search]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleExport = () => {
    if (!reportData.length) {
      alert("No records to export.");
      return;
    }
    const filename = `relay_stock_report_${warehouseName}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    downloadCSV(filename, reportData);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 600 }}>
        📦 {warehouseName} Stock Report
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "1fr 1fr 1fr 1fr 1fr",
            },
            gap: 2,
            mb: 2,
          }}
        >
          <TextField
            size="small"
            placeholder="Search product/brand/category"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <TextField
            type="date"
            size="small"
            label="Start Date"
            InputLabelProps={{ shrink: true }}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <TextField
            type="date"
            size="small"
            label="End Date"
            InputLabelProps={{ shrink: true }}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />

          <Button
            variant="contained"
            sx={{ height: 40 }}
            onClick={loadSummary}
          >
            FILTER
          </Button>

          <Button
            variant="outlined"
            sx={{ height: 40 }}
            onClick={() => {
              setSearch("");
              loadSummary();
            }}
          >
            REFRESH
          </Button>
        </Box>

        <Button variant="contained" color="secondary" onClick={handleExport}>
          EXPORT CSV
        </Button>
      </Paper>

      {/* TABLE */}
      <Paper sx={{ p: 2 }}>
        {loading ? (
          <Typography>Loading…</Typography>
        ) : reportData.length === 0 ? (
          <Typography>No records found</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Product Code</TableCell>
                <TableCell>Brand</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Total IN</TableCell>
                <TableCell>Total OUT</TableCell>
                <TableCell>In-Hand</TableCell>
                <TableCell>Fresh</TableCell>
                <TableCell>Box Damage</TableCell>
                <TableCell>Material Damage</TableCell>
                <TableCell>Wrong Product</TableCell>
                <TableCell>Reject</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reportData.map((r, i) => (
                <TableRow key={i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{r.productCode}</TableCell>
                  <TableCell>{r.Brand}</TableCell>
                  <TableCell>{r.Category}</TableCell>
                  <TableCell>{r.TotalIn}</TableCell>
                  <TableCell>{r.TotalOut}</TableCell>
                  <TableCell>{r.InHand}</TableCell>
                  <TableCell>{r.Fresh}</TableCell>
                  <TableCell>{r.BoxDamage}</TableCell>
                  <TableCell>{r.MaterialDamage}</TableCell>
                  <TableCell>{r.WrongProduct}</TableCell>
                  <TableCell>{r.Reject}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
}
