import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bookbite_user'));
    } catch {
      return null;
    }
  });

  const login = ({ token, user }) => {
    localStorage.setItem('bookbite_token', token);
    localStorage.setItem('bookbite_user', JSON.stringify(user));
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem('bookbite_token');
    localStorage.removeItem('bookbite_user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
