// src/WarehouseWMSForm.jsx
import React, { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Autocomplete,
  Snackbar,
  Alert,
} from "@mui/material";

/*
  IMPORTANT:
  Replace the sample `products` array below with the full JSON derived
  from your Excel file. Format example for each product:
  {
    productCode: "899-96N-1025",       // product code (the value the UI displays)
    barcode: "8901234567890",         // barcode string if available
    brand: "Microtek",
    category: "Inverter",
    description: "Inverter 1kW",
    productName: "Microtek - 899-96N-1025 (Inverter)",
    // optional fields...
  }
*/

const products = [
  // SAMPLE entries — REPLACE with full JSON export of your Excel:
  {
    productCode: "899-96N-1025",
    barcode: "8901000000001",
    brand: "Microtek",
    category: "Inverter",
    description: "Microtek 1kW inverter model 899-96N-1025",
    productName: "Microtek - 899-96N-1025 (Inverter)",
  },
  {
    productCode: "INV1500",
    barcode: "8901000000002",
    brand: "Exide",
    category: "Battery",
    description: "Exide INV1500 battery",
    productName: "Exide - INV1500 (Battery)",
  },
  // -> PASTE YOUR FULL PRODUCT JSON ARRAY HERE (all rows from the Excel)
];

const LOCALSTORAGE_KEY = "wms_entries_v1";

function formatTimestamp(dt = new Date()) {
  // human readable timestamp for CSV and grid
  const pad = (n) => (n < 10 ? "0" + n : n);
  return (
    `${pad(dt.getDate())}-${pad(dt.getMonth() + 1)}-${dt.getFullYear()} ` +
    `${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`
  );
}

