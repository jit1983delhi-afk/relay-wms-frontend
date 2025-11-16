// WarehouseWMSForm.jsx
// Stock IN/OUT entry with popup, IN vs OUT headers, multi product lines, POD only for IN

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useParams } from "react-router-dom";

import {
  Box,
  Button,
  TextField,
  Paper,
  Typography,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
} from "@mui/material";

import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import SaveIcon from "@mui/icons-material/Save";
import DownloadIcon from "@mui/icons-material/Download";

// Embedded product master
import productData from "./Relay_stock_data_embedded.json";

// Config
const DEFAULT_LOCAL_KEY_PREFIX = "relay_wms_entries_";

const API_BASE =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:10000"
    : process.env.REACT_APP_API_BASE || "";

// Helpers
function safeParseJSON(s, fallback = []) {
  try {
    const p = JSON.parse(s);
    return Array.isArray(p) ? p : fallback;
  } catch {
    return fallback;
  }
}

function downloadCSV(filename, rows) {
  if (!rows || rows.length === 0) {
    alert("No data available for CSV export.");
    return;
  }
  const headers = Object.keys(rows[0]);
  const BOM = "\uFEFF";
  const csvRows = [headers.join(",")];
  for (const r of rows) {
    const line = headers
      .map((h) => {
        let v = r[h] ?? "";
        if (typeof v === "string") {
          v = v.replace(/"/g, '""');
          if (v.includes(",") || v.includes("\n") || v.includes('"'))
            return `"${v}"`;
          return v;
        }
        return String(v ?? "");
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
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
}

function openDataUrlAsBlob(dataUrl) {
  try {
    const arr = dataUrl.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    const blob = new Blob([u8arr], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  } catch (err) {
    console.error(err);
    alert("Unable to preview file.");
  }
}

export default function WarehouseWMSForm({ defaultWarehouse }) {
  const params = useParams?.() || {};
  const routeId = params.id || params.warehouseId || null;
  const warehouseName =
    defaultWarehouse || routeId || localStorage.getItem("warehouseId") || "Default";

  const LOCAL_STORAGE_KEY = `${DEFAULT_LOCAL_KEY_PREFIX}${warehouseName}`;

  // Product master
  const products = useMemo(
    () =>
      (productData || []).map((p, i) => ({
        productCode: p.productCode ?? p.ProductCode ?? `P${i}`,
        productName:
          p.productName ??
          p.ProductName ??
          p.description ??
          p.productCode ??
          "",
        brand: p.brand ?? p.Brand ?? "",
        category: p.category ?? p.Category ?? "",
        barcode: p.barcode ?? p.Barcode ?? "",
        ...p,
      })),
    []
  );

  // IN header
  const [poNumber, setPoNumber] = useState("");
  const [grnNumber, setGrnNumber] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [stockSourceType, setStockSourceType] = useState("Brand");

  // POD (only for IN)
  const [podFile, setPodFile] = useState(null);
  const [podDataUrl, setPodDataUrl] = useState("");
  const [podServerUrl, setPodServerUrl] = useState("");
  const [uploadingPod, setUploadingPod] = useState(false);

  // OUT header
  const [salesPlatform, setSalesPlatform] = useState("");
  const [orderId, setOrderId] = useState("");
  const [orderDate, setOrderDate] = useState("");
  const [customerNameOut, setCustomerNameOut] = useState("");
  const [deliveredCity, setDeliveredCity] = useState("");
  const [pinCodeOut, setPinCodeOut] = useState("");
  const [outwardDate, setOutwardDate] = useState("");
  const [deliveryBy, setDeliveryBy] = useState("Relay");
  const [deliveryByOther, setDeliveryByOther] = useState("");
  const [dispatchRemarks, setDispatchRemarks] = useState("");

  // Product lines
  const [productLines, setProductLines] = useState([]);
  const suggestionsRef = useRef([]);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionRowIndex, setSuggestionRowIndex] = useState(-1);

  // Barcode
  const [barcodeInput, setBarcodeInput] = useState("");

  // Entries + flattened
  const [allEntries, setAllEntries] = useState(() =>
    safeParseJSON(localStorage.getItem(LOCAL_STORAGE_KEY), [])
  );
  const [flattenedRows, setFlattenedRows] = useState([]);

  // Entry type popup
  const [entryType, setEntryType] = useState(null); // "IN" | "OUT" | null
  const [entryTypeDialogOpen, setEntryTypeDialogOpen] = useState(false);
  const firstProductTriggeredRef = useRef(false);
  const isEntryTypeChosen = !!entryType;

  // Prompt entry type if first time
  const promptEntryTypeIfNeeded = useCallback(() => {
    if (firstProductTriggeredRef.current) return;
    if (isEntryTypeChosen) {
      firstProductTriggeredRef.current = true;
      return;
    }
    setEntryTypeDialogOpen(true);
    firstProductTriggeredRef.current = true;
  }, [isEntryTypeChosen]);

  const handleSelectEntryType = useCallback((type) => {
    const t = String(type).toUpperCase() === "OUT" ? "OUT" : "IN";
    setEntryType(t);
    setEntryTypeDialogOpen(false);

    if (t === "OUT") {
      // Clear IN fields
      setPoNumber("");
      setGrnNumber("");
      setReceivedBy("");
      setInvoiceNumber("");
      setInvoiceDate("");
      setStockSourceType("Brand");
      setPodFile(null);
      setPodDataUrl("");
      setPodServerUrl("");
      setUploadingPod(false);
    } else {
      // Clear OUT fields
      setSalesPlatform("");
      setOrderId("");
      setOrderDate("");
      setCustomerNameOut("");
      setDeliveredCity("");
      setPinCodeOut("");
      setOutwardDate("");
      setDeliveryBy("Relay");
      setDeliveryByOther("");
      setDispatchRemarks("");
    }
  }, []);

  // Product line helpers
  const addProductLine = useCallback(() => {
    setProductLines((prev) => [
      ...prev,
      {
        productCode: "",
        brand: "",
        category: "",
        StockCategory: "A",
        Quantity: "",
        StockType: entryType || "IN",
        __id: Date.now() + Math.random(),
      },
    ]);
    setSuggestions([]);
    setSuggestionRowIndex(-1);
  }, [entryType]);

  const removeProductLine = useCallback(
    (idx) => {
      setProductLines((prev) => {
        const copy = [...prev];
        copy.splice(idx, 1);
        return copy.length === 0
          ? [
              {
                productCode: "",
                brand: "",
                category: "",
                StockCategory: "A",
                Quantity: "",
                StockType: entryType || "IN",
                __id: Date.now(),
              },
            ]
          : copy;
      });
      setSuggestions([]);
      setSuggestionRowIndex(-1);
    },
    [entryType]
  );

  const updateProductLine = useCallback((idx, patch) => {
    setProductLines((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], ...patch };
      return copy;
    });
  }, []);

  const handleProductRowInput = useCallback(
    (idx, text) => {
    // Trigger popup only when user has selected a FULL product from suggestions
updateProductLine(idx, { productCode: text });


      setSuggestionRowIndex(idx);
      if (text && text.length >= 2) {
        const q = text.toLowerCase();
        const found = products
          .filter(
            (p) =>
              (p.productCode &&
                p.productCode.toLowerCase().includes(q)) ||
              (p.productName &&
                p.productName.toLowerCase().includes(q))
          )
          .slice(0, 25);
        suggestionsRef.current = found;
        setSuggestions(found);
      } else {
        suggestionsRef.current = [];
        setSuggestions([]);
      }
    },
    [promptEntryTypeIfNeeded, products, updateProductLine]
  );

  const handleBarcodeEnter = useCallback(
    (value) => {
      if (!value) return;
      promptEntryTypeIfNeeded();

      const found = products.find(
        (p) =>
          (p.barcode || "").toString() === value.toString() ||
          (p.productCode || "").toString() === value.toString()
      );
      if (found) {
        addProductLine();
        setTimeout(() => {
          setProductLines((prev) => {
            const copy = [...prev];
            const lastIdx = copy.length - 1;
            copy[lastIdx] = {
              ...copy[lastIdx],
              productCode: found.productCode,
              brand: found.brand || "",
              category: found.category || "",
              StockType: entryType || "IN",
            };
            return copy;
          });
        }, 60);
        setBarcodeInput("");
      } else {
        alert("Barcode not mapped — please select product manually.");
      }
    },
    [products, addProductLine, promptEntryTypeIfNeeded, entryType]
  );

  // Initial localStorage load
  useEffect(() => {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = safeParseJSON(raw, []);
      setAllEntries(parsed);
    } else {
      setAllEntries([]);
    }
  }, [LOCAL_STORAGE_KEY]);

  // Flattened rows
  useEffect(() => {
    const rows = [];
    (allEntries || [])
      .filter((p) => p && p.Warehouse === warehouseName)
      .forEach((parent) => {
        const parentMeta = {
          ParentSavedAtISO: parent.SavedAtISO,
          Timestamp:
            parent.Timestamp ||
            parent.SavedAtISO ||
            new Date().toLocaleString(),
          Warehouse: parent.Warehouse,
          PO_Number: parent.PO_Number || "",
          GRN_Number: parent.GRN_Number || "",
          ReceivedBy: parent.ReceivedBy || "",
          InvoiceNumber: parent.InvoiceNumber || "",
          InvoiceDate: parent.InvoiceDate || "",
          StockSourceType: parent.StockSourceType || "",
          POD_FileName: parent.POD_FileName || "",
          POD_ServerURL: parent.POD_ServerURL || "",
          POD_DataURL: parent.POD_DataURL || "",
          EntryType: parent.EntryType || "IN",
          SalesPlatform: parent.SalesPlatform || "",
          OrderID: parent.OrderID || "",
          OrderDate: parent.OrderDate || "",
          CustomerNameOut: parent.CustomerNameOut || "",
          DeliveredCity: parent.DeliveredCity || "",
          PinCodeOut: parent.PinCodeOut || "",
          OutwardDate: parent.OutwardDate || "",
          DeliveryBy: parent.DeliveryBy || "",
          DeliveryByOther: parent.DeliveryByOther || "",
          DispatchRemarks: parent.DispatchRemarks || "",
        };

        const lines = Array.isArray(parent.ProductLines)
          ? parent.ProductLines
          : [];
        if (lines.length === 0) {
          rows.push({
            ...parentMeta,
            productCode: parent.productCode || "",
            brand: parent.brand || "",
            category: parent.category || "",
            StockCategory: parent.StockCategory || "",
            Quantity: Number(parent.Quantity || 0),
            StockType: parent.StockType || parent.EntryType || "IN",
          });
        } else {
          lines.forEach((ln) =>
            rows.push({
              ...parentMeta,
              productCode: ln.productCode || "",
              brand: ln.brand || "",
              category: ln.category || "",
              StockCategory: ln.StockCategory || "",
              Quantity: Number(ln.Quantity || 0),
              StockType: (ln.StockType || parent.EntryType || "IN").toUpperCase(),
            })
          );
        }
      });
    setFlattenedRows(rows);
  }, [allEntries, warehouseName]);

  // POD data URL
  useEffect(() => {
    let mounted = true;
    if (podFile instanceof File) {
      readFileAsDataURL(podFile)
        .then((d) => {
          if (mounted) setPodDataUrl(d);
        })
        .catch(() => {
          if (mounted) setPodDataUrl("");
        });
    } else {
      if (!podFile) setPodDataUrl("");
    }
    return () => {
      mounted = false;
    };
  }, [podFile]);

  // VALIDATE & SAVE
  const validateAndSave = useCallback(
    async () => {
      if (!entryType) {
        alert("Please choose IN or OUT by entering/scanning product first.");
        return;
      }

      if (productLines.length === 0) {
        alert("Please add at least one product line.");
        return;
      }

      for (let i = 0; i < productLines.length; i++) {
        const ln = productLines[i];
        if (!ln.productCode) {
          alert(`Missing product code in line ${i + 1}`);
          return;
        }
        if (!ln.Quantity || Number(ln.Quantity) <= 0) {
          alert(`Invalid quantity in line ${i + 1}`);
          return;
        }
        if (!ln.StockCategory) {
          alert(`Stock Category missing in line ${i + 1}`);
          return;
        }
      }

      // IN validation
      if (entryType === "IN") {
        if (!poNumber) return alert("PO Number required");
        if (!receivedBy) return alert("Received By is required");
      }

      // OUT validation
      if (entryType === "OUT") {
        if (!salesPlatform) return alert("Sales Platform required");
        if (!orderId) return alert("Order ID is required");
        if (!orderDate) return alert("Order Date required");
        if (!customerNameOut) return alert("Customer Name required");
        if (!deliveredCity) return alert("Delivered City required");
        if (!pinCodeOut) return alert("Pin Code required");
        if (!outwardDate) return alert("Outward Date required");
        if (deliveryBy === "Other" && !deliveryByOther) {
          return alert("Please mention Delivery By (Other)");
        }
      }

      // POD upload (IN only)
      let serverPodUrl = podServerUrl;
      let podFileName = podFile && podFile.name ? podFile.name : "";
      let dataUrl = podDataUrl || "";

      if (entryType === "IN" && podFile instanceof File && !serverPodUrl) {
        try {
          setUploadingPod(true);
          const form = new FormData();
          form.append("pod", podFile);
          const res = await fetch(`${API_BASE}/upload-pod`, {
            method: "POST",
            body: form,
          });
          setUploadingPod(false);
          if (res.ok) {
            const j = await res.json();
            serverPodUrl = j.url;
            podFileName = j.fileName || podFile.name;
          }
        } catch {
          setUploadingPod(false);
        }
      }

      if (entryType === "IN" && !dataUrl && podFile instanceof File) {
        try {
          dataUrl = await readFileAsDataURL(podFile);
        } catch {
          // ignore
        }
      }

      const timestampISO = new Date().toISOString();

      const parent = {
        Timestamp: new Date().toLocaleString(),
        SavedAtISO: timestampISO,
        Warehouse: warehouseName,
        EntryType: entryType.toUpperCase(),

        // IN
        PO_Number: entryType === "IN" ? poNumber : "",
        GRN_Number: entryType === "IN" ? grnNumber : "",
        ReceivedBy: entryType === "IN" ? receivedBy : "",
        InvoiceNumber: entryType === "IN" ? invoiceNumber : "",
        InvoiceDate: entryType === "IN" ? invoiceDate : "",
        StockSourceType: entryType === "IN" ? stockSourceType : "",
        POD_FileName: entryType === "IN" ? podFileName : "",
        POD_ServerURL: entryType === "IN" ? serverPodUrl : "",
        POD_DataURL: entryType === "IN" ? dataUrl : "",

        // OUT
        SalesPlatform: entryType === "OUT" ? salesPlatform : "",
        OrderID: entryType === "OUT" ? orderId : "",
        OrderDate: entryType === "OUT" ? orderDate : "",
        CustomerNameOut: entryType === "OUT" ? customerNameOut : "",
        DeliveredCity: entryType === "OUT" ? deliveredCity : "",
        PinCodeOut: entryType === "OUT" ? pinCodeOut : "",
        OutwardDate: entryType === "OUT" ? outwardDate : "",
        DeliveryBy: entryType === "OUT" ? deliveryBy : "",
        DeliveryByOther:
          entryType === "OUT" && deliveryBy === "Other"
            ? deliveryByOther
            : "",
        DispatchRemarks: entryType === "OUT" ? dispatchRemarks : "",

        // lines
        ProductLines: productLines.map((ln) => ({
          productCode: ln.productCode,
          brand: ln.brand,
          category: ln.category,
          StockCategory: ln.StockCategory,
          Quantity: Number(ln.Quantity),
          StockType: entryType.toUpperCase(),
        })),
      };

      const updated = [parent, ...allEntries];
      setAllEntries(updated);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

      try {
        await fetch(`${API_BASE}/api/entry/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parent),
        });
      } catch (err) {
        console.warn("Backend save error", err);
      }

      clearParentForm();
      alert("Entry saved successfully!");
    },
    [
      entryType,
      productLines,
      poNumber,
      grnNumber,
      receivedBy,
      invoiceNumber,
      invoiceDate,
      stockSourceType,
      podFile,
      podServerUrl,
      podDataUrl,
      salesPlatform,
      orderId,
      orderDate,
      customerNameOut,
      deliveredCity,
      pinCodeOut,
      outwardDate,
      deliveryBy,
      deliveryByOther,
      dispatchRemarks,
      allEntries,
      LOCAL_STORAGE_KEY,
      warehouseName,
    ]
  );

  const clearParentForm = useCallback(() => {
    firstProductTriggeredRef.current = false;
    setEntryType(null);

    setPoNumber("");
    setGrnNumber("");
    setReceivedBy("");
    setInvoiceNumber("");
    setInvoiceDate("");
    setStockSourceType("Brand");
    setPodFile(null);
    setPodDataUrl("");
    setPodServerUrl("");
    setUploadingPod(false);

    setSalesPlatform("");
    setOrderId("");
    setOrderDate("");
    setCustomerNameOut("");
    setDeliveredCity("");
    setPinCodeOut("");
    setOutwardDate("");
    setDeliveryBy("Relay");
    setDeliveryByOther("");
    setDispatchRemarks("");

    setProductLines([]);
    setSuggestions([]);
    setSuggestionRowIndex(-1);

    setTimeout(() => {
      addProductLine();
    }, 40);
  }, [addProductLine]);

  const handleLoadParent = useCallback(
    (parentSavedAtISO) => {
      const parent = (allEntries || []).find(
        (p) => p.SavedAtISO === parentSavedAtISO
      );
      if (!parent) {
        alert("Entry not found");
        return;
      }

      clearParentForm();
      firstProductTriggeredRef.current = true;
      setEntryType(parent.EntryType || "IN");

      if (parent.EntryType === "IN") {
        setPoNumber(parent.PO_Number || "");
        setGrnNumber(parent.GRN_Number || "");
        setReceivedBy(parent.ReceivedBy || "");
        setInvoiceNumber(parent.InvoiceNumber || "");
        setInvoiceDate(parent.InvoiceDate || "");
        setStockSourceType(parent.StockSourceType || "Brand");
        setPodServerUrl(parent.POD_ServerURL || "");
        setPodDataUrl(parent.POD_DataURL || "");
        setPodFile(
          parent.POD_FileName ? { name: parent.POD_FileName } : null
        );
      }

      if (parent.EntryType === "OUT") {
        setSalesPlatform(parent.SalesPlatform || "");
        setOrderId(parent.OrderID || "");
        setOrderDate(parent.OrderDate || "");
        setCustomerNameOut(parent.CustomerNameOut || "");
        setDeliveredCity(parent.DeliveredCity || "");
        setPinCodeOut(parent.PinCodeOut || "");
        setOutwardDate(parent.OutwardDate || "");
        setDeliveryBy(parent.DeliveryBy || "Relay");
        setDeliveryByOther(parent.DeliveryByOther || "");
        setDispatchRemarks(parent.DispatchRemarks || "");
      }

      const lines = Array.isArray(parent.ProductLines)
        ? parent.ProductLines
        : [];
      setProductLines(
        lines.map((ln) => ({
          productCode: ln.productCode,
          brand: ln.brand,
          category: ln.category,
          StockCategory: ln.StockCategory,
          Quantity: ln.Quantity,
          StockType: ln.StockType,
          __id: Date.now() + Math.random(),
        }))
      );

      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [allEntries, clearParentForm]
  );

  const handleDeleteParent = useCallback(
    (parentSavedAtISO) => {
      if (!window.confirm("Delete this entry?")) return;
      const filtered = (allEntries || []).filter(
        (p) => p.SavedAtISO !== parentSavedAtISO
      );
      setAllEntries(filtered);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
      // try backend delete (best-effort)
      fetch(
        `${API_BASE}/api/parent/${encodeURIComponent(parentSavedAtISO)}`,
        { method: "DELETE" }
      ).catch(() => {});
    },
    [allEntries, LOCAL_STORAGE_KEY]
  );

  const handleDownloadCSVClick = useCallback(() => {
    if (flattenedRows.length === 0) {
      alert("No saved entries to export.");
      return;
    }

    const keys = [
      "Warehouse",
      "Timestamp",
      "EntryType",
      "PO_Number",
      "GRN_Number",
      "ReceivedBy",
      "InvoiceNumber",
      "InvoiceDate",
      "StockSourceType",
      "SalesPlatform",
      "OrderID",
      "OrderDate",
      "CustomerNameOut",
      "DeliveredCity",
      "PinCodeOut",
      "OutwardDate",
      "DeliveryBy",
      "DeliveryByOther",
      "DispatchRemarks",
      "productCode",
      "brand",
      "category",
      "StockCategory",
      "Quantity",
      "StockType",
      "POD_FileName",
      "POD_ServerURL",
      "POD_DataURL",
      "ParentSavedAtISO",
    ];

    const rows = flattenedRows.map((r) => {
      const row = {};
      keys.forEach((k) => (row[k] = r[k] ?? ""));
      return row;
    });

    const filename = `relay_wms_${warehouseName}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    downloadCSV(filename, rows);
  }, [flattenedRows, warehouseName]);

  // Ensure at least one line initially
  useEffect(() => {
    if (productLines.length === 0) {
      addProductLine();
    }
  }, [productLines.length, addProductLine]);

  // -------- JSX RETURN (SINGLE RETURN ONLY) --------
  return (
    <Box
      sx={{ p: { xs: 2, md: 5 }, fontFamily: "'Segoe UI', sans-serif" }}
    >
      {/* Entry Type Dialog */}
      <Dialog open={entryTypeDialogOpen}>
        <DialogTitle sx={{ fontSize: 18, fontWeight: 600 }}>
          Select Entry Type
        </DialogTitle>
        <DialogContent dividers>
          <Typography sx={{ fontSize: 14, mb: 1 }}>
            Do you want to make an <b>IN</b> entry or <b>OUT</b> entry?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            variant="contained"
            color="success"
            onClick={() => handleSelectEntryType("IN")}
          >
            IN Entry
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => handleSelectEntryType("OUT")}
          >
            OUT Entry
          </Button>
        </DialogActions>
      </Dialog>

      <Typography variant="h4" sx={{ mb: 2, fontWeight: 600 }}>
        📦 Stock IN/OUT Entry — {warehouseName}
      </Typography>

      <Paper sx={{ p: 3, maxWidth: 1100, mx: "auto" }}>
        {/* SCAN BARCODE */}
        <Typography sx={{ fontSize: 12, mb: 1 }}>Scan Barcode</Typography>
        <TextField
          fullWidth
          placeholder="Scan barcode here..."
          value={barcodeInput}
          onChange={(e) => setBarcodeInput(e.target.value)}
          onKeyDown={(e) =>
            e.key === "Enter" && handleBarcodeEnter(barcodeInput)
          }
          size="small"
        />

        {/* Add Product Line Button */}
        <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
          <Button
            startIcon={<AddCircleOutlineIcon />}
            size="small"
            variant="contained"
            onClick={addProductLine}
          >
            Add Product Line
          </Button>
        </Box>

  {/* Product lines */}
        <Box sx={{ mt: 3 }}>
          <Typography sx={{ fontSize: 13, mb: 1 }}>
            Product Lines
          </Typography>

          {productLines.length === 0 && (
            <Typography variant="caption">
              No product lines. Click “Add Product Line”.
            </Typography>
          )}

          {productLines.map((ln, idx) => (
            <Box
              key={ln.__id || idx}
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "2fr 1fr 1fr 1fr 70px",
                },
                gap: 1,
                alignItems: "center",
                mb: 1,
                position: "relative",
              }}
            >
              <TextField
                size="small"
                placeholder="productCode"
                value={ln.productCode}
                onChange={(e) => handleProductRowInput(idx, e.target.value)}
              />

              <TextField
                size="small"
                placeholder="Brand"
                value={ln.brand}
                onChange={(e) =>
                  updateProductLine(idx, { brand: e.target.value })
                }
              />

              <TextField
                size="small"
                placeholder="Category"
                value={ln.category}
                onChange={(e) =>
                  updateProductLine(idx, { category: e.target.value })
                }
              />

              <Box sx={{ display: "flex", gap: 1 }}>
                <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel sx={{ fontSize: 12 }}>Stock Cat.</InputLabel>
                  <Select
                    size="small"
                    value={ln.StockCategory}
                    onChange={(e) =>
                      updateProductLine(idx, {
                        StockCategory: e.target.value,
                      })
                    }
                  >
                    <MenuItem value="A">A - Fresh</MenuItem>
                    <MenuItem value="B">B - Box Damage</MenuItem>
                    <MenuItem value="C">C - Material Damage</MenuItem>
                    <MenuItem value="D">D - Wrong Product</MenuItem>
                    <MenuItem value="E">E - Rejected</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  size="small"
                  placeholder="Qty"
                  value={ln.Quantity}
                  onChange={(e) =>
                    updateProductLine(idx, { Quantity: e.target.value })
                  }
                />
              </Box>

              <Tooltip title="Remove line">
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => removeProductLine(idx)}
                >
                  <DeleteOutlineIcon />
                </IconButton>
              </Tooltip>

              {suggestionRowIndex === idx && suggestions.length > 0 && (
                <Paper
                  sx={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: "100%",
                    zIndex: 99,
                    maxHeight: 260,
                    overflowY: "auto",
                  }}
                >
                  {suggestions.map((s, si) => (
                    <Box
                      key={si}
                      sx={{
                        p: 1,
                        borderBottom: "1px solid #eee",
                        cursor: "pointer",
                        fontSize: 13,
                      }}
   onClick={() => {
    // Immediately open popup FIRST
    promptEntryTypeIfNeeded();

    // Then update row
    updateProductLine(idx, {
        productCode: s.productCode,
        brand: s.brand,
        category: s.category,
    });

    // Then close suggestion box
    setSuggestions([]);
    setSuggestionRowIndex(-1);
}}

                    >
                      <b>{s.productCode}</b> — {s.brand} — {s.category}
                    </Box>
                  ))}
                </Paper>
              )}
            </Box>
          ))}
        </Box>

        {/* Header section */}
        <Typography sx={{ fontSize: 12, mt: 3, mb: 1 }}>
          {entryType === "OUT"
            ? "OUT Dispatch Details"
            : "PO / Invoice / Header"}
        </Typography>

        {/* IN Header */}
        {entryType !== "OUT" && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { sm: "1fr 1fr" },
              gap: 2,
            }}
          >
            <TextField
              size="small"
              placeholder="PO Number"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
            />
            <TextField
              size="small"
              placeholder="GRN Number"
              value={grnNumber}
              onChange={(e) => setGrnNumber(e.target.value)}
            />
            <TextField
              size="small"
              placeholder="Received By"
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
            />
            <TextField
              size="small"
              placeholder="Invoice Number"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
            />
            <TextField
              type="date"
              size="small"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
            />
            <FormControl size="small">
              <InputLabel sx={{ fontSize: 12 }}>Stock Source Type</InputLabel>
              <Select
                size="small"
                value={stockSourceType}
                onChange={(e) => setStockSourceType(e.target.value)}
              >
                <MenuItem value="Brand">Fresh IN from Brand</MenuItem>
                <MenuItem value="Return">Return from Customer</MenuItem>
              </Select>
            </FormControl>

            {/* POD upload (IN only) */}
            <Box sx={{ gridColumn: "1 / span 2" }}>
              <Typography sx={{ fontSize: 12 }}>Upload POD File</Typography>
              <Box
                sx={{
                  display: "flex",
                  gap: 2,
                  alignItems: "center",
                  mt: 1,
                }}
              >
                <Button
                  variant="outlined"
                  component="label"
                  size="small"
                  startIcon={<UploadFileIcon />}
                >
                  Choose file
                  <input
                    type="file"
                    hidden
                    accept="image/*,application/pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setPodFile(f);
                        setPodServerUrl("");
                      }
                    }}
                  />
                </Button>

                <Typography variant="body2">
                  {podFile
                    ? podFile.name
                    : podServerUrl
                    ? podServerUrl.split("/").pop()
                    : "No file chosen"}
                </Typography>

                {uploadingPod && (
                  <Typography variant="caption">Uploading...</Typography>
                )}

                {podDataUrl && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => {
                      if (podServerUrl) {
                        const url = podServerUrl.startsWith("http")
                          ? podServerUrl
                          : `${API_BASE}${podServerUrl}`;
                        window.open(url, "_blank");
                      } else openDataUrlAsBlob(podDataUrl);
                    }}
                  >
                    View POD
                  </Button>
                )}
              </Box>
            </Box>
          </Box>
        )}

        {/* OUT Header */}
        {entryType === "OUT" && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { sm: "1fr 1fr" },
              gap: 2,
            }}
          >
            <FormControl size="small">
              <InputLabel sx={{ fontSize: 12 }}>Sales Platform</InputLabel>
              <Select
                size="small"
                value={salesPlatform}
                onChange={(e) => setSalesPlatform(e.target.value)}
              >
                <MenuItem value="Amazon">Amazon</MenuItem>
                <MenuItem value="Flipkart">Flipkart</MenuItem>
                <MenuItem value="Luminous D2C">Luminous D2C</MenuItem>
              </Select>
            </FormControl>

            <TextField
              size="small"
              placeholder="Order ID"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
            />

        <Box>
  <Typography sx={{ fontSize: 11, mb: 0.5 }}>Order Date</Typography>
  <TextField
    type="date"
    size="small"
    value={orderDate}
    onChange={(e) => setOrderDate(e.target.value)}
  />
