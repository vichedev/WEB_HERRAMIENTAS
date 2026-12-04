#!/usr/bin/env bash
# ============================================================================
#  MAAT-TOOLS — instalador y gestor del despliegue con Docker
#
#  Uso:  ./install.sh            (menú interactivo)
#        ./install.sh install    (instalación / reconfiguración)
#        ./install.sh update     (git pull + reconstruir; sin preguntas)
#        ./install.sh admin      (crear / cambiar administrador)
#        ./install.sh status | logs | backup | restore | restart | stop | uninstall
# ============================================================================
set -Eeuo pipefail

cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")"

PROJECT="web-herramientas"
WEB_CT="HERRAMIENTA_TOOLS_MAAT"
API_CT="HERRAMIENTA_TOOLS_MAAT_API"
WEB_IMAGE="maat-tools-web:latest"
ENV_FILE=".env"
BACKUP_DIR="backups"
DEFAULT_PORT="8007"

# ---------- presentación ----------
if [[ -t 1 ]]; then
  C_RESET=$'\e[0m'; C_BOLD=$'\e[1m'; C_DIM=$'\e[2m'
  C_ORANGE=$'\e[38;5;208m'; C_GREEN=$'\e[32m'; C_RED=$'\e[31m'; C_YELLOW=$'\e[33m'; C_CYAN=$'\e[36m'
else
  C_RESET=""; C_BOLD=""; C_DIM=""; C_ORANGE=""; C_GREEN=""; C_RED=""; C_YELLOW=""; C_CYAN=""
fi
info() { printf '%s➜%s %s\n' "$C_CYAN" "$C_RESET" "$*"; }
ok()   { printf '%s✔%s %s\n' "$C_GREEN" "$C_RESET" "$*"; }
warn() { printf '%s!%s %s\n' "$C_YELLOW" "$C_RESET" "$*"; }
err()  { printf '%s✖ %s%s\n' "$C_RED" "$*" "$C_RESET" >&2; }
die()  { err "$*"; exit 1; }

banner() {
  printf '\n%s%s' "$C_ORANGE" "$C_BOLD"
  cat <<'EOF'
   __  __    _      _  _____     _____ ___   ___  _     ___
  |  \/  |  /_\    /_\|_   _|___|_   _/ _ \ / _ \| |   / __|
  | |\/| | / _ \  / _ \ | | |___| | || (_) | (_) | |__ \__ \
  |_|  |_|/_/ \_\/_/ \_\|_|       |_| \___/ \___/|____||___/
EOF
  printf '%s%s  Instalador y gestor del despliegue%s\n\n' "$C_RESET" "$C_DIM" "$C_RESET"
}

pause() { [[ -t 0 ]] && read -rp "$(printf '\n%sPulsa Enter para volver al menú…%s' "$C_DIM" "$C_RESET")" _ || true; }

# ---------- requisitos ----------
DC=()
check_requirements() {
  command -v docker >/dev/null 2>&1 || die "Docker no está instalado. Instálalo: https://docs.docker.com/engine/install/"
  docker info >/dev/null 2>&1 || die "No se puede usar Docker. ¿Está arrancado? ¿Tu usuario está en el grupo 'docker'? (o ejecuta con sudo)"
  if docker compose version >/dev/null 2>&1; then
    DC=(docker compose -p "$PROJECT")
  elif command -v docker-compose >/dev/null 2>&1; then
    DC=(docker-compose -p "$PROJECT")
  else
    die "Falta Docker Compose (plugin 'docker compose')."
  fi
  [[ -f docker-compose.yml ]] || die "No se encuentra docker-compose.yml. Ejecuta el script desde la carpeta del repositorio."
}

# ---------- .env ----------
env_get() { [[ -f "$ENV_FILE" ]] && grep -E "^$1=" "$ENV_FILE" | tail -n1 | cut -d= -f2- || true; }