export default function WarehouseWMSForm() {
  const { id: warehouseId } = useParams(); // warehouse name passed in route
  const [barcode, setBarcode] = useState("");
  const [productCode, setProductCode] = useState(""); // productCode selected manually
  const [selectedProduct, setSelectedProduct] = useState(null); // product object
  const [stockType, setStockType] = useState("IN");
  const [quantity, setQuantity] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [grnNumber, setGrnNumber] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [snack, setSnack] = useState({ open: false, severity: "info", message: "" });
  const [entries, setEntries] = useState([]);
  const [autocompleteOptions, setAutocompleteOptions] = useState([]);
  const barcodeRef = useRef(null);

  // load existing entries
  useEffect(() => {
    const raw = localStorage.getItem(LOCALSTORAGE_KEY);
    if (raw) setEntries(JSON.parse(raw));
  }, []);

  // update localStorage when entries change
  useEffect(() => {
    localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify(entries || []));
  }, [entries]);

  // When barcode changes, try to match a product
  useEffect(() => {
    if (!barcode) return;
    // Most USB barcode scanners input the barcode then a carriage return.
    // We'll just allow user to type/paste then "Find" immediately (or you can press tab)
    const found = products.find((p) => p.barcode && p.barcode === barcode.trim());
    if (found) {
      setSelectedProduct(found);
      setProductCode(found.productCode);
      setSnack({ open: true, severity: "success", message: `Mapped barcode to ${found.productCode}` });
    } else {
      setSelectedProduct(null);
      setProductCode("");
      setSnack({
        open: true,
        severity: "warning",
        message: "Barcode not mapped — please select product manually",
      });
    }
  }, [barcode]);

  // Autocomplete options are productCode strings (user requested product-code list)
  useEffect(() => {
    setAutocompleteOptions(products.map((p) => p.productCode));
  }, []);

  // helper: find product object by productCode
  const findProductByCode = (code) => products.find((p) => p.productCode === code);

  // handle manual selection via Autocomplete (product code picked)
  const handleProductPick = (evt, value) => {
    if (!value) {
      setProductCode("");
      setSelectedProduct(null);
      return;
    }
    setProductCode(value);
    const prod = findProductByCode(value);
    if (prod) {
      setSelectedProduct(prod);
      setSnack({ open: true, severity: "info", message: `${prod.brand} auto-filled for ${prod.productCode}` });
    } else {
      setSelectedProduct(null);
    }
  };

  const clearForm = () => {
    setBarcode("");
    setProductCode("");
    setSelectedProduct(null);
    setQuantity("");
    setPoNumber("");
    setGrnNumber("");
    setReceivedBy("");
    setInvoiceNumber("");
    setInvoiceDate("");
    setRemarks("");
    if (barcodeRef.current) barcodeRef.current.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validate
    if (!selectedProduct && !productCode) {
      setSnack({ open: true, severity: "error", message: "Please scan a barcode or select a product code." });
      return;
    }
    if (!quantity || isNaN(Number(quantity)) || Number(quantity) <= 0) {
      setSnack({ open: true, severity: "error", message: "Please enter a valid quantity." });
      return;
    }

    const prod = selectedProduct || findProductByCode(productCode);
    if (!prod) {
      setSnack({ open: true, severity: "error", message: "Selected product code not found in product list." });
      return;
    }

    const newEntry = {
      timestamp: formatTimestamp(new Date()),
      warehouse: warehouseId || "Unknown",
      brand: prod.brand || "",
      productCode: prod.productCode || "",
      productDescription: prod.description || prod.productName || "",
      stockType,
      quantity: Number(quantity),
      poNumber,
      grnNumber,
      receivedBy,
      invoiceNumber,
      invoiceDate,
      remarks,
    };

    const updated = [newEntry, ...entries];
    setEntries(updated);
    setSnack({ open: true, severity: "success", message: "Entry saved locally." });
    clearForm();
  };

  // CSV export (all entries currently stored)
  const downloadCSV = () => {
    if (!entries || entries.length === 0) {
      setSnack({ open: true, severity: "info", message: "No entries to download." });
      return;
    }

    const headers = [
      "Timestamp",
      "Warehouse",
      "Brand",
      "ProductCode",
      "ProductDescription",
      "StockType",
      "Quantity",
      "PO_Number",
      "GRN_Number",
      "Received_By",
      "Invoice_Number",
      "Invoice_Date",
      "Remarks",
    ];

    const rows = entries.map((r) => [
      r.timestamp,
      r.warehouse,
      r.brand,
      r.productCode,
      `"${(r.productDescription || "").replace(/"/g, '""')}"`, // quote to be safe
      r.stockType,
      r.quantity,
      r.poNumber || "",
      r.grnNumber || "",
      r.receivedBy || "",
      r.invoiceNumber || "",
      r.invoiceDate || "",
      `"${(r.remarks || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      [headers.join(",")]
        .concat(rows.map((r) => r.join(",")))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const now = new Date();
    a.download = `wms_entries_${warehouseId || "warehouse"}_${now.getFullYear()}${now.getMonth() + 1}${now.getDate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ p: 4, minHeight: "80vh", background: "#f7fafc" }}>
      <Typography variant="h4" align="center" sx={{ mb: 3 }}>
        📦 Stock IN/OUT Entry - {warehouseId}
      </Typography>

      <Box sx={{ display: "flex", justifyContent: "center" }}>
        <Paper sx={{ width: 560, p: 3, borderRadius: 2 }} elevation={4}>
          <form onSubmit={handleSubmit}>
            {/* Barcode */}
            <Typography variant="subtitle1" sx={{ mb: 1 }}>
              Scan Barcode
            </Typography>
            <TextField
              inputRef={barcodeRef}
              placeholder="Scan product barcode here..."
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
            />

            {/* Manual select (product code only as requested) */}
            <Typography variant="subtitle1" sx={{ mb: 1 }}>
              Or Select Product (type 3+ chars for suggestions)
            </Typography>
            <Autocomplete
              freeSolo
              filterOptions={(options, state) => {
                // show matches after 3 chars - filter against productCode and productName
                const input = state.inputValue.trim().toLowerCase();
                if (input.length < 3) return [];
                return products
                  .filter((p) =>
                    (p.productCode || "").toLowerCase().includes(input) ||
                    (p.productName || "").toLowerCase().includes(input)
                  )
                  .map((p) => p.productCode);
              }}
              options={autocompleteOptions}
              onChange={handleProductPick}
              value={productCode}
              onInputChange={(e, val) => {
                setProductCode(val);
                // if the user types full code and matches, auto set product object
                const matched = findProductByCode(val);
                if (matched) setSelectedProduct(matched);
                else setSelectedProduct(null);
              }}
              renderInput={(params) => <TextField {...params} placeholder="Type product name or code..." fullWidth />}
              sx={{ mb: 2 }}
            />

            {/* Brand (auto filled) */}
            <TextField
              label="Brand (auto filled)"
              value={(selectedProduct && selectedProduct.brand) || ""}
              fullWidth
              InputProps={{ readOnly: true }}
              sx={{ mb: 2 }}
            />

            {/* Stock Type */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Stock Type</InputLabel>
              <Select value={stockType} label="Stock Type" onChange={(e) => setStockType(e.target.value)}>
                <MenuItem value="IN">Stock IN</MenuItem>
                <MenuItem value="OUT">Stock OUT</MenuItem>
              </Select>
            </FormControl>

            {/* Quantity */}
            <TextField
              label="Quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
              type="number"
              inputProps={{ min: 0 }}
            />

            {/* GRN / PO / Invoice fields */}
            <TextField label="PO Number" value={poNumber} onChange={(e) => setPoNumber(e.target.value)} fullWidth sx={{ mb: 2 }} />
            <TextField label="GRN Number" value={grnNumber} onChange={(e) => setGrnNumber(e.target.value)} fullWidth sx={{ mb: 2 }} />
            <TextField label="Received By" value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} fullWidth sx={{ mb: 2 }} />
            <TextField label="Invoice Number" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} fullWidth sx={{ mb: 2 }} />
            <TextField label="Invoice Date" type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} InputLabelProps={{ shrink: true }} fullWidth sx={{ mb: 2 }} />
            <TextField label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} fullWidth multiline rows={2} sx={{ mb: 2 }} />

            <Box sx={{ display: "flex", gap: 2, justifyContent: "center", mt: 1 }}>
              <Button type="submit" variant="contained" color="success">SUBMIT</Button>
              <Button variant="outlined" color="error" onClick={clearForm}>CANCEL</Button>
              <Button variant="contained" color="primary" onClick={downloadCSV}>DOWNLOAD CSV</Button>
            </Box>
          </form>
        </Paper>
      </Box>

      {/* small table or count */}
      <Box sx={{ mt: 4, textAlign: "center" }}>
        <Typography variant="subtitle2">Total saved entries: {entries.length}</Typography>
      </Box>

      <Snackbar
        open={snack.open}
        autoHideDuration={2500}
        onClose={() => setSnack({ ...snack, open: false })}
      >
        <Alert severity={snack.severity} onClose={() => setSnack({ ...snack, open: false })}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
