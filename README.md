# Corujão Analytics 2026

Página local de análise para o Corujão 2026, edição de 21/11/2026 na Glacon Arena Taguatinga. Uma única página cobre o pré-jogo (elenco, raio-x, draft, duelos, previsões, nostalgia de 2025 e evolução do elenco) e o pós-jogo (classificação, MVP, bagre, recordes e recap).

O layout reserva a área inferior direita para a câmera e tem modo limpo para captura no OBS. Os resultados são lançados manualmente depois do evento, sem consumo de API ao vivo.

## Como rodar

Requisito: Python 3 instalado.

```powershell
.\start.bat
```

Ou:

```powershell
python serve.py
```

A página abre em `http://localhost:8080`. Se a porta estiver ocupada, o servidor usa a próxima livre e informa o endereço no terminal. Os arquivos são servidos localmente, então o app funciona offline depois da primeira carga.

## Atalhos

| Tecla | Ação |
| --- | --- |
| `→` `↓` `Espaço` | Próxima cena |
| `←` `↑` | Cena anterior |
| `Home` / `End` | Primeira / última cena |
| `C` | Área segura da câmera |
| `H` | Modo limpo |
| `E` | Modo edição de resultados |
| `F` | Tela cheia |
| `Z` | Reduzir zoom da cena |
| `?` | Abrir a ajuda de atalhos |
| `Esc` | Fechar modal |

Parâmetros de URL úteis para o OBS:

- `?camera=1` inicia com a área da câmera reservada.
- `?clean=1` inicia sem topo e sem rodapé.
- `?admin=1` abre o modo edição ao carregar.

## Lançar resultados

1. Clique em `RESULTADOS` ou pressione `E`.
2. Clique em `NOVA PARTIDA`.
3. Marque o time vencedor, preencha K, D, A, dano, farm e visão de cada jogador.
4. Deixe MVP e bagre em automático ou escolha manualmente.
5. Salve. A classificação, o MVP, o bagre, os números e o recap são recalculados.
6. Use `EXPORTAR JSON` e guarde o arquivo em `data/results.json` para versionar os resultados.

Os resultados ficam salvos no `localStorage` do navegador. Para usar em outro computador, importe o JSON pelo botão `IMPORTAR JSON`.

## Dados

- `data/players.json`: elenco da edição (nome, Riot ID, foto, rota, capitão, elo, MMR e mains).
- `data/roster.csv`: planilha simples do elenco para edição manual.
- `data/edition.json`: data, local, formato e regras de pontuação.
- `data/history-2025.json`: classificação, pódio, recordes e partidas da edição 2025.
- `data/history/players-2025.json`: snapshot do elenco de 2025, usado na cena de evolução.
- `data/results.json`: resultados exportados. Vem vazio por padrão.

Para atualizar o elenco, substitua as fotos em `assets/fotos/<id>.webp` e ajuste `data/players.json` e `data/roster.csv`. Os emblemas de elo ficam em `assets/elos`, os ícones das rotas em `assets/rotas` e os ícones dos campeões em `assets/campeoes`. As fotos e o elenco da edição anterior ficam preservados em `assets/fotos/2025` e `data/history/players-2025.json`, e também na tag `dados-2025` do Git.

## Pontuação

- Vitória: +10
- MVP da partida: +20
- Bagre da partida: −10

Nota de performance:

```text
K × 3 + A × 2 + D × −2 + dano/1000 + farm/10 + visão × 0.5 + vitória × 10
```

A nota define o MVP e o bagre automáticos quando os campos ficam em automático.

## Estrutura

```text
corujao-2026/
├── index.html
├── start.bat / serve.py
├── css/
├── js/
├── data/
├── assets/
└── scripts/prepare_assets.py
```

`scripts/prepare_assets.py` é o utilitário usado para gerar os dados a partir da base da edição anterior e do Data Dragon. Ele não é executado pela página.

## Git

O projeto é versionado neste repositório. Segredos, chaves de API e arquivos temporários não entram no commit.

```powershell
git add .
git commit -m "Corujão Analytics 2026"
git push
```
