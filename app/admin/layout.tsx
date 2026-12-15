// app/admin/layout.tsx - FIXED VERSION
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  ShoppingCart, 
  BarChart3, 
  Settings,
  Tag,
  MessageSquare,
  Truck,
  CreditCard,
  Bell,
  Menu,
  X,
  LogOut,
  Shield,
  Image,
  Receipt,
  Warehouse,
  Banknote,
  FileBarChart,
  Store,
  ClipboardList,
  UserCircle,
  Wallet
} from 'lucide-react';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  isAdmin: boolean;
  is_admin?: boolean | number;
  admin_permissions?: string[] | null;
  permissions?: string[];
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  // ✅ MOVED: All hooks must be called before any conditional returns
  useEffect(() => {
    if (pathname !== '/admin/login') {
      checkAuth();
    } else {
      setLoading(false);
    }
  }, [pathname]);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      if (!token || !storedUser) {
        router.replace('/admin/login');
        return;
      }
      const userData = JSON.parse(storedUser);
      const allowedRoles = ['superadmin', 'super_admin', 'admin', 'staff'];
      if (!allowedRoles.includes(String(userData.role || '').toLowerCase())) {
        router.replace('/admin/login');
        return;
      }
      setUser({
        ...userData,
        id: userData.id,
        name: userData.name || 'Team member',
        email: userData.email || '',
        role: String(userData.role).toLowerCase(),
        isAdmin: true,
        is_admin: true,
      });
    } catch (error) {
      console.error('Admin authentication check failed:', error);
      localStorage.removeItem('user');
      router.replace('/admin/login');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/admin/login');
  };

  const navigation = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, permission: 'dashboard.view' },

    { name: 'POS', href: '/admin/pos', icon: ShoppingCart, permission: 'pos.access' },
    { name: 'Transactions', href: '/admin/transactions', icon: Receipt, permission: 'transactions.view' },
    { name: 'Inventory', href: '/admin/inventory', icon: Warehouse, permission: 'inventory.manage' },
    { name: 'Expiry & Batches', href: '/admin/expiry', icon: Package, permission: 'inventory.manage' },
    { name: 'Stock Transfers', href: '/admin/stock-transfers', icon: Truck, permission: 'inventory.manage' },
    { name: 'Purchases', href: '/admin/purchases', icon: ClipboardList, permission: 'purchases.manage' },
    { name: 'Suppliers', href: '/admin/suppliers', icon: Truck, permission: 'suppliers.manage' },
    { name: 'Expenses', href: '/admin/expenses', icon: Banknote, permission: 'expenses.manage' },
    { name: 'Banking', href: '/admin/banking', icon: CreditCard, permission: 'banking.view' },
    { name: 'Stores', href: '/admin/stores', icon: Store, permission: 'settings.manage' },

    { name: 'Products', href: '/admin/products', icon: Package, permission: 'products.manage' },
    { name: 'Sales & Orders', href: '/admin/orders', icon: ShoppingCart, permission: 'sales.view' },
    { name: 'Customers', href: '/admin/customers', icon: Users, permission: 'customers.manage' },
    { name: 'Credit Accounts', href: '/admin/credit', icon: Wallet, permission: 'customers.manage' },
    { name: 'Staff & Roles', href: '/admin/staff', icon: Shield, permission: 'staff.manage' },
    { name: 'Reports', href: '/admin/analytics', icon: FileBarChart, permission: 'reports.view' },
    { name: 'Deliveries', href: '/admin/deliveries', icon: Truck, permission: 'deliveries.manage' },
    { name: 'Categories', href: '/admin/categories', icon: Tag, permission: 'products.manage' },
    { name: 'Promotions', href: '/admin/promotions', icon: Tag, permission: 'marketing.manage' },
    { name: 'Banners', href: '/admin/banners', icon: Image, permission: 'marketing.manage' },
    { name: 'Reviews', href: '/admin/reviews', icon: MessageSquare, permission: 'reviews.manage' },
    { name: 'Support', href: '/admin/support', icon: MessageSquare, permission: 'support.manage' },
    { name: 'Payments', href: '/admin/payments', icon: CreditCard, permission: 'finance.view' },
    { name: 'Notifications', href: '/admin/notifications', icon: Bell, permission: 'dashboard.view' },
    { name: 'Settings', href: '/admin/settings', icon: Settings, permission: 'settings.manage' },
  ];
  const role = String(user?.role || '').toLowerCase();
  const isSuperadmin = role === 'superadmin' || role === 'super_admin';
  const assignedPermissions = user?.admin_permissions || user?.permissions || [];
  const canSee = (permission: string) => {
    if (permission === 'staff.manage' && !isSuperadmin && role !== 'admin') return false;
    return isSuperadmin || (role === 'admin' && user?.admin_permissions == null) || assignedPermissions.includes(permission);
  };
  const visibleNavigation = navigation.filter(item => canSee(item.permission));

  // ✅ MOVED: Favicon links to a separate component to avoid hook issues
  const FaviconLinks = () => (
    <>
      <link rel="icon" href="/favicon.ico" sizes="any" />
      <link rel="icon" href="/logo.jpeg" type="image/jpeg" sizes="any" />
      <link rel="apple-touch-icon" href="/logo.jpeg" />
      <link rel="manifest" href="/site.webmanifest" />
    </>
  );

  // ✅ HANDLED: Check for login page after all hooks
  if (pathname === '/admin/login') {
    return (
      <>
        <FaviconLinks />
        <div className="min-h-screen bg-gray-50">
          {children}
        </div>
      </>
    );
  }

  // Loading state
  if (loading) {
    return (
      <>
        <FaviconLinks />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading admin panel...</p>
          </div>
        </div>
      </>
    );
  }

  // No user data
  if (!user) {
    return (
      <>
        <FaviconLinks />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading user data...</p>
          </div>
        </div>
      </>
    );
  }

  // Check admin status
  const isAdmin = ['superadmin', 'super_admin', 'admin', 'staff'].includes(String(user.role).toLowerCase());

  if (!isAdmin) {
    return (
      <>
        <FaviconLinks />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center max-w-md">
            <Shield className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
            <p className="text-gray-600 mb-4">Admin privileges required</p>
            <button
              onClick={() => router.push('/admin/login')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Go to Admin Login
            </button>
          </div>
        </div>
      </>
    );
  }

  // Main layout render
  return (
    <>
      <FaviconLinks />
      <div className="min-h-screen bg-gray-50">
        {/* Sidebar for mobile */}
        <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-0 flex flex-col bg-slate-50 shadow-lg">
            <div className="flex items-center justify-between h-16 px-4 border-b">
              <span className="text-xl font-bold text-gray-900">Lando</span>
              <button onClick={() => setSidebarOpen(false)} className="p-2">
                <X size={24} />
              </button>
            </div>
            <nav className="mt-5 grid flex-1 grid-cols-3 content-start gap-3 overflow-y-auto px-4 pb-5">
              {visibleNavigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex min-h-28 flex-col items-center justify-center gap-3 rounded-2xl border bg-white px-2 py-4 text-center text-sm font-medium shadow-sm ${
                      pathname === item.href || pathname.startsWith(`${item.href}/`)
                        ? 'border-red-300 bg-red-50 text-red-700'
                        : 'border-gray-200 text-gray-800 hover:bg-gray-100'
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={25} className="shrink-0" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t bg-white p-4">
              <div className="flex items-center">
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500 capitalize">{user?.role?.replace('_', ' ')}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="flex items-center w-full px-3 py-2 mt-4 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50"
              >
                <LogOut size={16} className="mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Static sidebar for desktop */}
        <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
          <div className="flex flex-col flex-1 min-h-0 bg-white border-r">
            <div className="flex items-center h-16 px-4 border-b">
              <h1 className="text-xl font-bold text-gray-900">Lando</h1>
            </div>
            <nav className="flex-1 py-4 overflow-y-auto">
              {visibleNavigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center px-4 py-3 text-sm font-medium ${
                      pathname === item.href || pathname.startsWith(`${item.href}/`)
                        ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-600'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon size={18} className="mr-3" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t">
              <div className="flex items-center">
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500 capitalize">{user?.role?.replace('_', ' ')}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="flex items-center w-full px-3 py-2 mt-4 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50"
              >
                <LogOut size={16} className="mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="lg:pl-64">
          <div className="sticky top-0 z-40 flex items-center h-16 px-4 bg-white border-b lg:hidden">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-gray-500"
            >
              <Menu size={24} />
            </button>
            <div className="ml-4">
              <h1 className="text-lg font-semibold text-gray-900">
                {visibleNavigation.find(item => 
                  pathname === item.href || 
                  pathname.startsWith(`${item.href}/`)
                )?.name || 'Admin'}
              </h1>
            </div>
            <div className="ml-auto flex items-center">
              <span className="text-sm text-gray-600 mr-4">{user?.name}</span>
              <button
                onClick={logout}
                className="text-sm text-red-600 hover:text-red-700"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>

          <main className="py-6">
            <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </>
  );
}