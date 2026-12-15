#!/usr/bin/env bash
# O QUE A CLOUDFLARE PRECISA NA _site, além das páginas. Corre no CI, no passo «Preparar para a Cloudflare» do
# .github/workflows/publicar.yml. Uso: scripts/preparar-cloudflare.sh _site
#
# O site é servido por um Worker só de ficheiros, com html_handling «none»: as moradas servem-se tal como estão.
# O que o GitHub Pages resolvia sozinho passa a estar no _redirects, gerado a partir das páginas que EXISTEM
# (uma página nova entra sem ninguém se lembrar):
#   · a raiz e cada pasta com index.html: reescrita (200) para o index.html dela;
#   · a pasta sem barra (/servicos): 301 para a pasta com barra (/servicos/), como fazia o GitHub;
#   · cada página «x.html» (menos index e 404): /x serve o x.html.
# As regras do _redirects aplicam-se ANTES dos ficheiros: por isso nunca há uma regra genérica, que apanharia o
# robots.txt e o sitemap.xml. O 404 é o 404.html da raiz (not_found_handling «404-page»). O _redirects aceita no
# máximo 2000 regras: acima disso o script falha.
set -euo pipefail
SITE="${1:?uso: scripts/preparar-cloudflare.sh <pasta>}"
cd "$SITE"
test -f index.html || { echo "::error title=Publicação::Falta o index.html em ${SITE}."; exit 1; }
test -f 404.html   || { echo "::error title=Publicação::Falta o 404.html em ${SITE}."; exit 1; }
rm -f .nojekyll

{
  echo "# Gerado por scripts/preparar-cloudflare.sh no CI — não editar à mão."
  echo "/ /index.html 200"
  find . -mindepth 2 -name index.html | sed 's|^\./||; s|/index\.html$||' | LC_ALL=C sort | while read -r pasta; do
    echo "/$pasta/ /$pasta/index.html 200"
    echo "/$pasta /$pasta/ 301"
  done
  find . -name '*.html' ! -name index.html ! -name 404.html | sed 's|^\./||; s|\.html$||' | LC_ALL=C sort | while read -r pagina; do
    echo "/$pagina /$pagina.html 200"
  done
} > _redirects

REGRAS="$(grep -c '^/' _redirects)"
if [ "$REGRAS" -gt 2000 ]; then echo "::error title=Publicação::O _redirects tem ${REGRAS} regras (o máximo é 2000)."; exit 1; fi

cat > _headers <<'H'
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
H

echo "_redirects: ${REGRAS} regras; _headers: $(grep -c '^/' _headers) regras"
