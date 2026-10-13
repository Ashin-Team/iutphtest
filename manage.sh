#!/usr/bin/env bash
# ==============================================================================
# IUT Physics Library — Service Management & Operations Interface
# Targets: iutphtest.service (systemd) on Ubuntu 24.04 (Node.js 22, Port 3001)
# ==============================================================================

set -euo pipefail

SERVICE_NAME="iutphtest.service"
HEALTH_URL="http://127.0.0.1:3001/api/health"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${SCRIPT_DIR}"

log_info() {
  printf "[INFO] %s\n" "$1"
}

log_warn() {
  printf "[WARN] %s\n" "$1" >&2
}

log_error() {
  printf "[ERROR] %s\n" "$1" >&2
}

run_as_root() {
  if [[ "$(id -u)" -eq 0 ]]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1; then
    sudo "$@"
  else
    log_error "This operation requires root privileges, but sudo is not installed."
    return 1
  fi
}

check_systemd_available() {
  if ! command -v systemctl >/dev/null 2>&1; then
    log_error "systemctl command not found. This command requires a Linux system with systemd."
    return 1
  fi
  return 0
}

show_help() {
  cat <<EOF
IUT Physics Library Service Manager

Usage: ./manage.sh <command>

Available commands:
  setup     Validate environment (Node 22, npm), install dependencies, build,
            and verify or prepare the systemd unit (idempotent, safe).
  start     Start ${SERVICE_NAME} via systemd (independent of terminal).
  stop      Stop ${SERVICE_NAME} cleanly via systemd.
  restart   Restart ${SERVICE_NAME} and verify local HTTP health.
  status    Show systemd service status and local /api/health check.
  logs      Tail recent journal logs for ${SERVICE_NAME} (-f).
  help      Display this help message.

Environment defaults:
  App directory:   ${APP_DIR}
  Service unit:    ${SERVICE_NAME}
  Local health:    ${HEALTH_URL}
EOF
}

cmd_setup() {
  log_info "Beginning setup in ${APP_DIR}..."

  # 1. Check Node.js
  if ! command -v node >/dev/null 2>&1; then
    log_error "Node.js is not installed. Please install Node.js 22 LTS."
    return 1
  fi
  NODE_VER="$(node -v)"
  log_info "Detected Node.js version: ${NODE_VER}"

  # 2. Check npm
  if ! command -v npm >/dev/null 2>&1; then
    log_error "npm is not installed. Please install npm."
    return 1
  fi

  # 3. Check .env existence without modifying it
  if [[ -f "${APP_DIR}/.env" ]]; then
    log_info "Found existing .env file (preserved intact)."
  else
    if [[ -f "${APP_DIR}/.env.example" ]]; then
      log_warn "No .env found. Please copy .env.example to .env and configure IUTBox parameters before starting in production."
    fi
  fi

  # 4. Install dependencies reproducibly
  log_info "Installing dependencies via npm ci..."
  if [[ -f "${APP_DIR}/package-lock.json" ]]; then
    (cd "${APP_DIR}" && npm ci)
  else
    (cd "${APP_DIR}" && npm install)
  fi

  # 5. Build application
  log_info "Building server and frontend..."
  (cd "${APP_DIR}" && npm run build)

  # 6. Check systemd unit
  if command -v systemctl >/dev/null 2>&1; then
    UNIT_PATH="/etc/systemd/system/${SERVICE_NAME}"
    if [[ -f "${UNIT_PATH}" ]]; then
      log_info "Verified existing systemd unit at ${UNIT_PATH}."
    else
      log_warn "Service unit ${UNIT_PATH} does not exist yet."
      log_info "A verified unit file can be prepared from deploy/iutphtest.service.example."
      if [[ -f "${APP_DIR}/deploy/iutphtest.service.example" ]]; then
        log_info "To install unit: run_as_root cp ${APP_DIR}/deploy/iutphtest.service.example ${UNIT_PATH} && systemctl daemon-reload && systemctl enable ${SERVICE_NAME}"
      fi
    fi
  else
    log_warn "systemd not detected on this host. Skipping service unit verification."
  fi

  log_info "Setup completed successfully."
  return 0
}

cmd_start() {
  check_systemd_available || return 1
  log_info "Starting ${SERVICE_NAME}..."
  run_as_root systemctl start "${SERVICE_NAME}"
  log_info "Service start requested. Checking active state..."
  if systemctl is-active --quiet "${SERVICE_NAME}"; then
    log_info "${SERVICE_NAME} is active and running."
    return 0
  else
    log_error "${SERVICE_NAME} failed to start. Run './manage.sh logs' to inspect errors."
    return 1
  fi
}

cmd_stop() {
  check_systemd_available || return 1
  log_info "Stopping ${SERVICE_NAME}..."
  run_as_root systemctl stop "${SERVICE_NAME}"
  if ! systemctl is-active --quiet "${SERVICE_NAME}"; then
    log_info "${SERVICE_NAME} has been cleanly stopped."
    return 0
  else
    log_error "${SERVICE_NAME} is still active."
    return 1
  fi
}

cmd_restart() {
  check_systemd_available || return 1
  log_info "Restarting ${SERVICE_NAME}..."
  run_as_root systemctl restart "${SERVICE_NAME}"
  sleep 1

  if ! systemctl is-active --quiet "${SERVICE_NAME}"; then
    log_error "${SERVICE_NAME} is not active after restart. Check './manage.sh logs'."
    return 1
  fi

  log_info "${SERVICE_NAME} restarted successfully."
  cmd_check_health || true
  return 0
}

cmd_status() {
  if ! command -v systemctl >/dev/null 2>&1; then
    log_warn "systemctl is not available. Checking local health directly..."
    cmd_check_health || return 1
    return 0
  fi

  log_info "Checking ${SERVICE_NAME} status:"
  systemctl status "${SERVICE_NAME}" --no-pager || true
  printf "\n"
  cmd_check_health || true
  return 0
}

cmd_check_health() {
  if ! command -v curl >/dev/null 2>&1; then
    log_warn "curl not installed; skipping HTTP health probe."
    return 0
  fi

  log_info "Probing local health at ${HEALTH_URL}..."
  RESPONSE=""
  if RESPONSE="$(curl -s -S --max-time 3 "${HEALTH_URL}" 2>/dev/null)"; then
    log_info "Health response: ${RESPONSE}"
    return 0
  else
    log_warn "Could not connect to ${HEALTH_URL}. Service may still be initializing or bound to another address."
    return 1
  fi
}

cmd_logs() {
  if ! command -v journalctl >/dev/null 2>&1; then
    log_error "journalctl command not found."
    return 1
  fi

  log_info "Following logs for ${SERVICE_NAME} (Ctrl+C to exit)..."
  run_as_root journalctl -u "${SERVICE_NAME}" -n 50 -f
}

# ------------------------------------------------------------------------------
# Entry Point
# ------------------------------------------------------------------------------
if [[ $# -eq 0 ]]; then
  show_help
  exit 0
fi

case "$1" in
  setup)
    cmd_setup
    ;;
  start)
    cmd_start
    ;;
  stop)
    cmd_stop
    ;;
  restart)
    cmd_restart
    ;;
  status)
    cmd_status
    ;;
  logs)
    cmd_logs
    ;;
  help|--help|-h)
    show_help
    exit 0
    ;;
  *)
    log_error "Unknown command: $1"
    printf "\n"
    show_help
    exit 1
    ;;
esac
