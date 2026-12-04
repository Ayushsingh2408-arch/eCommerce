import { AlertTriangle, RefreshCw } from 'lucide-react';
import { HashRouter, Route, Routes, Navigate } from 'react-router-dom';
import { Footer } from './components/Footer.jsx';
import { Navbar } from './components/Navbar.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { StoreProvider, useStore } from './context/StoreContext.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { LoginPage, ProfilePage, RegisterPage } from './pages/AuthPages.jsx';
import { CartPage } from './pages/CartPage.jsx';
import { CheckoutPage } from './pages/CheckoutPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.jsx';
import { OrderDetailPage } from './pages/OrderDetailPage.jsx';
import { OrdersPage } from './pages/OrdersPage.jsx';
import { ProductDetailPage } from './pages/ProductDetailPage.jsx';
import { ShopPage } from './pages/ShopPage.jsx';

function AppShell() {
  const { loading, loadError, retryLoad } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {loading ? (
          <div className="py-24 text-center space-y-3">
            <div className="h-10 w-10 border-4 border-slate-200 border-t-sky-600 rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-500">Loading NovaCart Storefront...</p>
          </div>
        ) : loadError ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-12 space-y-4">
            <AlertTriangle className="h-12 w-12 text-rose-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Unable to Load Store
            </h1>
            <p className="text-sm text-slate-500">{loadError}</p>
            <button
              type="button"
              onClick={retryLoad}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Loading
            </button>
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/product/:productId" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:orderId" element={<OrderDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>

      <Footer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </HashRouter>
  );
}
