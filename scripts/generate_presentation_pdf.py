import json
import os
from PIL import Image, ImageDraw, ImageFont

# Canvas dimensions (16:9 Full HD Presentation Slides)
W, H = 1920, 1080

# Load data
with open("data/edition.json", encoding="utf-8") as f:
    edition = json.load(f)
with open("data/players.json", encoding="utf-8") as f:
    players = json.load(f)
with open("data/history/players-2025.json", encoding="utf-8") as f:
    players_2025 = json.load(f)
with open("data/history-2025.json", encoding="utf-8") as f:
    history_2025 = json.load(f)

# Fonts
def get_font(size, bold=False):
    font_path = "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"
    try:
        return ImageFont.truetype(font_path, size)
    except:
        return ImageFont.load_default()

font_title = get_font(52, bold=True)
font_subtitle = get_font(26, bold=False)
font_section = get_font(20, bold=True)
font_body = get_font(22, bold=False)
font_bold = get_font(22, bold=True)
font_small = get_font(18, bold=False)
font_card_num = get_font(38, bold=True)
font_hero = get_font(84, bold=True)
font_badge = get_font(16, bold=True)

# Color Palette (Corujão dark theme)
BG_COLOR = (7, 12, 22)
CARD_BG = (13, 24, 44)
CARD_BORDER = (28, 48, 80)
GOLD = (200, 170, 110)
GOLD_BRIGHT = (245, 215, 145)
CYAN = (45, 200, 230)
WHITE = (240, 245, 255)
MUTED = (140, 160, 185)
RED = (235, 75, 75)
GREEN = (50, 205, 120)

def create_base_slide(chapter, title, subtitle):
    img = Image.new("RGB", (W, H), color=BG_COLOR)
    draw = ImageDraw.Draw(img)
    
    # Top banner bar
    draw.rectangle([60, 40, W - 60, 42], fill=CARD_BORDER)
    draw.text((60, 55), chapter.upper(), font=font_section, fill=CYAN if "PRÉ" in chapter else GOLD)
    draw.text((60, 85), title, font=font_title, fill=WHITE)
    draw.text((60, 150), subtitle, font=font_subtitle, fill=MUTED)
    
    # Footer
    draw.rectangle([60, H - 55, W - 60, H - 53], fill=CARD_BORDER)
    draw.text((60, H - 45), "CORUJÃO ANALYTICS 2026", font=font_badge, fill=MUTED)
    draw.text((W - 320, H - 45), "EDIÇÃO 2 · COMPETIÇÃO & RESENHA", font=font_badge, fill=MUTED)
    
    return img, draw

slides = []

# ==========================================
# SLIDE 1: CAPA
# ==========================================
img = Image.new("RGB", (W, H), color=BG_COLOR)
draw = ImageDraw.Draw(img)
# Glow / decorative rectangle
draw.rounded_rectangle([100, 100, W - 100, H - 100], radius=24, outline=CARD_BORDER, width=2)
draw.text((160, 200), "APRESENTAÇÃO OFICIAL · ED. 2026", font=font_section, fill=CYAN)
draw.text((160, 240), "CORUJÃO 2026", font=font_hero, fill=GOLD_BRIGHT)
draw.text((160, 350), "Estatísticas, duelos de rota, inteligência de draft e raio-x completo", font=font_subtitle, fill=WHITE)

# Key badges
badges = [
    ("ELENCO", "10 Jogadores"),
    ("FORMATO", "3 Séries MD3"),
    ("PLATAFORMA", "Summoner's Rift"),
    ("SISTEMA", "MMR & Rotas Balanceadas")
]
bx = 160
for label, val in badges:
    draw.rounded_rectangle([bx, 460, bx + 240, 570], radius=12, fill=CARD_BG, outline=CARD_BORDER, width=1)
    draw.text((bx + 20, 475), label, font=font_badge, fill=CYAN)
    draw.text((bx + 20, 510), val, font=font_bold, fill=WHITE)
    bx += 270

