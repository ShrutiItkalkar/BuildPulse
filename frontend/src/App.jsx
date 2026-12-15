import { BrowserRouter } from "react-router-dom";
import { AppRouter } from "./app/router.jsx";

export function App() {
  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}

export default App;
