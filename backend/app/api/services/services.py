from sqlalchemy import create_engine, text
from app.config import DATABASE_URL
from datetime import datetime
from http import HTTPStatus
from flask import abort
from app.rag import criar_chain_rag
import traceback

# ==============================
# CONEXÃO COM BANCO SQL
# ==============================

engine = create_engine(DATABASE_URL)


# ==============================
# INICIAR RAG
# ==============================

rag_chain = criar_chain_rag()


# ==============================
# GERAR RESPOSTA LLM
# ==============================

def gerarRespostasLLM(pergunta):

    try:

        if not pergunta or not pergunta.strip():
            return {"erro": "Pergunta vazia"}, 400

        if rag_chain is None:
            return {"erro": "RAG não carregado"}, 500

        # ======================
        # CHAMAR RAG
        # ======================

        output = rag_chain.invoke({
            "question": pergunta
        })

        print("OUTPUT RAG:", output)

        resposta = None
        fontes = []

        # Caso retorne dict
        if isinstance(output, dict):

            resposta = output.get("result") or output.get("answer")

            docs = output.get("source_documents", [])

            for doc in docs:

                fonte_info = f"{doc.metadata.get('categoria','')}/{doc.metadata.get('arquivo','')}"
                fontes.append(fonte_info)

        else:

            resposta = getattr(output, "result", None) or getattr(output, "answer", None)

        if not resposta:
            return {"erro": "LLM não retornou resposta"}, 500

        # ======================
        # SALVAR NO BANCO
        # ======================

        try:

            with engine.connect() as conn:

                result = conn.execute(
                    text("""
                        INSERT INTO dados (data, pergunta, resposta)
                        VALUES (:data, :pergunta, :resposta)
                    """),
                    {
                        "data": datetime.now(),
                        "pergunta": pergunta,
                        "resposta": resposta
                    }
                )

                conn.commit()

                inserted_id = result.lastrowid

                return {
                    "id": inserted_id,
                    "resposta": resposta,
                    "fontes": fontes
                }

        except Exception as sql_error:

            print("ERRO SQL:", sql_error)

            return {
                "resposta": resposta,
                "fontes": fontes,
                "aviso": "Resposta gerada mas não salva no banco"
            }

    except Exception as e:

        tb = traceback.format_exc()

        print("ERRO GERAL:", tb)

        return {
            "erro": str(e),
            "detalhes": tb
        }, 500


# ==============================
# OBTER UM REGISTRO
# ==============================

def obterDados(id):

    with engine.connect() as conn:

        result = conn.execute(
            text("SELECT id, data, resposta FROM dados WHERE id = :id"),
            {"id": id}
        ).fetchone()

        if result is None:
            abort(HTTPStatus.BAD_REQUEST, "Documento não encontrado.")

        return {
            "id": result.id,
            "data": result.data.isoformat() if isinstance(result.data, datetime) else str(result.data),
            "resposta": result.resposta
        }


# ==============================
# LISTAR TODOS
# ==============================

def listarTodos():

    with engine.connect() as conn:

        results = conn.execute(
            text("SELECT id, data, pergunta, resposta FROM dados ORDER BY data DESC")
        ).fetchall()

        lista = []

        for row in results:

            lista.append({
                "id": row.id,
                "data": row.data.isoformat() if isinstance(row.data, datetime) else str(row.data),
                "pergunta": row.pergunta,
                "resposta": row.resposta
            })

        return {"Dados": lista}


# ==============================
# ATUALIZAR RESPOSTA
# ==============================

def atualizarResposta(id):

    with engine.connect() as conn:

        result = conn.execute(
            text("SELECT pergunta FROM dados WHERE id = :id"),
            {"id": id}
        ).fetchone()

        if result is None:
            abort(HTTPStatus.BAD_REQUEST, "Documento não encontrado.")

        pergunta = result.pergunta

        nova_saida = rag_chain.invoke({
            "question": pergunta
        })

        if isinstance(nova_saida, dict):
            novaResposta = nova_saida.get("result") or nova_saida.get("answer")
        else:
            novaResposta = getattr(nova_saida, "result", None) or getattr(nova_saida, "answer", None)

        conn.execute(
            text("""
                UPDATE dados
                SET resposta = :resposta,
                    data = :data
                WHERE id = :id
            """),
            {
                "resposta": novaResposta,
                "data": datetime.now(),
                "id": id
            }
        )

        conn.commit()

        return {"Mensagem": "Resposta atualizada com sucesso."}


# ==============================
# DELETAR REGISTRO
# ==============================

def deletarRegistro(id):

    with engine.connect() as conn:

        result = conn.execute(
            text("DELETE FROM dados WHERE id = :id"),
            {"id": id}
        )

        conn.commit()

        if result.rowcount == 0:
            abort(HTTPStatus.BAD_REQUEST, "Documento não encontrado.")

        return {"Mensagem": "Registro deletado com sucesso."}