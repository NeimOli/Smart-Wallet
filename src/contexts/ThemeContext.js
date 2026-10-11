import React, { createContext, useState, useEffect, useContext } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState('system'); // 'light', 'dark', 'system'

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('appTheme');
      if (savedTheme) {
        setThemeMode(savedTheme);
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  };

  const updateTheme = async (mode) => {
    try {
      setThemeMode(mode);
      await AsyncStorage.setItem('appTheme', mode);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const isDarkMode = themeMode === 'system' ? systemColorScheme === 'dark' : themeMode === 'dark';

  const colors = {
    background: isDarkMode ? '#121212' : '#F8FAFC',
    card: isDarkMode ? '#1E1E1E' : '#FFFFFF',
    text: isDarkMode ? '#FFFFFF' : '#0F172A',
    textSecondary: isDarkMode ? '#A0AABF' : '#64748B',
    border: isDarkMode ? '#333333' : '#E2E8F0',
    primary: '#4F46E5',
    danger: '#EF4444',
    success: '#10B981',
    isDark: isDarkMode
  };

  return (
    <ThemeContext.Provider value={{ themeMode, updateTheme, isDarkMode, isDark: isDarkMode, colors, systemColorScheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
