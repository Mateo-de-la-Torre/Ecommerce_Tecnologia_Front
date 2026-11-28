import { useEffect, useState } from "react";
import { AuthenticationContext } from "./auth.context";
import { decodeToken } from "../../Utils/auth";
import { TOKEN_KEY, setUnauthorizedHandler } from "../api";

const tokenValue = TOKEN_KEY;
const storedToken = localStorage.getItem(tokenValue);
// Asegurarse de que storedToken sea null si está vacío o inválido
const initialUser =
  storedToken && storedToken.trim() ? decodeToken(storedToken) : null;
const validToken = initialUser ? storedToken : null;
if (!validToken) localStorage.removeItem(tokenValue);

export const AuthenticationContextProvider = ({ children }) => {
  const [token, setToken] = useState(validToken);
  const [user, setUser] = useState(initialUser);
  const [sessionExpired, setSessionExpired] = useState(false);
  const isAuthenticated = !!user;

  const handleUserLogin = (token) => {
    localStorage.setItem(tokenValue, token);
    setToken(token);
    setUser(decodeToken(token));
    setSessionExpired(false);
  };

  const handleUserLogout = () => {
    localStorage.removeItem(tokenValue);
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    if (!user?.exp) return;

    const msUntilExpiration = user.exp * 1000 - Date.now();
    const timer = setTimeout(() => {
      handleUserLogout();
      setSessionExpired(true);
    }, Math.max(msUntilExpiration, 0));

    return () => clearTimeout(timer);
  }, [user]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleUserLogout();
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(() => {});
  }, []);

  return (
    <AuthenticationContext
      value={{
        token,
        user,
        handleUserLogin,
        handleUserLogout,
        isAuthenticated,
        sessionExpired,
      }}
    >
      {children}
    </AuthenticationContext>
  );
};
