import "@fortawesome/fontawesome-free/css/all.min.css";
import "./site/style.css";
import "./site/enhancements.css";
import "./site/polish.css";
import "./site/motion.css";
import "./site/scrollbars.css";
import "./site/components/monitoring.css";
import "./site/mobile.css";
import "./site/components/mobile-navigation.css";
import "./styles/routemaps.css";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);
