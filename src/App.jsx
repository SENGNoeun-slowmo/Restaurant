import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./Container/POS";
import "./App.css";

function App() {

  return (
    <BrowserRouter>
      <Routes path="/" element={<Home />}>
        <Route path="/" element={<Home />}></Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
