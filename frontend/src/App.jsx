import { Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Home from './pages/Home.jsx'
import Shop from './pages/Shop.jsx'
import ProductDetail from './pages/ProductDetail.jsx'
import Cart from './pages/Cart.jsx'
import Checkout from './pages/Checkout.jsx'
import OrderSuccess from './pages/OrderSuccess.jsx'
import { Login, Register } from './pages/AuthForms.jsx'
import { Account, OrderDetail, Orders, RequireAuth } from './pages/Account.jsx'
import StaticPage from './pages/StaticPage.jsx'
import NotFound from './pages/NotFound.jsx'
import AdminLayout from './admin/AdminLayout.jsx'
import Dashboard from './admin/Dashboard.jsx'
import AdminProducts from './admin/Products.jsx'
import ProductForm from './admin/ProductForm.jsx'
import { Orders as AdminOrders, OrderDetail as AdminOrderDetail, Invoice } from './admin/Orders.jsx'
import Customers from './admin/Customers.jsx'
import Coupons from './admin/Coupons.jsx'
import Categories from './admin/Categories.jsx'
import Settings from './admin/Settings.jsx'
import Images from './admin/Images.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="shop/:category" element={<Shop />} />
        <Route path="search" element={<Shop />} />
        <Route path="product/:slug" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order-success" element={<OrderSuccess />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route element={<RequireAuth />}>
          <Route path="account" element={<Account />} />
          <Route path="account/orders" element={<Orders />} />
          <Route path="account/orders/:orderNumber" element={<OrderDetail />} />
        </Route>
        <Route path="about" element={<StaticPage kind="about" />} />
        <Route path="contact" element={<StaticPage kind="contact" />} />
        <Route path="shipping-policy" element={<StaticPage kind="shipping" />} />
        <Route path="return-policy" element={<StaticPage kind="returns" />} />
        <Route path="privacy-policy" element={<StaticPage kind="privacy" />} />
        <Route path="terms" element={<StaticPage kind="terms" />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/admin/login" element={<Login admin />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="categories" element={<Categories />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:id" element={<AdminOrderDetail />} />
        <Route path="orders/:id/invoice" element={<Invoice />} />
        <Route path="customers" element={<Customers />} />
        <Route path="coupons" element={<Coupons />} />
        <Route path="images" element={<Images />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
