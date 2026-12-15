'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { ShieldCheck, UserPlus, Users, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MODULES = [
  ['dashboard.view', 'Dashboard'],
  ['pos.access', 'POS'],
  ['transactions.view', 'My Transactions'],
  ['products.manage', 'Products & Categories'],
  ['inventory.manage', 'Inventory'],
  ['sales.view', 'Sales & Orders'],
  ['customers.manage', 'Customers'],
  ['purchases.manage', 'Purchases'],
  ['suppliers.manage', 'Suppliers'],
  ['expenses.manage', 'Expenses'],
  ['banking.view', 'Banking'],
  ['reports.view', 'Reports'],
  ['deliveries.manage', 'Deliveries'],
  ['marketing.manage', 'Promotions & Banners'],
  ['reviews.manage', 'Reviews'],
  ['support.manage', 'Support'],
  ['finance.view', 'Payments & Finance'],
  ['settings.manage', 'Settings'],
] as const;

type StaffUser = {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  is_active: boolean;
  admin_permissions?: string[] | null;
  admin_store_ids?: number[] | null;
};

export default function StaffManagementPage() {
  const [rows, setRows] = useState<StaffUser[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', password_confirmation: '',
    role: 'staff', admin_permissions: ['dashboard.view'] as string[], admin_store_ids: [] as number[],
  });

  const isSuperadmin = ['superadmin', 'super_admin'].includes(String(currentUser?.role || '').toLowerCase());

  const load = async () => {
    setLoading(true);
    try {
      const [response, storeResponse] = await Promise.all([api.get('/admin/users?per_page=100'), api.get('/admin/stores')]);
      setStores(storeResponse.data?.data || []);
      const payload = response.data?.users;
      const list = Array.isArray(payload) ? payload : payload?.data || [];
      setRows(list.filter((item: StaffUser) => ['staff', 'admin', 'superadmin', 'super_admin', 'delivery_staff'].includes(item.role)));
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not load staff accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try { setCurrentUser(JSON.parse(localStorage.getItem('user') || 'null')); } catch {}
    load();
  }, []);

  const togglePermission = (permission: string) => {
    setForm(old => ({
      ...old,
      admin_permissions: old.admin_permissions.includes(permission)
        ? old.admin_permissions.filter(item => item !== permission)
        : [...old.admin_permissions, permission],
    }));
  };

  const reset = () => {
    setEditing(null);
    setForm({ name: '', email: '', phone: '', password: '', password_confirmation: '', role: 'staff', admin_permissions: ['dashboard.view'], admin_store_ids: [] });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/users/${editing}`, {
          name: form.name, email: form.email, phone: form.phone,
          role: form.role, admin_permissions: form.admin_permissions, admin_store_ids: form.admin_store_ids,
        });
        toast.success('Staff permissions updated');
      } else {
        await api.post('/admin/users', form);
        toast.success('Staff account created');
      }
      reset();
      await load();
    } catch (error: any) {
      const errors = error.response?.data?.errors;
      const first = errors ? Object.values(errors)[0] : null;
      toast.error(Array.isArray(first) ? String(first[0]) : error.response?.data?.message || 'Could not save staff account');
    } finally {
      setSaving(false);
    }
  };

  const edit = (person: StaffUser) => {
    setEditing(person.id);
    setForm({
      name: person.name, email: person.email, phone: person.phone || '',
      password: '', password_confirmation: '', role: person.role,
      admin_permissions: person.admin_permissions || [], admin_store_ids: person.admin_store_ids || [],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#b51f26] p-6 text-white">
        <div className="flex items-center gap-3">
          <ShieldCheck size={28} />
          <div>
            <h1 className="text-2xl font-bold">Staff & Roles</h1>
            <p className="text-sm text-red-100">Control who can access each supermarket operation.</p>
          </div>
        </div>
      </div>

      <form onSubmit={save} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{editing ? 'Edit staff access' : 'Create staff account'}</h2>
          {editing && <button type="button" onClick={reset} className="text-sm text-gray-500">Cancel edit</button>}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <input required placeholder="Full name" className="rounded-xl border p-3" value={form.name} onChange={e => setForm({...form, name:e.target.value})} />
          <input required type="email" placeholder="Email address" className="rounded-xl border p-3" value={form.email} onChange={e => setForm({...form, email:e.target.value})} />
          <input required placeholder="Phone number" className="rounded-xl border p-3" value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} />
          <select className="rounded-xl border p-3" value={form.role} onChange={e => setForm({...form, role:e.target.value})}>
            <option value="staff">Staff</option>
            {isSuperadmin && <option value="admin">Admin</option>}
          </select>
          {!editing && <>
            <input required type="password" minLength={8} placeholder="Temporary password" className="rounded-xl border p-3" value={form.password} onChange={e => setForm({...form, password:e.target.value})} />
            <input required type="password" minLength={8} placeholder="Confirm password" className="rounded-xl border p-3" value={form.password_confirmation} onChange={e => setForm({...form, password_confirmation:e.target.value})} />
          </>}
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Store access</h3>
            <span className="text-xs text-gray-500">Select the stores this account can access.</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map(store => (
              <label key={store.id} className="flex items-center gap-2 rounded-xl border p-3 text-sm">
                <input type="checkbox" checked={form.admin_store_ids.includes(Number(store.id))} onChange={e => setForm(old => ({...old, admin_store_ids: e.target.checked ? [...old.admin_store_ids, Number(store.id)] : old.admin_store_ids.filter(id => id !== Number(store.id))}))} />
                {store.name}
              </label>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Module permissions</h3>
            <span className="text-xs text-gray-500">{form.admin_permissions.length} selected</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 rounded-xl border p-3 text-sm hover:bg-gray-50">
                <input type="checkbox" checked={form.admin_permissions.includes(key)} onChange={() => togglePermission(key)} />
                {label}
              </label>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#b51f26] px-5 py-3 font-semibold text-white disabled:opacity-60">
            {saving ? <Loader2 className="animate-spin" size={17} /> : editing ? <Save size={17} /> : <UserPlus size={17} />}
            {editing ? 'Save permissions' : 'Create account'}
          </button>
          <p className="self-center text-xs text-gray-500">Superadmin accounts cannot be created or assigned from this screen.</p>
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b p-5">
          <Users size={20} />
          <h2 className="font-semibold">Team accounts</h2>
          <span className="ml-auto rounded-full bg-gray-100 px-3 py-1 text-xs">{rows.length} accounts</span>
        </div>
        {loading ? <div className="p-10 text-center text-gray-500">Loading team accounts…</div> : rows.length === 0 ? <div className="p-10 text-center text-gray-500">No staff accounts yet.</div> : (
          <div className="divide-y">
            {rows.map(person => (
              <div key={person.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{person.name}</p>
                  <p className="truncate text-sm text-gray-500">{person.email}</p>
                  <p className="mt-1 text-xs capitalize text-gray-500">{person.role.replace('_', ' ')} · {(person.admin_permissions || []).length} permissions</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs ${person.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{person.is_active ? 'Active' : 'Inactive'}</span>
                {(isSuperadmin || !['admin', 'superadmin', 'super_admin'].includes(person.role)) && <button onClick={() => edit(person)} className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">Manage access</button>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
