const { ref, computed } = Vue;
import { fetchUsers, createUser, deleteUser, approveUser, toggleUserStatus, updateUserRole, updateUserPermission } from "../services/userService.js";

export function useUsers({ userData, loading, showToast, showUserModal, newUser }) {
	const adminUsers = ref([]);
	const isSubmitting = ref(false);
	const userSearchQuery = ref("");
	const selectedPermissionUser = ref(null);
	const showPermissionModal = ref(false);

	const openUserModal = () => {
		newUser.nama = ""; newUser.username = ""; newUser.password = ""; newUser.role = "VIEWER"; showUserModal.value = true;
	};

	const closeUserModal = () => { showUserModal.value = false; };

	const closePermissionModal = () => { showPermissionModal.value = false; selectedPermissionUser.value = null; };

	const loadUsers = async () => {
		if (!userData.value || userData.value.role !== "ADMIN") return;
		loading.value = true;
		try { adminUsers.value = await fetchUsers(); }
		catch (err) { showToast(err.message, "error"); }
		finally { loading.value = false; }
	};

	const submitNewUser = async (formData) => {
		try {
			isSubmitting.value = true;
			const payload = { nama: formData.nama, username: formData.username, password: formData.password, role: formData.role, permissions: {} };
			const createdUser = await createUser(payload);
			adminUsers.value.unshift(createdUser);
			showToast("User berhasil ditambahkan!", "success");
			closeUserModal();
		} catch (err) { showToast(err.message, "error"); }
		finally { isSubmitting.value = false; }
	};

	const handleDeleteUser = async (user) => {
		const confirmed = confirm(`Hapus user ${user.nama}?`);
		if (!confirmed) return;
		try {
			await deleteUser(user.username);
			adminUsers.value = adminUsers.value.filter(u => u.username !== user.username);
			showToast("User berhasil dihapus", "success");
		} catch (err) { showToast(err.message, "error"); }
	};

	const toggleUser = async (user) => {
		try {
			const newStatus = await toggleUserStatus(user.username, user.status);
			user.status = newStatus;
			showToast("Status berhasil diubah", "success");
		} catch (err) { showToast(err.message, "error"); }
	};

	const handleUpdateUserRole = async (user) => {
		const oldRole = user.role;
		try { await updateUserRole(user.username, user.role); showToast("Role berhasil diperbarui", "success"); }
		catch (err) { user.role = oldRole; showToast(err.message, "error"); }
	};

	const approveWithRole = async (user, role) => {
		try {
			const updatedUser = await approveUser(user.username, role);
			Object.assign(user, updatedUser);
			showToast(`User ${user.username} disetujui sebagai ${role}!`, "success");
		} catch (err) { showToast(err.message, "error"); }
	};

	const handleTogglePermission = async (user, permission, value) => {
		const oldPermissions = { ...(user.permissions || {}) };
		try {
			user.permissions = { ...oldPermissions, [permission]: value };
			const updated = await updateUserPermission(user.username, permission, value);
			user.permissions = { ...(updated.permissions || {}) };
			showToast("Permission berhasil diperbarui", "success");
		} catch (err) { user.permissions = oldPermissions; showToast(err.message, "error"); }
	};

	const openPermissionModal = (user) => {
		if (!user.permissions) { user.permissions = {}; }
		selectedPermissionUser.value = user;
		showPermissionModal.value = true;
	};

	const filteredAdminUsers = computed(() => {
		const query = userSearchQuery.value?.toLowerCase() || "";
		if (!query) return adminUsers.value;
		return adminUsers.value.filter(user => user.nama?.toLowerCase().includes(query) || user.username?.toLowerCase().includes(query) || user.role?.toLowerCase().includes(query));
	});

	const pendingUsers = computed(() => filteredAdminUsers.value.filter(user => user.status === "PENDING"));

	return {
		adminUsers, isSubmitting, userSearchQuery, filteredAdminUsers, pendingUsers,
		loadUsers, submitNewUser, handleDeleteUser, toggleUser, handleUpdateUserRole,
		approveWithRole, handleTogglePermission, selectedPermissionUser, showPermissionModal,
		openUserModal, closeUserModal, openPermissionModal, closePermissionModal
	};
}