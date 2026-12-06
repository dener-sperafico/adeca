#!/usr/bin/env python3
"""Marca uma versão nova do Adeca antes de publicar.

Incrementa o número da versão e atualiza:
- o ?v=N dos imports e links (index.html e todos os .js),
- o VERSAO do sw.js (que renomeia o cache para app-vN),
- o VERSAO de js/versao.js (mostrado no Perfil).

Uso: python3 tools/versao.py          (incrementa)
     python3 tools/versao.py 7        (define a versão 7)
"""
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ARQ_VERSAO = RAIZ / 'js' / 'versao.js'


def versao_atual():
    m = re.search(r'VERSAO\s*=\s*(\d+)', ARQ_VERSAO.read_text(encoding='utf-8'))
    return int(m.group(1)) if m else 0


def main():
    nova = int(sys.argv[1]) if len(sys.argv) > 1 else versao_atual() + 1

    # versão exibida no app e do service worker
    for arq in (ARQ_VERSAO, RAIZ / 'sw.js'):
        t = arq.read_text(encoding='utf-8')
        t = re.sub(r'(VERSAO\s*=\s*)\d+', rf'\g<1>{nova}', t, count=1)
        arq.write_text(t, encoding='utf-8')

    # imports relativos dos módulos: from './x.js' / import('./x.js')
    padrao_js = re.compile(r"""((?:from\s+|import\s*\(\s*)['"])(\.{1,2}/[^'"?]+\.js)(?:\?v=\d+)?(['"])""")
    for arq in list((RAIZ / 'js').rglob('*.js')):
        t = arq.read_text(encoding='utf-8')
        novo = padrao_js.sub(lambda m: f'{m.group(1)}{m.group(2)}?v={nova}{m.group(3)}', t)
        if novo != t:
            arq.write_text(novo, encoding='utf-8')

    # links do index.html
    idx = RAIZ / 'index.html'
    t = idx.read_text(encoding='utf-8')
    t = re.sub(r'((?:href|src)="[^"#]+?\.(?:css|js|svg|png|webmanifest))(?:\?v=\d+)?"', rf'\1?v={nova}"', t)
    idx.write_text(t, encoding='utf-8')

    print(f'Versão {nova} marcada.')


if __name__ == '__main__':
    main()
