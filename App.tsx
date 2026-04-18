import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  LayoutDashboard,
  Search,
  Trash2,
  X,
  MoreVertical,
  MoreHorizontal,
  Building2,
  Store,
  Layers,
  History,
  Lock,
  LogOut,
  PlusSquare,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Settings as SettingsIcon,
  Server,
  RefreshCw,
  AlertTriangle,
  Hammer,
  Flame,
  CheckCircle,
  TrendingUp,
  Combine,
  Save,
  FileDown,
  ShoppingCart,
  Clock,
  ArrowRightLeft,
  ArrowDownCircle,
  ArrowUpCircle,
  Eye,
  AlertOctagon,
  Truck,
  Printer,
  Info,
  TrendingDown,
  Zap,
  Database,
  CloudSync,
  Plus,
  Minus,
  Download,
  FileSpreadsheet,
  Sparkles,
  Edit2,
  ThumbsUp,
  ThumbsDown,
  Package,
  ClipboardList,
  Copy,
  ExternalLink,
  Globe,
  RotateCcw,
  Barcode as BarcodeIcon,
  CheckSquare,
  Activity,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp as TrendingUpIcon,
  Building,
  Warehouse,
  Camera,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { StockItem, TransactionRecord } from "./types";
import * as CloudService from "./services/googleSheetService";
import BarcodeScanner from "./BarcodeScanner";
import { QRCodeCanvas } from "qrcode.react";
import { motion, AnimatePresence } from "motion/react";

