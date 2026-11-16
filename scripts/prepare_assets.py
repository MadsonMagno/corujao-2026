import csv
import json
import re
from pathlib import Path

import pandas as pd
import requests
from PIL import Image, ImageOps

PROJECT = Path(__file__).resolve().parents[1]
OLD = Path(r"D:\dados_corujao")
FOTOS = PROJECT / "assets" / "fotos"
ELOS = PROJECT / "assets" / "elos"
CAMPEOES = PROJECT / "assets" / "campeoes"
ICONES = PROJECT / "assets" / "icones"
FONTES = PROJECT / "assets" / "fonts"
DATA = PROJECT / "data"

ROTAS = {
    "Rodolfo": "SUPPORT",
    "Gabriel": "ADC",
    "Henrique": "MID",
    "Arthur": "JUNGLE",
    "Victor": "MID",
    "Madson": "SUPPORT",
    "Bruno": "TOP",
    "Matheus": "TOP",
    "Esthevann": "JUNGLE",
    "Bryan": "ADC",
}

IDS = {
    "Rodolfo": "rodolfo",
    "Gabriel": "gabriel",
    "Henrique": "henrique",
    "Arthur": "arthur",
    "Victor": "victor",
    "Madson": "madson",
    "Bruno": "bruno",
    "Matheus": "matheus",
    "Esthevann": "esthevann",
    "Bryan": "bryan",
}

FALLBACK_CHAMPS = {
    "Nunu e Willump": "Nunu",
    "Kai'Sa": "Kaisa",
    "Vel'Koz": "Velkoz",
    "Cho'Gath": "Chogath",
    "Miss Fortune": "MissFortune",
    "Master Yi": "MasterYi",
    "Jarvan IV": "JarvanIV",
    "Lee Sin": "LeeSin",
    "Renata Glasc": "Renata",
    "Wukong": "MonkeyKing",
}


def baixar(url, destino):
    if destino.exists():
        return
    resposta = requests.get(url, timeout=60)
    resposta.raise_for_status()
    destino.write_bytes(resposta.content)


def preparar_fotos():
    for nome, ident in IDS.items():
        origem = OLD / "assets" / "fotos" / f"{ident}.jpg"
        destino = FOTOS / f"{ident}.webp"
        if not origem.exists():
            continue
        imagem = Image.open(origem).convert("RGB")
        imagem = ImageOps.fit(imagem, (800, 1000), method=Image.Resampling.LANCZOS, centering=(0.5, 0.22))
        imagem.save(destino, "WEBP", quality=88, method=6)


def preparar_elos():
    for origem in (OLD / "assets" / "borders").glob("emblem_*.png"):
        tier = origem.stem.replace("emblem_", "")
        destino = ELOS / f"{tier}.webp"
        imagem = Image.open(origem).convert("RGBA")
        largura = 256
        altura = int(imagem.height * (largura / imagem.width))
        imagem = imagem.resize((largura, altura), Image.Resampling.LANCZOS)
        imagem.save(destino, "WEBP", quality=92, method=6)


def carregar_campeoes(versao):
    url = f"https://ddragon.leagueoflegends.com/cdn/{versao}/data/pt_BR/champion.json"
    dados = requests.get(url, timeout=60).json()["data"]
    por_nome = {v["name"]: v["id"] for v in dados.values()}
    return por_nome


def chave_campeao(nome, por_nome):
    if nome in por_nome:
        return por_nome[nome]
    if nome in FALLBACK_CHAMPS:
        return FALLBACK_CHAMPS[nome]
    return re.sub(r"[^A-Za-z0-9]", "", nome)


