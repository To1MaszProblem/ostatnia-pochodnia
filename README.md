# Ostatnia Pochodnia

**Autor:** Tomasz Musioł

Przeglądarkowa gra typu **roguelike** (projekt szkolny). Bohater schodzi przez 5 pięter lochu, walczy z potworami
w losowo ułożonych pokojach, omija pułapki, zbiera złoto i ulepszenia, a na samym dole mierzy się z bossem.

## Jak uruchomić

Potrzebny jest [Node.js](https://nodejs.org/) (wersja 20 lub nowsza).

```bash
npm install
npm run dev        # gra pod adresem http://localhost:5173/
npm run build      # sprawdza typy i tworzy dist/index.html
npx tsc --noEmit   # samo sprawdzenie typów
```