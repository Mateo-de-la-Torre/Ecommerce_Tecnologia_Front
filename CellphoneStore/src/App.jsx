import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import Home from "./components/Home/Home";
import ContactForm from "./components/ContactForm/ContactForm";
import Layout from "./components/Layout/Layout";
import FaqAccordion from "./components/FAQ/FaqAccordion";
import Products from "./components/Products/Products";
import ProductDetail from "./components/ProductDetail/ProductDetail";
import { ToastContainer } from "react-toastify";
import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";
import ChangePassword from "./components/Auth/ChangePassword";
import ForgotPassword from "./components/Auth/ForgotPassword";
import ResetPassword from "./components/Auth/ResetPassword";
import Inventory from "./components/Products/Inventory";
import Orders from "./components/Orders/Orders";
import MyOrders from "./components/MyOrders/MyOrders";
import Users from "./components/Users/Users";
import Categories from "./components/Categories/Categories";
import { AuthenticationContextProvider } from "./components/Services/Auth/AuthContextProvider";
import { CartProvider } from "./components/Cart/ProviderCart";
import CheckoutConfirmation from "./components/Cart/CheckoutConfirmation";
import {
  ProtectedRoute,
  CustomerRoute,
  GuestRoute,
} from "./components/ProtectedRoute/ProtectedRoute";
import NotFound from "./components/NotFound/NotFound";
import CartForm from "./components/Cart/CartForm";
import { productsApi, categoriesApi } from "./components/Services/api";

function App() {
  const [products, setProducts] = useState([]);
  const [productsStatus, setProductsStatus] = useState("loading");
  const [categories, setCategories] = useState([]);

  const loadProducts = useCallback(() => {
    productsApi
      .getAll()
      .then((data) => {
        setProducts([...data]);
        setProductsStatus("ready");
      })
      .catch((error) => {
        console.log(error);
        setProductsStatus("error");
      });
  }, []);

  const retryProducts = () => {
    setProductsStatus("loading");
    loadProducts();
  };

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    categoriesApi
      .getAll()
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch((error) => console.log(error));
  }, []);

  const catalogStatus = products.length > 0 ? "ready" : productsStatus;

  // La tienda (Home/Products) solo muestra productos activos; el panel de
  // Inventario sigue recibiendo la lista completa para poder reactivarlos.
  const activeCategories = useMemo(
    () => categories.filter((category) => category.active),
    [categories],
  );
  const storeProducts = useMemo(() => {
    const inactiveIds = new Set(
      categories.filter((category) => !category.active).map((category) => category.id),
    );
    return products.map((product) =>
      inactiveIds.has(product.categoryId) ? { ...product, active: false } : product,
    );
  }, [products, categories]);
  const activeProducts = storeProducts.filter((product) => product.active);

  return (
    <>
      <AuthenticationContextProvider>
        <CartProvider products={storeProducts}>
          <BrowserRouter>
            <ToastContainer
              position="bottom-center"
              autoClose={2500}
              hideProgressBar
              newestOnTop
              limit={3}
            />
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<Navigate to="/home" replace />} />
                <Route
                  path="/home"
                  element={
                    <Home
                      productList={activeProducts}
                      status={catalogStatus}
                      onRetry={retryProducts}
                    />
                  }
                />
                <Route
                  path="/products"
                  element={
                    <Products
                      productList={activeProducts}
                      categories={activeCategories}
                      status={catalogStatus}
                      onRetry={retryProducts}
                    />
                  }
                />
                <Route
                  path="/products/:id"
                  element={
                    <ProductDetail
                      productList={activeProducts}
                      categories={activeCategories}
                      status={catalogStatus}
                      onRetry={retryProducts}
                    />
                  }
                />
                <Route path="/contact" element={<ContactForm />} />
                <Route path="/faq" element={<FaqAccordion />} />
                <Route
                  path="/login"
                  element={
                    <GuestRoute>
                      <Login />
                    </GuestRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <GuestRoute>
                      <Register />
                    </GuestRoute>
                  }
                />
                <Route
                  path="/forgot-password"
                  element={
                    <GuestRoute>
                      <ForgotPassword />
                    </GuestRoute>
                  }
                />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route
                  path="/change-password"
                  element={
                    <ProtectedRoute>
                      <ChangePassword />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "super-admin"]}>
                      <Orders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-orders"
                  element={
                    <ProtectedRoute allowedRoles={["user"]}>
                      <MyOrders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <ProtectedRoute allowedRoles={["super-admin"]}>
                      <Users />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/inventory"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "super-admin"]}>
                      <Inventory
                        products={products}
                        setProducts={setProducts}
                        categories={categories}
                        setCategories={setCategories}
                      />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/categories"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "super-admin"]}>
                      <Categories
                        categories={categories}
                        setCategories={setCategories}
                        products={products}
                      />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <CustomerRoute>
                      <CartForm />
                    </CustomerRoute>
                  }
                />
                <Route
                  path="/cart/checkout"
                  element={
                    <CustomerRoute>
                      <CheckoutConfirmation
                        onPurchase={loadProducts}
                        productList={activeProducts}
                        status={catalogStatus}
                        onRetry={retryProducts}
                      />
                    </CustomerRoute>
                  }
                />
              </Route>
              <Route path="*" element={<NotFound />}/>
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthenticationContextProvider>
    </>
  );
}

export default App;