# Roster preview list
draw.text((160, 640), "JOGADORES CONFIRMADOS:", font=font_section, fill=GOLD)
rx, ry = 160, 680
for i, p in enumerate(players):
    draw.rounded_rectangle([rx, ry, rx + 175, ry + 75], radius=10, fill=CARD_BG, outline=CARD_BORDER, width=1)
    draw.text((rx + 15, ry + 12), p["nome"], font=font_bold, fill=WHITE)
    draw.text((rx + 15, ry + 42), f"{p['rota']} · {p['tier']}", font=font_badge, fill=MUTED)
    rx += 190
    if (i + 1) % 5 == 0:
        rx = 160
        ry += 90

draw.text((160, H - 160), "Guia oficial página a página para acompanhamento da transmissão e das partidas.", font=font_body, fill=MUTED)
slides.append(img)

# ==========================================
# SLIDE 2: O ELENCO (ROSTER)
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "1. O Elenco", "Os 10 convocados da edição divididos pelas 5 rotas oficiais")
cx, cy = 60, 210
col_w, col_h = 345, 360
for i, p in enumerate(players):
    draw.rounded_rectangle([cx, cy, cx + col_w, cy + col_h], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
    
    # Header tag
    draw.rounded_rectangle([cx + 16, cy + 16, cx + 120, cy + 44], radius=6, fill=(20, 38, 68))
    draw.text((cx + 26, cy + 20), p["rota"], font=font_badge, fill=CYAN)
    if p.get("capitao"):
        draw.rounded_rectangle([cx + 130, cy + 16, cx + 220, cy + 44], radius=6, fill=(70, 50, 15))
        draw.text((cx + 140, cy + 20), "CAPITÃO", font=font_badge, fill=GOLD)
    
    # Player Name & Nick
    draw.text((cx + 20, cy + 60), p["nome"], font=font_title, fill=WHITE)
    draw.text((cx + 20, cy + 125), p.get("nick", ""), font=font_badge, fill=MUTED)
    
    # Elo & MMR
    draw.text((cx + 20, cy + 160), f"ELO: {p.get('tier', 'UNRANKED')} {p.get('rank', '')}", font=font_bold, fill=GOLD_BRIGHT)
    draw.text((cx + 20, cy + 195), f"MMR Base: {int(p.get('mmr', 0))} pts", font=font_body, fill=WHITE)
    draw.text((cx + 20, cy + 230), f"Nível: {p.get('nivel', 0)} · WR: {p.get('winrate', 0)}%", font=font_body, fill=MUTED)
    
    # Mains
    mains = ", ".join([m["nome"] for m in p.get("mains", [])[:2]])
    draw.text((cx + 20, cy + 280), "Principais Campeões:", font=font_badge, fill=CYAN)
    draw.text((cx + 20, cy + 305), mains or "Em definição", font=font_body, fill=WHITE)
    
    cx += col_w + 18
    if (i + 1) % 5 == 0:
        cx = 60
        cy += col_h + 20
slides.append(img)

# ==========================================
# SLIDE 3: RAIO-X (INSIGHTS & ANÁLISE TÉCNICA)
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "2. Raio-X Técnico", "Métricas gerais de nível, MMR e diferenciais do elenco")
# Hero Card: Maior MMR
draw.rounded_rectangle([60, 210, 700, 520], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((85, 235), "MAIOR MMR DA EDIÇÃO", font=font_badge, fill=CYAN)
draw.text((85, 275), "Arthur", font=font_hero, fill=GOLD_BRIGHT)
draw.text((85, 375), "Selva · Emerald IV (MMR 2.400)", font=font_subtitle, fill=WHITE)
draw.text((85, 425), "Referência técnica da noite e ponta de lança em emboscadas.", font=font_body, fill=MUTED)
draw.text((85, 460), "Campeões assinatura: Kayn, Nunu e Irelia", font=font_bold, fill=CYAN)

# Card: Médias do Elenco
draw.rounded_rectangle([730, 210, 1300, 520], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((755, 235), "NÚMEROS CONSOLIDADOS DO ELENCO", font=font_badge, fill=GOLD)
mmrs = [p["mmr"] for p in players]
avg_mmr = sum(mmrs) / len(mmrs)
draw.text((755, 280), f"MMR Médio: {int(avg_mmr)} pts", font=font_card_num, fill=WHITE)
draw.text((755, 340), f"Menor MMR: {int(min(mmrs))} pts", font=font_body, fill=MUTED)
draw.text((755, 380), f"Maior Nível de Conta: Rodolfo (Nível 1.238)", font=font_body, fill=WHITE)
draw.text((755, 420), f"Maior Maestria acumulada: Henrique (Yasuo 1.1M+)", font=font_body, fill=WHITE)
draw.text((755, 460), f"Capitães da Noite: Gabriel x Rodolfo (Duelo de Mid)", font=font_bold, fill=GOLD)

# Card: Curiosidades
draw.rounded_rectangle([1330, 210, 1860, 520], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((1355, 235), "DESTAQUES INDIVIDUAIS", font=font_badge, fill=CYAN)
draw.text((1355, 285), "• Melhor Winrate SoloQ:", font=font_bold, fill=WHITE)
draw.text((1355, 315), "  Madson (52.3% WR em 128 jogos)", font=font_body, fill=GOLD_BRIGHT)
draw.text((1355, 365), "• Maior Pool de Mid:", font=font_bold, fill=WHITE)
draw.text((1355, 395), "  Rodolfo & Gabriel somam 6 mains ativos", font=font_body, fill=MUTED)
draw.text((1355, 445), "• Novas Caras na Rota:", font=font_bold, fill=WHITE)
draw.text((1355, 475), "  Paulo (ADC) e Matheus (TOP)", font=font_body, fill=CYAN)

# MMR Bar Chart representation
draw.rounded_rectangle([60, 550, 1860, 960], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((85, 575), "RANKING INTERNO DE MMR BASE", font=font_badge, fill=GOLD)
by_mmr = sorted(players, key=lambda x: x["mmr"], reverse=True)
by = 620
for p in by_mmr:
    draw.text((85, by), p["nome"], font=font_bold, fill=WHITE)
    draw.text((220, by), p["rota"], font=font_badge, fill=MUTED)
    bar_w = int((p["mmr"] / 2500) * 1200)
    draw.rounded_rectangle([320, by + 4, 320 + bar_w, by + 22], radius=4, fill=CYAN if p["nome"] in ["Arthur", "Gabriel"] else GOLD)
    draw.text((335 + bar_w, by), f"{int(p['mmr'])}", font=font_bold, fill=WHITE)
    by += 32
slides.append(img)

# ==========================================
# SLIDE 4: DRAFT & BALANCEAMENTO
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "3. Draft Balanceado", "Simulação de sorteio mantendo capitães e rotas equilibradas")
# Team Blue Box
draw.rounded_rectangle([60, 210, 930, 940], radius=16, fill=(10, 26, 52), outline=(30, 90, 170), width=2)
draw.text((90, 240), "TIME AZUL", font=font_hero, fill=(90, 175, 255))
draw.text((90, 340), "Capitão Gabriel · MMR Médio: ~1.830", font=font_subtitle, fill=WHITE)

blue_sample = [
    ("TOP", "Matheus", "Silver I · 1.501 MMR"),
    ("JGL", "Arthur", "Emerald IV · 2.400 MMR"),
    ("MID", "Gabriel (C)", "Platinum II · 2.222 MMR"),
    ("ADC", "Paulo", "Platinum IV · 2.031 MMR"),
    ("SUP", "Esthevann", "Unranked · 1.000 MMR")
]
sy = 400
for rota, nome, desc in blue_sample:
    draw.rounded_rectangle([90, sy, 900, sy + 85], radius=10, fill=CARD_BG, outline=CARD_BORDER, width=1)
    draw.text((115, sy + 15), rota, font=font_badge, fill=CYAN)
    draw.text((180, sy + 15), nome, font=font_title, fill=WHITE)
    draw.text((180, sy + 52), desc, font=font_small, fill=MUTED)
    sy += 105

# Team Red Box
draw.rounded_rectangle([990, 210, 1860, 940], radius=16, fill=(45, 15, 25), outline=(170, 45, 60), width=2)
draw.text((1020, 240), "TIME VERMELHO", font=font_hero, fill=(255, 110, 110))
draw.text((1020, 340), "Capitão Rodolfo · MMR Médio: ~1.841", font=font_subtitle, fill=WHITE)

red_sample = [
    ("TOP", "Bruno", "Silver I · 1.504 MMR"),
    ("JGL", "Victor", "Gold II · 1.846 MMR"),
    ("MID", "Rodolfo (C)", "Platinum II · 2.216 MMR"),
    ("ADC", "Henrique", "Platinum IV · 2.028 MMR"),
    ("SUP", "Madson", "Platinum IV · 2.010 MMR")
]
sy = 400
for rota, nome, desc in red_sample:
    draw.rounded_rectangle([1020, sy, 1830, sy + 85], radius=10, fill=CARD_BG, outline=CARD_BORDER, width=1)
    draw.text((1045, sy + 15), rota, font=font_badge, fill=RED)
    draw.text((1110, sy + 15), nome, font=font_title, fill=WHITE)
    draw.text((1110, sy + 52), desc, font=font_small, fill=MUTED)
    sy += 105
slides.append(img)

# ==========================================
# SLIDE 5: DUELOS ROTA A ROTA
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "4. Confrontos Diretos", "Os 5 confrontos mano a mano de rota que decidem as partidas")
duels = [
    ("TOP LANE", "Bruno", "Silver I · 1.504 MMR", "Matheus", "Silver I · 1.501 MMR", "Diferença: 3 pts de MMR. Rota espelho e combate de tanques/lutadores."),
    ("JUNGLE", "Arthur", "Emerald IV · 2.400 MMR", "Victor", "Gold II · 1.846 MMR", "Diferença: 554 pts. Maior peso de impacto e ritmo de objetivos."),
    ("MID LANE", "Gabriel", "Platinum II · 2.222 MMR", "Rodolfo", "Platinum II · 2.216 MMR", "Diferença: 6 pts. O duelo de capitães e confronto mais equilibrado da noite."),
    ("ADC / BOT", "Paulo", "Platinum IV · 2.031 MMR", "Henrique", "Platinum IV · 2.028 MMR", "Diferença: 3 pts. Duelo de hiper-carregadores e Yasuo/Samira."),
    ("SUPORTE", "Madson", "Platinum IV · 2.010 MMR", "Esthevann", "Unranked · 1.000 MMR", "Visão de mapa, controle de área e proteção aos carregadores.")
]
dy = 210
for rota, a_nome, a_sub, b_nome, b_sub, analise in duels:
    draw.rounded_rectangle([60, dy, 1860, dy + 130], radius=12, fill=CARD_BG, outline=CARD_BORDER, width=1)
    draw.text((90, dy + 18), rota, font=font_badge, fill=GOLD)
    
    # Left fighter
    draw.text((90, dy + 45), a_nome, font=font_title, fill=WHITE)
    draw.text((90, dy + 95), a_sub, font=font_small, fill=CYAN)
    
    # VS
    draw.text((640, dy + 45), "VS", font=font_title, fill=GOLD_BRIGHT)
    
    # Right fighter
    draw.text((760, dy + 45), b_nome, font=font_title, fill=WHITE)
    draw.text((760, dy + 95), b_sub, font=font_small, fill=RED)
    
    # Analysis note
    draw.text((1200, dy + 45), "ANÁLISE:", font=font_badge, fill=MUTED)
    draw.text((1200, dy + 75), analise, font=font_body, fill=WHITE)
    
    dy += 150
slides.append(img)

# ==========================================
# SLIDE 6: PREVISÕES & PALPITES
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "5. Previsões da Noite", "Favoritismos, possíveis zebras e apostas estatísticas")
cards_prev = [
    ("FAVORITO AO TÍTULO", "Arthur", "Maior MMR do elenco (2.400). Pela consistência na selva, é o jogador mais visado para levar vitórias e MVPs.", GOLD),
    ("DESAFIANTE DIRETO", "Gabriel", "Segundo maior MMR e capitão. Com mecânica apurada no mid, é o motor ofensivo de qualquer escalação.", CYAN),
    ("POSSÍVEL ZEBRA", "Madson", "Melhor winrate recente no ranked (52.3%). Cria jogadas decisivas e garante controle de visão superior.", GREEN),
    ("DUELO MAIS PARELHO", "Gabriel x Rodolfo", "Apenas 6 pontos de MMR separam os capitães na rota central. Promessa de partidas resolvidas no detalhe.", WHITE),
    ("A REVELAÇÃO", "Esthevann", "Conta Unranked mas com repertório mecânico (Sylas, Ekko) pronto para surpreender a mesa.", GOLD_BRIGHT),
    ("NOVA DUPLA DE BOT", "Paulo x Henrique", "Ambos no Platina IV com números quase idênticos. A disputa pelo dragão passará por esse confronto.", CYAN)
]
px, py = 60, 210
for i, (tag, quem, txt, col) in enumerate(cards_prev):
    draw.rounded_rectangle([px, py, px + 580, py + 340], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
    draw.text((px + 25, py + 25), tag, font=font_badge, fill=col)
    draw.text((px + 25, py + 65), quem, font=font_title, fill=WHITE)
    
    # Wrap text
    words = txt.split()
    lines, curr = [], []
    for w in words:
        curr.append(w)
        if len(" ".join(curr)) > 36:
            lines.append(" ".join(curr[:-1]))
            curr = [w]
    if curr: lines.append(" ".join(curr))
    
    ty = py + 140
    for l in lines:
        draw.text((px + 25, ty), l, font=font_body, fill=MUTED)
        ty += 34
        
    px += 600
    if (i + 1) % 3 == 0:
        px = 60
        py += 370
slides.append(img)

# ==========================================
# SLIDE 7: NOSTALGIA 2025 (HALL DA FAMA)
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "6. Nostalgia 2025", "O histórico da 1ª edição: números, pódio e recordes a serem batidos")
# Champion Box
draw.rounded_rectangle([60, 210, 600, 560], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((90, 235), "CAMPEÃO DA EDIÇÃO 2025", font=font_badge, fill=GOLD)
draw.text((90, 275), "Rodolfo", font=font_hero, fill=GOLD_BRIGHT)
draw.text((90, 375), "170 Pontos · 7 Vitórias em 7 Jogos", font=font_bold, fill=WHITE)
draw.text((90, 420), "5 MVPs · KDA 7.10 · 100% Winrate", font=font_subtitle, fill=CYAN)
draw.text((90, 480), "Rodolfo varreu a primeira edição sem derrotas e defenderá a coroa neste ano.", font=font_body, fill=MUTED)

# Pódio 2025
draw.rounded_rectangle([630, 210, 1230, 560], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((660, 235), "PÓDIO CORUJÃO 2025", font=font_badge, fill=CYAN)
draw.text((660, 280), "1º Rodolfo — 170 pts (7V - 0D)", font=font_bold, fill=GOLD)
draw.text((660, 335), "2º Arthur — 70 pts (5V - 2D, 1 MVP)", font=font_bold, fill=WHITE)
draw.text((660, 390), "3º Henrique — 70 pts (5V - 2D, 1 MVP)", font=font_bold, fill=WHITE)
draw.text((660, 455), "Bagre 2025: Bryan (-50 pts, 5 Bagres da Rodada)", font=font_body, fill=RED)

# Recordes da Edição
draw.rounded_rectangle([1260, 210, 1860, 560], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((1290, 235), "RECORDES HISTÓRICOS 2025", font=font_badge, fill=GOLD)
draw.text((1290, 285), "• Maior Pontuação Única: Rodolfo (121.7)", font=font_body, fill=WHITE)
draw.text((1290, 330), "• Mais Kills no Torneio: Rodolfo (92 kills)", font=font_body, fill=WHITE)
draw.text((1290, 375), "• Mais Assistências: Madson (100 assists)", font=font_body, fill=WHITE)
draw.text((1290, 420), "• Maior Farm Total: Gabriel (1.600 tropas)", font=font_body, fill=WHITE)
draw.text((1290, 465), "• Maior KDA Médio: Rodolfo (7.10 KDA)", font=font_body, fill=GOLD_BRIGHT)

# Tabela Top 5
draw.rounded_rectangle([60, 590, 1860, 960], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((90, 615), "TABELA DE CLASSIFICAÇÃO GERAL 2025", font=font_badge, fill=CYAN)
hy = 660
headers = ["Pos", "Jogador", "Pontos", "Jogos", "Vitórias", "KDA", "MVPs", "Bagres", "Status 2026"]
hx = [90, 160, 450, 600, 750, 900, 1050, 1200, 1400]
for idx, h in enumerate(headers):
    draw.text((hx[idx], hy), h, font=font_bold, fill=GOLD)

hy += 38
for p in history_2025["classificacao"][:6]:
    draw.text((hx[0], hy), f"#{history_2025['classificacao'].index(p)+1}", font=font_body, fill=WHITE)
    label_nome = p["nome"]
    status_str = "PRESENTE"
    status_col = GREEN
    if p["nome"] == "Matheus":
        label_nome = "Matheus (Cerginho)"
        status_str = "FORA DE 2026"
        status_col = RED
    elif p["nome"] == "Bryan":
        status_str = "FORA DE 2026"
        status_col = RED
        
    draw.text((hx[1], hy), label_nome, font=font_bold, fill=WHITE)
    draw.text((hx[2], hy), f"{p['pontos']} pts", font=font_body, fill=GOLD_BRIGHT)
    draw.text((hx[3], hy), str(p["jogos"]), font=font_body, fill=MUTED)
    draw.text((hx[4], hy), str(p["vitorias"]), font=font_body, fill=MUTED)
    draw.text((hx[5], hy), f"{p['kda']:.2f}", font=font_body, fill=WHITE)
    draw.text((hx[6], hy), str(p["mvps"]), font=font_body, fill=CYAN)
    draw.text((hx[7], hy), str(p["bagres"]), font=font_body, fill=RED)
    draw.text((hx[8], hy), status_str, font=font_badge, fill=status_col)
    hy += 40
slides.append(img)

# ==========================================
# SLIDE 8: EVOLUÇÃO (2025 -> 2026)
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "7. Evolução do Elenco", "Comparativo de quem subiu, quem desceu e mudanças de jogadores")
# Resumo Cards
draw.rounded_rectangle([60, 210, 500, 420], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((85, 235), "BALANÇO GERAL", font=font_badge, fill=CYAN)
draw.text((85, 275), "8 Remanescentes", font=font_title, fill=WHITE)
draw.text((85, 330), "• Estreias: Paulo e Matheus", font=font_bold, fill=CYAN)
draw.text((85, 365), "• Saídas: Bryan e Matheus (Cerginho)", font=font_bold, fill=RED)

draw.rounded_rectangle([530, 210, 1100, 420], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((555, 235), "MAIOR EVOLUÇÃO DE MMR", font=font_badge, fill=GREEN)
draw.text((555, 275), "Arthur: +396.5 MMR", font=font_title, fill=GREEN)
draw.text((555, 330), "Platinum IV (2.003)  →  Emerald IV (2.400)", font=font_bold, fill=WHITE)
draw.text((555, 370), "Bruno: +278.5 MMR (Silver IV → Silver I)", font=font_body, fill=MUTED)

draw.rounded_rectangle([1130, 210, 1860, 420], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((1155, 235), "MUDANÇA DE ROTA", font=font_badge, fill=GOLD)
draw.text((1155, 275), "Gabriel: ADC → MID", font=font_title, fill=GOLD_BRIGHT)
draw.text((1155, 330), "Henrique: MID → ADC", font=font_bold, fill=WHITE)
draw.text((1155, 370), "Rodolfo: SUPORTE → MID", font=font_bold, fill=WHITE)

# Tabela Detalhada
draw.rounded_rectangle([60, 450, 1860, 960], radius=14, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((85, 475), "COMPARATIVO JOGADOR A JOGADOR (SNAPSHOT 2025 x ELENCO 2026)", font=font_badge, fill=CYAN)

ey = 525
col_x = [85, 260, 520, 840, 1200, 1500]
headers_evo = ["Jogador", "Rota 2026", "Elo / MMR 2025", "Elo / MMR 2026", "Variação MMR", "Situação"]
for idx, h in enumerate(headers_evo):
    draw.text((col_x[idx], ey), h, font=font_bold, fill=GOLD)

ey += 38
evo_list = [
    ("Arthur", "JUNGLE", "Plat IV · 2.003", "Emerald IV · 2.400", "+396.5 MMR", "Maior Alta", GREEN),
    ("Bruno", "TOP", "Silver IV · 1.225", "Silver I · 1.504", "+278.5 MMR", "Alta Expressiva", GREEN),
    ("Gabriel", "MID (ex-ADC)", "Plat III · 2.116", "Plat II · 2.222", "+106.0 MMR", "Subiu de Elo", GREEN),
    ("Henrique", "ADC (ex-MID)", "Plat IV · 2.024", "Plat IV · 2.028", "+4.5 MMR", "Estável", WHITE),
    ("Esthevann", "SUPORTE", "Unranked · 1.000", "Unranked · 1.000", "0.0 MMR", "Estável", MUTED),
    ("Rodolfo", "MID (ex-SUP)", "Plat II · 2.245", "Plat II · 2.216", "-29.5 MMR", "Leve Queda", MUTED),
    ("Victor", "JUNGLE", "Gold I · 1.905", "Gold II · 1.846", "-58.5 MMR", "Queda", RED),
    ("Paulo", "ADC", "Sem histórico", "Plat IV · 2.031", "—", "Estreia Oficial", CYAN),
    ("Matheus", "TOP", "Sem histórico", "Silver I · 1.501", "—", "Estreia Oficial", CYAN)
]

for nome, rota, e25, e26, delta, sit, cor in evo_list:
    draw.text((col_x[0], ey), nome, font=font_bold, fill=WHITE)
    draw.text((col_x[1], ey), rota, font=font_body, fill=MUTED)
    draw.text((col_x[2], ey), e25, font=font_body, fill=WHITE)
    draw.text((col_x[3], ey), e26, font=font_bold, fill=GOLD_BRIGHT)
    draw.text((col_x[4], ey), delta, font=font_bold, fill=cor)
    draw.text((col_x[5], ey), sit, font=font_badge, fill=cor)
    ey += 40
slides.append(img)

# ==========================================
# SLIDE 9: FORMATO & SISTEMA DE PONTUAÇÃO
# ==========================================
img, draw = create_base_slide("PRÉ-CORUJÃO", "8. Formato e Regras", "Estrutura das partidas, pontuação individual e critério de MVP/Bagre")
cards_rules = [
    ("A COMPETIÇÃO", "3 Séries MD3", "Dez jogadores divididos em 2 equipes. Três confrontos melhor de três ao longo da madrugada, totalizando até 9 partidas intensas.", CYAN),
    ("PONTUAÇÃO INDIVIDUAL", "Vitória & Destaques", "• Vitória: +10 pontos\n• MVP da Partida: +20 pontos\n• Bagre da Partida: -10 pontos\nO ranking final soma os pontos de todos os mapas disputados.", GOLD),
    ("FÓRMULA DA NOTA", "Cálculo Automático", "Score = Kills × 3 + Assists × 2 - Deaths × 3\n+ Dano/1000 + Farm/10 + Visão × 0.5 + (Vitória × 5)\nDefine automaticamente os melhores e piores desempenhos.", WHITE),
    ("CRITÉRIO DE DESEMPATE", "Ordem Oficial", "1º Maior número de vitórias\n2º Maior KDA geral da noite\n3º Maior número de MVPs conquistados\n4º Maior score acumulado nas partidas.", GREEN)
]
rx, ry = 60, 210
for i, (tag, tit, desc, cor) in enumerate(cards_rules):
    draw.rounded_rectangle([rx, ry, rx + 870, ry + 340], radius=16, fill=CARD_BG, outline=CARD_BORDER, width=1)
    draw.text((rx + 35, ry + 30), tag, font=font_badge, fill=cor)
    draw.text((rx + 35, ry + 70), tit, font=font_title, fill=WHITE)
    
    dy_desc = ry + 140
    for line in desc.split("\n"):
        draw.text((rx + 35, dy_desc), line, font=font_body, fill=MUTED)
        dy_desc += 36
        
    rx += 910
    if (i + 1) % 2 == 0:
        rx = 60
        ry += 370
slides.append(img)

# ==========================================
# SLIDE 10: PÓS-CORUJÃO & ENCERRAMENTO
# ==========================================
img, draw = create_base_slide("PÓS-CORUJÃO", "9. Sistema Pós-Jogo", "Como funciona a apuração ao vivo no final da noite")
draw.rounded_rectangle([60, 210, 890, 940], radius=16, fill=CARD_BG, outline=CARD_BORDER, width=1)
draw.text((95, 240), "APURAÇÃO EM TEMPO REAL", font=font_badge, fill=CYAN)
draw.text((95, 280), "Editor de Partidas & Classificação", font=font_title, fill=WHITE)

info_items = [
    ("Lançamento Instantâneo", "Ao término de cada mapa, as estatísticas de KDA, dano, visão e farm são inseridas no painel."),
    ("Classificação Automática", "A tabela se recalcula em tempo real atualizando pontuação, vitórias, KDA e posição no pódio."),
    ("Coroação do MVP da Noite", "O jogador mais consistente da edição recebe o destaque no Hall da Fama."),
    ("Eleição do Bagre da Noite", "Aquele com pior índice geral leva o troféu simbólico do Corujão."),
    ("Recap & Estatísticas Gerais", "Geração do resumo completo da noite com MVPs por partida e números da resenha.")
]
iy = 360
for t, d in info_items:
    draw.text((95, iy), f"• {t}:", font=font_bold, fill=GOLD)
    draw.text((115, iy + 30), d, font=font_body, fill=MUTED)
    iy += 80

# Right Box: Premiação e Encerramento
draw.rounded_rectangle([930, 210, 1860, 940], radius=16, fill=(18, 12, 28), outline=(90, 50, 140), width=1)
draw.text((965, 240), "ENCERRAMENTO DA TRANSMISSÃO", font=font_badge, fill=GOLD)
draw.text((965, 280), "Premiações da Madrugada", font=font_title, fill=WHITE)

draw.text((965, 380), "TROFÉU MVP DA NOITE", font=font_bold, fill=GOLD_BRIGHT)
draw.text((965, 415), "Consagração do jogador com mais pontos, impacto de jogo e vitórias na série.", font=font_body, fill=WHITE)

draw.text((965, 490), "TROFÉU BAGRE DA NOITE", font=font_bold, fill=RED)
draw.text((965, 525), "A maior zoação do grupo para quem colecionar mais mortes e derrotas.", font=font_body, fill=WHITE)

draw.text((965, 600), "EXPORTAÇÃO E REGISTRO HISTÓRICO", font=font_bold, fill=CYAN)
draw.text((965, 635), "Ao final, todos os dados são salvos em JSON e exportados para o arquivo", font=font_body, fill=MUTED)
draw.text((965, 665), "histórico da próxima edição do Corujão.", font=font_body, fill=MUTED)

draw.rounded_rectangle([965, 750, 1810, 880], radius=12, fill=CARD_BG, outline=GOLD, width=1)
draw.text((1000, 775), "Tudo pronto para a noite mais competitiva do ano!", font=font_title, fill=GOLD_BRIGHT)
draw.text((1000, 835), "Boa sorte a todos os capitães e jogadores no Summoner's Rift.", font=font_body, fill=WHITE)
slides.append(img)

# Save PDF
pdf_path = "Apresentacao_Corujao_2026.pdf"
slides[0].save(pdf_path, "PDF", resolution=100.0, save_all=True, append_images=slides[1:])
print(f"PDF generated successfully with {len(slides)} slides at: {pdf_path}")
print(f"File size: {os.path.getsize(pdf_path) / (1024*1024):.2f} MB")
