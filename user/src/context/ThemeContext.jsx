import {
    createContext,
    useContext,
    useEffect,
    useState 
} from "react";

const ThemeContext = createContext(null);

const STORAGE_KEY = "shopors_user_theme";

// THEME PROVIDER

export const ThemeProvider = ({ children }) => {

    // Get saved theme from localStorage

    const [theme, setTheme] = useState(() => {
        const savedTheme = localStorage.getItem(STORAGE_KEY);

        return savedTheme === "dark" || savedTheme === "light"
            ? savedTheme
            : "light";
    });

    // APPLY THEME TO WEBSITE

    useEffect(() => {
        const root = document.documentElement;

        if (theme === "dark") {
            root.classList.add("dark");
        }
        else {
            root.classList.remove("dark");
        }

        // Save theme preference   

        localStorage.setItem(STORAGE_KEY, theme);
    }, [theme]);

    // TOGGLE THEME

    const toggleTheme = () => {
        setTheme((previousTheme) =>
            previousTheme === "light" ? "dark" : "light"
        );
    };

    // SET SPECIFIC THEME

    const changeTheme = (newTheme) => {
        if (newTheme === "light" || newTheme === "dark") {  
            setTheme(newTheme);
        }
    };

    return (
        <ThemeContext.Provider
            value={{
                theme,
                toggleTheme,
                changeTheme,
                isDark: theme === "dark",
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
};

// CUSTOM THEME HOOK

export const useTheme = () => {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new   Error(
            "useTheme must be used inside ThemeProvider"
        );
    }

    return context;
};