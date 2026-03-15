import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import DashboardNavbar from "../components/DashboardNavbar";
import "../styles/diagnosticos.css";

const Diagnosticos: React.FC = () => {

  const [sintomas, setSintomas] = useState("");
  const [inicioSintomas, setInicioSintomas] = useState("");
  const [peso, setPeso] = useState("");
  const [altura, setAltura] = useState("");
  const [idade, setIdade] = useState("");
  const [genero, setGenero] = useState("Masculino");
  const [palpite, setPalpite] = useState("Endocardite");

  const [diagnosticos, setDiagnosticos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {

    const salvos = localStorage.getItem("diagnosticosSalvos");

    if (salvos) {
      setDiagnosticos(JSON.parse(salvos));
    }

  }, []);

  const handleSubmit = async () => {

    if (!sintomas.trim()) {
      alert("Digite pelo menos um sintoma!");
      return;
    }

    setLoading(true);

    try {

      const perguntaCompleta = `
Paciente ${genero}, ${idade} anos, peso ${peso}kg, altura ${altura}m.
Sintomas: ${sintomas}.
Início dos sintomas: ${inicioSintomas}.
Possível suspeita médica: ${palpite}.
`;

      const response = await fetch("http://localhost:8000/respostas-llm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          pergunta: perguntaCompleta
        })
      });

      const data = await response.json();

      if (!response.ok) {
        console.error(data);
        throw new Error(data.erro || "Erro no servidor");
      }

      if (!data.resposta) {
        throw new Error("Servidor não retornou diagnóstico");
      }

      const doencas = data.resposta
        .split("\n")
        .filter((linha: string) => linha.trim());

      setDiagnosticos(doencas);

      localStorage.setItem(
        "diagnosticosSalvos",
        JSON.stringify(doencas)
      );

    } catch (error) {

      console.error("Erro:", error);
      alert("Erro ao gerar diagnóstico. Veja o console.");

    } finally {

      setLoading(false);

    }

  };

  const limparDiagnosticos = () => {

    setDiagnosticos([]);
    localStorage.removeItem("diagnosticosSalvos");

  };

  return (
    <div className="diagnosticos-layout">

      <Sidebar />

      <div className="diagnosticos-content">

        <DashboardNavbar />

        <div className="diagnosticos-container">

          <div className="card">

            <h3>Digite os Sintomas:</h3>

            <textarea
              placeholder="Digite os sintomas separados por vírgula"
              value={sintomas}
              onChange={(e) => setSintomas(e.target.value)}
            />

            <div className="input-box inicio-sintomas">

              <label>Início dos Sintomas:</label>

              <input
                type="date"
                value={inicioSintomas}
                onChange={(e) => setInicioSintomas(e.target.value)}
              />

            </div>

          </div>

          <div className="inputs-row">

            <div className="input-box">

              <label>Idade:</label>

              <input
                type="number"
                value={idade}
                onChange={(e) => setIdade(e.target.value)}
              />

            </div>

            <div className="input-box">

              <label>Peso (kg):</label>

              <input
                type="number"
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
              />

            </div>

            <div className="input-box">

              <label>Altura (m):</label>

              <input
                type="number"
                value={altura}
                onChange={(e) => setAltura(e.target.value)}
              />

            </div>

            <div className="input-box">

              <label>Gênero:</label>

              <select
                value={genero}
                onChange={(e) => setGenero(e.target.value)}
              >
                <option>Masculino</option>
                <option>Feminino</option>
                <option>Outro</option>
              </select>

            </div>

          </div>

          <div className="palpite-card">

            <div>

              <h4>Seu Palpite:</h4>

              <select
                value={palpite}
                onChange={(e) => setPalpite(e.target.value)}
              >
                <option>Endocardite</option>
                <option>Pneumonia</option>
                <option>Diabetes</option>
                <option>Hipertensão</option>
              </select>

            </div>

            <button
              className="btn-enviar"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "Analisando..." : "Enviar"}
            </button>

          </div>

          {loading && (

            <div className="loading">
              <p>Analisando sintomas...</p>
            </div>

          )}

          {diagnosticos.length > 0 && (

            <div className="resultado-diagnostico">

              <h3>Possíveis Diagnósticos</h3>

              <div className="diagnosticos-lista">

                {diagnosticos.map((doenca, index) => (

                  <button
                    key={index}
                    className={
                      index === 0
                        ? "diagnostico-btn principal"
                        : "diagnostico-btn"
                    }
                  >
                    {doenca.replace("*", "").trim()}
                  </button>

                ))}

              </div>

              <button
                className="btn-limpar"
                onClick={limparDiagnosticos}
              >
                Novo Diagnóstico
              </button>

            </div>

          )}

        </div>

      </div>

    </div>
  );

};

export default Diagnosticos;