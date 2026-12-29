const { ref, reactive } = Vue;

export function useCore() {
	const ROLE_LANDING_PAGE = { ADMIN: "dashboard", STAFF: "dashboard", MANAGER: "dashboard", VIEWER: "inventory" };
	const isLoggedIn = ref(false), loading = ref(false), loadingProfile = ref(false), isRefreshing = ref(false), isExporting = ref(false);
	const page = ref("dashboard"), sidebarOpen = ref(false), userRole = ref("ADMIN");
	const toast = ref({ show: false, message: "", type: "success" });
	let toastTimer = null;

	const showToast = (message, type = "success") => {
		toast.value = { show: true, message, type };
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => { toast.value.show = false; }, 3000);
	};

	const navigate = (target) => { page.value = target; sidebarOpen.value = false; };

	const userData = ref({ username: "", nama: "", role: "", canPreviewPhoto: false });
	const loginData = ref({ username: "", password: "" });
	const newUser = reactive({ nama: "", username: "", password: "", role: "VIEWER" });
	const regData = reactive({ nama: "", username: "", password: "" });
	const profileForm = reactive({ nama: "", password: "" });

	const showUserModal = ref(false), showRegisterModal = ref(false), showProfileModal = ref(false), showPass = ref(false), showPassword = ref(false);
	const selectedRow = ref(null);
	const showLowStock = ref(false), showScanner = ref(false), showPopupDetail = ref(false), showScrapInput = ref(false), showImportMode = ref(false);
	const isCameraActive = ref(false), videoFeed = ref(null), fileInput = ref(null);

	const summarySppItems = ref([]), catatanSpp = ref(""), inputKodeManual = ref(""), noSPP = ref("SPT-" + Date.now());
	const sppSign = ref({ pembuat: "Viky", pemeriksa: "Yohanes", diketahui: "Sudaryanto", disetujui: "Asyiriah" });

	const photoPreview = ref(null), previewSource = ref(null), photoUrlInput = ref("");
	const previewGallery = ref({ show: false, photos: [], current: 0 });
	const isDragOver = ref(false), dragCounter = ref(0);
	const selectedItem = ref(null);

	const formInput = reactive({ qty: 1, noMesin: "", keteranganDept: "", keteranganManual: "" });
	const qtyInputRef = ref(null), searchInputRef = ref(null);

	const showItemModal = ref(false), isEditMode = ref(false);
	const formItem = ref({ kode: "", nama: "", satuan: "", lokasi: "", category: "", photos: [], selectedPhoto: null, min_stok: 0, status: "AKTIF" });

	const showLocationModal = ref(false);
	const locationForm = ref({ kode: "", nama: "", lokasi: "" });

	const showImportModal = ref(false), importStep = ref(1), rawExcelInput = ref(""), parsedItems = ref([]), isImporting = ref(false), pasteData = ref("");
	const isUploading = ref(false), showPhotoModal = ref(false);

	const showAddFolderModal = ref(false), newFolderName = ref(""), showAssignModal = ref(false), selectedItemForFolder = ref(null), selectedTargetFolderId = ref(""), showFolderMenu = ref(false);
	const scannerActive = ref(false), reservasiScannerActive = ref(false);

	const importActiveTab = ref("import");
	const rawBulkStockInput = ref("");
	const bulkStockPreview = ref([]);
	const bulkStockWarnings = ref({ missing: [], inactive: [] });
	const bulkStockStep = ref(1);
	const isBulkStockProcessing = ref(false);

	const state = {
		ROLE_LANDING_PAGE, isLoggedIn, loading, loadingProfile, isRefreshing, isExporting, page, sidebarOpen, userRole, toast, showToast, navigate,
		userData, loginData, newUser, regData, profileForm, showUserModal, showRegisterModal, showProfileModal, showPass, showPassword, selectedRow,
		showLowStock, showScanner, showPopupDetail, showScrapInput, showImportMode, isCameraActive, videoFeed, fileInput, summarySppItems, catatanSpp,
		inputKodeManual, noSPP, sppSign, photoPreview, previewSource, photoUrlInput, previewGallery, isDragOver, dragCounter, selectedItem, formInput,
		qtyInputRef, searchInputRef, showItemModal, isEditMode, formItem, showLocationModal, locationForm, showImportModal, importStep, rawExcelInput,
		parsedItems, isImporting, pasteData, isUploading, showPhotoModal, showAddFolderModal, newFolderName, showAssignModal, selectedItemForFolder,
		selectedTargetFolderId, showFolderMenu, scannerActive, reservasiScannerActive, importActiveTab, rawBulkStockInput, bulkStockPreview, bulkStockWarnings, 
		bulkStockStep, isBulkStockProcessing
	};

	const ctx = { Vue, ...state };
	return { ...state, ctx };
}