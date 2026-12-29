import { refreshBulkStock } from "../services/inventoryService.js";

export function useRefresh(core, inventory, dashboard) {
	const { showToast, userData, showImportModal, importActiveTab, bulkStockStep, rawBulkStockInput, bulkStockPreview, bulkStockWarnings, isBulkStockProcessing } = core;

	const cleanValue = (value) => String(value ?? "").replace(/\uFEFF/g, "").replace(/\u00A0/g, " ").replace(/[\u200B-\u200D]/g, "").trim();

	const parseBulkStock = (rawInput) => {
		const lines = String(rawInput || "").split(/\r?\n/);
		const items = [];
		const errors = [];

		for (let index = 0; index < lines.length; index++) {
			const line = cleanValue(lines[index]);
			if (!line) continue;

			const columns = lines[index].split("\t");
			if (columns.length !== 2) { errors.push(`Baris ${index + 1}: harus terdiri dari 2 kolom.`); continue; }

			const kode = cleanValue(columns[0]).toUpperCase();
			const qtyText = cleanValue(columns[1]);

			if (!kode) { errors.push(`Baris ${index + 1}: kode kosong.`); continue; }
			if (!/^\d+(\.\d+)?$/.test(qtyText)) { errors.push(`Baris ${index + 1}: QTY tidak valid (${qtyText}).`); continue; }

			const qty = Number(qtyText);
			if (!Number.isFinite(qty)) { errors.push(`Baris ${index + 1}: QTY tidak valid.`); continue; }

			items.push({ kode, qty });
		}

		if (!items.length && !errors.length) errors.push("Data paste kosong.");

		const seen = new Set();
		for (const item of items) {
			if (seen.has(item.kode)) errors.push(`Kode duplikat: ${item.kode}`);
			seen.add(item.kode);
		}

		return { items, errors };
	};

	const findInventoryItems = async (items) => {
		const databaseItems = [];
		const chunkSize = 200;

		for (let i = 0; i < items.length; i += chunkSize) {
			const chunk = items.slice(i, i + chunkSize);
			const { data, error } = await supabaseClient.from("inventory").select("kode, nama, stok, status").in("kode", chunk.map(item => item.kode));
			if (error) throw error;
			databaseItems.push(...(data || []));
		}

		return databaseItems;
	};

	const buildPreview = (items, databaseItems) => {
		const dbMap = new Map(databaseItems.map(item => [cleanValue(item.kode).toUpperCase(), item]));
		const missing = [];
		const inactive = [];

		const preview = items.map(item => {
			const found = dbMap.get(item.kode);
			const isMissing = !found;
			const isInactive = found ? cleanValue(found.status || "AKTIF").toUpperCase() !== "AKTIF" : false;

			if (isMissing) missing.push(item.kode);
			if (isInactive) inactive.push(item.kode);

			return { ...item, nama: found?.nama || "-", stokLama: found?.stok ?? 0, status: found?.status || "TIDAK DITEMUKAN", isMissing, isInactive };
		});

		return { preview, warnings: { missing, inactive } };
	};

	const validateBulkStock = async () => {
		if (isBulkStockProcessing.value) return;

		const { items, errors } = parseBulkStock(rawBulkStockInput.value);
		if (errors.length) {
			showToast(`Ditemukan ${errors.length} kesalahan:\n` + errors.slice(0, 10).join("\n") + (errors.length > 10 ? `\nDan ${errors.length - 10} kesalahan lainnya.` : ""), "error");
			return;
		}

		try {
			isBulkStockProcessing.value = true;
			const databaseItems = await findInventoryItems(items);
			const result = buildPreview(items, databaseItems);

			bulkStockPreview.value = result.preview;
			bulkStockWarnings.value = result.warnings;
			bulkStockStep.value = 2;

			showToast(`${items.length} kode berhasil divalidasi.`, "success");
		} catch (err) {
			console.error("VALIDASI REFRESH STOK:", err);
			showToast(err.message || "Gagal validasi stok.", "error");
		} finally {
			isBulkStockProcessing.value = false;
		}
	};

	const executeBulkStockRefresh = async () => {
		if (isBulkStockProcessing.value) return;
		if (!bulkStockPreview.value.length) return showToast("Tidak ada data untuk direfresh.", "error");

		const warnings = bulkStockWarnings.value;
		const warningText = [
			warnings.missing.length ? `Kode tidak terdaftar: ${warnings.missing.join(", ")}` : "",
			warnings.inactive.length ? `Kode NONAKTIF: ${warnings.inactive.join(", ")}` : ""
		].filter(Boolean).join("\n");

		const message =
			`PERINGATAN REFRESH STOK\n\n` +
			`Jumlah kode paste: ${bulkStockPreview.value.length}\n` +
			`Kode tidak ditemukan: ${warnings.missing.length}\n` +
			`Kode NONAKTIF: ${warnings.inactive.length}\n\n` +
			`${warningText}\n\n` +
			`Seluruh stok inventory yang tidak ada dalam daftar paste akan menjadi 0.\n` +
			`Kode tidak terdaftar tidak akan dibuat otomatis.\n` +
			`Kode NONAKTIF yang dipaste tidak akan diperbarui.\n\n` +
			`Apakah Anda yakin ingin melanjutkan?`;

		if (!confirm(message)) return;

		try {
			isBulkStockProcessing.value = true;
			const items = bulkStockPreview.value.map(item => ({ kode: item.kode, qty: item.qty }));
			const result = await refreshBulkStock(items, userData.value.username);
			if (!result) throw new Error("Refresh tidak menghasilkan data.");

			await Promise.all([inventory.loadInventory(true), dashboard.loadHistory(), dashboard.loadDashboard()]);

			const missing = result.missing || [];
			const inactive = result.inactive || [];

			if (missing.length || inactive.length) {
				const warningMessage = [
					missing.length ? `Kode tidak terdaftar: ${missing.join(", ")}` : "",
					inactive.length ? `Kode NONAKTIF: ${inactive.join(", ")}` : ""
				].filter(Boolean).join("\n");

				showToast(
					`Refresh selesai dengan peringatan.\n${result.updated} item diperbarui, ${result.zeroed} item menjadi nol, ${result.history} riwayat dicatat.\n\n${warningMessage}`,
					"warning"
				);
			} else {
				showToast(
					`Refresh berhasil. ${result.updated} item diperbarui, ${result.zeroed} item menjadi nol, ${result.history} riwayat dicatat.`,
					"success"
				);
			}

			resetBulkStock();
			showImportModal.value = false;
			return result;
		} catch (err) {
			console.error("BULK STOCK REFRESH ERROR:", err);
			showToast(err.message || "Gagal melakukan refresh stok.", "error");
			return null;
		} finally {
			isBulkStockProcessing.value = false;
		}
	};

	const resetBulkStock = () => {
		bulkStockStep.value = 1;
		rawBulkStockInput.value = "";
		bulkStockPreview.value = [];
		bulkStockWarnings.value = { missing: [], inactive: [] };
		importActiveTab.value = "import";
	};

	return { parseBulkStock, validateBulkStock, executeBulkStockRefresh, resetBulkStock };
}