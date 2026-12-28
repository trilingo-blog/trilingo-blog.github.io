# Trilingo – blog

Dvojjazyčný blog (slovenčina + angličtina) o receptoch, tehotenstve, každodennom živote a výchove trojjazyčných detí.

## Ako to funguje

| Priečinok / súbor | Čo v ňom je |
|---|---|
| `content/sk/` | slovenské články (súbory `.md`) |
| `content/en/` | anglické články, **s rovnakým názvom súboru** ako slovenská verzia – tak sa preklady prepoja |
| `content/images/` | fotky |
| `site.config.json` | názov blogu, tvoje meno, kategórie |
| `assets/style.css` | vzhľad |
| `docs/` | **hotový web – generuje sa automaticky, nič v ňom neupravuj** |

## Napísanie nového článku

V termináli (vo VS Code: *Terminal → New Terminal*):

```
node blog.js new recipes "Španielska tortilla" "Spanish tortilla"
```

Kategórie: `recipes` (recepty), `diary` (denník), `languages` (trojjazyčné deti).

Vzniknú dva súbory v `content/sk/` a `content/en/`. Otvor ich a píš. Anglická verzia je označená ako koncept (`draft: true`); zverejní sa, až keď ten riadok zmažeš.

### Recepty

Do hlavičky receptu doplň čas a porcie, zobrazia sa v kartičke receptu:

```
prep: 10 min
cook: 25 min
servings: 4
```

Všetko od nadpisu `## Ingrediencie` (alebo `## Ingredients`) sa zobrazí ako kartička receptu. Čitateľ si v nej môže ťuknutím odškrtávať ingrediencie a kroky, vytlačiť recept a zapnúť, aby displej telefónu počas varenia nezhasínal.

### Fotky

Fotku ulož do `content/images/` a v hlavičke článku napíš `image: images/nazov-fotky.jpg`. Kým článok fotku nemá, zobrazí sa farebná karta s emoji danej témy.

### Ako písať zábavne

- **Píš tak, ako by si to rozprávala kamoške** pri káve. Krátke vety, žiadna úradná slovenčina.
- **Sebairónia funguje najlepšie.** Smej sa na sebe a na situácii, nie na deťoch alebo na polovičke.
- **Konkrétne detaily sú vtipnejšie** ako všeobecné vety. Nie „bola som unavená“, ale „zaspala som pri vešaní prádla“.
- **Vtip patrí do úvodu a do poznámok, nie do postupu.** Recept musí zostať jasný, aj keď je okolo neho zábava.
- **Pri tehotenstve a zdraví nech je vtipné rozprávanie, ale fakty nech sú presné.**
- **Vtipy neprekladaj doslova.** V angličtine nájdi vlastnú pointu, ktorá znie prirodzene.

### Ako formátovať text

```
## Nadpis
**tučné**, *kurzíva*
- odrážka
1. číslovaný bod
> zvýraznená poznámka
[odkaz](https://example.com)
![popis fotky](images/foto.jpg)
```

## Zobrazenie webu

```
node blog.js watch
```

Potom otvor `docs/index.html` v prehliadači. Pri každom uložení sa web sám pregeneruje, takže stačí obnoviť stránku (F5).

## Zverejnenie na internete

Blog beží zadarmo na **GitHub Pages**. Keď napíšeš alebo upravíš článok, stačí v termináli:

```
node blog.js publish "Nový článok o haluškách"
```

Text v úvodzovkách je len poznámka pre teba (nepovinná). Na internete sa zmena objaví do 1–2 minút.

Neskôr si môžeš kúpiť vlastnú doménu (napr. `trilingo.sk`) a pripojiť ju.

## Pridanie španielčiny

1. Do `site.config.json` pridaj do `"languages"` položku `"es"` (rovnako ako `"en"`).
2. Vytvor priečinok `content/es/` a články pomenuj rovnako ako slovenské.

Texty rozhrania v španielčine sú už pripravené.

## Komentáre a srdiečka ❤️

Komentáre a lajky sa ukladajú do bezplatnej databázy [Supabase](https://supabase.com). Čitatelia sa nemusia registrovať, stačí meno a text.

**Nastavenie (raz):**
1. Založ si účet na supabase.com a vytvor nový projekt (región napr. Frankfurt).
2. V projekte otvor **SQL Editor → New query**, vlož celý obsah súboru `supabase/setup.sql` a klikni **Run**.
3. V **Project Settings → API** (alebo **Connect**) skopíruj **Project URL** a **anon / publishable** kľúč.
   Ten je verejný a smie byť na webe. **Nikdy nepoužívaj `service_role` ani `secret` kľúč!**
4. Vlož ich do `site.config.json`:
   ```json
   "comments": { "supabaseUrl": "https://xxxx.supabase.co", "supabaseKey": "tvoj-anon-kluc" }
   ```
5. `node blog.js publish`

**Schvaľovanie komentárov:** Supabase → **Table Editor → comments**. Nový komentár má `approved = false`.
Ak ho chceš zverejniť, zaškrtni `approved`. Ak je to spam, riadok vymaž.

Komentáre k jednému článku sú spoločné pre všetky tri jazyky. Kým sú kľúče v `site.config.json` prázdne, sekcia sa na blogu nezobrazí.
