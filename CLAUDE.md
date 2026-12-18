# CLAUDE.md

## Regla #1: todo cambio se comitea y se pushea

Cada cambio que hagas en este repo (código, docs, config) debe quedar **comiteado y pusheado a `main`** apenas esté listo. No dejes trabajo sin subir.

```bash
git pull --rebase origin main   # traer lo del equipo primero
git add <archivos>
git commit -m "tipo: descripción corta"
git push origin main
```

- Un commit por cambio lógico, con Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- Si el push falla por cambios remotos: `git pull --rebase origin main`, resuelve los conflictos y vuelve a pushear. Nunca uses `--force`.
- Nunca comitees secretos (`.env`, credenciales, tokens).

## Contexto

Repo del equipo **JS Chile** para el Hack 2026 CChC (18 al 20 de diciembre de 2026). Prioriza soluciones simples y rápidas.