def preparar_fontes():
    url = "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700;800&display=swap"
    agente = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    css = requests.get(url, headers={"User-Agent": agente}, timeout=60).text
    urls = list(dict.fromkeys(re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", css)))
    for indice, fonte_url in enumerate(urls):
        nome = f"fonte-{indice}.woff2"
        baixar(fonte_url, FONTES / nome)
        css = css.replace(fonte_url, nome)
    (FONTES / "fonts.css").write_text(css, encoding="utf-8")


def preparar_players(versao, por_nome):
    tabela = pd.read_csv(OLD / "data" / "jogadores_v1.csv")
    jogadores = []
    for _, linha in tabela.iterrows():
        nome = str(linha["Nome"]).strip()
        ident = IDS.get(nome, nome.lower())
        tier = str(linha.get("Tier", "UNRANKED")).upper()
        mains = []
        for numero in (1, 2, 3):
            campeao = str(linha.get(f"Main{numero}_Nome", "")).strip()
            pontos = int(linha.get(f"Main{numero}_Pts", 0) or 0)
            if not campeao or campeao.lower() == "nan":
                continue
            chave = chave_campeao(campeao, por_nome)
            splash = CAMPEAO_ARQUIVO(chave)
            baixar(f"https://ddragon.leagueoflegends.com/cdn/img/champion/splash/{chave}_0.jpg", splash)
            mains.append({"nome": campeao, "id": chave, "pts": pontos, "splash": f"assets/campeoes/{chave}.jpg"})
        icon_id = int(linha.get("IconID", 0) or 0)
        if icon_id:
            baixar(
                f"https://ddragon.leagueoflegends.com/cdn/{versao}/img/profileicon/{icon_id}.png",
                ICONES / f"{icon_id}.png",
            )
        jogadores.append(
            {
                "id": ident,
                "nome": nome,
                "nick": str(linha.get("Riot ID", "")).strip(),
                "foto": f"assets/fotos/{ident}.webp",
                "rota": ROTAS.get(nome, "MID"),
                "capitao": bool(linha.get("Capitão", False)),
                "elo": str(linha.get("Elo", "UNRANKED")).strip(),
                "tier": tier,
                "rank": str(linha.get("Rank", "")).strip(),
                "pdl": int(linha.get("PDL", 0) or 0),
                "winrate": float(linha.get("Winrate", 0) or 0),
                "wins": int(linha.get("Wins", 0) or 0),
                "losses": int(linha.get("Losses", 0) or 0),
                "nivel": int(linha.get("Nível", 0) or 0),
                "iconId": icon_id,
                "icone": f"assets/icones/{icon_id}.png" if icon_id else "",
                "mmr": round(float(linha.get("MMR_Score", 1000) or 1000), 1),
                "mains": mains,
                "veterano": bool(linha.get("Veterano", False)),
                "hotstreak": bool(linha.get("HotStreak", False)),
                "inativo": bool(linha.get("Inactive", False)),
            }
        )
    jogadores.sort(key=lambda item: item["mmr"], reverse=True)
    (DATA / "players.json").write_text(json.dumps(jogadores, ensure_ascii=False, indent=2), encoding="utf-8")
    with (DATA / "roster.csv").open("w", newline="", encoding="utf-8") as arquivo:
        escritor = csv.writer(arquivo)
        escritor.writerow(["nome", "nick", "foto", "rota", "capitao"])
        for jogador in jogadores:
            escritor.writerow([jogador["nome"], jogador["nick"], f"{jogador['id']}.jpg", jogador["rota"], "sim" if jogador["capitao"] else "nao"])


def CAMPEAO_ARQUIVO(chave):
    return CAMPEOES / f"{chave}.jpg"


def preparar_historico():
    historico = json.loads((OLD / "data" / "match_history.json").read_text(encoding="utf-8"))
    ranking = json.loads((OLD / "data" / "ranking_geral.json").read_text(encoding="utf-8"))
    agregados = {}
    detalhes = []
    for partida in historico:
        for jogador in partida["players"]:
            nome = jogador["Nome"]
            item = agregados.setdefault(
                nome,
                {
                    "nome": nome,
                    "pontos": int(ranking.get(nome, 0)),
                    "jogos": 0,
                    "vitorias": 0,
                    "kills": 0,
                    "deaths": 0,
                    "assists": 0,
                    "dano": 0,
                    "farm": 0,
                    "mvps": 0,
                    "bagres": 0,
                    "melhorScore": 0,
                    "scoreTotal": 0,
                },
            )
            item["jogos"] += 1
            item["vitorias"] += 1 if jogador.get("Win") else 0
            try:
                kills, deaths, assists = map(int, str(jogador.get("KDA", "0/0/0")).split("/"))
            except ValueError:
                kills, deaths, assists = 0, 0, 0
            item["kills"] += kills
            item["deaths"] += deaths
            item["assists"] += assists
            item["dano"] += int(jogador.get("Dano", 0) or 0)
            item["farm"] += int(jogador.get("Farm", 0) or 0)
            score = float(jogador.get("Performance_Score", 0) or 0)
            item["scoreTotal"] += score
            item["melhorScore"] = max(item["melhorScore"], score)
            if partida.get("mvp") == nome:
                item["mvps"] += 1
            if partida.get("bagre") == nome:
                item["bagres"] += 1
        detalhes.append(
            {
                "id": partida.get("game_id"),
                "data": partida.get("date"),
                "mvp": partida.get("mvp"),
                "bagre": partida.get("bagre"),
                "jogadores": len(partida.get("players", [])),
            }
        )
    for item in agregados.values():
        item["kda"] = round((item["kills"] + item["assists"]) / max(1, item["deaths"]), 2)
        item["winrate"] = round((item["vitorias"] / max(1, item["jogos"])) * 100, 1)
        item["scoreMedio"] = round(item["scoreTotal"] / max(1, item["jogos"]), 1)
    ordenado = sorted(
        agregados.values(),
        key=lambda item: (item["pontos"], item["vitorias"], item["kda"]),
        reverse=True,
    )
    recordes = {
        "maiorScore": max(agregados.values(), key=lambda item: item["melhorScore"], default={}),
        "maisKills": max(agregados.values(), key=lambda item: item["kills"], default={}),
        "maisDano": max(agregados.values(), key=lambda item: item["dano"], default={}),
        "maisAssistencias": max(agregados.values(), key=lambda item: item["assists"], default={}),
        "maisFarm": max(agregados.values(), key=lambda item: item["farm"], default={}),
    }
    saida = {
        "edicao": "Corujão 2025",
        "partidas": len(historico),
        "campeao": ordenado[0]["nome"] if ordenado else "",
        "bagre": ordenado[-1]["nome"] if ordenado else "",
        "podio": ordenado[:3],
        "classificacao": ordenado,
        "recordes": recordes,
        "partidasDetalhe": list(reversed(detalhes)),
    }
    (DATA / "history-2025.json").write_text(json.dumps(saida, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    versao = requests.get("https://ddragon.leagueoflegends.com/api/versions.json", timeout=60).json()[0]
    por_nome = carregar_campeoes(versao)
    preparar_fotos()
    preparar_elos()
    preparar_fontes()
    preparar_players(versao, por_nome)
    preparar_historico()
    (DATA / "ddragon-version.txt").write_text(versao, encoding="utf-8")


if __name__ == "__main__":
    main()
