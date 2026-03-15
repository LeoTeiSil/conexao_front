import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import DashboardNavbar from "../components/DashboardNavbar";
import "../styles/pesquisar.css";

const Pesquisar: React.FC = () => {

  const [doenca, setDoenca] = useState("");

  const navigate = useNavigate();

  const pesquisarDoenca = () => {

    if (!doenca.trim()) {
      alert("Digite o nome da doença.");
      return;
    }

    navigate(`/informacoes/${doenca}`);

  };

  return (

    <div className="diagnosticos-layout">

      <Sidebar />

      <div className="diagnosticos-content">

        <DashboardNavbar />

        <div className="diagnosticos-container">

          <div className="card">

            <h3>Pesquisar Doença</h3>

            <input
              type="text"
              placeholder="Digite o nome da doença"
              value={doenca}
              onChange={(e) => setDoenca(e.target.value)}
            />

            <button className="btn-enviar" onClick={pesquisarDoenca}>
              Pesquisar
            </button>

          </div>

        </div>
      </div>
    </div>

  );
};

export default Pesquisar;