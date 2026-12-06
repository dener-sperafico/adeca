# Adeca

App pessoal para registrar, classificar e organizar vinhos. PWA em HTML, CSS e JavaScript puro (sem build), publicado no GitHub Pages, com login Google e dados no Firebase (Firestore).

- App: https://dener-sperafico.github.io/adeca/
- Modo demonstração (sem login, dados de exemplo só no navegador): https://dener-sperafico.github.io/adeca/?demo=1

## Publicar uma versão

```
python3 tools/versao.py   # incrementa ?v=N nos imports e o cache do service worker
git commit -am "..." && git push
```

## Estrutura

- `index.html`, `css/app.css`: página e tokens do design system
- `js/app.js`: rotas; telas em `js/telas/`
- `js/model.js`: regras e cálculos; `js/store.js`: estado e ações; `js/schema.js`: formato dos dados
- `js/firebase.js`: login, Firestore e registro de engajamento; `js/mock.js`: modo demonstração
- `firestore.rules`: cópia das regras publicadas no console
- Bandeiras: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Fonte: Manrope (OFL).