</Box>

            <TextField
              size="small"
              placeholder="Customer Name"
              value={customerNameOut}
              onChange={(e) => setCustomerNameOut(e.target.value)}
            />

            <TextField
              size="small"
              placeholder="Delivered City"
              value={deliveredCity}
              onChange={(e) => setDeliveredCity(e.target.value)}
            />

            <TextField
              size="small"
              placeholder="Pin Code"
              value={pinCodeOut}
              onChange={(e) => setPinCodeOut(e.target.value)}
            />

           <Box>
  <Typography sx={{ fontSize: 11, mb: 0.5 }}>Outward Date</Typography>
  <TextField
    type="date"
    size="small"
    value={outwardDate}
    onChange={(e) => setOutwardDate(e.target.value)}
  />
</Box>


            <FormControl size="small">
              <InputLabel sx={{ fontSize: 12 }}>Delivery By</InputLabel>
              <Select
                size="small"
                value={deliveryBy}
                onChange={(e) => setDeliveryBy(e.target.value)}
              >
                <MenuItem value="Relay">Relay</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </Select>
            </FormControl>

            {deliveryBy === "Other" && (
              <TextField
                size="small"
                placeholder="Other Delivery Partner"
                value={deliveryByOther}
                onChange={(e) => setDeliveryByOther(e.target.value)}
              />
            )}

            <TextField
              size="small"
              placeholder="Dispatch Remarks"
              multiline
              rows={2}
              sx={{ gridColumn: "1 / span 2" }}
              value={dispatchRemarks}
              onChange={(e) => setDispatchRemarks(e.target.value)}
            />
          </Box>
        )}

      
        {/* Actions */}
        <Box sx={{ display: "flex", gap: 2, mt: 3 }}>
          <Button
            variant="contained"
            color="success"
            startIcon={<SaveIcon />}
            onClick={validateAndSave}
          >
            SUBMIT
          </Button>

          <Button variant="outlined" color="error" onClick={clearParentForm}>
            CLEAR
          </Button>

          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleDownloadCSVClick}
          >
            DOWNLOAD CSV
          </Button>
        </Box>
      </Paper>

      {/* Saved entries */}
      <Box sx={{ maxWidth: 1200, mx: "auto", mt: 4 }}>
        <Typography sx={{ mb: 1 }}>
          Saved entries: {flattenedRows.length}
        </Typography>

        {flattenedRows.length > 0 && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Timestamp</TableCell>
                <TableCell>EntryType</TableCell>
                <TableCell>productCode</TableCell>
                <TableCell>Brand</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>StockCat</TableCell>
                <TableCell>Qty</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {flattenedRows.map((r, i) => (
                <TableRow key={i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{r.Timestamp}</TableCell>
                  <TableCell>{r.EntryType}</TableCell>
                  <TableCell>{r.productCode}</TableCell>
                  <TableCell>{r.brand}</TableCell>
                  <TableCell>{r.category}</TableCell>
                  <TableCell>{r.StockCategory}</TableCell>
                  <TableCell>{r.Quantity}</TableCell>
                  <TableCell>{r.StockType}</TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      onClick={() =>
                        handleLoadParent(r.ParentSavedAtISO)
                      }
                    >
                      Load
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      onClick={() =>
                        handleDeleteParent(r.ParentSavedAtISO)
                      }
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>
    </Box>
  );
}