write_env() { # write_env PORT URL TRUST SECRET
  umask 077
  cat >"$ENV_FILE" <<EOF
# Generado por install.sh el $(date '+%Y-%m-%d %H:%M'). No subir a git.
WEB_PORT=$1
PUBLIC_URL=$2
TRUST_PROXY=$3
JWT_SECRET=$4
JWT_EXPIRES_IN=7d
EOF
  chmod 600 "$ENV_FILE"
}

gen_secret() {
  if command -v openssl >/dev/null 2>&1; then openssl rand -hex 48
  else head -c 48 /dev/urandom | od -An -tx1 | tr -d ' \n'; fi
}

server_ip() {
  local ip=""
  ip=$(hostname -I 2>/dev/null | awk '{print $1}') || true
  [[ -z "$ip" ]] && ip=$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}') || true
  echo "${ip:-localhost}"
}

# ---------- preguntas ----------
ask() { # ask "Pregunta" "por defecto" -> echo respuesta
  local answer
  read -rp "$(printf '%s?%s %s %s[%s]%s: ' "$C_ORANGE" "$C_RESET" "$1" "$C_DIM" "$2" "$C_RESET")" answer || true
  echo "${answer:-$2}"
}

confirm() { # confirm "Pregunta" s|n
  local def="${2:-n}" hint answer
  [[ "$def" == "s" ]] && hint="S/n" || hint="s/N"
  read -rp "$(printf '%s?%s %s [%s]: ' "$C_ORANGE" "$C_RESET" "$1" "$hint")" answer || true
  answer="${answer:-$def}"
  [[ "${answer,,}" =~ ^(s|si|sí|y|yes)$ ]]
}

ask_port() {
  local port
  while true; do
    port=$(ask "Puerto público de la web" "$1")
    if [[ "$port" =~ ^[0-9]+$ ]] && (( port >= 1 && port <= 65535 )); then echo "$port"; return; fi
    err "Puerto no válido."
  done
}

