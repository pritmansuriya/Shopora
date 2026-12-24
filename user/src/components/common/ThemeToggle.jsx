import { Sun, Moon } from "lucide-react";

import { useTheme } from "../../context/ThemeContext";

export const ThemeToggle = () => {

    const {theme, toggleTheme} = useTheme();

    const isDark = theme === "dark";

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={
                isDark
                    ? "Switch to light mode"
                    : "Switch to dark mode"
            }
            title={
                isDark
                    ? "Switch to Light Mode"
                    : "Switch to Dark Mode"
            }
            className="group relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-all duration-300 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 dark:border-gray-700 dark:bg-gray-800 dark:text-yellow-400 dark:hover:border-purple-500 dark:hover:bg-gray-700"
        >
            {isDark ? (
                <Sun
                    size={20}
                    className="transition-transform duration-300 group-hover:rotate-45"
                />
            ) : (
                <Moon
                    size={20}
                    className="transition-transform duration-300 group-hover:-rotate-12"
                />
            )}
        </button>
    );
};

export default ThemeToggle; 