const generateId = () => Math.random().toString(36).substr(2, 9);
const generateProductId = () =>
  `SKU-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(
    () => localStorage.getItem("sm_auth_active") === "true",
  );
  const [accessKey, setAccessKey] = useState<string>(
    () => localStorage.getItem("sm_access_key") || "admin123",
  );
  const [operatorKey, setOperatorKey] = useState<string>(
    () => localStorage.getItem("sm_operator_key") || "user123",
  );
  const [shiftPins, setShiftPins] = useState<{ [key: string]: string }>(() => {
    const saved = localStorage.getItem("sm_shift_pins");
    return saved ? JSON.parse(saved) : { "1": "", "2": "", "3": "" };
  });
  const [userRole, setUserRole] = useState<"admin" | "operator">("admin");
  const [storeName, setStoreName] = useState<string>(
    () => localStorage.getItem("sm_store_name") || "STOLDRY",
  );

  const [inventory, setInventory] = useState<StockItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [openActionId, setOpenActionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    | "dashboard"
    | "master-produk"
    | "stok-gudang"
    | "transaksi"
    | "settings"
    | "kebutuhan-gedung"
    | "gudang-utama"
    | "pemusnahan"
    | "repair"
  >("dashboard");
  const [warehouseLocationFilter, setWarehouseLocationFilter] = useState<
    "utama" | "singles" | "nugget" | "repair" | "lain"
  >("utama");

  const [masterSubTab, setMasterSubTab] = useState<"data" | "qr">("data");
  const [kebutuhanSubTab, setKebutuhanSubTab] = useState<
    "gabungan" | "singles" | "nugget"
  >("gabungan");
  const [forecastPeriod, setForecastPeriod] = useState<
    "1day" | "1week" | "2weeks" | "3weeks" | "1month"
  >("1day");

  const [cloudUrl, setCloudUrl] = useState(CloudService.getSheetUrl());
  const [syncStatus, setSyncStatus] = useState<
    "saved" | "syncing" | "offline" | "error"
  >("saved");
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(
    () => localStorage.getItem("sm_dark_mode") === "true",
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = () => setOpenActionId(null);
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("sm_dark_mode", "true");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("sm_dark_mode", "false");
    }
  }, [isDarkMode]);

  const [searchQuery, setSearchQuery] = useState("");
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isEditProductModalOpen, setIsEditProductModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [successNotification, setSuccessNotification] = useState<string | null>(
    null,
  );
  const [errorNotification, setErrorNotification] = useState<string | null>(
    null,
  );
  const [importPreview, setImportPreview] = useState<any[] | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState<
    "transaction" | "add" | "edit"
  >("transaction");

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    cancelText?: string;
    type?: "danger" | "warning" | "info";
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
  });

  const confirmAction = (config: Omit<typeof confirmModal, "isOpen">) => {
    setConfirmModal({ ...config, isOpen: true });
  };

  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState(false);
  const [newProductData, setNewProductData] = useState<Partial<StockItem>>({
    name: "",
    size: "",
    unit: "pcs",
    status: "reusable",
    usagePerShift: 0,
    barcode: "",
  });
  const [editingProduct, setEditingProduct] = useState<StockItem | null>(null);
  const [transactionData, setTransactionData] = useState({
    productId: "",
    productSearchName: "",
    productSize: "",
    amount: "" as unknown as number,
    type: "MASUK_UTAMA",
    note: "",
    shift: "1",
    pic: "",
    proyeksiPemusnahan: "",
  });

  const allTransactionTypes = [
    {
      id: "MASUK_UTAMA",
      label: "MASUK DARI SUPPLIER",
      source: "supplier",
      target: "utama",
      icon: <ArrowDownCircle className="text-emerald-500" size={16} />,
    },
    {
      id: "KELUAR_SINGLES",
      label: "TRANSFER KE SINGLES",
      source: "utama",
      target: "singles",
      icon: <ArrowRightLeft className="text-blue-500" size={16} />,
    },
    {
      id: "KELUAR_NUGGET",
      label: "TRANSFER KE NUGGET",
      source: "utama",
      target: "nugget",
      icon: <ArrowRightLeft className="text-indigo-500" size={16} />,
    },
    {
      id: "SINGLES_KE_UTAMA",
      label: "SINGLES KE UTAMA (KEMBALI)",
      source: "singles",
      target: "utama",
      icon: <ArrowRightLeft className="text-blue-600" size={16} />,
    },
    {
      id: "NUGGET_KE_UTAMA",
      label: "NUGGET KE UTAMA (KEMBALI)",
      source: "nugget",
      target: "utama",
      icon: <ArrowRightLeft className="text-indigo-600" size={16} />,
    },
    {
      id: "KE_REPAIR",
      label: "TRANSFER KE PERBAIKAN",
      source: "utama",
      target: "repair",
      icon: <Hammer className="text-amber-500" size={16} />,
    },
    {
      id: "REPAIR_KE_UTAMA",
      label: "PERBAIKAN SELESAI (KE UTAMA)",
      source: "repair",
      target: "utama",
      icon: <CheckCircle className="text-emerald-500" size={16} />,
    },
    {
      id: "KE_PEMUSNAHAN",
      label: "PENGAJUAN PEMUSNAHAN",
      source: "utama",
      target: "lain",
      icon: <Flame className="text-red-500" size={16} />,
    },
    {
      id: "KELUAR_LAIN",
      label: "PENGELUARAN LAIN-LAIN",
      source: "utama",
      target: "lain",
      icon: <ArrowUpCircle className="text-slate-500" size={16} />,
    },
  ];

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (successNotification || errorNotification) {
      const timer = setTimeout(() => {
        setSuccessNotification(null);
        setErrorNotification(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successNotification, errorNotification]);

  // Auto logout after 10 minutes of inactivity
  useEffect(() => {
    if (!isLoggedIn) return;

    let timeoutId: any;

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(
        () => {
          handleLogout();
          setSuccessNotification(
            "SESI BERAKHIR: LOGOUT OTOMATIS KARENA TIDAK ADA AKTIVITAS",
          );
        },
        10 * 60 * 1000,
      ); // 10 minutes
    };

    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
    ];

    events.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer(); // Initialize timer

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const loadData = async () => {
      setIsInitialLoading(true);
      const localInv = localStorage.getItem("stock_inventory_v13");
      const localTrans = localStorage.getItem("stock_transactions_v13");
      if (localInv) setInventory(JSON.parse(localInv));
      if (localTrans) setTransactions(JSON.parse(localTrans));

      if (cloudUrl) {
        setSyncStatus("syncing");
        try {
          const cloudData = await CloudService.fetchFromCloud();
          if (cloudData) {
            if (cloudData.inventory) setInventory(cloudData.inventory);
            if (cloudData.transactions) setTransactions(cloudData.transactions);
            setSyncStatus("saved");
          } else {
            setSyncStatus("offline");
          }
        } catch (e) {
          setSyncStatus("error");
        }
      }
      setIsInitialLoading(false);
    };
    loadData();
  }, [isLoggedIn, cloudUrl]);

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!isLoggedIn || isInitialLoading) return;
    localStorage.setItem("stock_inventory_v13", JSON.stringify(inventory));
    localStorage.setItem(
      "stock_transactions_v13",
      JSON.stringify(transactions),
    );
    if (cloudUrl) {
      setSyncStatus("syncing");
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = setTimeout(async () => {
        const result = await CloudService.syncToCloud(inventory, transactions);
        setSyncStatus(result.success ? "saved" : "error");
      }, 3000);
    }
    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, [inventory, transactions, isLoggedIn, cloudUrl]);

  const masterProducts = useMemo(() => {
    const products: Record<string, StockItem> = {};
    inventory.forEach((item) => {
      if (!products[item.productId]) products[item.productId] = { ...item };
    });
    return Object.values(products).sort((a, b) => {
      const nameCompare = (a.name || "").localeCompare(b.name || "");
      if (nameCompare !== 0) return nameCompare;
      const sizeCompare = (a.size || "").localeCompare(b.size || "");
      if (sizeCompare !== 0) return sizeCompare;
      const unitCompare = (a.unit || "").localeCompare(b.unit || "");
      if (unitCompare !== 0) return unitCompare;
      return (a.status || "").localeCompare(b.status || "");
    });
  }, [inventory]);

  const uniqueProductNames = useMemo(() => {
    return Array.from(new Set(masterProducts.map((p) => p.name))).sort();
  }, [masterProducts]);

  const availableSizesForSearch = useMemo(() => {
    if (!transactionData.productSearchName) return [];
    return Array.from(
      new Set(
        masterProducts
          .filter((p) => p.name === transactionData.productSearchName)
          .map((p) => p.size),
      ),
    ).sort();
  }, [masterProducts, transactionData.productSearchName]);

  // Auto-select size if only one is available for the typed name
  useEffect(() => {
    if (
      availableSizesForSearch.length === 1 &&
      !transactionData.productSize &&
      isTransactionModalOpen
    ) {
      const singleSize = availableSizesForSearch[0];
      const match = masterProducts.find(
        (p) =>
          p.name === transactionData.productSearchName && p.size === singleSize,
      );
      if (match) {
        setTransactionData((prev) => ({
          ...prev,
          productSize: singleSize,
          productId: match.productId,
        }));
      }
    }
  }, [
    availableSizesForSearch,
    transactionData.productSearchName,
    transactionData.productSize,
    masterProducts,
    isTransactionModalOpen,
  ]);

  const kebutuhanGedungData = useMemo(() => {
    const periodMultiplier =
      forecastPeriod === "1day"
        ? 1
        : forecastPeriod === "1week"
          ? 7
          : forecastPeriod === "2weeks"
            ? 14
            : forecastPeriod === "3weeks"
              ? 21
              : 30;

    return masterProducts
      .map((p) => {
        const singlesItem = inventory.find(
          (i) => i.productId === p.productId && i.location === "singles",
        );
        const nuggetItem = inventory.find(
          (i) => i.productId === p.productId && i.location === "nugget",
        );

        const singlesQty = singlesItem?.quantity || 0;
        const nuggetQty = nuggetItem?.quantity || 0;
        const singlesUsage = singlesItem?.usagePerShift || 0;
        const nuggetUsage = nuggetItem?.usagePerShift || 0;

        const pusatQty =
          inventory.find(
            (i) => i.productId === p.productId && i.location === "utama",
          )?.quantity || 0;

        let stockAtLocation =
          kebutuhanSubTab === "gabungan"
            ? singlesQty + nuggetQty
            : kebutuhanSubTab === "singles"
              ? singlesQty
              : nuggetQty;
        let usagePerShift =
          kebutuhanSubTab === "gabungan"
            ? singlesUsage + nuggetUsage
            : kebutuhanSubTab === "singles"
              ? singlesUsage
              : nuggetUsage;

        // New Formula: (Stock Lokasi + 30%) * 3
        const baseValue = stockAtLocation * 1.3;
        const dailyUsage = baseValue * 3;
        const totalStockNeeded = Math.round(dailyUsage * periodMultiplier);
        const minStock = Math.round(dailyUsage); // Stok minim = 1 hari pakai
        const targetUsage = totalStockNeeded;

        const daysLeftValue = dailyUsage > 0 ? pusatQty / dailyUsage : 999;
        let supplyStatus: "aman" | "kurang" | "kosong" | "order" = "aman";
        if (totalStockNeeded > 0) {
          if (pusatQty === 0) supplyStatus = "kosong";
          else if (pusatQty <= minStock) supplyStatus = "order";
          else if (pusatQty < totalStockNeeded) supplyStatus = "kurang";
        }
        return {
          ...p,
          singlesQty,
          nuggetQty,
          pusatQty,
          stockAtLocation,
          usagePerShift,
          targetUsage,
          totalStockNeeded,
          minStock,
          supplyStatus,
          daysLeftValue,
        };
      })
      .filter((i) =>
        (i.name || "").toLowerCase().includes(searchQuery.toLowerCase()),
      );
  }, [masterProducts, inventory, forecastPeriod, kebutuhanSubTab, searchQuery]);

  const dashboardAlerts = useMemo(() => {
    return masterProducts
      .map((p) => {
        const singlesItem = inventory.find(
          (i) => i.productId === p.productId && i.location === "singles",
        );
        const nuggetItem = inventory.find(
          (i) => i.productId === p.productId && i.location === "nugget",
        );

        const singlesQty = singlesItem?.quantity || 0;
        const nuggetQty = nuggetItem?.quantity || 0;

        const pusatQty =
          inventory.find(
            (i) => i.productId === p.productId && i.location === "utama",
          )?.quantity || 0;

        // Dashboard always uses 1 day multiplier
        const periodMultiplier = 1;
        let stockAtLocation = singlesQty + nuggetQty;

        const baseValue = stockAtLocation * 1.3;
        const dailyUsage = baseValue * 3;
        const totalStockNeeded = Math.round(dailyUsage * periodMultiplier);
        const minStock = Math.round(dailyUsage);

        let supplyStatus: "aman" | "kurang" | "kosong" | "order" = "aman";
        if (totalStockNeeded > 0) {
          if (pusatQty === 0) supplyStatus = "kosong";
          else if (pusatQty <= minStock) supplyStatus = "order";
          else if (pusatQty < totalStockNeeded) supplyStatus = "kurang";
        }

        // Trigger if supply is not safe OR stock is below 200
        const isCritical = supplyStatus !== "aman" || pusatQty <= 200;

        // Calculate order amount: Gap to reach totalStockNeeded or minimum 200
        const orderAmount = Math.max(
          0,
          Math.max(totalStockNeeded, 200) - pusatQty,
        );

        return {
          ...p,
          pusatQty,
          stockAtLocation,
          totalStockNeeded,
          minStock,
          supplyStatus,
          isCritical,
          orderAmount,
        };
      })
      .filter((i) => i.isCritical);
  }, [masterProducts, inventory]);

  const globalStockData = useMemo(() => {
    return masterProducts
      .map((p) => {
        const utama =
          inventory.find(
            (i) => i.productId === p.productId && i.location === "utama",
          )?.quantity || 0;
        const singles =
          inventory.find(
            (i) => i.productId === p.productId && i.location === "singles",
          )?.quantity || 0;
        const nugget =
          inventory.find(
            (i) => i.productId === p.productId && i.location === "nugget",
          )?.quantity || 0;
        const total = utama + singles + nugget;
        return { ...p, utama, singles, nugget, total };
      })
      .filter((i) =>
        (i.name || "").toLowerCase().includes(searchQuery.toLowerCase()),
      );
  }, [masterProducts, inventory, searchQuery]);

  const filteredData = useMemo(() => {
    if (activeTab === "kebutuhan-gedung") return kebutuhanGedungData;
    let base: any[] = [];
    if (activeTab === "dashboard") base = globalStockData;
    else if (activeTab === "master-produk") base = masterProducts;
    else if (activeTab === "transaksi") base = transactions;
    else if (activeTab === "stok-gudang") {
      base = inventory.filter((i) => i.location === warehouseLocationFilter);
    } else if (activeTab === "settings") base = [];

    const searchField = activeTab === "transaksi" ? "productName" : "name";
    const filtered = base.filter((i) =>
      ((i as any)[searchField] || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase()),
    );

    if (activeTab === "transaksi") {
      return [...filtered].sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
    }
    if (activeTab === "stok-gudang" && warehouseLocationFilter === "lain") {
      return [...filtered].sort(
        (a, b) =>
          new Date(b.tanggalPengajuan || b.lastUpdated).getTime() -
          new Date(a.tanggalPengajuan || a.lastUpdated).getTime(),
      );
    }
    if (activeTab === "stok-gudang" && warehouseLocationFilter === "repair") {
      return [...filtered].sort(
        (a, b) =>
          new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(),
      );
    }

    return filtered;
  }, [
    activeTab,
    masterProducts,
    transactions,
    inventory,
    searchQuery,
    kebutuhanGedungData,
    globalStockData,
    warehouseLocationFilter,
  ]);

  const filteredTransactionTypes = useMemo(() => {
    const currentLoc = warehouseLocationFilter;

    if (currentLoc === "utama") {
      return allTransactionTypes.filter((t) =>
        [
          "MASUK_UTAMA",
          "KELUAR_SINGLES",
          "KELUAR_NUGGET",
          "KE_REPAIR",
          "KE_PEMUSNAHAN",
          "KELUAR_LAIN",
        ].includes(t.id),
      );
    } else if (currentLoc === "singles") {
      return allTransactionTypes.filter((t) => t.id === "SINGLES_KE_UTAMA");
    } else if (currentLoc === "nugget") {
      return allTransactionTypes.filter((t) => t.id === "NUGGET_KE_UTAMA");
    }
    return allTransactionTypes;
  }, [activeTab, allTransactionTypes]);

  const topMovingItems = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    transactions.forEach((t) => {
      if (!counts[t.productId])
        counts[t.productId] = { name: t.productName, count: 0 };
      counts[t.productId].count += 1;
    });
    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [transactions]);

  const transactionVolumeData = useMemo(() => {
    const days = [
      "Minggu",
      "Senin",
      "Selasa",
      "Rabu",
      "Kamis",
      "Jumat",
      "Sabtu",
    ];
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dayName = days[d.getDay()];
      const count = transactions.filter(
        (t) => new Date(t.timestamp).toDateString() === d.toDateString(),
      ).length;
      return { name: dayName, count };
    });
  }, [transactions]);

  const handleUpdateStock = (
    productId: string,
    location: "singles" | "nugget",
    value: number,
  ) => {
    setInventory((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === productId && i.location === location,
      );
      if (idx !== -1) {
        const newInv = [...prev];
        newInv[idx] = {
          ...newInv[idx],
          quantity: Math.max(0, value),
          lastUpdated: new Date().toISOString(),
        };
        return newInv;
      }
      return prev;
    });
  };

  const handleUpdateUsage = (productId: string, value: number) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? {
              ...item,
              usagePerShift: Math.max(0, value),
              lastUpdated: new Date().toISOString(),
            }
          : item,
      ),
    );
  };

  const handleMarkUnfit = (item: StockItem) => {
    const amountStr = window.prompt(
      `Masukkan jumlah barang "${item.name}" yang TIDAK LAYAK:`,
      item.quantity.toString(),
    );
    if (amountStr === null) return;
    const amount = parseInt(amountStr);
    if (isNaN(amount) || amount <= 0 || amount > item.quantity) {
      setErrorNotification("Jumlah tidak valid atau melebihi stok tersedia.");
      return;
    }

    const note =
      window.prompt(
        "Tambahkan keterangan (opsional):",
        "Tandai Tidak Layak via Opsi Barang",
      ) || "Tandai Tidak Layak via Opsi Barang";
    const proyeksiDate =
      window.prompt(
        "Masukkan proyeksi tanggal pemusnahan (Contoh: 2024-12-31):",
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
      ) || "";

    setInventory((prev) => {
      let newInv = [...prev];
      const srcIdx = newInv.findIndex((i) => i.id === item.id);
      if (srcIdx !== -1) {
        newInv[srcIdx] = {
          ...newInv[srcIdx],
          quantity: newInv[srcIdx].quantity - amount,
          lastUpdated: new Date().toISOString(),
        };
      }
      const targetIdx = newInv.findIndex(
        (i) => i.productId === item.productId && i.location === "lain",
      );
      if (targetIdx !== -1) {
        newInv[targetIdx] = {
          ...newInv[targetIdx],
          quantity: newInv[targetIdx].quantity + amount,
          lastUpdated: new Date().toISOString(),
          tanggalPengajuan: new Date().toISOString(),
          proyeksiPemusnahan: proyeksiDate
            ? new Date(proyeksiDate).toISOString()
            : undefined,
        };
      }
      return newInv;
    });

    setTransactions((prev) => [
      {
        id: generateId(),
        productId: item.productId,
        productName: item.name,
        size: item.size,
        unit: item.unit,
        type: "DISPOSE",
        amount,
        sourceLocation: item.location,
        targetLocation: "pemusnahan",
        timestamp: new Date().toISOString(),
        note,
        shift: "1",
      } as TransactionRecord,
      ...prev,
    ]);
    setSuccessNotification("Barang telah dipindahkan ke daftar Pemusnahan.");
  };

  const handleExecutePemusnahan = (item: StockItem) => {
    const amountStr = window.prompt(
      `Berapa banyak "${item.name}" yang benar-benar DIMUSNAHKAN SECARA FISIK?`,
      item.quantity.toString(),
    );
    if (amountStr === null) return;
    const amount = parseInt(amountStr);
    if (isNaN(amount) || amount <= 0 || amount > item.quantity) {
      setErrorNotification("Jumlah tidak valid.");
      return;
    }

    setInventory((prev) =>
      prev.map((i) => {
        if (i.id === item.id) {
          const newQty = i.quantity - amount;
          return {
            ...i,
            quantity: newQty,
            lastUpdated: new Date().toISOString(),
            tanggalPengajuan: newQty === 0 ? undefined : i.tanggalPengajuan,
            proyeksiPemusnahan: newQty === 0 ? undefined : i.proyeksiPemusnahan,
          };
        }
        return i;
      }),
    );
    setTransactions((prev) => [
      {
        id: generateId(),
        productId: item.productId,
        productName: item.name,
        size: item.size,
        unit: item.unit,
        type: "DISPOSE",
        amount,
        sourceLocation: "pemusnahan",
        targetLocation: "exterminated",
        timestamp: new Date().toISOString(),
        note: "Pemusnahan Fisik Selesai",
        shift: "1",
      } as TransactionRecord,
      ...prev,
    ]);
    setSuccessNotification("Stok telah dimusnahkan secara permanen.");
  };

  const handleRestorePemusnahan = (item: StockItem) => {
    const amountStr = window.prompt(
      `Masukkan jumlah "${item.name}" yang akan DIKEMBALIKAN KE GUDANG UTAMA (Layak Kembali):`,
      item.quantity.toString(),
    );
    if (amountStr === null) return;
    const amount = parseInt(amountStr);
    if (isNaN(amount) || amount <= 0 || amount > item.quantity) {
      setErrorNotification("Jumlah tidak valid.");
      return;
    }

    setInventory((prev) => {
      let newInv = [...prev];
      const srcIdx = newInv.findIndex((i) => i.id === item.id);
      if (srcIdx !== -1) {
        const newQty = newInv[srcIdx].quantity - amount;
        newInv[srcIdx] = {
          ...newInv[srcIdx],
          quantity: newQty,
          lastUpdated: new Date().toISOString(),
          tanggalPengajuan:
            newQty === 0 ? undefined : newInv[srcIdx].tanggalPengajuan,
          proyeksiPemusnahan:
            newQty === 0 ? undefined : newInv[srcIdx].proyeksiPemusnahan,
        };
      }
      const targetIdx = newInv.findIndex(
        (i) => i.productId === item.productId && i.location === "utama",
      );
      if (targetIdx !== -1)
        newInv[targetIdx] = {
          ...newInv[targetIdx],
          quantity: newInv[targetIdx].quantity + amount,
          lastUpdated: new Date().toISOString(),
        };
      return newInv;
    });

    setTransactions((prev) => [
      {
        id: generateId(),
        productId: item.productId,
        productName: item.name,
        size: item.size,
        unit: item.unit,
        type: "TRANSFER",
        amount,
        sourceLocation: "pemusnahan",
        targetLocation: "utama",
        timestamp: new Date().toISOString(),
        note: "Stok dipulihkan (Restore)",
        shift: "1",
      } as TransactionRecord,
      ...prev,
    ]);
    setSuccessNotification("Stok berhasil dipulihkan ke Gudang Utama.");
  };

  // FUNGSI BARU: SELESAI REPAIR
  const handleFinishRepair = (item: StockItem) => {
    const amountStr = window.prompt(
      `Masukkan jumlah "${item.name}" yang sudah SELESAI DIPERBAIKI:`,
      item.quantity.toString(),
    );
    if (amountStr === null) return;
    const amount = parseInt(amountStr);
    if (isNaN(amount) || amount <= 0 || amount > item.quantity) {
      setErrorNotification("Jumlah tidak valid.");
      return;
    }

    setInventory((prev) => {
      let newInv = [...prev];
      const srcIdx = newInv.findIndex((i) => i.id === item.id);
      if (srcIdx !== -1)
        newInv[srcIdx] = {
          ...newInv[srcIdx],
          quantity: newInv[srcIdx].quantity - amount,
          lastUpdated: new Date().toISOString(),
        };
      const targetIdx = newInv.findIndex(
        (i) => i.productId === item.productId && i.location === "utama",
      );
      if (targetIdx !== -1)
        newInv[targetIdx] = {
          ...newInv[targetIdx],
          quantity: newInv[targetIdx].quantity + amount,
          lastUpdated: new Date().toISOString(),
        };
      return newInv;
    });

    setTransactions((prev) => [
      {
        id: generateId(),
        productId: item.productId,
        productName: item.name,
        size: item.size,
        unit: item.unit,
        type: "REPAIR_OUT",
        amount,
        sourceLocation: "repair",
        targetLocation: "utama",
        timestamp: new Date().toISOString(),
        note: "Repair Selesai (Kembali ke Utama)",
        shift: "1",
      } as TransactionRecord,
      ...prev,
    ]);
    setSuccessNotification(
      "Stok perbaikan berhasil dikembalikan ke Gudang Utama.",
    );
  };

  const handleProcessTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const { productId, amount, type, note, shift, pic } = transactionData;
    const qty = Number(amount);
    if (!productId || isNaN(qty) || qty <= 0) return;
    const tType = allTransactionTypes.find((t) => t.id === type);
    if (!tType) return;
    const master = masterProducts.find((p) => p.productId === productId);
    if (!master) return;

    if (tType.source !== "supplier") {
      const sourceItem = inventory.find(
        (i) => i.productId === productId && i.location === tType.source,
      );
      if (!sourceItem || sourceItem.quantity < qty) {
        setErrorNotification(
          `Stok di ${tType.source.toUpperCase().replace("-", " ")} tidak mencukupi (Tersedia: ${sourceItem?.quantity || 0}).`,
        );
        return;
      }
    }

    confirmAction({
      title: "Konfirmasi Transaksi",
      message: `Simpan transaksi ${tType.label} sebanyak ${qty} ${master.unit} untuk produk "${master.name}"?`,
      type: "info",
      confirmText: "Simpan Transaksi",
      onConfirm: () => {
        setInventory((prev) => {
          let newInv = [...prev];
          if (tType.source !== "supplier") {
            const srcIdx = newInv.findIndex(
              (i) => i.productId === productId && i.location === tType.source,
            );
            if (srcIdx !== -1)
              newInv[srcIdx] = {
                ...newInv[srcIdx],
                quantity: Math.max(0, newInv[srcIdx].quantity - qty),
                lastUpdated: new Date().toISOString(),
              };
          }
          if (tType.target) {
            const targetIdx = newInv.findIndex(
              (i) => i.productId === productId && i.location === tType.target,
            );
            if (targetIdx !== -1) {
              newInv[targetIdx] = {
                ...newInv[targetIdx],
                quantity: newInv[targetIdx].quantity + qty,
                lastUpdated: new Date().toISOString(),
                tanggalPengajuan:
                  type === "KE_PEMUSNAHAN"
                    ? new Date().toISOString()
                    : newInv[targetIdx].tanggalPengajuan,
                proyeksiPemusnahan:
                  type === "KE_PEMUSNAHAN" && transactionData.proyeksiPemusnahan
                    ? new Date(transactionData.proyeksiPemusnahan).toISOString()
                    : newInv[targetIdx].proyeksiPemusnahan,
              };
            }
          }
          return newInv;
        });

        let recordType: TransactionRecord["type"] = "TRANSFER";
        if (type === "MASUK_UTAMA") recordType = "IN";
        if (type === "KE_PEMUSNAHAN" || type === "KELUAR_LAIN")
          recordType = "DISPOSE";
        if (type === "KE_REPAIR") recordType = "REPAIR_IN";
        if (type === "REPAIR_KE_UTAMA") recordType = "REPAIR_OUT";

        setTransactions((prev) => [
          {
            id: generateId(),
            productId,
            productName: master.name,
            size: master.size,
            unit: master.unit,
            type: recordType,
            amount: qty,
            sourceLocation: tType.source,
            targetLocation: tType.target as any,
            timestamp: new Date().toISOString(),
            note,
            shift,
            pic,
          } as TransactionRecord,
          ...prev,
        ]);
        setIsTransactionModalOpen(false);
        setTransactionData({
          productId: "",
          productSearchName: "",
          productSize: "",
          amount: "" as unknown as number,
          type: "MASUK_UTAMA",
          note: "",
          shift: "1",
          pic: "",
          proyeksiPemusnahan: "",
        });
        setSuccessNotification("Transaksi berhasil dicatat.");
      },
    });
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    confirmAction({
      title: "Konfirmasi Simpan",
      message: `Apakah Anda yakin ingin menyimpan produk baru "${newProductData.name}" ke dalam daftar master?`,
      type: "info",
      confirmText: "Simpan Produk",
      onConfirm: () => {
        const pId = generateProductId();
        const locations: StockItem["location"][] = [
          "utama",
          "singles",
          "nugget",
          "lain",
          "repair",
        ];

        // Auto-generate barcode if empty
        const finalBarcode =
          newProductData.barcode || pId.replace(/[^a-zA-Z0-9]/g, "");

        const newEntries = locations.map(
          (loc) =>
            ({
              ...newProductData,
              id: generateId(),
              productId: pId,
              barcode: finalBarcode,
              location: loc,
              quantity: 0,
              minStock: 10,
              price: 0,
              lastUpdated: new Date().toISOString(),
              sortOrder: inventory.length,
            }) as StockItem,
        );
        setInventory((prev) => [...prev, ...newEntries]);
        setIsAddProductModalOpen(false);
        setSuccessNotification("Produk baru terdaftar.");
        setNewProductData({
          name: "",
          size: "",
          unit: "pcs",
          status: "reusable",
          usagePerShift: 0,
          barcode: "",
        });
      },
    });
  };

  const handleUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    confirmAction({
      title: "Konfirmasi Edit",
      message: `Simpan perubahan data untuk produk "${editingProduct.name}"?`,
      type: "warning",
      confirmText: "Simpan Perubahan",
      onConfirm: () => {
        setInventory((prev) =>
          prev.map((item) =>
            item.productId === (editingProduct as StockItem).productId
              ? {
                  ...item,
                  name: (editingProduct as StockItem).name,
                  size: (editingProduct as StockItem).size,
                  unit: (editingProduct as StockItem).unit,
                  status: (editingProduct as StockItem).status,
                  usagePerShift: (editingProduct as StockItem).usagePerShift,
                  barcode: (editingProduct as StockItem).barcode,
                  lastUpdated: new Date().toISOString(),
                }
              : item,
          ),
        );
        setIsEditProductModalOpen(false);
        setEditingProduct(null);
        setSuccessNotification("Data master diperbarui.");
      },
    });
  };

  const handleAutoGenerateBarcodes = () => {
    setInventory((prev) =>
      prev.map((item) => {
        if (!item.barcode) {
          return {
            ...item,
            barcode: `${item.name} - ${item.size}`,
            lastUpdated: new Date().toISOString(),
          };
        }
        return item;
      }),
    );
    setSuccessNotification(
      "Barcode otomatis berhasil dibuat untuk barang yang kosong.",
    );
  };

  const handlePrintQRCode = (
    qrValue: string,
    productName: string,
    productSize: string,
  ) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Print QR Code - ${productName}</title>
          <style>
            body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; font-family: sans-serif; }
            .label { border: 2px solid #000; padding: 30px; text-align: center; border-radius: 15px; max-width: 90vw; }
            .name { font-weight: 900; margin-bottom: 10px; text-transform: uppercase; font-size: 18px; tracking: tight; word-wrap: break-word; }
            .footer { 
              margin-top: 15px; 
              font-size: 15pt; 
              font-weight: 900; 
              color: #000;
              text-transform: uppercase;
            }
            #qrcode img { margin: 0 auto; }
          </style>
        </head>
        <body>
          <div class="label">
            <div class="name">${productName}</div>
            <div id="qrcode"></div>
            <div class="footer">${productSize || ""}</div>
          </div>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
          <script>
            new QRCode(document.getElementById("qrcode"), {
              text: "${productName} - ${productSize}",
              width: 180,
              height: 180,
              colorDark : "#000000",
              colorLight : "#ffffff",
              correctLevel : QRCode.CorrectLevel.H
            });
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleBatchPrintQR = (productsToPrint: any[]) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const qrItems = productsToPrint
      .filter((p) => p.barcode)
      .map((p) => ({
        name: p.name,
        barcode: p.barcode,
        size: p.size || "",
      }));

    if (qrItems.length === 0) {
      setErrorNotification("Tidak ada QR Code untuk dicetak.");
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>Export QR Labels 4.5x4.5</title>
          <style>
            @page { 
              size: A4;
              margin: 10mm; 
            }
            body { 
              font-family: 'Inter', sans-serif; 
              margin: 0; 
              padding: 0;
              background: #fff;
            }
            .container {
              display: flex;
              flex-wrap: wrap;
              gap: 3mm;
              justify-content: flex-start;
            }
            .label { 
              width: 44mm; 
              min-height: 45mm; 
              border: 1px solid #e2e8f0; 
              padding: 3mm; 
              text-align: center; 
              border-radius: 2mm;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              break-inside: avoid;
              box-sizing: border-box;
              page-break-inside: avoid;
              overflow: hidden;
            }
            .name { 
              font-weight: 900; 
              text-transform: uppercase; 
              font-size: 7.5pt; 
              line-height: 1.1;
              color: #1e293b;
              width: 100%;
              margin-bottom: 2mm;
              word-wrap: break-word;
            }
            .qrcode-box { 
              width: 26mm; 
              height: 26mm;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .qrcode-box canvas, .qrcode-box img {
              max-width: 100%;
              height: auto !important;
            }
            .footer { 
              margin-top: 1.5mm; 
              font-size: 15pt; 
              font-weight: 900; 
              color: #000;
              text-transform: uppercase;
              letter-spacing: 0.1em;
            }
          </style>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;900&display=swap" rel="stylesheet">
        </head>
        <body>
          <div class="container">
            ${qrItems
              .map(
                (item, idx) => `
              <div class="label">
                <div class="name">${item.name}</div>
                <div id="qrcode-${idx}" class="qrcode-box"></div>
                <div class="footer">${item.size}</div>
              </div>
            `,
              )
              .join("")}
          </div>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
          <script>
            ${qrItems
              .map(
                (item, idx) => `
              new QRCode(document.getElementById("qrcode-${idx}"), {
                text: "${item.barcode}",
                width: 110,
                height: 110,
                colorDark : "#000000",
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.H
              });
            `,
              )
              .join("")}
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 1200);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDeleteProduct = (productId: string) => {
    confirmAction({
      title: "Hapus Produk",
      message:
        "Apakah Anda yakin ingin menghapus produk ini secara permanen dari master dan semua unit lokasi? Tindakan ini tidak dapat dibatalkan.",
      type: "danger",
      confirmText: "Hapus Produk",
      onConfirm: () => {
        setInventory((prev) =>
          prev.filter((item) => item.productId !== productId),
        );
        setSuccessNotification("Produk berhasil dihapus dari master.");
      },
    });
  };

  const handleScanSuccess = (decodedText: string) => {
    setIsScannerOpen(false);

    if (scannerMode === "add") {
      setNewProductData((prev) => ({ ...prev, barcode: decodedText }));
      setSuccessNotification(`BARCODE TERSIMPAN: ${decodedText}`);
      return;
    }

    if (scannerMode === "edit") {
      if (editingProduct) {
        setEditingProduct((prev) =>
          prev ? { ...prev, barcode: decodedText } : null,
        );
        setSuccessNotification(`BARCODE TERSIMPAN: ${decodedText}`);
      }
      return;
    }

    // Default: transaction mode
    const product = masterProducts.find(
      (p) =>
        (p.barcode && p.barcode === decodedText) ||
        p.name.toLowerCase() === decodedText.toLowerCase() ||
        p.productId === decodedText ||
        `${p.name} - ${p.size}`.toLowerCase() === decodedText.toLowerCase(),
    );

    if (product) {
      setTransactionData((prev) => ({
        ...prev,
        productId: product.productId,
        productSearchName: product.name,
        productSize: product.size,
      }));
      setIsTransactionModalOpen(true);
      setSuccessNotification(`QR CODE TERDETEKSI: ${product.name}`);
    } else {
      setErrorNotification(`QR CODE TIDAK DIKENALI: ${decodedText}`);
    }
  };

  const handleExportPDF = () => {
    const doc = new jsPDF("l", "mm", "a4");
    let head: string[][] = [];
    let body: any[][] = [];

    if (activeTab === "transaksi") {
      head = [
        ["Waktu", "Barang", "Size", "Tipe", "Jumlah", "Asal", "Tujuan", "Keterangan"],
      ];
      body = filteredData.map((i) => [
        new Date(i.timestamp).toLocaleString(),
        i.productName,
        i.size || "-",
        i.type,
        i.amount,
        i.sourceLocation,
        i.targetLocation,
        i.note || "-",
      ]);
    } else if (activeTab === "kebutuhan-gedung") {
      head = [
        [
          "Nama Barang",
          "Size",
          "Kebutuhan",
          "Stok Pusat",
          "Stok Minim",
          "Butuh",
          "Sisa Hari",
          "Status",
        ],
      ];
      body = filteredData.map((i) => [
        i.name,
        i.size,
        i.stockAtLocation.toLocaleString(),
        i.pusatQty.toLocaleString(),
        i.minStock.toLocaleString(),
        i.totalStockNeeded.toLocaleString(),
        i.daysLeftValue >= 999 ? "∞" : Math.floor(i.daysLeftValue),
        i.supplyStatus.toUpperCase(),
      ]);
    } else {
      head = [
        ["Nama Barang", "Size", "Satuan", "Status", "Jumlah", "Kelayakan"],
      ];
      body = filteredData.map((i) => {
        const qty =
          activeTab === "master-produk"
            ? inventory
                .filter(
                  (node) =>
                    node.productId === i.productId && node.location !== "lain",
                )
                .reduce((a, c) => a + c.quantity, 0)
            : i.quantity;
        return [
          i.name,
          i.size,
          i.unit,
          i.status === "reusable" ? "Berulang" : "Sekali Pakai",
          qty,
          i.location === "lain" ? "TIDAK LAYAK" : "LAYAK",
        ];
      });
    }

    autoTable(doc, {
      startY: 20,
      head: head,
      body: body,
    });
    doc.save(`${storeName.toLowerCase()}-${activeTab}.pdf`);
  };

  const handleExportCriticalStockPDF = () => {
    const doc = new jsPDF("l", "mm", "a4");
    const timestamp = new Date().toLocaleString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    // Header Laporan
    doc.setFillColor(225, 29, 72); // Rose-600
    doc.rect(0, 0, 297, 40, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text(storeName.toUpperCase(), 14, 18);

    doc.setFontSize(14);
    doc.setFont("helvetica", "normal");
    doc.text("LAPORAN ANALISIS KEBUTUHAN & ORDER STOK KRITIS", 14, 28);

    doc.setFontSize(9);
    doc.text(`Dicetak pada: ${timestamp}`, 14, 35);

    autoTable(doc, {
      startY: 55,
      head: [
        ["NO", "NAMA BARANG", "SISA BARANG", "SIZE", "STATUS", "ORDER ULANG"],
      ],
      body: dashboardAlerts.map((i, index) => {
        return [
          index + 1,
          i.name.toUpperCase(),
          `${i.pusatQty.toLocaleString()} ${i.unit}`,
          i.size,
          i.status === "reusable" ? "BERULANG" : "SEKALI PAKAI",
          {
            content: `+${i.orderAmount.toLocaleString()} ${i.unit}`,
            styles: { fontStyle: "bold", textColor: [225, 29, 72] },
          },
        ];
      }),
      headStyles: {
        fillColor: [30, 41, 59], // Slate-800
        textColor: [255, 255, 255],
        fontSize: 10,
        halign: "center",
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 15 },
        1: { cellWidth: 80 },
        2: { halign: "right", cellWidth: 40 },
        3: { halign: "center", cellWidth: 30 },
        4: { halign: "center", cellWidth: 40 },
        5: { halign: "right", cellWidth: 40, fillColor: [254, 242, 242] },
      },
      styles: {
        font: "helvetica",
        fontSize: 9,
        cellPadding: 5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { top: 55 },
    });

    doc.save(
      `LAPORAN_ORDER_KRITIS_${new Date().toISOString().split("T")[0]}.pdf`,
    );
  };

  const handleXLSXUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = XLSX.utils.sheet_to_json(
          XLSX.read(evt.target?.result, { type: "binary" }).Sheets[
            XLSX.read(evt.target?.result, { type: "binary" }).SheetNames[0]
          ],
        );

        setImportPreview(
          data.map((row: any) => {
            const name =
              row["NAMA BARANG"] ||
              row["Nama Barang"] ||
              row["NAMA"] ||
              row["Nama"] ||
              row["ITEM"] ||
              row["Item"] ||
              "Item Baru";
            const size =
              row["SIZE"] ||
              row["Size"] ||
              row["UKURAN"] ||
              row["Ukuran"] ||
              row["DIMENSI"] ||
              "-";
            const unit =
              row["SATUAN"] ||
              row["Satuan"] ||
              row["UNIT"] ||
              row["Unit"] ||
              row["UOM"] ||
              "pcs";
            const statusRaw = (
              row["STATUS"] ||
              row["Status"] ||
              row["PROTOKOL"] ||
              row["Protokol"] ||
              "reusable"
            )
              .toString()
              .toLowerCase();
            const status =
              statusRaw.includes("berulang") || statusRaw.includes("reusable")
                ? "reusable"
                : "disposable";
            const sku =
              row["SKU"] ||
              row["Sku"] ||
              row["KODE"] ||
              row["Kode"] ||
              row["ID"] ||
              generateProductId();
            const usage = Math.max(
              0,
              Number(row["PAKAI_SH"]) || Number(row["Usage"]) || 0,
            );
            const qty = Math.max(
              0,
              Number(row["QTY"]) ||
                Number(row["Qty"]) ||
                Number(row["JUMLAH"]) ||
                Number(row["Jumlah"]) ||
                Number(row["STOK"]) ||
                0,
            );
            const barcode = (
              row["BARCODE"] ||
              row["Barcode"] ||
              row["KODE_BATANG"] ||
              ""
            ).toString();

            return {
              productId: sku,
              name,
              size,
              unit,
              status,
              usagePerShift: usage,
              quantity: qty,
              barcode,
            };
          }),
        );
        setIsImportModalOpen(true);
      } catch (err) {
        setErrorNotification("Gagal membaca Excel.");
      }
    };
    reader.readAsBinaryString(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const confirmImport = () => {
    if (!importPreview) return;

    const locMap: any = {
      "gudang-utama": "utama",
      "gedung-singles": "singles",
      "gedung-nugget": "nugget",
    };
    const targetLoc = locMap[activeTab] || "utama";

    setInventory((prev) => {
      let newInv = [...prev];
      importPreview.forEach((item) => {
        const exists = newInv.some((i) => i.productId === item.productId);
        if (exists) {
          newInv = newInv.map((node) =>
            node.productId === item.productId
              ? {
                  ...node,
                  name: item.name,
                  size: item.size,
                  unit: item.unit,
                  status: item.status as any,
                  usagePerShift: item.usagePerShift,
                  barcode: item.barcode || node.barcode,
                  quantity:
                    node.location === targetLoc
                      ? item.quantity >= 0
                        ? item.quantity
                        : node.quantity
                      : node.quantity,
                  lastUpdated: new Date().toISOString(),
                }
              : node,
          );
        } else {
          ["utama", "singles", "nugget", "lain", "repair"].forEach((loc) =>
            newInv.push({
              id: generateId(),
              productId: item.productId,
              name: item.name,
              size: item.size,
              unit: item.unit,
              status: item.status as any,
              location: loc as any,
              quantity: loc === targetLoc ? Math.max(0, item.quantity) : 0,
              minStock: 10,
              price: 0,
              usagePerShift: item.usagePerShift,
              barcode: item.barcode,
              lastUpdated: new Date().toISOString(),
              sortOrder: newInv.length,
            }),
          );
        }
      });
      return newInv;
    });
    setSuccessNotification(
      `Data diimpor ke lokasi ${targetLoc.toUpperCase()}.`,
    );
    setImportPreview(null);
    setIsImportModalOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("sm_auth_active");
    setIsLoggedIn(false);
    setAuthPassword("");
  };

  const handleOpenDetail = (item: any) => {
    const locationsStock = inventory.filter(
      (i) => i.productId === item.productId,
    );
    const detail = { ...item, locations: locationsStock };
    setSelectedItem(detail);
    setIsDetailModalOpen(true);
  };

  const openQuickInput = (productId: string = "") => {
    const locMap: any = {
      "gudang-utama": "utama",
      "gedung-singles": "singles",
      "gedung-nugget": "nugget",
    };
    const currentLoc = locMap[activeTab] || "utama";

    let type = "MASUK_UTAMA";
    if (currentLoc === "singles") type = "SINGLES_KE_UTAMA";
    if (currentLoc === "nugget") type = "NUGGET_KE_UTAMA";

    setTransactionData({
      ...transactionData,
      productId,
      amount: 0,
      type,
      note: `Input Cepat via tab ${(activeTab as string).replace("-", " ").toUpperCase()}`,
      shift: "1",
    });
    setIsTransactionModalOpen(true);
  };

  const saveSettings = () => {
    CloudService.setSheetUrl(cloudUrl);
    localStorage.setItem("sm_store_name", storeName);
    setSuccessNotification("Konfigurasi sistem disimpan.");
  };

  const copyScriptCode = () => {
    navigator.clipboard.writeText(CloudService.getGoogleScriptCode());
    setSuccessNotification("Kode Apps Script disalin ke clipboard.");
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-6 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="w-full max-md:p-6 max-w-md bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-white/20 p-10 rounded-[2.5rem] shadow-2xl text-center transition-colors duration-300">
          <div className="w-20 h-20 bg-indigo-600 rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-2xl shadow-indigo-600/30">
            <Lock size={40} className="text-white" />
          </div>
          <h1 className="text-3xl font-black mb-1 uppercase tracking-tighter dark:text-white">
            {storeName}
          </h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const shiftMatch = Object.entries(shiftPins).find(([_, pin]) => pin === authPassword && pin !== "");
              
              if (authPassword === accessKey) {
                setIsLoggedIn(true);
                setUserRole("admin");
                localStorage.setItem("sm_auth_active", "true");
              } else if (authPassword === operatorKey || shiftMatch) {
                setIsLoggedIn(true);
                setUserRole("operator");
                localStorage.setItem("sm_auth_active", "true");
                if (shiftMatch) {
                  setTransactionData(prev => ({ ...prev, shift: shiftMatch[0] }));
                }
              } else setAuthError(true);
            }}
            className="space-y-6 mt-6"
          >
            <input
              type="password"
              required
              placeholder="PIN"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              className={`w-full bg-slate-100 dark:bg-slate-800/50 border ${authError ? "border-red-500" : "border-slate-200 dark:border-white/10"} rounded-2xl p-5 text-center text-xl focus:border-indigo-500 outline-none dark:text-white`}
            />
            <div className="grid grid-cols-1 gap-3">
              <button
                type="submit"
                className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black uppercase text-sm transition-all shadow-lg active:scale-95 text-center"
              >
                Masuk ke Panel
              </button>
              <div className="relative">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-slate-200 dark:border-white/10"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase font-black">
                  <span className="px-3 bg-white dark:bg-slate-800 text-slate-400">Atau</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const shiftMatch = Object.entries(shiftPins).find(([_, pin]) => pin === authPassword && pin !== "");
                  
                  if (authPassword === accessKey) {
                    setIsLoggedIn(true);
                    setUserRole("admin");
                    localStorage.setItem("sm_auth_active", "true");
                    setScannerMode("transaction");
                    setTimeout(() => setIsScannerOpen(true), 100);
                  } else if (authPassword === operatorKey || shiftMatch) {
                    setIsLoggedIn(true);
                    setUserRole("operator");
                    localStorage.setItem("sm_auth_active", "true");
                    if (shiftMatch) {
                      setTransactionData(prev => ({ ...prev, shift: shiftMatch[0] }));
                    }
                    setScannerMode("transaction");
                    setTimeout(() => setIsScannerOpen(true), 100);
                  } else {
                    setAuthError(true);
                  }
                }}
                className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-sm transition-all flex items-center justify-center gap-3 shadow-xl active:scale-95"
              >
                <Camera size={20} /> Otorisasi & Scan
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col md:flex-row bg-[#f8fafc] dark:bg-slate-900 text-[#1e293b] dark:text-slate-200 font-inter transition-colors duration-300 relative`}
    >
      {successNotification && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] bg-slate-900 dark:bg-slate-800 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="text-emerald-400" size={20} />{" "}
          <span className="text-sm font-bold uppercase">
            {successNotification}
          </span>
        </div>
      )}
      {errorNotification && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] bg-red-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3">
          <AlertTriangle size={20} />{" "}
          <span className="text-sm font-bold uppercase">
            {errorNotification}
          </span>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-[150]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#1e293b] dark:bg-indigo-600 rounded-lg flex items-center justify-center text-white">
            <Zap size={16} className="text-indigo-400 dark:text-white" />
          </div>
          <span className="text-sm font-black tracking-tighter uppercase dark:text-white">
            {storeName}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setScannerMode("transaction");
              setIsScannerOpen(true);
            }}
            className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg active:scale-95 transition-all mr-1"
          >
            <Camera size={20} />
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
          >
            {isMobileMenuOpen ? (
              <X size={24} />
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Sidebar Overlay for Mobile */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[180] md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <nav
        className={`
        fixed md:sticky top-0 left-0 h-screen z-[200] md:z-[100]
        bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 
        flex flex-col gap-1 shadow-sm overflow-y-auto transition-all duration-300 ease-in-out
        ${isSidebarOpen ? "w-64" : "w-20"}
        ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}
      >
        <div
          className={`flex items-center gap-3 px-4 py-6 mb-4 border-b border-slate-50 dark:border-slate-800/50 ${!isSidebarOpen && "justify-center"}`}
        >
          <div className="w-10 h-10 bg-[#1e293b] dark:bg-indigo-600 rounded-xl flex items-center justify-center text-white shrink-0">
            <Zap size={20} className="text-indigo-400 dark:text-white" />
          </div>
          {isSidebarOpen && (
            <span className="text-lg font-black tracking-tighter uppercase dark:text-white truncate">
              {storeName}
            </span>
          )}
        </div>

        <div className="px-3 mb-4">
          <button
            onClick={() => {
              setScannerMode("transaction");
              setIsScannerOpen(true);
            }}
            className={`
              w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all duration-300
              bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0
              ${!isSidebarOpen && "justify-center px-0"}
            `}
          >
            <Camera size={18} />
            {isSidebarOpen && <span className="leading-none mt-0.5">Quick Scan</span>}
          </button>
        </div>

        <div className="flex-1 flex flex-col gap-1 px-3">
          <NavItem
            active={activeTab === "dashboard"}
            onClick={() => {
              setActiveTab("dashboard");
              setIsMobileMenuOpen(false);
            }}
            icon={<LayoutDashboard size={18} />}
            label="Dasbor"
            collapsed={!isSidebarOpen}
          />
          {userRole === "admin" && (
            <NavItem
              active={activeTab === "master-produk"}
              onClick={() => {
                setActiveTab("master-produk");
                setIsMobileMenuOpen(false);
              }}
              icon={<Layers size={18} />}
              label="Master Barang & QR"
              collapsed={!isSidebarOpen}
            />
          )}
          <NavItem
            active={activeTab === "stok-gudang"}
            onClick={() => {
              setActiveTab("stok-gudang");
              setIsMobileMenuOpen(false);
            }}
            icon={<Database size={18} />}
            label="Stok Gudang"
            collapsed={!isSidebarOpen}
          />

          <div
            className={`px-4 mt-8 mb-2 text-[10px] font-black text-slate-400 uppercase tracking-widest ${!isSidebarOpen && "text-center px-0"}`}
          >
            {isSidebarOpen ? "Logistik & Analytics" : "---"}
          </div>

          <NavItem
            active={activeTab === "transaksi"}
            onClick={() => {
              setActiveTab("transaksi");
              setIsMobileMenuOpen(false);
            }}
            icon={<History size={18} />}
            label="Riwayat & Mutasi"
            collapsed={!isSidebarOpen}
          />
          <NavItem
            active={activeTab === "kebutuhan-gedung"}
            onClick={() => {
              setActiveTab("kebutuhan-gedung");
              setIsMobileMenuOpen(false);
            }}
            icon={<TrendingUp size={18} />}
            label="Kebutuhan & Order"
            collapsed={!isSidebarOpen}
          />
        </div>

        <div className="mt-auto p-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl font-bold text-[11px] uppercase tracking-widest text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-all duration-300 ${!isSidebarOpen && "justify-center px-0"}`}
            title={isDarkMode ? "Mode Terang" : "Mode Gelap"}
          >
            {isDarkMode ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
            {isSidebarOpen && (
              <span>{isDarkMode ? "Mode Terang" : "Mode Gelap"}</span>
            )}
          </button>
          {userRole === "admin" && (
            <NavItem
              active={activeTab === "settings"}
              onClick={() => {
                setActiveTab("settings");
                setIsMobileMenuOpen(false);
              }}
              icon={<SettingsIcon size={18} />}
              label="Pengaturan Cloud"
              collapsed={!isSidebarOpen}
            />
          )}
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-4 py-3 text-red-500 font-bold text-sm hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all ${!isSidebarOpen && "justify-center px-0"}`}
            title="Keluar"
          >
            <LogOut size={18} /> {isSidebarOpen && "Keluar"}
          </button>

          {/* Collapse Toggle Button (Desktop Only) */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="hidden md:flex w-full items-center justify-center py-2 text-slate-300 hover:text-slate-500 transition-all mt-2"
          >
            {isSidebarOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 w-full">
        <header className="flex flex-col lg:flex-row justify-between gap-6 mb-8 md:mb-10 items-start lg:items-center">
          <div className="w-full lg:w-auto">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-[#1e293b] dark:text-white leading-tight">
              {activeTab === "dashboard"
                ? "Overview Operasional"
                : activeTab === "stok-gudang"
                  ? "Inventaris Lapangan"
                  : activeTab === "kebutuhan-gedung"
                    ? "Kebutuhan & Proyeksi"
                    : activeTab === "master-produk"
                      ? "Master Barang & QR"
                      : activeTab === "transaksi"
                        ? "Riwayat Mutasi"
                        : activeTab === "settings"
                          ? "Konfigurasi Sistem"
                          : activeTab.replace("-", " ").toUpperCase()}
            </h1>
            <p className="text-[9px] md:text-xs text-slate-400 dark:text-slate-500 font-bold uppercase mt-1 tracking-widest">
              Sistem Manajemen @ {storeName}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full lg:w-auto">
            {activeTab !== "settings" && (
              <div className="relative w-full sm:flex-1 lg:min-w-[320px]">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  type="text"
                  placeholder="Cari data..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-500/5 shadow-sm transition-all text-sm dark:text-white"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {(activeTab === "master-produk" ||
                activeTab === "stok-gudang") && (
                <>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleXLSXUpload}
                    accept=".xlsx, .xls"
                    className="hidden"
                  />
                  {activeTab === "stok-gudang" && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 sm:flex-none px-4 md:px-6 py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-black text-[10px] md:text-xs uppercase flex items-center justify-center gap-2 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
                    >
                      <FileSpreadsheet size={16} /> Impor XLSX
                    </button>
                  )}
                </>
              )}

              {activeTab === "master-produk" && (
                <button
                  onClick={() => setIsAddProductModalOpen(true)}
                  className="flex-1 sm:flex-none px-4 md:px-6 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-[10px] md:text-xs uppercase flex items-center justify-center gap-2 shadow-lg hover:bg-indigo-700 transition-all"
                >
                  <Plus size={18} /> Barang Baru
                </button>
              )}

              {activeTab === "stok-gudang" && (
                <>
                  <button
                    onClick={() => {
                      setScannerMode("transaction");
                      setIsScannerOpen(true);
                    }}
                    className="flex-1 sm:flex-none px-4 md:px-6 py-3.5 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-2xl font-black text-[10px] md:text-xs uppercase flex items-center justify-center gap-2 shadow-lg hover:opacity-90 transition-all"
                  >
                    <Zap size={18} /> Scan
                  </button>
                  <button
                    onClick={() => openQuickInput()}
                    className="flex-1 sm:flex-none px-4 md:px-6 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-[10px] md:text-xs uppercase flex items-center justify-center gap-2 shadow-lg hover:bg-indigo-700 transition-all"
                  >
                    <History size={18} /> Transaksi
                  </button>
                </>
              )}

              {activeTab !== "settings" && (
                <button
                  onClick={
                    activeTab === "dashboard"
                      ? handleExportCriticalStockPDF
                      : handleExportPDF
                  }
                  className={`flex-1 sm:flex-none px-4 md:px-6 py-3.5 rounded-2xl transition-all font-black text-[10px] md:text-xs uppercase flex items-center justify-center gap-2 border shadow-sm ${
                    activeTab === "dashboard"
                      ? "bg-rose-600 text-white border-rose-500 hover:bg-rose-700 shadow-rose-600/20"
                      : "bg-[#eef2ff] dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20 hover:bg-indigo-100 dark:hover:bg-indigo-500/20"
                  }`}
                >
                  <Printer size={18} />
                  {activeTab === "dashboard" ? "Laporan Kritis" : "Cetak PDF"}
                </button>
              )}
            </div>
          </div>
        </header>

        {activeTab === "dashboard" ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-8"
          >
            {/* Quick Action Area */}
            <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-8 rounded-[2.5rem] shadow-xl text-white overflow-hidden relative group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
                <Zap size={200} />
              </div>
              <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 text-center md:text-left">
                <div className="p-6 bg-white/10 backdrop-blur-md rounded-[2rem] border border-white/20 shadow-inner">
                  <Camera size={48} className="text-white" />
                </div>
                <div className="flex-1">
                  <h2 className="text-3xl font-black uppercase tracking-tighter leading-none mb-2">
                    Scan & Input Cepat
                  </h2>
                  <p className="text-indigo-100 font-bold text-sm uppercase tracking-widest leading-relaxed">
                    Arahkan kamera ke QR Code atau Barcode produk untuk melakukan transaksi kilat tanpa navigasi manual.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                  <button
                    onClick={() => {
                      setScannerMode("transaction");
                      setIsScannerOpen(true);
                    }}
                    className="px-10 py-5 bg-white text-indigo-700 rounded-2xl font-black uppercase tracking-widest text-sm shadow-2xl hover:bg-slate-50 transition-all active:scale-95 flex items-center justify-center gap-3"
                  >
                    <Zap size={20} /> Mulai Scan
                  </button>
                  <button
                    onClick={() => {
                        setTransactionData({
                            productId: "",
                            productSearchName: "",
                            productSize: "",
                            amount: "" as unknown as number,
                            type: "MASUK_UTAMA",
                            note: "",
                            shift: "1",
                            pic: "",
                            proyeksiPemusnahan: "",
                        });
                        setIsTransactionModalOpen(true);
                    }}
                    className="px-8 py-5 bg-indigo-500/30 text-white border border-white/20 backdrop-blur-md rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-white/20 transition-all active:scale-95 flex items-center justify-center gap-3"
                  >
                    <Plus size={20} /> Input Manual
                  </button>
                </div>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <SummaryCard
                title="Total Master Barang"
                value={masterProducts.length.toString()}
                color="bg-indigo-50 text-indigo-600"
                icon={<Layers size={24} />}
              />
              <SummaryCard
                title="Total Transaksi"
                value={transactions.length.toString()}
                color="bg-blue-50 text-blue-600"
                icon={<Activity size={24} />}
              />
              <SummaryCard
                title="Stok Kritis"
                value={dashboardAlerts.length.toString()}
                color="bg-rose-50 text-rose-600"
                icon={<AlertTriangle size={24} />}
              />
              <SummaryCard
                title="Total Unit Fisik"
                value={inventory
                  .reduce((a, c) => a + c.quantity, 0)
                  .toLocaleString()}
                color="bg-emerald-50 text-emerald-600"
                icon={<Package size={24} />}
              />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Stock Distribution Chart */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-black uppercase tracking-tight dark:text-white flex items-center gap-2">
                    <PieChartIcon size={20} className="text-indigo-500" />{" "}
                    Distribusi Stok Per Lokasi
                  </h3>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          {
                            name: "UTAMA",
                            value: inventory
                              .filter((i) => i.location === "utama")
                              .reduce((a, c) => a + c.quantity, 0),
                          },
                          {
                            name: "SINGLES",
                            value: inventory
                              .filter((i) => i.location === "singles")
                              .reduce((a, c) => a + c.quantity, 0),
                          },
                          {
                            name: "NUGGET",
                            value: inventory
                              .filter((i) => i.location === "nugget")
                              .reduce((a, c) => a + c.quantity, 0),
                          },
                          {
                            name: "REPAIR",
                            value: inventory
                              .filter((i) => i.location === "repair")
                              .reduce((a, c) => a + c.quantity, 0),
                          },
                          {
                            name: "PEMUSNAHAN",
                            value: inventory
                              .filter((i) => i.location === "lain")
                              .reduce((a, c) => a + c.quantity, 0),
                          },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {[
                          "#6366f1", // indigo
                          "#3b82f6", // blue
                          "#10b981", // emerald
                          "#f59e0b", // amber
                          "#ef4444", // rose
                        ].map((color, index) => (
                          <Cell key={`cell-${index}`} fill={color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "none",
                          borderRadius: "12px",
                          color: "#fff",
                        }}
                        itemStyle={{ color: "#fff" }}
                      />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Low Stock Alerts */}
              <div className="bg-white dark:bg-slate-950 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-lg font-black uppercase tracking-tight dark:text-white mb-6 flex items-center gap-2">
                  <AlertOctagon size={20} className="text-rose-500" />{" "}
                  Peringatan Stok Kritis
                </h3>
                <div className="space-y-6 max-h-[400px] overflow-y-auto no-scrollbar pr-2">
                  {dashboardAlerts.length === 0 ? (
                    <div className="text-center py-10">
                      <ThumbsUp
                        size={40}
                        className="mx-auto text-emerald-500 mb-2 opacity-20"
                      />
                      <p className="text-xs font-bold text-slate-400 uppercase">
                        Semua Stok Aman
                      </p>
                    </div>
                  ) : (
                    dashboardAlerts.map((item, idx) => {
                      const ratio =
                        item.totalStockNeeded > 0
                          ? (item.pusatQty / item.totalStockNeeded) * 100
                          : 0;
                      const isVeryCritical =
                        item.supplyStatus === "kosong" ||
                        item.supplyStatus === "order" ||
                        item.pusatQty <= 50;

                      const handleAlertClick = () => {
                        setActiveTab("gudang-utama");
                        setSearchQuery(item.name);
                      };

                      return (
                        <div
                          key={idx}
                          onClick={handleAlertClick}
                          className="p-5 bg-rose-50/50 dark:bg-rose-500/5 rounded-3xl border border-rose-100 dark:border-rose-500/10 space-y-3 cursor-pointer hover:bg-rose-100/50 dark:hover:bg-rose-500/10 transition-all active:scale-[0.98]"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="text-sm font-black uppercase tracking-tighter dark:text-white leading-none">
                                  {item.name}
                                </p>
                                {isVeryCritical && (
                                  <span className="px-2 py-0.5 bg-rose-600 text-white text-[8px] font-black rounded-full uppercase animate-pulse">
                                    {item.supplyStatus === "kosong"
                                      ? "Kosong"
                                      : "Sangat Kritis"}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                  Pusat: {item.pusatQty.toLocaleString()} |
                                  Gedung:{" "}
                                  {item.stockAtLocation.toLocaleString()} |{" "}
                                  {item.size}
                                </span>
                                <span
                                  className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border ${item.status === "reusable" ? "bg-blue-50 text-blue-600 border-blue-100" : "bg-slate-50 text-slate-600 border-slate-100"}`}
                                >
                                  {item.status === "reusable"
                                    ? "Berulang"
                                    : "Sekali Pakai"}
                                </span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xl font-black text-rose-600 dark:text-rose-400 leading-none">
                                {item.pusatQty.toLocaleString()}{" "}
                                <span className="text-[10px] font-bold text-slate-400 uppercase">
                                  {item.unit}
                                </span>
                              </p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">
                                Target: {item.totalStockNeeded.toLocaleString()}
                              </p>
                              {item.orderAmount > 0 && (
                                <div className="mt-2 px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg shadow-indigo-600/20 animate-bounce-subtle">
                                  Order: +{item.orderAmount.toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-[8px] font-black uppercase text-slate-400">
                              <span>Kecukupan Stok</span>
                              <span>{Math.round(ratio)}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-500 ${ratio < 25 ? "bg-rose-600" : ratio < 50 ? "bg-orange-500" : "bg-amber-500"}`}
                                style={{ width: `${Math.min(100, ratio)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Recent Activity */}
              <div className="bg-white dark:bg-slate-950 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-black uppercase tracking-tight dark:text-white flex items-center gap-2">
                    <History size={20} className="text-blue-500" /> Aktivitas
                    Terbaru
                  </h3>
                  <button
                    onClick={() => setActiveTab("transaksi")}
                    className="text-[10px] font-black uppercase text-indigo-600 hover:underline"
                  >
                    Lihat Semua
                  </button>
                </div>
                <div className="space-y-4">
                  {transactions.slice(0, 5).map((t, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-2xl transition-all"
                    >
                      <div
                        className={`p-3 rounded-xl ${
                          t.type.includes("MASUK")
                            ? "bg-emerald-50 text-emerald-600"
                            : t.type.includes("KELUAR")
                              ? "bg-rose-50 text-rose-600"
                              : "bg-blue-50 text-blue-600"
                        }`}
                      >
                        {t.type.includes("MASUK") ? (
                          <ArrowDownCircle size={18} />
                        ) : t.type.includes("KELUAR") ? (
                          <ArrowUpCircle size={18} />
                        ) : (
                          <ArrowRightLeft size={18} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-black uppercase tracking-tighter dark:text-white leading-none mb-1">
                          {t.productName}
                        </p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {t.type.replace("_", " ")} | {t.sourceLocation} →{" "}
                          {t.targetLocation}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-black dark:text-white">
                          {t.amount} {t.unit || "PCS"}
                        </p>
                        <p className="text-[8px] font-bold text-slate-400 uppercase">
                          {new Date(t.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Node Integrity Status */}
              <div className="bg-white dark:bg-slate-950 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <h2 className="text-lg font-black uppercase tracking-tight mb-8 dark:text-white flex items-center gap-2">
                  <Zap size={20} className="text-amber-500" /> Total Barang
                  Operasional
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  {["utama", "singles", "nugget", "repair", "lain"].map(
                    (loc) => (
                      <div
                        key={loc}
                        className="p-6 border border-slate-100 dark:border-slate-800 rounded-[2rem] bg-slate-50/50 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-indigo-600/10 hover:shadow-xl transition-all group"
                      >
                        <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                          {loc === "lain" ? "PEMUSNAHAN" : loc.toUpperCase()}
                        </p>
                        <div className="flex items-end gap-2">
                          <p className="text-3xl font-black group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-none dark:text-white">
                            {inventory
                              .filter((i) => i.location === loc)
                              .reduce((a, c) => a + c.quantity, 0)
                              .toLocaleString()}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase mb-1">
                            Unit
                          </p>
                        </div>
                      </div>
                    ),
                  )}
                  <div className="p-6 border border-indigo-100 dark:border-indigo-900/30 rounded-[2rem] bg-indigo-50/30 dark:bg-indigo-900/10 hover:bg-white dark:hover:bg-indigo-600/20 hover:shadow-xl transition-all group col-span-2">
                    <p className="text-[9px] font-black text-indigo-400 dark:text-indigo-500 uppercase tracking-widest mb-2">
                      TOTAL GLOBAL (UTAMA + SINGLES + NUGGET)
                    </p>
                    <div className="flex items-end gap-2">
                      <p className="text-4xl font-black text-indigo-600 dark:text-indigo-400 leading-none">
                        {inventory
                          .filter((i) =>
                            ["utama", "singles", "nugget"].includes(i.location),
                          )
                          .reduce((a, c) => a + c.quantity, 0)
                          .toLocaleString()}
                      </p>
                      <p className="text-[10px] text-indigo-400 dark:text-indigo-500 font-bold uppercase mb-1">
                        Unit Terdata
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Advanced Dashboard Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Top Moving Items */}
              <div className="bg-white dark:bg-slate-950 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-black uppercase tracking-tight dark:text-white flex items-center gap-2">
                    <TrendingUp size={20} className="text-emerald-500" /> Barang
                    Paling Aktif
                  </h3>
                </div>
                <div className="space-y-4">
                  {topMovingItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800"
                    >
                      <div className="flex flex-col">
                        <span className="text-xs font-black uppercase dark:text-white tracking-tighter">
                          {item.name}
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {item.count} Transaksi
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500"
                            style={{
                              width: `${Math.min(100, (item.count / (transactions.length / 5 || 1)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transaction Volume Chart */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-black uppercase tracking-tight dark:text-white flex items-center gap-2">
                    <BarChart3 size={20} className="text-blue-500" /> Volume
                    Transaksi (7 Hari Terakhir)
                  </h3>
                </div>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={transactionVolumeData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#f1f5f9"
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 10,
                          fontWeight: 900,
                          fill: "#94a3b8",
                        }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 10,
                          fontWeight: 900,
                          fill: "#94a3b8",
                        }}
                      />
                      <Tooltip
                        cursor={{ fill: "#f8fafc" }}
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "none",
                          borderRadius: "12px",
                          color: "#fff",
                        }}
                        itemStyle={{ color: "#fff" }}
                      />
                      <Bar
                        dataKey="count"
                        fill="#3b82f6"
                        radius={[6, 6, 0, 0]}
                        barSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </motion.div>
        ) : activeTab === "kebutuhan-gedung" ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-950 p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-6">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Combine size={28} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Total Unit Dibutuhkan
                  </p>
                  <p className="text-2xl md:text-3xl font-black dark:text-white">
                    {filteredData
                      .reduce((a: any, c: any) => a + c.totalStockNeeded, 0)
                      .toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-950 p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-6">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <Zap size={28} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Total Proyeksi Pakai
                  </p>
                  <p className="text-2xl md:text-3xl font-black dark:text-white">
                    {filteredData
                      .reduce((a: any, c: any) => a + c.targetUsage, 0)
                      .toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-950 p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-6">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-rose-50 dark:bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-600 dark:text-rose-400">
                  <AlertTriangle size={28} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Barang Kurang Stok
                  </p>
                  <p className="text-2xl md:text-3xl font-black dark:text-white">
                    {
                      filteredData.filter((i: any) => i.totalStockNeeded > 0)
                        .length
                    }
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-950 p-4 md:p-6 rounded-[2rem] md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1.5 rounded-3xl w-full lg:w-auto overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setKebutuhanSubTab("gabungan")}
                  className={`flex-shrink-0 flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${kebutuhanSubTab === "gabungan" ? "bg-[#6366f1] text-white shadow-xl shadow-indigo-600/20" : "text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}
                >
                  <Combine size={16} /> Gabungan
                </button>
                <button
                  onClick={() => setKebutuhanSubTab("singles")}
                  className={`flex-shrink-0 flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${kebutuhanSubTab === "singles" ? "bg-[#6366f1] text-white shadow-xl shadow-indigo-600/20" : "text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}
                >
                  Gedung Singles
                </button>
                <button
                  onClick={() => setKebutuhanSubTab("nugget")}
                  className={`flex-shrink-0 flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${kebutuhanSubTab === "nugget" ? "bg-[#6366f1] text-white shadow-xl shadow-indigo-600/20" : "text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}
                >
                  Gedung Nugget
                </button>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">
                  PROYEKSI:
                </span>
                <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl">
                  <button
                    onClick={() => setForecastPeriod("1day")}
                    className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${forecastPeriod === "1day" ? "bg-[#0f172a] dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400 dark:text-slate-500"}`}
                  >
                    1 Hari
                  </button>
                  <button
                    onClick={() => setForecastPeriod("1week")}
                    className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${forecastPeriod === "1week" ? "bg-[#0f172a] dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400 dark:text-slate-500"}`}
                  >
                    1 Minggu
                  </button>
                  <button
                    onClick={() => setForecastPeriod("2weeks")}
                    className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${forecastPeriod === "2weeks" ? "bg-[#0f172a] dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400 dark:text-slate-500"}`}
                  >
                    2 Minggu
                  </button>
                  <button
                    onClick={() => setForecastPeriod("3weeks")}
                    className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${forecastPeriod === "3weeks" ? "bg-[#0f172a] dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400 dark:text-slate-500"}`}
                  >
                    3 Minggu
                  </button>
                  <button
                    onClick={() => setForecastPeriod("1month")}
                    className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${forecastPeriod === "1month" ? "bg-[#0f172a] dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400 dark:text-slate-500"}`}
                  >
                    1 Bulan
                  </button>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-950 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden overflow-x-auto scrollbar-hide">
              <table className="w-full text-left min-w-[800px]">
                <thead className="bg-[#f8fafc] dark:bg-slate-900 border-b dark:border-slate-800">
                  <tr>
                    <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                      Barang
                    </th>
                    <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Kebutuhan
                    </th>
                    <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Stok Pusat
                    </th>
                    <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Stok Minim
                    </th>
                    <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Butuh
                    </th>
                    <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Sisa Hari
                    </th>
                    <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Status
                    </th>
                    <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-right">
                      Opsi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-slate-800">
                  {filteredData.map((p: any) => (
                    <tr
                      key={p.productId}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors group"
                    >
                      <td className="px-10 py-7">
                        <div className="flex flex-col">
                          <span className="font-black text-[#1e293b] dark:text-white uppercase tracking-tighter text-base mb-1">
                            {p.name}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                            {p.size} | {p.unit}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-7 text-center">
                        <div className="flex flex-col items-center gap-2">
                          {kebutuhanSubTab === "gabungan" ? (
                            <span className="text-xl font-black dark:text-white">
                              {p.stockAtLocation.toLocaleString()}
                            </span>
                          ) : (
                            <input
                              type="number"
                              min="0"
                              value={p.stockAtLocation}
                              onChange={(e) =>
                                handleUpdateStock(
                                  p.productId,
                                  kebutuhanSubTab as any,
                                  Math.max(0, parseInt(e.target.value) || 0),
                                )
                              }
                              className="w-16 p-2 bg-[#f1f5f9] dark:bg-slate-800 border dark:border-slate-700 rounded-xl text-center font-black outline-none dark:text-white"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-7 text-center">
                        <span
                          className={`text-xl font-black ${p.pusatQty < p.totalStockNeeded ? "text-[#f59e0b]" : "text-slate-900 dark:text-white"}`}
                        >
                          {p.pusatQty.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-7 text-center">
                        <span className="text-xl font-black text-rose-500 dark:text-rose-400">
                          {p.minStock.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-7 text-center">
                        <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                          {p.totalStockNeeded.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-7 text-center">
                        <div className="flex flex-col items-center">
                          <span
                            className={`text-xl font-black ${p.daysLeftValue < 3 ? "text-rose-600" : p.daysLeftValue < 7 ? "text-amber-500" : "text-slate-900 dark:text-white"}`}
                          >
                            {p.daysLeftValue >= 999
                              ? "∞"
                              : Math.floor(p.daysLeftValue)}
                          </span>
                          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">
                            Hari
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-7 text-center">
                        <span
                          className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase border ${
                            p.supplyStatus === "aman"
                              ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20"
                              : p.supplyStatus === "order"
                                ? "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-500/20"
                                : "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-500/20"
                          }`}
                        >
                          {p.supplyStatus === "order"
                            ? "HARUS ORDER"
                            : p.supplyStatus.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-10 py-7 text-right">
                        <button
                          onClick={() => handleOpenDetail(p)}
                          className="p-2 text-slate-300 dark:text-slate-600 hover:text-indigo-600 dark:hover:text-indigo-400 border dark:border-slate-700 rounded-full transition-all shadow-sm"
                        >
                          <Info size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-900/50 border-t dark:border-slate-800">
                  <tr>
                    <td className="px-10 py-6 font-black text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500">
                      TOTAL PENJUMLAHAN
                    </td>
                    <td className="px-6 py-6 text-center font-black text-slate-900 dark:text-white">
                      {filteredData
                        .reduce((a: any, c: any) => a + c.stockAtLocation, 0)
                        .toLocaleString()}
                    </td>
                    <td className="px-6 py-6 text-center font-black text-slate-900 dark:text-white">
                      {filteredData
                        .reduce((a: any, c: any) => a + c.pusatQty, 0)
                        .toLocaleString()}
                    </td>
                    <td className="px-6 py-6 text-center font-black text-rose-500 dark:text-rose-400">
                      {filteredData
                        .reduce((a: any, c: any) => a + c.minStock, 0)
                        .toLocaleString()}
                    </td>
                    <td className="px-6 py-6 text-center font-black text-indigo-600 dark:text-indigo-400 text-xl">
                      {filteredData
                        .reduce((a: any, c: any) => a + c.totalStockNeeded, 0)
                        .toLocaleString()}
                    </td>
                    <td className="px-6 py-6 text-center font-black text-slate-900 dark:text-white">
                      -
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </motion.div>
        ) : activeTab === "settings" ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-4xl space-y-8"
          >
            <div className="bg-white dark:bg-slate-950 p-10 rounded-[3rem] border border-slate-200 dark:border-slate-800 shadow-sm space-y-10">
              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl">
                    <Zap size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight dark:text-white">
                      Personalisasi
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">
                      Identitas Aplikasi & Node Utama
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-2 tracking-widest">
                      Nama Store / Toko
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-black uppercase outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all dark:text-white"
                    />
                  </div>
                </div>
              </section>

              <div className="h-px bg-slate-100 dark:bg-slate-800"></div>

              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-2xl">
                    <Lock size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight dark:text-white">
                      Otorisasi & Keamanan
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">
                      Atur PIN Akses Panel & Scanner
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-2 tracking-widest">
                      PIN Admin (Akses Penuh)
                    </label>
                    <input
                      type="password"
                      value={accessKey}
                      onChange={(e) => {
                        setAccessKey(e.target.value);
                        localStorage.setItem("sm_access_key", e.target.value);
                      }}
                      placeholder="PIN Admin"
                      className="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-black text-xl outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all dark:text-white"
                    />
                    <p className="mt-2 text-[9px] font-bold text-slate-400 uppercase">Akses tak terbatas ke semua fitur</p>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-2 tracking-widest">
                      PIN Operator (Scanner Saja)
                    </label>
                    <input
                      type="password"
                      value={operatorKey}
                      onChange={(e) => {
                        setOperatorKey(e.target.value);
                        localStorage.setItem("sm_operator_key", e.target.value);
                      }}
                      placeholder="PIN Operator"
                      className="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-black text-xl outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all dark:text-white"
                    />
                    <p className="mt-2 text-[9px] font-bold text-slate-400 uppercase">Terbatas pada Scan & Transaksi saja</p>
                  </div>
                </div>

                {/* Shift PINs Section */}
                <div className="pt-4 space-y-4">
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    PIN Berdasarkan Shift (Otomatis Deteksi Shift)
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {["1", "2", "3"].map((shiftNum) => (
                      <div key={shiftNum}>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-2">Shift {shiftNum}</label>
                        <input
                          type="password"
                          value={shiftPins[shiftNum]}
                          onChange={(e) => {
                            const newPins = { ...shiftPins, [shiftNum]: e.target.value };
                            setShiftPins(newPins);
                            localStorage.setItem("sm_shift_pins", JSON.stringify(newPins));
                          }}
                          placeholder={`PIN Shift ${shiftNum}`}
                          className="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-black text-lg outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all dark:text-white"
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-[9px] font-bold text-amber-500 uppercase">
                    Petugas yang masuk dengan PIN Shift akan otomatis terdeteksi shift-nya saat scan.
                  </p>
                </div>
              </section>

              <div className="h-px bg-slate-100 dark:bg-slate-800"></div>

              <section className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl">
                    <Globe size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight dark:text-white">
                      Infrastruktur Cloud
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">
                      Sinkronisasi Database Google Sheets
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    URL Web App Google Apps Script
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cloudUrl}
                      onChange={(e) => setCloudUrl(e.target.value)}
                      placeholder="https://script.google.com/macros/s/..."
                      className="flex-1 p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-bold text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all dark:text-white"
                    />
                    <button
                      onClick={saveSettings}
                      className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs shadow-xl shadow-indigo-600/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2"
                    >
                      <Save size={18} /> Simpan
                    </button>
                  </div>
                </div>
                <div className="p-6 bg-slate-900 dark:bg-black rounded-[2rem] space-y-4">
                  <div className="flex items-center justify-between text-white">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60">
                      Kode Sumber: Apps Script (Backend)
                    </span>
                    <button
                      onClick={copyScriptCode}
                      className="flex items-center gap-2 text-[10px] font-black uppercase bg-white/10 px-4 py-2 rounded-xl hover:bg-white/20 transition-all"
                    >
                      <Copy size={14} /> Salin Kode
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={CloudService.getGoogleScriptCode()}
                    className="w-full h-48 bg-transparent text-indigo-400 font-mono text-xs border border-white/5 p-4 rounded-xl outline-none resize-none scrollbar-hide opacity-80"
                  />
                  <div className="flex items-center gap-2 text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                    <Info size={12} /> Tempelkan kode ini di Google Apps Script
                    dan deploy sebagai Web App (Akses: Anyone)
                  </div>
                </div>
              </section>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-8"
          >
            {/* Control Bar for master-produk and stok-gudang */}
            {(activeTab === "master-produk" || activeTab === "stok-gudang") && (
              <div className="bg-white dark:bg-slate-950 p-6 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1.5 rounded-3xl w-full md:w-auto overflow-x-auto no-scrollbar">
                  {activeTab === "master-produk" ? (
                    <>
                      <button
                        onClick={() => setMasterSubTab("data")}
                        className={`flex-shrink-0 flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${masterSubTab === "data" ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-xl" : "text-slate-400 dark:text-slate-500"}`}
                      >
                        <Database size={16} /> Tabel Data
                      </button>
                      <button
                        onClick={() => setMasterSubTab("qr")}
                        className={`flex-shrink-0 flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${masterSubTab === "qr" ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-xl" : "text-slate-400 dark:text-slate-500"}`}
                      >
                        <BarcodeIcon size={16} /> Katalog QR
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setWarehouseLocationFilter("utama")}
                        className={`flex-shrink-0 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${warehouseLocationFilter === "utama" ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400"}`}
                      >
                        Gudang Utama
                      </button>
                      <button
                        onClick={() => setWarehouseLocationFilter("singles")}
                        className={`flex-shrink-0 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${warehouseLocationFilter === "singles" ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400"}`}
                      >
                        Node Singles
                      </button>
                      <button
                        onClick={() => setWarehouseLocationFilter("nugget")}
                        className={`flex-shrink-0 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${warehouseLocationFilter === "nugget" ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400"}`}
                      >
                        Node Nugget
                      </button>
                      <button
                        onClick={() => setWarehouseLocationFilter("repair")}
                        className={`flex-shrink-0 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${warehouseLocationFilter === "repair" ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400"}`}
                      >
                        Perbaikan
                      </button>
                      <button
                        onClick={() => setWarehouseLocationFilter("lain")}
                        className={`flex-shrink-0 px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase transition-all ${warehouseLocationFilter === "lain" ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-lg" : "text-slate-400"}`}
                      >
                        Pemusnahan
                      </button>
                    </>
                  )}
                </div>
                {activeTab === "stok-gudang" && (
                  <div className="flex items-center gap-3 bg-indigo-50 dark:bg-indigo-500/5 px-6 py-3 rounded-2xl border border-indigo-100 dark:border-indigo-500/10">
                    <Warehouse size={16} className="text-indigo-600" />
                    <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                      {warehouseLocationFilter === "lain"
                        ? "Unit Pemusnahan"
                        : `Lokasi: ${warehouseLocationFilter.toUpperCase()}`}
                    </span>
                  </div>
                )}
              </div>
            )}

            {activeTab === "master-produk" && masterSubTab === "qr" ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="bg-white dark:bg-slate-950 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm"
              >
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10 pb-10 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-2xl font-black uppercase tracking-tight dark:text-white flex items-center gap-3">
                      Generator QR Code
                      {masterProducts.filter((p) => !p.barcode).length > 0 && (
                        <span className="bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] px-3 py-1 rounded-full font-black border border-rose-200 dark:border-rose-500/20 animate-pulse">
                          {masterProducts.filter((p) => !p.barcode).length}{" "}
                          KOSONG
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest mt-1">
                      Cetak label QR Code untuk inventaris fisik
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <button
                      onClick={() =>
                        handleBatchPrintQR(
                          masterProducts.filter(
                            (p) =>
                              p.name
                                .toLowerCase()
                                .includes(searchQuery.toLowerCase()) ||
                              p.productId
                                .toLowerCase()
                                .includes(searchQuery.toLowerCase()),
                          ),
                        )
                      }
                      className="flex-1 md:flex-none px-6 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-black uppercase text-xs shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Download size={18} /> Ekspor PDF
                    </button>
                    {masterProducts.filter((p) => !p.barcode).length > 0 && (
                      <button
                        onClick={handleAutoGenerateBarcodes}
                        className="flex-1 md:flex-none px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs shadow-xl shadow-indigo-600/20 hover:bg-indigo-500 transition-all flex items-center justify-center gap-2 group"
                      >
                        <Sparkles
                          size={18}
                          className="group-hover:rotate-12 transition-transform"
                        />
                        Generate Baru
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {masterProducts
                    .filter(
                      (p) =>
                        p.name
                          .toLowerCase()
                          .includes(searchQuery.toLowerCase()) ||
                        p.productId
                          .toLowerCase()
                          .includes(searchQuery.toLowerCase()),
                    )
                    .map((product) => (
                      <div
                        key={product.productId}
                        className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 flex flex-col items-center text-center group hover:border-indigo-500/30 transition-all"
                      >
                        <div className="mb-4">
                          <p className="text-sm font-black uppercase tracking-tight dark:text-white mb-1">
                            {product.name}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {product.productId}
                          </p>
                        </div>

                        <div className="bg-white dark:bg-white p-5 rounded-3xl shadow-md mb-6 w-full flex flex-col items-center justify-center border-4 border-slate-50 dark:border-slate-800 transition-transform group-hover:scale-105 duration-300">
                          {product.barcode ? (
                            <div className="p-1">
                              <QRCodeCanvas
                                value={product.barcode || `${product.name} - ${product.size}`}
                                size={110}
                                level="H"
                                includeMargin={false}
                              />
                              <div className="mt-2 text-[8px] font-black text-slate-400 text-center tracking-[0.2em] uppercase">
                                {product.size || ""}
                              </div>
                            </div>
                          ) : (
                            <div className="h-[130px] flex flex-col items-center justify-center gap-3">
                              <div className="flex flex-col items-center justify-center text-slate-200 dark:text-slate-400 italic text-[10px] font-bold uppercase">
                                <BarcodeIcon
                                  size={32}
                                  className="mb-2 opacity-20"
                                />
                                BELUM ADA KODE
                              </div>
                              <button
                                onClick={() => {
                                  setInventory((prev) =>
                                    prev.map((item) =>
                                      item.productId === product.productId
                                        ? {
                                            ...item,
                                            barcode: product.barcode || `${item.name} - ${item.size}`,
                                            lastUpdated: new Date().toISOString(),
                                          }
                                        : item,
                                    ),
                                  );
                                  setSuccessNotification(
                                    `QR Code dibuat untuk ${product.name}`,
                                  );
                                }}
                                className="px-4 py-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl font-black uppercase text-[8px] hover:bg-indigo-600 hover:text-white transition-all border border-indigo-100 dark:border-indigo-500/20"
                              >
                                Buat Sekarang
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2 w-full">
                          <button
                            onClick={() =>
                              product.barcode &&
                              handlePrintQRCode(
                                product.barcode,
                                product.name,
                                product.size,
                              )
                            }
                            className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-[9px] font-black uppercase shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition-all"
                          >
                            Cetak QR
                          </button>
                          <button
                            onClick={() => handleOpenDetail(product)}
                            className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-[9px] font-black uppercase hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
                          >
                            Detail
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </motion.div>
            ) : (
              <div className="bg-white dark:bg-slate-950 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden overflow-x-auto scrollbar-hide">
                <table className="w-full text-left min-w-[900px]">
                  <thead className="bg-[#f8fafc] dark:bg-slate-900 border-b dark:border-slate-800">
                    <tr>
                      <th className="px-8 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                        {activeTab === "transaksi"
                          ? "Audit Waktu"
                          : "Nama Barang"}
                      </th>
                      {activeTab === "transaksi" ? (
                        <>
                          <th className="px-8 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                            Barang & Size
                          </th>
                          <th className="px-8 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                            Tipe & Shift
                          </th>
                          <th className="px-8 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                            Jumlah
                          </th>
                          <th className="px-8 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                            Alur
                          </th>
                          <th className="px-8 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                            PIC & Keterangan
                          </th>
                        </>
                      ) : (
                        <>
                          <th className="px-6 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                            Size
                          </th>
                          <th className="px-6 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                            Satuan
                          </th>
                          <th className="px-6 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                            Status
                          </th>
                          {activeTab !== "master-produk" && (
                            <th className="px-6 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center border-x border-slate-100/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/50">
                              Stok
                            </th>
                          )}
                          <th className="px-8 py-6 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                            Kelayakan
                          </th>
                        </>
                      )}
                      {activeTab !== "transaksi" && (
                        <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest text-right">
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                    {(() => {
                      let lastDate = "";
                      return filteredData.map((item: any) => {
                        const dateObj =
                          activeTab === "transaksi"
                            ? new Date(item.timestamp)
                            : null;

                        const dateStr = dateObj
                          ? dateObj.toLocaleDateString("id-ID", {
                              weekday: "long",
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })
                          : "";

                        const showHeader =
                          activeTab === "transaksi" && dateStr !== lastDate;
                        if (showHeader) lastDate = dateStr;

                        return (
                          <React.Fragment key={item.id}>
                            {showHeader && (
                              <tr className="bg-slate-50/80 dark:bg-slate-900/80 border-y border-slate-100 dark:border-slate-800">
                                <td
                                  colSpan={10}
                                  className="px-8 py-4 text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] bg-indigo-50/30 dark:bg-indigo-500/5"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 rounded-lg">
                                      <Calendar
                                        size={14}
                                        className="text-indigo-600 dark:text-indigo-400"
                                      />
                                    </div>
                                    {dateStr}
                                  </div>
                                </td>
                              </tr>
                            )}
                            <tr
                              key={item.id}
                              className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-all group"
                            >
                              <td className="px-8 py-6">
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-widest mb-1">
                                    {activeTab === "transaksi"
                                      ? "JAM OPERASIONAL"
                                      : item.name || item.productName}
                                  </span>
                                  <span className="font-bold text-[#1e293b] dark:text-white uppercase tracking-tighter text-base leading-none font-mono">
                                    {activeTab === "transaksi"
                                      ? new Date(
                                          item.timestamp,
                                        ).toLocaleTimeString("id-ID", {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                          second: "2-digit",
                                        })
                                      : ""}
                                  </span>
                                </div>
                              </td>
                              {activeTab === "transaksi" ? (
                                <>
                                  <td className="px-8 py-6">
                                    <div className="flex flex-col">
                                      <span className="font-bold text-[#1e293b] dark:text-white uppercase tracking-tighter text-sm leading-none mb-1">
                                        {item.productName}
                                      </span>
                                      <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                        {item.size}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-8 py-6 text-center">
                                    <div className="flex flex-col items-center">
                                      <span
                                        className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase border tracking-tighter mb-1 ${
                                          item.type === "IN"
                                            ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20"
                                            : item.type === "OUT"
                                              ? "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-500/20"
                                              : "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20"
                                        }`}
                                      >
                                        {item.type}
                                      </span>
                                      <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase">
                                        SHIFT {item.shift || "-"}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-8 py-6 text-center">
                                    <div className="flex flex-col items-center">
                                      <span className="text-xl font-black text-[#1e293b] dark:text-white tracking-tighter font-mono">
                                        {item.amount.toLocaleString()}
                                      </span>
                                      <span className="text-[9px] font-bold text-slate-400 uppercase">
                                        {item.unit || "PCS"}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-8 py-6 text-center">
                                    <div className="flex items-center justify-center gap-2">
                                      <span className="text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                                        {item.sourceLocation.replace("-", " ")}
                                      </span>
                                      <ArrowRightLeft
                                        size={12}
                                        className="text-slate-300"
                                      />
                                      <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-md">
                                        {item.targetLocation?.replace(
                                          "-",
                                          " ",
                                        ) || "-"}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-8 py-6">
                                    <div className="flex flex-col">
                                      <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-widest mb-1">
                                        {item.pic || "PIC -"}
                                      </span>
                                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">
                                        {item.note || "-"}
                                      </span>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td className="px-6 py-6 text-center text-sm font-black uppercase text-slate-600 dark:text-slate-400">
                                    {item.size}
                                  </td>
                                  <td className="px-6 py-6 text-center text-sm font-black uppercase text-slate-600 dark:text-slate-400">
                                    {item.unit}
                                  </td>
                                  <td className="px-6 py-6 text-center">
                                    <span
                                      className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase border tracking-tighter ${item.status === "reusable" ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20" : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-700"}`}
                                    >
                                      {item.status === "reusable"
                                        ? "Berulang"
                                        : "Sekali Pakai"}
                                    </span>
                                  </td>
                                  {activeTab !== "master-produk" && (
                                    <td className="px-8 py-6 text-center">
                                      <div className="flex flex-col items-center">
                                        <span className="text-2xl font-black text-[#1e293b] dark:text-white tracking-tighter font-mono">
                                          {item.quantity.toLocaleString()}
                                        </span>
                                      </div>
                                    </td>
                                  )}
                                  <td className="px-8 py-6 text-center">
                                    {activeTab === "pemusnahan" ||
                                    item.location === "lain" ? (
                                      <span className="px-4 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-500/20 text-[10px] font-black uppercase tracking-widest">
                                        TIDAK LAYAK
                                      </span>
                                    ) : activeTab === "repair" ||
                                      item.location === "repair" ? (
                                      <span className="px-4 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-500/20 text-[10px] font-black uppercase tracking-widest">
                                        REPAIR
                                      </span>
                                    ) : (
                                      <span className="px-4 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20 text-[10px] font-black uppercase tracking-widest">
                                        LAYAK
                                      </span>
                                    )}
                                  </td>
                                </>
                              )}
                              {activeTab !== "transaksi" && (
                                <td className="px-8 py-6 text-right">
                                  <div className="flex justify-end items-center gap-2">
                                    {activeTab === "master-produk" ? (
                                      <>
                                        <button
                                          onClick={() => handleOpenDetail(item)}
                                          className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors border border-indigo-100/50 dark:border-indigo-500/20"
                                          title="Detail"
                                        >
                                          <Eye size={14} />
                                        </button>
                                        <button
                                          onClick={() => {
                                            setEditingProduct({ ...item });
                                            setIsEditProductModalOpen(true);
                                          }}
                                          className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors border border-indigo-100/50 dark:border-indigo-500/20"
                                          title="Edit"
                                        >
                                          <Edit2 size={14} />
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleDeleteProduct(item.productId)
                                          }
                                          className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors border border-rose-100/50 dark:border-rose-500/20"
                                          title="Hapus"
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </>
                                    ) : activeTab === "pemusnahan" ? (
                                      <>
                                        <button
                                          onClick={() =>
                                            handleRestorePemusnahan(item)
                                          }
                                          className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors border border-blue-100/50 dark:border-blue-500/20"
                                          title="Pulihkan"
                                        >
                                          <RotateCcw size={14} />
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleExecutePemusnahan(item)
                                          }
                                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors border border-red-100/50 dark:border-red-500/20"
                                          title="Musnahkan"
                                        >
                                          <Flame size={14} />
                                        </button>
                                        <button
                                          onClick={() => handleOpenDetail(item)}
                                          className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
                                          title="Detail"
                                        >
                                          <Eye size={14} />
                                        </button>
                                      </>
                                    ) : activeTab === "repair" ? (
                                      <>
                                        <button
                                          onClick={() =>
                                            handleFinishRepair(item)
                                          }
                                          className="p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg transition-colors border border-emerald-100/50 dark:border-emerald-500/20"
                                          title="Selesai"
                                        >
                                          <CheckSquare size={14} />
                                        </button>
                                        <button
                                          onClick={() => handleOpenDetail(item)}
                                          className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors border border-indigo-100/50 dark:border-indigo-500/20"
                                          title="Detail"
                                        >
                                          <Eye size={14} />
                                        </button>
                                      </>
                                    ) : activeTab.includes("gudang") ||
                                      activeTab.includes("gedung") ? (
                                      <>
                                        <button
                                          onClick={() =>
                                            openQuickInput(item.productId)
                                          }
                                          className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors border border-indigo-100/50 dark:border-indigo-500/20"
                                          title="Input Transaksi"
                                        >
                                          <History size={14} />
                                        </button>
                                        {item.location !== "lain" && (
                                          <button
                                            onClick={() =>
                                              handleMarkUnfit(item)
                                            }
                                            className="p-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded-lg transition-colors border border-amber-100/50 dark:border-amber-500/20"
                                            title="Tandai Tidak Layak"
                                          >
                                            <ThumbsDown size={14} />
                                          </button>
                                        )}
                                        <button
                                          onClick={() => handleOpenDetail(item)}
                                          className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
                                          title="Detail"
                                        >
                                          <Eye size={14} />
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        onClick={() => handleOpenDetail(item)}
                                        className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors border border-indigo-100/50 dark:border-indigo-500/20"
                                        title="Detail"
                                      >
                                        <Eye size={14} />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              )}
                            </tr>
                          </React.Fragment>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}
      </main>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-8 right-8 flex flex-col gap-4 z-[100]">
        <button
          onClick={() => setIsTransactionModalOpen(true)}
          className="w-16 h-16 bg-[#1e293b] text-white rounded-2xl shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all group"
          title="Tambah Transaksi"
        >
          <PlusSquare
            size={28}
            className="group-hover:rotate-90 transition-all duration-300"
          />
        </button>
      </div>

      {/* MODAL LAINNYA TETAP SAMA */}
      {isImportModalOpen && importPreview && (
        <div className="fixed inset-0 z-[250] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 md:p-6">
          <div className="bg-white dark:bg-slate-950 w-full max-w-5xl rounded-[2rem] md:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border dark:border-slate-800">
            <div className="p-6 md:p-8 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h2 className="text-lg md:text-2xl font-black uppercase tracking-tighter dark:text-white">
                Konfirmasi Pintar: Impor Data ({importPreview.length} item)
              </h2>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="p-2 hover:bg-white dark:hover:bg-slate-800 rounded-xl shadow-sm dark:text-white"
              >
                <X size={20} className="md:w-6 md:h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 md:p-4 scrollbar-hide">
              <table className="w-full text-left min-w-[800px]">
                <thead className="sticky top-0 bg-white dark:bg-slate-950 border-b dark:border-slate-800 shadow-sm z-10">
                  <tr>
                    <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                      Nama Barang
                    </th>
                    <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Size
                    </th>
                    <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Satuan
                    </th>
                    <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Status
                    </th>
                    <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Jumlah
                    </th>
                    <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 text-center">
                      Kelayakan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {importPreview.map((item, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold uppercase dark:text-white">
                            {item.name}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-sm font-black text-center uppercase text-slate-600 dark:text-slate-400">
                        {item.size}
                      </td>
                      <td className="p-4 text-sm font-black text-center uppercase text-slate-600 dark:text-slate-400">
                        {item.unit}
                      </td>
                      {activeTab === "pemusnahan" && (
                        <>
                          <td className="p-4 text-[11px] font-bold text-center uppercase text-slate-500 dark:text-slate-400">
                            {item.tanggalPengajuan
                              ? new Date(
                                  item.tanggalPengajuan,
                                ).toLocaleDateString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "-"}
                          </td>
                          <td className="p-4 text-[11px] font-black text-center uppercase text-red-500 dark:text-red-400">
                            {item.proyeksiPemusnahan
                              ? new Date(
                                  item.proyeksiPemusnahan,
                                ).toLocaleDateString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "-"}
                          </td>
                        </>
                      )}
                      <td className="p-4 text-center">
                        <span
                          className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase border ${item.status === "reusable" ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20" : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-700"}`}
                        >
                          {item.status === "reusable"
                            ? "Berulang"
                            : "Sekali Pakai"}
                        </span>
                      </td>
                      <td className="p-4 text-sm font-black text-center text-slate-900 dark:text-white">
                        {item.quantity.toLocaleString()}
                      </td>
                      <td className="p-4 text-center">
                        <span className="px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20 text-[9px] font-black uppercase">
                          LAYAK
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-10 border-t dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col md:flex-row gap-4 items-center">
              <div className="flex-1 w-full">
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-2">
                  Lokasi Target Impor:
                </p>
                <div className="p-3 bg-indigo-600 text-white rounded-2xl inline-flex items-center gap-3">
                  <Server size={18} />
                  <span className="font-black uppercase tracking-tighter">
                    {activeTab.replace("-", " ").toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="flex gap-4 items-end w-full md:w-auto">
                <button
                  onClick={() => setIsImportModalOpen(false)}
                  className="flex-1 md:flex-none px-10 py-4 border-2 dark:border-slate-700 rounded-2xl font-black uppercase text-xs hover:bg-white dark:hover:bg-slate-800 dark:text-white transition-all"
                >
                  Batalkan
                </button>
                <button
                  onClick={confirmImport}
                  className="flex-1 md:flex-none px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs shadow-xl shadow-indigo-600/20 hover:bg-indigo-500 transition-all"
                >
                  Konfirmasi Impor Pintar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isDetailModalOpen && selectedItem && (
        <div className="fixed inset-0 z-[300] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-950 w-full max-w-2xl rounded-[2rem] md:rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 dark:border-slate-800 mx-4">
            <div className="p-6 md:p-10 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-4">
                <div className="p-3 md:p-4 bg-indigo-600 text-white rounded-2xl md:rounded-3xl shadow-xl shadow-indigo-600/20">
                  <Package size={28} className="md:w-8 md:h-8" />
                </div>
                <div>
                  <h2 className="text-xl md:text-3xl font-black uppercase tracking-tighter leading-none dark:text-white">
                    {selectedItem.name}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 md:p-3 hover:bg-white dark:hover:bg-slate-800 border dark:border-slate-700 rounded-xl md:rounded-2xl shadow-sm transition-all dark:text-white"
              >
                <X size={20} className="md:w-6 md:h-6" />
              </button>
            </div>

            <div className="p-6 md:p-10 grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8 bg-white dark:bg-slate-950">
              <div className="space-y-6">
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Ukuran Barang
                  </p>
                  <p className="text-xl font-black uppercase dark:text-white">
                    {selectedItem.size || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Satuan Dasar
                  </p>
                  <p className="text-xl font-black uppercase dark:text-white">
                    {selectedItem.unit || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Status Pemakaian
                  </p>
                  <span
                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase border inline-block mt-1 ${selectedItem.status === "reusable" ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20" : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-700"}`}
                  >
                    {selectedItem.status === "reusable"
                      ? "Berulang Kali"
                      : "Sekali Pakai"}
                  </span>
                </div>
              </div>
              <div className="space-y-6">
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    Status Kelayakan Global
                  </p>
                  <div className="flex flex-col gap-2 mt-2">
                    <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl border border-emerald-100 dark:border-emerald-500/20">
                      <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase">
                        UNIT LAYAK
                      </span>
                      <span className="font-black text-emerald-700 dark:text-emerald-300">
                        {inventory
                          .filter(
                            (i) =>
                              i.productId === selectedItem.productId &&
                              i.location !== "lain",
                          )
                          .reduce((a, c) => a + c.quantity, 0)
                          .toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-rose-50 dark:bg-rose-500/10 rounded-2xl border border-rose-100 dark:border-rose-500/20">
                      <span className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase">
                        UNIT TIDAK LAYAK
                      </span>
                      <span className="font-black text-rose-700 dark:text-rose-300">
                        {inventory
                          .filter(
                            (i) =>
                              i.productId === selectedItem.productId &&
                              i.location === "lain",
                          )
                          .reduce((a, c) => a + c.quantity, 0)
                          .toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedItem.barcode && (
                  <div className="p-4 bg-white dark:bg-white rounded-2xl border border-slate-200 flex flex-col items-center justify-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                      QR Code Barang
                    </p>
                    <div className="bg-white p-2 rounded-lg">
                      <QRCodeCanvas
                        value={`${selectedItem.name} - ${selectedItem.size}`}
                        size={120}
                        level="H"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 md:p-10 border-t dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2 dark:text-slate-300">
                <ClipboardList size={14} /> Distribusi Stok Terkini
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {["utama", "singles", "nugget", "repair", "lain"].map((loc) => {
                  const qty =
                    inventory.find(
                      (i) =>
                        i.productId === selectedItem.productId &&
                        i.location === loc,
                    )?.quantity || 0;
                  return (
                    <div
                      key={loc}
                      className="bg-white dark:bg-slate-900 p-3 md:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center"
                    >
                      <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-tighter mb-1">
                        {loc === "lain" ? "MUSAH" : loc.toUpperCase()}
                      </p>
                      <p className="text-base md:text-lg font-black dark:text-white">
                        {qty.toLocaleString()}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-6 md:p-10 bg-white dark:bg-slate-950 border-t dark:border-slate-800 flex flex-col sm:flex-row gap-4">
              {selectedItem.barcode && (
                <button
                  onClick={() =>
                    handlePrintQRCode(
                      selectedItem.barcode,
                      selectedItem.name,
                      selectedItem.size,
                    )
                  }
                  className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase text-xs shadow-xl shadow-emerald-600/20 flex items-center justify-center gap-2"
                >
                  <Printer size={16} /> Cetak QR Code
                </button>
              )}
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  setEditingProduct(selectedItem);
                  setIsEditProductModalOpen(true);
                }}
                className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs shadow-xl shadow-indigo-600/20"
              >
                Edit Produk
              </button>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="flex-1 py-4 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl font-black uppercase text-xs"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {isTransactionModalOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-950 w-full max-w-lg rounded-[2rem] md:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border dark:border-slate-800 mx-4">
            <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-4">
                <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter dark:text-white">
                  Input Transaksi
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsTransactionModalOpen(false);
                    setScannerMode("transaction");
                    setIsScannerOpen(true);
                  }}
                  className="p-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                  title="Scan QR Code"
                >
                  <Zap size={18} />
                </button>
              </div>
              <button
                onClick={() => setIsTransactionModalOpen(false)}
                className="p-2.5 hover:bg-white dark:hover:bg-slate-800 rounded-xl shadow-sm dark:text-white"
              >
                <X size={24} />
              </button>
            </div>
            <form
              onSubmit={handleProcessTransaction}
              className="p-6 md:p-8 space-y-6"
            >
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Tipe Log
                </label>
                <select
                  required
                  value={transactionData.type}
                  onChange={(e) =>
                    setTransactionData({
                      ...transactionData,
                      type: e.target.value,
                    })
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none text-sm dark:text-white"
                >
                  {filteredTransactionTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Nama Barang
                </label>
                <input
                  list="product-names"
                  required
                  placeholder="Ketik atau pilih nama barang..."
                  value={transactionData.productSearchName}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setTransactionData((prev) => ({
                      ...prev,
                      productSearchName: newName,
                      productSize: "", // Reset size when name changes
                      productId: "", // Reset productId until name and size match
                    }));
                  }}
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none text-sm dark:text-white"
                />
                <datalist id="product-names">
                  {uniqueProductNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Size
                </label>
                <select
                  required
                  value={transactionData.productSize}
                  onChange={(e) => {
                    const newSize = e.target.value;
                    // Find the productId for this Name + Size combination
                    const match = masterProducts.find(
                      (p) =>
                        p.name === transactionData.productSearchName &&
                        p.size === newSize,
                    );
                    setTransactionData((prev) => ({
                      ...prev,
                      productSize: newSize,
                      productId: match ? match.productId : "",
                    }));
                  }}
                  disabled={
                    !transactionData.productSearchName ||
                    availableSizesForSearch.length === 0
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none text-sm dark:text-white disabled:opacity-50"
                >
                  <option value="">Pilih Size...</option>
                  {availableSizesForSearch.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                    Jumlah
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="0"
                    value={transactionData.amount}
                    onChange={(e) => {
                      const val = e.target.value;
                      // Only allow numbers, and don't allow leading zeros unless it's just '0' (but user said not starting with 0)
                      if (val === "" || /^[1-9][0-9]*$/.test(val)) {
                        setTransactionData({
                          ...transactionData,
                          amount: val as any,
                        });
                      }
                    }}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-black text-xl outline-none dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                    Shift
                  </label>
                  <select
                    value={transactionData.shift}
                    onChange={(e) =>
                      setTransactionData({
                        ...transactionData,
                        shift: e.target.value,
                      })
                    }
                    className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none text-sm dark:text-white"
                  >
                    <option value="1">Shift 1</option>
                    <option value="2">Shift 2</option>
                    <option value="3">Shift 3</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  PIC (Nama Penanggung Jawab)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Masukkan nama PIC..."
                  value={transactionData.pic}
                  onChange={(e) =>
                    setTransactionData({
                      ...transactionData,
                      pic: e.target.value,
                    })
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none text-sm dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Keterangan
                </label>
                <textarea
                  value={transactionData.note}
                  onChange={(e) =>
                    setTransactionData({
                      ...transactionData,
                      note: e.target.value,
                    })
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none text-sm dark:text-white h-24 resize-none"
                  placeholder="Tulis catatan tambahan di sini..."
                />
              </div>
              {transactionData.type === "KE_PEMUSNAHAN" && (
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3 text-red-500">
                    Proyeksi Tanggal Pemusnahan
                  </label>
                  <input
                    type="date"
                    required
                    value={transactionData.proyeksiPemusnahan}
                    onChange={(e) =>
                      setTransactionData({
                        ...transactionData,
                        proyeksiPemusnahan: e.target.value,
                      })
                    }
                    className="w-full p-4 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-2xl font-black outline-none dark:text-white"
                  />
                </div>
              )}
              <button
                type="submit"
                className="w-full py-5 bg-[#1e293b] dark:bg-indigo-600 text-white font-black uppercase tracking-widest text-sm rounded-2xl shadow-xl hover:bg-slate-800 dark:hover:bg-indigo-500 transition-all flex items-center justify-center gap-3"
              >
                Konfirmasi Input
              </button>
            </form>
          </div>
        </div>
      )}

      {isAddProductModalOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-950 w-full max-w-lg rounded-[2rem] md:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border dark:border-slate-800 mx-4">
            <div className="p-6 md:p-8 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter dark:text-white">
                Registrasi Barang
              </h2>
              <button
                onClick={() => setIsAddProductModalOpen(false)}
                className="p-2.5 hover:bg-white dark:hover:bg-slate-800 rounded-xl shadow-sm dark:text-white"
              >
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleAddProduct} className="p-6 md:p-8 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Nama Lengkap Barang
                </label>
                <input
                  type="text"
                  required
                  value={newProductData.name}
                  onChange={(e) =>
                    setNewProductData({
                      ...newProductData,
                      name: e.target.value,
                    })
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none focus:ring-4 focus:ring-indigo-500/10 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                    Satuan
                  </label>
                  <input
                    type="text"
                    required
                    value={newProductData.unit}
                    onChange={(e) =>
                      setNewProductData({
                        ...newProductData,
                        unit: e.target.value,
                      })
                    }
                    className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                    placeholder="pcs/ctn"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                    Ukuran
                  </label>
                  <input
                    type="text"
                    required
                    value={newProductData.size}
                    onChange={(e) =>
                      setNewProductData({
                        ...newProductData,
                        size: e.target.value,
                      })
                    }
                    className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Status Pemakaian
                </label>
                <select
                  value={newProductData.status}
                  onChange={(e) =>
                    setNewProductData({
                      ...newProductData,
                      status: e.target.value as any,
                    })
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                >
                  <option value="reusable">Berulang (Reusable)</option>
                  <option value="disposable">Sekali Pakai (Disposable)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Barcode Barang (Opsional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newProductData.barcode}
                    onChange={(e) =>
                      setNewProductData({
                        ...newProductData,
                        barcode: e.target.value,
                      })
                    }
                    className="flex-1 p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                    placeholder="Scan atau ketik barcode..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setScannerMode("add");
                      setIsScannerOpen(true);
                    }}
                    className="px-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl hover:opacity-90 transition-all shadow-lg active:scale-95 flex items-center justify-center"
                  >
                    <Zap size={20} />
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-5 bg-indigo-600 text-white font-black uppercase tracking-widest text-sm rounded-2xl shadow-xl hover:bg-indigo-500 transition-all"
              >
                Daftarkan Master
              </button>
            </form>
          </div>
        </div>
      )}

      {isEditProductModalOpen && editingProduct && (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-950 w-full max-w-lg rounded-[2rem] md:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border dark:border-slate-800 mx-4">
            <div className="p-6 md:p-8 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter dark:text-white">
                Edit Master Produk
              </h2>
              <button
                onClick={() => setIsEditProductModalOpen(false)}
                className="p-2.5 hover:bg-white dark:hover:bg-slate-800 rounded-xl shadow-sm dark:text-white"
              >
                <X size={24} />
              </button>
            </div>
            <form
              onSubmit={handleUpdateProduct}
              className="p-6 md:p-8 space-y-6"
            >
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Nama Barang
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      name: e.target.value,
                    })
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none focus:ring-4 focus:ring-indigo-500/10 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                    Satuan
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.unit}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        unit: e.target.value,
                      })
                    }
                    className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                    Ukuran
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.size}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        size: e.target.value,
                      })
                    }
                    className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Protokol Pemakaian
                </label>
                <select
                  value={editingProduct.status}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      status: e.target.value as any,
                    })
                  }
                  className="w-full p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                >
                  <option value="reusable">Berulang (Reusable)</option>
                  <option value="disposable">Sekali Pakai (Disposable)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-3">
                  Barcode Barang (Opsional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingProduct.barcode || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        barcode: e.target.value,
                      })
                    }
                    className="flex-1 p-4 bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 rounded-2xl font-bold uppercase outline-none dark:text-white"
                    placeholder="Scan atau ketik barcode..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setScannerMode("edit");
                      setIsScannerOpen(true);
                    }}
                    className="px-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl hover:opacity-90 transition-all shadow-lg active:scale-95 flex items-center justify-center"
                  >
                    <Zap size={20} />
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-5 bg-indigo-600 text-white font-black uppercase tracking-widest text-sm rounded-2xl shadow-xl hover:bg-indigo-500 transition-all"
              >
                Update Data
              </button>
            </form>
          </div>
        </div>
      )}

      <AnimatePresence>
        {isScannerOpen && (
          <BarcodeScanner
            onScanSuccess={handleScanSuccess}
            onClose={() => setIsScannerOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const NavItem: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  collapsed?: boolean;
}> = ({ active, icon, label, onClick, collapsed }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 ${
      active
        ? "bg-slate-900 dark:bg-indigo-600 text-white shadow-xl scale-[1.02]"
        : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
    } ${collapsed ? "justify-center px-0" : ""}`}
    title={collapsed ? label : undefined}
  >
    <div className={`shrink-0 transition-transform duration-300 ${active ? "scale-110" : "group-hover:scale-110"}`}>
      {icon}
    </div>
    {!collapsed && <span className="leading-none mt-0.5">{label}</span>}
  </button>
);

const ConfirmDialog: React.FC<{
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  type?: "danger" | "warning" | "info";
}> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  type = "info",
}) => {
  if (!isOpen) return null;

  const typeConfig = {
    danger: {
      icon: <AlertOctagon className="text-red-500" size={24} />,
      btnClass: "bg-red-600 hover:bg-red-700 text-white",
      borderColor: "border-red-500/20",
      bgColor:
        "bg-red-50 text-red-900 dark:bg-red-950/20 dark:text-red-200",
    },
    warning: {
      icon: <AlertTriangle className="text-amber-500" size={24} />,
      btnClass: "bg-amber-600 hover:bg-amber-700 text-white",
      borderColor: "border-amber-500/20",
      bgColor:
        "bg-amber-50 text-amber-900 dark:bg-amber-950/20 dark:text-amber-200",
    },
    info: {
      icon: <Info className="text-blue-500" size={24} />,
      btnClass: "bg-blue-600 hover:bg-blue-700 text-white",
      borderColor: "border-blue-500/20",
      bgColor:
        "bg-blue-50 text-blue-900 dark:bg-blue-950/20 dark:text-blue-200",
    },
  }[type];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 dark:border-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`p-8 ${typeConfig.bgColor} border-b ${typeConfig.borderColor} flex items-center gap-5`}
          >
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm">
              {typeConfig.icon}
            </div>
            <h3 className="text-2xl font-black tracking-tight">{title}</h3>
          </div>
          <div className="p-8">
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
              {message}
            </p>
          </div>
          <div className="p-8 bg-slate-50 dark:bg-slate-900/50 flex gap-4 justify-end border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={onCancel}
              className="px-6 py-3 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition-all active:scale-95"
            >
              {cancelText}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onCancel();
              }}
              className={`px-8 py-3 rounded-2xl font-black shadow-xl transition-all active:scale-95 uppercase text-xs tracking-widest ${typeConfig.btnClass}`}
            >
              {confirmText}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

const SummaryCard: React.FC<{
  title: string;
  value: string;
  color: string;
  icon: React.ReactNode;
}> = ({ title, value, color, icon }) => {
  const isIndigo = color.includes("indigo");
  const isBlue = color.includes("blue");
  const isRose = color.includes("rose");
  const isEmerald = color.includes("emerald");

  return (
    <div
      className={`p-6 md:p-10 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col gap-6 ${color} dark:bg-slate-950 dark:text-white transition-all hover:shadow-xl hover:scale-[1.02] group relative overflow-hidden`}
    >
      <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
        {React.cloneElement(icon as React.ReactElement<any>, { size: 120 })}
      </div>
      
      <div
        className={`w-14 h-14 rounded-2xl flex items-center justify-center ${color.split(" ")[0]} dark:bg-opacity-20 ${
          isIndigo
            ? "dark:text-indigo-400"
            : isBlue
              ? "dark:text-blue-400"
              : isRose
                ? "dark:text-rose-400"
                : isEmerald
                  ? "dark:text-emerald-400"
                  : ""
        }`}
      >
        {icon}
      </div>
      
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-3 opacity-60 dark:text-slate-400">
          {title}
        </p>
        <p className="text-3xl md:text-5xl font-black tracking-tighter leading-none font-mono">
          {value}
        </p>
      </div>
    </div>
  );
};

export default App;