ADMIN_EMAIL=""; ADMIN_NAME=""; ADMIN_PASS=""
ask_admin_credentials() {
  echo
  printf '%sDatos de acceso al panel de administración%s\n' "$C_BOLD" "$C_RESET"
  while true; do
    ADMIN_EMAIL=$(ask "Correo del administrador" "${ADMIN_EMAIL:-admin@maat.ec}")
    ADMIN_EMAIL="${ADMIN_EMAIL,,}"
    [[ "$ADMIN_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] && break
    err "Correo no válido."
  done
  ADMIN_NAME=$(ask "Nombre a mostrar" "${ADMIN_NAME:-Administrador}")
  local p1 p2
  while true; do
    read -rsp "$(printf '%s?%s Contraseña (mín. 8 caracteres): ' "$C_ORANGE" "$C_RESET")" p1 || true; echo
    if (( ${#p1} < 8 )); then err "La contraseña debe tener al menos 8 caracteres."; continue; fi
    read -rsp "$(printf '%s?%s Repite la contraseña: ' "$C_ORANGE" "$C_RESET")" p2 || true; echo
    [[ "$p1" == "$p2" ]] && break
    err "Las contraseñas no coinciden."
  done
  ADMIN_PASS="$p1"
}

# ---------- docker ----------
wait_api_healthy() {
  info "Esperando a que la API esté lista…"
  local status
  for _ in $(seq 1 60); do
    status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$API_CT" 2>/dev/null || echo "missing")
    [[ "$status" == "healthy" ]] && { ok "API lista."; return 0; }
    sleep 2
  done
  err "La API no respondió a tiempo. Últimos logs:"
  "${DC[@]}" logs --tail=40 api || true
  return 1
}

apply_admin() {
  [[ -n "$ADMIN_EMAIL" && -n "$ADMIN_PASS" ]] || return 0
  info "Guardando administrador…"
  # La contraseña viaja por stdin: no queda en .env, ni en variables, ni en el historial.
  if printf '%s\n%s\n%s\n' "$ADMIN_EMAIL" "$ADMIN_NAME" "$ADMIN_PASS" \
      | "${DC[@]}" exec -T api node dist/admin-cli.js --stdin; then
    ok "Acceso configurado para ${C_BOLD}${ADMIN_EMAIL}${C_RESET}"
  else
    err "No se pudo guardar el administrador."; ADMIN_PASS=""; return 1
  fi
  ADMIN_PASS=""
}

remove_legacy_container() {
  # Contenedor antiguo con el mismo nombre (versión vieja con nginx:alpine)
  if docker container inspect "$WEB_CT" >/dev/null 2>&1; then
    local image
    image=$(docker container inspect -f '{{.Config.Image}}' "$WEB_CT")
    if [[ "$image" != "$WEB_IMAGE" ]]; then
      warn "Existe un contenedor antiguo '$WEB_CT' (imagen: $image) que ocupa el nombre/puerto."
      if confirm "¿Eliminarlo para desplegar la nueva versión?" s; then
        docker rm -f "$WEB_CT" >/dev/null && ok "Contenedor antiguo eliminado."
      else
        die "Cancelado: elimina o renombra '$WEB_CT' y vuelve a intentarlo."
      fi
    fi
  fi
}

check_port_free() {
  local port="$1" holder
  holder=$(docker ps --format '{{.Names}} {{.Ports}}' | grep -E "[:.]${port}->" | awk '{print $1}' | grep -v "^${WEB_CT}$" || true)
  if [[ -n "$holder" ]]; then
    warn "El puerto $port lo está usando el contenedor: $holder"
    confirm "¿Continuar de todos modos?" n || die "Cancelado."
  fi
}

build_and_up() {
  info "Construyendo imágenes y arrancando servicios (puede tardar unos minutos)…"
  "${DC[@]}" up -d --build --remove-orphans
  wait_api_healthy
  docker image prune -f >/dev/null 2>&1 || true
}

show_summary() {
  local port url
  port=$(env_get WEB_PORT); url=$(env_get PUBLIC_URL)
  echo
  printf '%s%s MAAT-TOOLS está en marcha %s\n' "$C_GREEN" "$C_BOLD" "$C_RESET"
  printf '  Web:   %s\n' "${url:-http://$(server_ip):${port:-$DEFAULT_PORT}}"
  printf '  Panel: %s/admin\n' "${url:-http://$(server_ip):${port:-$DEFAULT_PORT}}"
  printf '  %sActualizar más adelante: ./install.sh update%s\n' "$C_DIM" "$C_RESET"
}

# ---------- acciones ----------
do_install() {
  check_requirements
  local port url trust secret reconfigure=1

  if [[ -f "$ENV_FILE" ]]; then
    warn "Ya existe una configuración ($ENV_FILE)."
    confirm "¿Quieres cambiar puerto / URL / proxy?" n || reconfigure=0
  fi

  port=$(env_get WEB_PORT); port="${port:-$DEFAULT_PORT}"
  url=$(env_get PUBLIC_URL)
  trust=$(env_get TRUST_PROXY); trust="${trust:-1}"
  secret=$(env_get JWT_SECRET)

  if (( reconfigure )); then
    port=$(ask_port "$port")
    url=$(ask "URL pública (dominio o IP)" "${url:-http://$(server_ip):$port}")
    if confirm "¿Hay otro proxy inverso delante (Nginx Proxy Manager, Traefik, Cloudflare…)?" "$([[ "$trust" == "2" ]] && echo s || echo n)"; then
      trust=2
    else
      trust=1
    fi
  fi
  [[ -n "$secret" ]] || secret=$(gen_secret)
  write_env "$port" "$url" "$trust" "$secret"
  ok "Configuración guardada en $ENV_FILE"

  local need_admin=1
  if docker container inspect "$API_CT" >/dev/null 2>&1; then
    confirm "¿Crear o cambiar el administrador ahora?" n || need_admin=0
  fi
  (( need_admin )) && ask_admin_credentials

  remove_legacy_container
  check_port_free "$port"
  build_and_up
  apply_admin
  show_summary
}

do_update() {
  check_requirements
  [[ -f "$ENV_FILE" ]] || die "No hay instalación previa. Ejecuta primero: ./install.sh install"
  if [[ -d .git ]]; then
    info "Descargando cambios del repositorio…"
    if ! git diff --quiet || ! git diff --cached --quiet; then
      err "Hay cambios locales sin guardar en el servidor:"; git status --short
      die "Guárdalos o descártalos (git stash / git checkout -- .) y vuelve a intentarlo."
    fi
    local before after
    before=$(git rev-parse HEAD)
    git pull --ff-only
    after=$(git rev-parse HEAD)
    if [[ "$before" == "$after" ]]; then ok "Ya tenías la última versión (reconstruyendo igualmente)."
    else ok "Actualizado: $(git log --oneline "$before..$after" | wc -l) commit(s) nuevos."; fi
  else
    warn "Esta carpeta no es un repositorio git: solo se reconstruye."
  fi
  remove_legacy_container
  build_and_up
  ok "Versión desplegada: $(git log -1 --format='%h %s' 2>/dev/null || echo 'local')"
  show_summary
}

do_admin() {
  check_requirements
  docker container inspect "$API_CT" >/dev/null 2>&1 || die "La API no está instalada. Usa primero la opción de instalación."
  [[ "$(docker inspect -f '{{.State.Running}}' "$API_CT")" == "true" ]] || { info "Arrancando la API…"; "${DC[@]}" up -d api; wait_api_healthy; }
  info "Si el correo ya existe se actualizan su contraseña y nombre; si no, se crea un administrador nuevo."
  ask_admin_credentials
  apply_admin
}

do_status() {
  check_requirements
  "${DC[@]}" ps
  echo
  local port; port=$(env_get WEB_PORT)
  if command -v curl >/dev/null 2>&1; then
    if curl -fsS "http://127.0.0.1:${port:-$DEFAULT_PORT}/api/health" >/dev/null 2>&1; then
      ok "La web responde en el puerto ${port:-$DEFAULT_PORT} y la API está sana."
    else
      warn "No hay respuesta en http://127.0.0.1:${port:-$DEFAULT_PORT}/api/health"
    fi
  fi
  [[ -d .git ]] && info "Versión: $(git log -1 --format='%h %s (%cr)')"
}

do_logs() {
  check_requirements
  info "Mostrando logs en vivo (Ctrl+C para salir)…"
  "${DC[@]}" logs -f --tail=100 || true
}

do_backup() {
  check_requirements
  docker container inspect "$API_CT" >/dev/null 2>&1 || die "No hay ninguna instalación de la que hacer copia."
  mkdir -p "$BACKUP_DIR"
  local file="maat-$(date +%Y%m%d-%H%M%S).tar.gz"
  info "Deteniendo la API unos segundos para una copia consistente…"
  "${DC[@]}" stop api >/dev/null
  docker run --rm --volumes-from "$API_CT" -v "$PWD/$BACKUP_DIR:/backup" alpine \
    tar czf "/backup/$file" -C /app data uploads
  "${DC[@]}" start api >/dev/null
  wait_api_healthy || true
  ok "Copia creada: $BACKUP_DIR/$file ($(du -h "$BACKUP_DIR/$file" | cut -f1))"
}

do_restore() {
  check_requirements
  docker container inspect "$API_CT" >/dev/null 2>&1 || die "Instala primero (opción 1) y después restaura la copia."
  mapfile -t files < <(ls -1t "$BACKUP_DIR"/maat-*.tar.gz 2>/dev/null || true)
  (( ${#files[@]} )) || die "No hay copias en $BACKUP_DIR/"
  echo "Copias disponibles:"
  local i
  for i in "${!files[@]}"; do printf '  %d) %s\n' "$((i + 1))" "$(basename "${files[$i]}")"; done
  local n; n=$(ask "Número de la copia a restaurar" "1")
  [[ "$n" =~ ^[0-9]+$ ]] && (( n >= 1 && n <= ${#files[@]} )) || die "Opción no válida."
  local file; file=$(basename "${files[$((n - 1))]}")
  warn "Se reemplazarán la base de datos y las imágenes actuales por '$file'."
  confirm "¿Continuar?" n || { info "Cancelado."; return; }
  "${DC[@]}" stop api >/dev/null
  docker run --rm --volumes-from "$API_CT" -v "$PWD/$BACKUP_DIR:/backup:ro" alpine \
    sh -c "rm -rf /app/data/* /app/uploads/* && tar xzf '/backup/$file' -C /app && chown -R 1000:1000 /app/data /app/uploads"
  "${DC[@]}" start api >/dev/null
  wait_api_healthy
  ok "Copia restaurada."
}

do_restart() { check_requirements; "${DC[@]}" restart; wait_api_healthy; ok "Servicios reiniciados."; }
do_stop()    { check_requirements; "${DC[@]}" stop; ok "Servicios detenidos (./install.sh restart para volver a arrancar)."; }

do_uninstall() {
  check_requirements
  warn "Se eliminarán los contenedores de MAAT-TOOLS."
  confirm "¿Continuar?" n || { info "Cancelado."; return; }
  if confirm "¿Borrar TAMBIÉN la base de datos y las imágenes subidas? (irreversible)" n; then
    local word; word=$(ask "Escribe BORRAR para confirmar" "")
    if [[ "$word" == "BORRAR" ]]; then
      "${DC[@]}" down -v --rmi local; ok "Contenedores, datos e imágenes Docker eliminados."
      return
    fi
    info "No se borrarán los datos."
  fi
  "${DC[@]}" down --rmi local
  ok "Contenedores eliminados. Los datos se conservan en los volúmenes de Docker."
}

SCRIPT_PATH="$(readlink -f "${BASH_SOURCE[0]}")"
run_action() { "$BASH" "$SCRIPT_PATH" "$1" || err "La acción '$1' terminó con errores."; }

menu() {
  # Ctrl+C detiene la acción en curso (p. ej. los logs) pero no cierra el menú
  trap ':' INT
  while true; do
    clear 2>/dev/null || true
    banner
    cat <<EOF
  ${C_BOLD}1)${C_RESET} Instalar / reconfigurar (puerto, URL y administrador)
  ${C_BOLD}2)${C_RESET} Actualizar desde el repositorio (git pull + reconstruir)
  ${C_BOLD}3)${C_RESET} Crear / cambiar administrador (correo y contraseña)
  ${C_BOLD}4)${C_RESET} Estado de los servicios
  ${C_BOLD}5)${C_RESET} Ver logs en vivo
  ${C_BOLD}6)${C_RESET} Copia de seguridad (base de datos + imágenes)
  ${C_BOLD}7)${C_RESET} Restaurar copia de seguridad
  ${C_BOLD}8)${C_RESET} Reiniciar servicios
  ${C_BOLD}9)${C_RESET} Detener servicios
  ${C_BOLD}10)${C_RESET} Desinstalar
  ${C_BOLD}0)${C_RESET} Salir

EOF
    local opt
    read -rp "$(printf '%sElige una opción:%s ' "$C_ORANGE" "$C_RESET")" opt || exit 0
    echo
    # Cada acción en un proceso hijo (con set -e activo): si falla, se vuelve al menú
    case "$opt" in
      1) run_action install; pause ;;
      2) run_action update; pause ;;
      3) run_action admin; pause ;;
      4) run_action status; pause ;;
      5) run_action logs ;;
      6) run_action backup; pause ;;
      7) run_action restore; pause ;;
      8) run_action restart; pause ;;
      9) run_action stop; pause ;;
      10) run_action uninstall; pause ;;
      0|q|salir) exit 0 ;;
      *) err "Opción no válida"; sleep 1 ;;
    esac
  done
}

case "${1:-menu}" in
  menu) menu ;;
  install) banner; do_install ;;
  update) do_update ;;
  admin) do_admin ;;
  status) do_status ;;
  logs) do_logs ;;
  backup) do_backup ;;
  restore) do_restore ;;
  restart) do_restart ;;
  stop) do_stop ;;
  uninstall) do_uninstall ;;
  -h|--help|help) sed -n '3,9p' "$0" | sed 's/^# \{0,1\}//' ;;
  *) err "Comando desconocido: $1"; sed -n '3,9p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
