import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token) {
      setUser(savedUser ? JSON.parse(savedUser) : { token });
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user: userData } = res.data;
    localStorage.setItem('token', token);
    const activeUser = userData || { email };
    localStorage.setItem('user', JSON.stringify(activeUser));
    setUser(activeUser);
    return res.data;
  };

  const signup = async (emailOrName, passwordOrEmail, maybePassword) => {
    const payload = maybePassword
      ? { name: emailOrName, email: passwordOrEmail, password: maybePassword }
      : { email: emailOrName, password: passwordOrEmail };

    const res = await api.post('/auth/signup', payload);
    const { token, user: userData } = res.data;
    localStorage.setItem('token', token);
    const activeUser = userData || { email: payload.email };
    localStorage.setItem('user', JSON.stringify(activeUser));
    setUser(activeUser);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
