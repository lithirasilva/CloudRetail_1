import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Header() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { totalItems } = useCart();

  return (
    <header style={styles.header}>
      <div style={styles.inner}>
        <Link to="/" style={styles.logo}>
          CloudRetail
        </Link>
        <nav style={styles.nav}>
          <Link to="/" style={styles.link}>
            Home
          </Link>
          <Link to="/products" style={styles.link}>
            Products
          </Link>
          <Link to="/cart" style={styles.link}>
            Cart {totalItems > 0 && `(${totalItems})`}
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/orders" style={styles.link}>
                Orders
              </Link>
              {isAdmin && (
                <Link to="/admin" style={styles.link}>
                  Admin
                </Link>
              )}
              <span style={styles.user}>{user?.email || user?.username}</span>
              <button type="button" onClick={logout} style={styles.btn}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" style={styles.link}>
                Login
              </Link>
              <Link to="/register" style={styles.link}>
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

const styles = {
  header: {
    background: "#232f3e",
    color: "#fff",
    padding: "12px 24px",
  },
  inner: {
    maxWidth: 1200,
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    color: "#fff",
    textDecoration: "none",
    fontWeight: "bold",
    fontSize: 20,
  },
  nav: {
    display: "flex",
    alignItems: "center",
    gap: 24,
  },
  link: {
    color: "#fff",
    textDecoration: "none",
    fontSize: 14,
  },
  user: {
    fontSize: 14,
    color: "#ccc",
  },
  btn: {
    background: "transparent",
    color: "#fff",
    border: "1px solid #fff",
    padding: "6px 12px",
    cursor: "pointer",
    fontSize: 14,
  },
};
