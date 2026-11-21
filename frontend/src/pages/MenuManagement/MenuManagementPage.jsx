import React, { useState, useEffect, useCallback } from 'react';
import {
  UtensilsCrossed,
  Plus,
  Edit2,
  Trash2,
  Power,
  Search,
  Filter,
  Check,
  IndianRupee,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import SearchInput from '../../components/common/SearchInput';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import InputField from '../../components/common/InputField';
import SelectField from '../../components/common/SelectField';
import menuService from '../../services/menuService';

const DEFAULT_CATEGORIES = ['All', 'Breakfast', 'Main Course', 'Snacks', 'Beverages'];

export default function MenuManagementPage() {
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [categoryObjects, setCategoryObjects] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);

  // Modal states
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemFormData, setItemFormData] = useState({
    name: '',
    categoryId: '',
    price: '',
    isAvailable: true,
    description: '',
  });

  // Delete confirmation state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Load categories and items from backend
  const loadMenuData = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);

    try {
      const [catRes, itemRes] = await Promise.all([
        menuService.getCategories(),
        menuService.getItems(),
      ]);

      if (catRes.success && catRes.data?.length > 0) {
        setCategoryObjects(catRes.data);
        const catNames = ['All', ...catRes.data.map((c) => c.name)];
        setCategories(catNames);
      }

      if (itemRes.success && itemRes.data) {
        setMenuItems(itemRes.data);
      } else if (!itemRes.success) {
        setApiError(itemRes.error || 'Failed to load menu items');
      }
    } catch (err) {
      setApiError(err.message || 'Error connecting to menu service');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenuData();
  }, [loadMenuData]);

  // Flash notification helper
  const showNotice = (msg, type = 'success') => {
    setActionNotice({ message: msg, type });
    setTimeout(() => {
      setActionNotice(null);
    }, 4000);
  };

  // Filter menu items by category and search
  const filteredItems = menuItems.filter((item) => {
    const itemCatName = item.category_name || item.category || '';
    const matchesCategory = selectedCategory === 'All' || itemCatName === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      itemCatName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Open modal for Adding
  const handleOpenAddModal = () => {
    setEditingItem(null);
    const firstCat = categoryObjects[0];
    setItemFormData({
      name: '',
      categoryId: firstCat ? String(firstCat.id) : '1',
      price: '',
      isAvailable: true,
      description: '',
    });
    setIsItemModalOpen(true);
  };

  // Open modal for Editing
  const handleOpenEditModal = (item) => {
    setEditingItem(item);
    setItemFormData({
      name: item.name,
      categoryId: String(item.category_id),
      price: String(item.current_price || item.price),
      isAvailable: item.is_available,
      description: item.description || '',
    });
    setIsItemModalOpen(true);
  };

  // Save (Add or Update)
  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemFormData.name || !itemFormData.price) return;

    if (editingItem) {
      const res = await menuService.updateItem(editingItem.id, {
        name: itemFormData.name,
        category_id: Number(itemFormData.categoryId),
        price: Number(itemFormData.price),
        is_available: itemFormData.isAvailable,
        description: itemFormData.description,
      });

      if (res.success) {
        showNotice(`Updated "${itemFormData.name}" successfully.`);
        setIsItemModalOpen(false);
        loadMenuData();
      } else {
        alert(res.error || 'Failed to update item');
      }
    } else {
      const res = await menuService.createItem({
        name: itemFormData.name,
        category_id: Number(itemFormData.categoryId),
        price: Number(itemFormData.price),
        is_available: itemFormData.isAvailable,
        description: itemFormData.description,
      });

      if (res.success) {
        showNotice(`Created "${itemFormData.name}" successfully.`);
        setIsItemModalOpen(false);
        loadMenuData();
      } else {
        alert(res.error || 'Failed to create item');
      }
    }
  };

  // Toggle active / inactive availability
  const handleToggleStatus = async (item) => {
    const res = await menuService.toggleAvailability(item.id);
    if (res.success) {
      const newStatus = res.data.is_available ? 'Available' : 'Unavailable';
      showNotice(`Marked "${item.name}" as ${newStatus}.`);
      loadMenuData();
    } else {
      alert(res.error || 'Failed to toggle availability');
    }
  };

  // Safe delete handling
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    const res = await menuService.deleteItem(itemToDelete.id);
    setIsDeleteDialogOpen(false);

    if (res.success) {
      if (res.data?.action === 'deactivated') {
        showNotice(
          `"${itemToDelete.name}" has prior order history and cannot be deleted. It has been deactivated instead.`,
          'warning'
        );
      } else {
        showNotice(`"${itemToDelete.name}" deleted permanently.`);
      }
      setItemToDelete(null);
      loadMenuData();
    } else {
      alert(res.error || 'Failed to delete item');
    }
  };

  // Table Columns Definition
  const columns = [
    {
      header: 'Item Name',
      key: 'name',
      render: (row) => (
        <div>
          <span className="font-semibold text-charcoal-900 block">{row.name}</span>
          {row.description && (
            <span className="text-[11px] text-muted-400 block line-clamp-1">
              {row.description}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Category',
      key: 'category_name',
      render: (row) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-sand-100 text-charcoal-800 border border-warmgrey-200">
          {row.category_name || row.category || 'General'}
        </span>
      ),
    },
    {
      header: 'Price (₹)',
      key: 'current_price',
      align: 'right',
      render: (row) => (
        <span className="font-bold font-mono text-ocean-900">
          ₹{Number(row.current_price || row.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Availability',
      key: 'is_available',
      align: 'center',
      render: (row) => (
        <StatusBadge status={row.is_available ? 'Active' : 'Inactive'} />
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          {/* Toggle status */}
          <button
            type="button"
            onClick={() => handleToggleStatus(row)}
            className={`p-1.5 rounded-lg border transition-colors ${
              row.is_available
                ? 'text-subtlegreen-700 bg-subtlegreen-50 border-subtlegreen-100 hover:bg-subtlegreen-100'
                : 'text-muted-500 bg-warmgrey-100 border-warmgrey-200 hover:bg-warmgrey-200'
            }`}
            title={row.is_available ? 'Deactivate (Hide from Menu)' : 'Activate Item'}
          >
            <Power className="w-3.5 h-3.5" />
          </button>

          {/* Edit */}
          <button
            type="button"
            onClick={() => handleOpenEditModal(row)}
            className="p-1.5 rounded-lg text-ocean-700 bg-ocean-50 border border-ocean-100 hover:bg-ocean-100 transition-colors"
            title="Edit item"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          {/* Safe Delete */}
          <button
            type="button"
            onClick={() => {
              setItemToDelete(row);
              setIsDeleteDialogOpen(true);
            }}
            className="p-1.5 rounded-lg text-restrainedred-600 bg-restrainedred-50 border border-restrainedred-100 hover:bg-restrainedred-100 transition-colors"
            title="Delete item"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const categoryOptions = categoryObjects.map((c) => ({
    value: String(c.id),
    label: c.name,
  }));

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-warmgrey-200">
        <div>
          <div className="flex items-center space-x-2 text-xs text-muted-400 mb-1">
            <span>Operations</span>
            <span>/</span>
            <span className="text-ocean-800 font-medium">Food Catalog</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-resort font-bold text-ocean-900">
            Menu Management
          </h2>
          <p className="text-xs sm:text-sm text-muted-500 mt-0.5">
            Configure food categories, item listings, and snapshot pricing for resort billing.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="md"
            icon={RefreshCw}
            onClick={loadMenuData}
            disabled={isLoading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={handleOpenAddModal}
          >
            Add Food Item
          </Button>
        </div>
      </div>

      {/* Action Notification Alert */}
      {actionNotice && (
        <div
          className={`p-3 rounded-xl border flex items-center space-x-2.5 text-xs font-medium animate-fadeIn ${
            actionNotice.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-subtlegreen-50 border-subtlegreen-200 text-subtlegreen-900'
          }`}
        >
          {actionNotice.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-subtlegreen-600 flex-shrink-0" />
          )}
          <span>{actionNotice.message}</span>
        </div>
      )}

      {/* API Error Alert */}
      {apiError && (
        <div className="p-3 rounded-xl bg-restrainedred-50 border border-restrainedred-200 text-restrainedred-800 text-xs flex items-center justify-between">
          <span>{apiError}</span>
          <Button variant="outline" size="xs" onClick={loadMenuData}>
            Retry
          </Button>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <Card padding="sm" className="bg-sand-50/60 border-warmgrey-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 lg:pb-0">
            {categories.map((cat) => {
              const count =
                cat === 'All'
                  ? menuItems.length
                  : menuItems.filter((i) => (i.category_name || i.category) === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 ${
                    selectedCategory === cat
                      ? 'bg-ocean-600 text-white shadow-xs'
                      : 'bg-white text-charcoal-700 hover:bg-sand-200 border border-warmgrey-200'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      selectedCategory === cat
                        ? 'bg-white/20 text-white'
                        : 'bg-sand-100 text-muted-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Bar */}
          <div className="w-full lg:w-72">
            <SearchInput
              placeholder="Search dishes or categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
            />
          </div>
        </div>
      </Card>

      {/* Menu Table */}
      <DataTable
        columns={columns}
        data={filteredItems}
        keyField="id"
        emptyTitle="No menu items found"
        emptyMessage={
          searchQuery
            ? `No food items match "${searchQuery}" in category "${selectedCategory}".`
            : 'No menu items configured yet.'
        }
        emptyAction={
          <Button variant="secondary" size="xs" onClick={handleOpenAddModal}>
            Add First Item
          </Button>
        }
      />

      {/* Add / Edit Food Item Modal */}
      <Modal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        title={editingItem ? 'Edit Food Item' : 'Add New Food Item'}
        subtitle="Menu modifications update future orders without changing historical invoices"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsItemModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Check}
              onClick={handleSaveItem}
            >
              {editingItem ? 'Update Item' : 'Save Item'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <InputField
            label="Item Name"
            required
            value={itemFormData.name}
            onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
            placeholder="e.g. Masala Omelette"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Category"
              required
              value={itemFormData.categoryId}
              onChange={(e) => setItemFormData({ ...itemFormData, categoryId: e.target.value })}
              options={categoryOptions.length > 0 ? categoryOptions : [{ value: '1', label: 'Breakfast' }]}
            />

            <InputField
              label="Price (₹)"
              type="number"
              min="0"
              step="0.01"
              required
              value={itemFormData.price}
              onChange={(e) => setItemFormData({ ...itemFormData, price: e.target.value })}
              placeholder="e.g. 100"
              icon={IndianRupee}
            />
          </div>

          <SelectField
            label="Initial Status"
            value={itemFormData.isAvailable ? 'true' : 'false'}
            onChange={(e) => setItemFormData({ ...itemFormData, isAvailable: e.target.value === 'true' })}
            options={[
              { value: 'true', label: 'Active (Available for billing)' },
              { value: 'false', label: 'Inactive (Hidden from menu)' },
            ]}
          />

          <InputField
            label="Item Description / Ingredients"
            value={itemFormData.description}
            onChange={(e) => setItemFormData({ ...itemFormData, description: e.target.value })}
            placeholder="e.g. Served with chutney and lemon slice"
          />
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Food Item"
        message={`Are you sure you want to delete "${itemToDelete?.name}"? If it has historical order transactions, it will be safely deactivated instead of deleted.`}
        confirmText="Confirm Delete"
        variant="danger"
      />
    </div>
  );
}
