import React, { useState, useEffect } from 'react';
import {
  Building2,
  BedDouble,
  Receipt,
  Shield,
  Plus,
  Edit2,
  Power,
  Upload,
  Check,
  AlertCircle,
  IndianRupee,
  Lock,
  Mail,
  User,
  Key,
  Loader2,
} from 'lucide-react';
import Card, { CardHeader } from '../../components/common/Card';
import Button from '../../components/common/Button';
import InputField from '../../components/common/InputField';
import SelectField from '../../components/common/SelectField';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import BrandLogo from '../../components/common/BrandLogo';
import settingsService from '../../services/settingsService';
import roomStayService from '../../services/roomStayService';
import authService from '../../services/authService';

const TABS = [
  { id: 'resort', label: 'Resort Details', icon: Building2 },
  { id: 'rooms', label: 'Room Configuration', icon: BedDouble },
  { id: 'billing', label: 'Billing & Tax Rules', icon: Receipt },
  { id: 'admin', label: 'Admin & Security', icon: Shield },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('resort');
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState({ success: false, message: '' });

  // Form states
  const [resortDetails, setResortDetails] = useState({
    resortName: "Rane's Resort",
    tagline: 'Beachside Cottage Retreat',
    contactNumber: '+91 98201 54321',
    email: 'stay@ranesresort.com',
    address: 'Devbagh Beach Road, Malvan, Maharashtra 416606',
    gstin: '',
  });

  const [billingSettings, setBillingSettings] = useState({
    invoicePrefix: 'RR-',
    currency: 'INR',
    taxRatePercent: 0,
    taxName: 'GST',
    taxEnabled: false,
    taxNotes: 'Goods & Services Tax (GST) is disabled by default; enable if business turnover exceeds statutory threshold.',
  });

  const [roomConfigs, setRoomConfigs] = useState([]);
  const [adminProfile, setAdminProfile] = useState({
    name: 'Administrator',
    username: 'admin',
    email: 'admin@ranesresort.com',
  });

  // Load real settings on mount
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [settingsRes, roomsRes, adminData] = await Promise.all([
          settingsService.getSettings(),
          roomStayService.getRooms(false),
          authService.getCurrentAdmin(),
        ]);

        if (settingsRes.success && settingsRes.data) {
          const s = settingsRes.data;
          setResortDetails((prev) => ({
            ...prev,
            resortName: s.resort_name || prev.resortName,
            contactNumber: s.contact_number || prev.contactNumber,
            email: s.email || prev.email,
            address: s.address || prev.address,
          }));
          setBillingSettings((prev) => ({
            ...prev,
            invoicePrefix: s.invoice_prefix || prev.invoicePrefix,
            taxRatePercent: Number(s.tax_percentage) || 0,
            taxEnabled: s.tax_enabled || false,
          }));
        }

        if (roomsRes.success && Array.isArray(roomsRes.data)) {
          setRoomConfigs(
            roomsRes.data.map((r) => ({
              id: r.id,
              number: r.room_number,
              name: r.notes || `Cottage Room ${r.room_number}`,
              type: 'Beachside Cottage',
              defaultPackagePrice: Number(r.default_package_price) || 3500,
              active: r.is_active,
            }))
          );
        }

        if (adminData) {
          setAdminProfile({
            name: adminData.username || 'Administrator',
            username: adminData.username,
            email: adminData.email,
          });
        }
      } catch (err) {
        console.error('Failed to load settings', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSaveResortDetails = async (e) => {
    e.preventDefault();
    setSaveStatus({ success: false, message: '' });
    const res = await settingsService.updateSettings({
      resort_name: resortDetails.resortName,
      contact_number: resortDetails.contactNumber,
      email: resortDetails.email,
      address: resortDetails.address,
    });
    if (res.success) {
      setSaveStatus({ success: true, message: 'Resort profile details updated successfully.' });
      setTimeout(() => setSaveStatus({ success: false, message: '' }), 4000);
    } else {
      setSaveStatus({ success: false, message: res.error || 'Failed to update resort details.' });
    }
  };

  const handleSaveBillingRules = async (e) => {
    e.preventDefault();
    setSaveStatus({ success: false, message: '' });
    const taxRate = Number(billingSettings.taxRatePercent) || 0;
    const res = await settingsService.updateSettings({
      invoice_prefix: billingSettings.invoicePrefix,
      tax_percentage: taxRate.toFixed(2),
      tax_enabled: taxRate > 0,
    });
    if (res.success) {
      setSaveStatus({ success: true, message: 'Billing & tax rules updated successfully.' });
      setTimeout(() => setSaveStatus({ success: false, message: '' }), 4000);
    } else {
      setSaveStatus({ success: false, message: res.error || 'Failed to update billing rules.' });
    }
  };

  // Add/Edit Room Modal
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    number: '',
    name: '',
    type: 'Deluxe Beachside Cottage',
    defaultPackagePrice: '',
  });

  // Password placeholder state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleOpenAddRoom = () => {
    setEditingRoom(null);
    setRoomForm({
      number: '',
      name: '',
      type: 'Deluxe Beachside Cottage',
      defaultPackagePrice: '3500',
    });
    setIsRoomModalOpen(true);
  };

  const handleOpenEditRoom = (room) => {
    setEditingRoom(room);
    setRoomForm({
      number: room.number,
      name: room.name,
      type: room.type,
      defaultPackagePrice: room.defaultPackagePrice.toString(),
    });
    setIsRoomModalOpen(true);
  };

  const handleSaveRoom = (e) => {
    e.preventDefault();
    if (!roomForm.number || !roomForm.name) return;

    if (editingRoom) {
      setRoomConfigs((prev) =>
        prev.map((r) =>
          r.id === editingRoom.id
            ? { ...r, ...roomForm, defaultPackagePrice: Number(roomForm.defaultPackagePrice) }
            : r
        )
      );
    } else {
      const newRoom = {
        id: `room-${roomForm.number}`,
        number: roomForm.number,
        name: roomForm.name,
        type: roomForm.type,
        defaultPackagePrice: Number(roomForm.defaultPackagePrice),
        active: true,
      };
      setRoomConfigs((prev) => [...prev, newRoom]);
    }
    setIsRoomModalOpen(false);
  };

  const handleToggleRoomActive = (roomId) => {
    setRoomConfigs((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, active: !r.active } : r))
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Header */}
      <div className="pb-3 border-b border-warmgrey-200">
        <div className="flex items-center space-x-2 text-xs text-muted-400 mb-1">
          <span>Preferences</span>
          <span>/</span>
          <span className="text-ocean-800 font-medium">Settings Console</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-resort font-bold text-ocean-900">
          Resort & System Settings
        </h2>
        <p className="text-xs sm:text-sm text-muted-500 mt-0.5">
          Configure cottage room inventories, flexible pricing parameters, and admin security.
        </p>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex items-center space-x-2 border-b border-warmgrey-200 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all border-b-2 ${
                isActive
                  ? 'border-ocean-600 text-ocean-900 bg-white shadow-xs'
                  : 'border-transparent text-charcoal-700 hover:text-ocean-800 hover:bg-sand-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-ocean-600' : 'text-driftwood-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Save feedback banner */}
      {saveStatus.message && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center space-x-2 ${
            saveStatus.success
              ? 'bg-subtlegreen-50 text-subtlegreen-700 border-subtlegreen-200'
              : 'bg-restrainedred-50 text-restrainedred-700 border-restrainedred-200'
          }`}
        >
          {saveStatus.success ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{saveStatus.message}</span>
        </div>
      )}

      {/* Tab Contents */}
      <div className="space-y-6">
        {/* ================= SECTION A: RESORT DETAILS ================= */}
        {activeTab === 'resort' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader
                  title="Resort Information"
                  subtitle="Details printed on customer receipts and official PDF invoices"
                  icon={Building2}
                />

                <form onSubmit={handleSaveResortDetails} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <InputField
                      label="Resort Legal Name"
                      required
                      value={resortDetails.resortName}
                      onChange={(e) => setResortDetails({ ...resortDetails, resortName: e.target.value })}
                    />

                    <InputField
                      label="Tagline / Description"
                      value={resortDetails.tagline}
                      onChange={(e) => setResortDetails({ ...resortDetails, tagline: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <InputField
                      label="Contact Telephone"
                      required
                      value={resortDetails.contactNumber}
                      onChange={(e) => setResortDetails({ ...resortDetails, contactNumber: e.target.value })}
                    />

                    <InputField
                      label="Billing Email Address"
                      type="email"
                      required
                      value={resortDetails.email}
                      onChange={(e) => setResortDetails({ ...resortDetails, email: e.target.value })}
                    />
                  </div>

                  <InputField
                    label="Physical Resort Address"
                    required
                    value={resortDetails.address}
                    onChange={(e) => setResortDetails({ ...resortDetails, address: e.target.value })}
                  />

                  <InputField
                    label="GSTIN / Business Registration (Optional)"
                    value={resortDetails.gstin}
                    onChange={(e) => setResortDetails({ ...resortDetails, gstin: e.target.value })}
                  />

                  <div className="pt-3 border-t border-warmgrey-200 flex justify-end">
                    <Button type="submit" variant="primary" size="sm" icon={Check}>
                      Save Resort Details
                    </Button>
                  </div>
                </form>
              </Card>
            </div>

            {/* Brand Logo Placeholder Card */}
            <div>
              <Card>
                <CardHeader
                  title="Official Logo Asset"
                  subtitle="Resort brand emblem location"
                />

                <div className="p-4 rounded-xl bg-sand-50/70 border border-warmgrey-200 text-center space-y-3">
                  <div className="p-3 bg-white rounded-lg border border-warmgrey-200 inline-block shadow-xs">
                    <BrandLogo size="lg" />
                  </div>

                  <p className="text-xs text-charcoal-700 font-medium">
                    Actual Logo Placeholder Path:
                  </p>
                  <code className="text-[11px] font-mono bg-white px-2 py-1 rounded border border-warmgrey-300 block text-ocean-900 break-all">
                    /assets/ranes-resort-logo.png
                  </code>

                  <p className="text-[11px] text-muted-500 leading-relaxed">
                    When the resort provides its official production logo, simply drop the image into <span className="font-mono text-ocean-800">frontend/public/assets/ranes-resort-logo.png</span>. The application will render it automatically across all headers and invoices.
                  </p>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* ================= SECTION B: ROOM CONFIGURATION ================= */}
        {activeTab === 'rooms' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-resort font-bold text-ocean-900">
                  Cottage Rooms Inventory
                </h3>
                <p className="text-xs text-muted-500">
                  Configure rooms, default package rates, and operational availability.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={handleOpenAddRoom}
              >
                Add Cottage Room
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {roomConfigs.map((room) => (
                <Card key={room.id} padding="sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-bold font-mono text-ocean-900">
                          Room {room.number}
                        </span>
                        <StatusBadge
                          status={room.active ? 'Active' : 'Inactive'}
                          variant={room.active ? 'active' : 'inactive'}
                        />
                      </div>
                      <p className="text-xs font-medium text-charcoal-800 mt-1">{room.name}</p>
                      <p className="text-[11px] text-muted-400">{room.type}</p>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => handleToggleRoomActive(room.id)}
                        className={`p-1.5 rounded-lg border text-xs transition-colors ${
                          room.active
                            ? 'text-subtlegreen-700 bg-subtlegreen-50 border-subtlegreen-100 hover:bg-subtlegreen-100'
                            : 'text-muted-500 bg-warmgrey-100 border-warmgrey-200 hover:bg-warmgrey-200'
                        }`}
                        title={room.active ? 'Deactivate Room' : 'Activate Room'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditRoom(room)}
                        className="p-1.5 rounded-lg text-ocean-700 bg-ocean-50 border border-ocean-100 hover:bg-ocean-100 transition-colors"
                        title="Edit Room"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-warmgrey-100 flex items-center justify-between text-xs">
                    <span className="text-muted-500">Default Package Rate:</span>
                    <span className="font-bold font-mono text-ocean-900">
                      ₹{room.defaultPackagePrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* ================= SECTION C: BILLING & TAX RULES ================= */}
        {activeTab === 'billing' && (
          <div className="max-w-2xl space-y-6">
            <Card>
              <CardHeader
                title="Invoice & Currency Configuration"
                subtitle="Rules governing invoice numbering sequences and defaults"
                icon={Receipt}
              />

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField
                    label="Invoice Serial Prefix"
                    required
                    value={billingSettings.invoicePrefix}
                    onChange={(e) => setBillingSettings({ ...billingSettings, invoicePrefix: e.target.value })}
                    placeholder="RR-"
                    helperText="Example: RR-2026-0001"
                  />

                  <InputField
                    label="System Currency"
                    disabled
                    value="INR (₹) - Indian Rupee"
                    helperText="Fixed default for Rane's Resort"
                  />
                </div>

                {/* Tax Configuration Placeholder */}
                <div className="p-4 rounded-xl bg-sand-50/70 border border-warmgrey-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                        Tax & GST Configuration
                      </h4>
                      <p className="text-[11px] text-muted-500 mt-0.5">
                        {billingSettings.taxNotes}
                      </p>
                    </div>
                    <StatusBadge status="Configurable" variant="neutral" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <InputField
                      label="Tax Rate Percentage (%)"
                      type="number"
                      min="0"
                      max="28"
                      value={billingSettings.taxRatePercent}
                      onChange={(e) => setBillingSettings({ ...billingSettings, taxRatePercent: Number(e.target.value) })}
                      placeholder="0"
                    />

                    <InputField
                      label="Tax Label on Invoices"
                      value={billingSettings.taxName}
                      onChange={(e) => setBillingSettings({ ...billingSettings, taxName: e.target.value })}
                      placeholder="GST"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-warmgrey-200 flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Check}
                    onClick={handleSaveBillingRules}
                  >
                    Save Billing Rules
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ================= SECTION D: ADMIN & SECURITY ================= */}
        {activeTab === 'admin' && (
          <div className="max-w-2xl space-y-6">
            <Card>
              <CardHeader
                title="Single-Admin Profile"
                subtitle="Resort owner access credentials"
                icon={Shield}
              />

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField
                    label="Administrator Name"
                    value={adminProfile.name}
                    disabled
                    icon={User}
                  />

                  <InputField
                    label="Primary Login Email"
                    value={adminProfile.email}
                    disabled
                    icon={Mail}
                  />
                </div>

                <div className="p-3 rounded-lg bg-sand-50 border border-warmgrey-200 text-xs text-muted-500">
                  Authenticated session: Single-Admin Protected Console
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Change Password"
                subtitle="Update your administrator credentials"
                icon={Key}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  alert('Change password requested. Real bcrypt password updates will be connected to FastAPI in Step 3.');
                }}
                className="space-y-4"
              >
                <InputField
                  label="Current Password"
                  type="password"
                  required
                  placeholder="••••••••"
                  icon={Lock}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField
                    label="New Password"
                    type="password"
                    required
                    placeholder="••••••••"
                    icon={Lock}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  />

                  <InputField
                    label="Confirm New Password"
                    type="password"
                    required
                    placeholder="••••••••"
                    icon={Lock}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  />
                </div>

                <div className="pt-3 border-t border-warmgrey-200 flex justify-end">
                  <Button type="submit" variant="primary" size="sm" icon={Check}>
                    Update Password
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </div>

      {/* Add / Edit Cottage Room Modal */}
      <Modal
        isOpen={isRoomModalOpen}
        onClose={() => setIsRoomModalOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.number}` : 'Add New Cottage Room'}
        subtitle="Manage room particulars and default package pricing"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsRoomModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Check}
              onClick={handleSaveRoom}
            >
              {editingRoom ? 'Update Room' : 'Add Room'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveRoom} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Room Number"
              required
              placeholder="e.g. 107"
              value={roomForm.number}
              onChange={(e) => setRoomForm({ ...roomForm, number: e.target.value })}
            />

            <InputField
              label="Cottage Display Name"
              required
              placeholder="e.g. Cottage 107 (Lagoon)"
              value={roomForm.name}
              onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Cottage Category"
              value={roomForm.type}
              onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}
              options={[
                'Deluxe Beachside Cottage',
                'Standard Cottage',
                'Family Suite Cottage',
              ]}
            />

            <InputField
              label="Default Package Price (₹)"
              type="number"
              min="0"
              required
              placeholder="3500"
              icon={IndianRupee}
              value={roomForm.defaultPackagePrice}
              onChange={(e) => setRoomForm({ ...roomForm, defaultPackagePrice: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}

